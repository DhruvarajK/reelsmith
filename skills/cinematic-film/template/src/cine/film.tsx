import React, { useLayoutEffect, useRef } from "react";
import { cancelRender, continueRender, delayRender, getInputProps, getRemotionEnvironment, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import type { Lens } from "./camera";
import { Look, LOOKS } from "./look";
import { hash, V3 } from "./math";
import { SCATTER } from "./surface";

// THE FILM CAMERA.
// Every frame is the average of many exposures. Between exposures the camera moves across the lens
// opening (real depth of field), across one pixel (clean edges), through the open shutter (real
// motion blur), across each lamp's surface (soft shadows), around the sky (real ambient shading in
// corners and under chins) and through the air (light shafts in haze). Nothing here is a filter laid
// over a finished picture, which is why it does not look like one.

export type Stage = {
  scene: THREE.Scene;
  update: (t: number) => void; // pose everything for time t (seconds, continuous). Must be pure.
  lens: (t: number) => Lens;
  // The sky as light: radiance for a direction (y up). Lights the scene, is the backdrop and is reflected.
  sky: { radiance: (d: V3) => V3; center?: V3; radius?: number; bounce?: V3 };
  // Air. density per metre (0.004 clear · 0.02 misty · 0.08 smoke). Needs a light inside it to show.
  haze?: { density: number; far?: number; forward?: number };
  look?: Partial<Look>; // per-shot changes, normally only exposure
  samples?: number; // exposures per frame for this shot. 24 is the default; 64 for heavy blur or fast action
};
export type Build = () => Promise<Stage> | Stage;

// Give any light a physical size in metres: bigger = softer shadows. sized(new SpotLight(...), 0.3)
export const sized = <L extends THREE.Light>(light: L, size: number): L => {
  light.userData.size = size;
  return light;
};
// A lamp that casts shadows, ready to place. watts are artistic: candle 2 · lantern 8 · headlight 300.
export const lamp = (color: THREE.ColorRepresentation, watts: number, at: V3, to: V3, angle = 45, size = 0.1, reach = 40) => {
  const l = sized(new THREE.SpotLight(color, watts, 0, (angle * Math.PI) / 180, 0.6, 2), size);
  l.position.set(...at);
  l.target.position.set(...to);
  l.castShadow = true;
  l.shadow.mapSize.set(1024, 1024);
  l.shadow.camera.near = 0.05;
  l.shadow.camera.far = reach;
  l.shadow.bias = -0.0005;
  l.shadow.normalBias = 0.01;
  return l;
};
// The sun or moon. `size` is its apparent width in degrees (sun 0.5, hazy sun 3, overcast edge 12).
export const sun = (color: THREE.ColorRepresentation, strength: number, from: V3, size = 0.6, center: V3 = [0, 0, 0], radius = 12) => {
  const l = new THREE.DirectionalLight(color, strength);
  const d = new THREE.Vector3(...from).normalize().multiplyScalar(radius * 3);
  l.position.set(center[0] + d.x, center[1] + d.y, center[2] + d.z);
  l.target.position.set(...center);
  l.userData.size = Math.tan((size * Math.PI) / 360) * radius * 3;
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 0.1, far: radius * 7 });
  l.shadow.bias = -0.0004;
  l.shadow.normalBias = 0.02;
  return l;
};

// Sky light already shades every surface (with real shadowing), so the reflection map may only reflect.
THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", "");
// ...and the sky's sampled directions (always directional light 0) may only shade, or every glossy eye
// would show 64 little suns.
THREE.ShaderChunk.lights_physical_pars_fragment = ("float uShine = 1.;\n" + THREE.ShaderChunk.lights_physical_pars_fragment)
  .replace("reflectedLight.directSpecular += irradiance *", "reflectedLight.directSpecular += uShine * irradiance *")
  .replace("clearcoatSpecularDirect += ccIrradiance *", "clearcoatSpecularDirect += uShine * ccIrradiance *");
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace("directionalLight = directionalLights[ i ];",
  "directionalLight = directionalLights[ i ];\n#ifdef STANDARD\n uShine = UNROLLED_LOOP_INDEX == 0 ? 0. : 1.;\n#endif");

// ── sampling patterns: even coverage, different order per dimension so they don't line up ──
const order = (n: number, seed: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(hash(i, seed, 99) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const pattern = (n: number) => {
  const o = [1, 2, 3, 4, 5, 6, 7].map((s) => order(n, s));
  const disk = (k: number, i: number): [number, number] => {
    const j = o[k][i], r = Math.sqrt((j + 0.5) / n);
    return [r * Math.cos(j * GOLDEN), r * Math.sin(j * GOLDEN)];
  };
  return Array.from({ length: n }, (_, i) => {
    const j = o[2][i], y = (j + 0.5) / n, r = Math.sqrt(1 - y * y), a = j * GOLDEN;
    const b = o[3][i], by = 1 - (2 * (b + 0.5)) / n, br = Math.sqrt(1 - by * by);
    return {
      lens: disk(0, i), px: disk(1, i), time: (o[4][i] + 0.5) / n, depth: (o[5][i] + 0.5) / n, skin: (o[6][i] + 0.5) / n,
      sky: [r * Math.cos(a), y, r * Math.sin(a)] as V3,
      ball: [br * Math.cos(b * GOLDEN), by, br * Math.sin(b * GOLDEN)] as V3,
    };
  });
};

// Air is drawn as SLABS thin sheets per exposure. A sheet cuts every body it passes through along a hard
// outline, so there must be enough of them (96+ a frame) for each cut to be too faint to see.
const SLABS = 4; // each one more costs about 7% of the frame time
const slabs = () => {
  const g = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], slab: number[] = [], idx: number[] = [];
  for (let k = 0; k < SLABS; k++) {
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x, y, 0); nor.push(0, 0, 1); slab.push(k); }
    idx.push(4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("slab", new THREE.Float32BufferAttribute(slab, 1));
  g.setIndex(idx);
  return g;
};

const QUAD_VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });

const FINISH = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tFilm, tNear, tFar;
uniform vec2 res; uniform float seed, scale;
uniform float exposure, contrast, saturation, blacks, grain, halation, bloom, vignette, fringe, aspect;
uniform vec3 shadows, highlights; uniform vec2 weave;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec3 agx(vec3 c){
  const mat3 m = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  c = m * c; c = clamp(log2(max(c, 1e-10)), -12.47393, 4.026069); c = (c + 12.47393) / 16.5;
  vec3 x2 = c*c, x4 = x2*x2;
  return 15.5*x4*x2 - 40.14*x4*c + 31.96*x4 - 6.868*x2*c + 0.4298*x2 + 0.1191*c - 0.00232;
}
vec3 agxOut(vec3 c){
  const mat3 m = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
  return m * c;
}
void main(){
  vec2 uv = vUv + weave / res;
  vec2 c = (uv - .5) * vec2(aspect, 1.); float r2 = dot(c, c) / (.25 * (aspect*aspect + 1.));
  vec2 dir = (uv - .5) * r2 * fringe * scale * 2. / res.y;
  vec3 col = vec3(texture2D(tFilm, uv + dir).r, texture2D(tFilm, uv).g, texture2D(tFilm, uv - dir).b);
  vec3 near = texture2D(tNear, uv).rgb, far = texture2D(tFar, uv).rgb;
  col = mix(col, far, bloom * .10) + near * bloom * .03;
  col += max(near - .6, 0.) * vec3(1., .22, .05) * halation * .12;      // light scattering in the film base
  col *= exp2(exposure) * mix(1., pow(1. / (1. + r2 * .9), 2.), vignette);
  col = agx(col);
  float l = dot(col, vec3(.2126, .7152, .0722));
  col = pow(max(col, 0.), vec3(contrast)) * pow(.42, 1. - contrast);
  col = mix(vec3(dot(col, vec3(.2126, .7152, .0722))), col, saturation * 1.12);
  col = clamp(agxOut(col), 0., 1.);
  col = col * mix(vec3(1.), highlights, smoothstep(.25, .9, l)) + shadows * (1. - smoothstep(0., .5, l));
  col = blacks + col * (1. - blacks);
  vec2 gp = gl_FragCoord.xy / (1.35 * scale);
  vec3 g = vec3(soft(gp + seed * 17.1), soft(gp + seed * 31.7 + 40.), soft(gp + seed * 11.3 + 90.)) - .5;
  g = mix(vec3(g.x), g, .35);
  l = dot(col, vec3(.2126, .7152, .0722));
  col += g * grain * .13 * (.35 + 1.1 * sqrt(clamp(l, 0., 1.))) * (1. - .75 * smoothstep(.55, 1., l));
  col += (h21(gl_FragCoord.xy + seed) - .5) / 255.;                     // dither: no banding in skies
  gl_FragColor = vec4(col, 1.);
}`;

class FilmCamera {
  renderer: THREE.WebGLRenderer;
  cam = new THREE.PerspectiveCamera();
  one: THREE.WebGLRenderTarget;
  sum: THREE.WebGLRenderTarget;
  mips: THREE.WebGLRenderTarget[] = [];
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quadScene = new THREE.Scene();
  quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  add: THREE.ShaderMaterial; down: THREE.ShaderMaterial; finish: THREE.ShaderMaterial;
  skyLight = new THREE.DirectionalLight(0xffffff, 1);
  bounce = new THREE.HemisphereLight(0x000000, 0x000000, 1);
  air: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  airU = { uSlice: { value: new THREE.Vector2() }, uAir: { value: new THREE.Vector3() }, uHalf: { value: new THREE.Vector2() } };
  lights: { l: THREE.Light; base: THREE.Vector3 }[] = [];

  constructor(canvas: HTMLCanvasElement, public w: number, public h: number, public stage: Stage) {
    this.renderer = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    const R = this.renderer;
    R.setPixelRatio(1);
    R.setSize(w, h, false);
    R.autoClear = true;
    R.toneMapping = THREE.NoToneMapping;
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFShadowMap;
    this.one = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    this.sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false });
    R.getContext().getExtension("EXT_float_blend");
    R.getContext().getExtension("OES_texture_float_linear");
    for (let i = 1; i <= 6; i++) this.mips.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), { type: THREE.HalfFloatType, depthBuffer: false }));
    this.quadScene.add(this.quad);
    this.quad.frustumCulled = false;
    this.add = pass("varying vec2 vUv; uniform sampler2D t; uniform float w; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(60.)) * w, w); }", { t: { value: null }, w: { value: 1 } },
      { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.down = pass(`varying vec2 vUv; uniform sampler2D t, u; uniform vec2 px; uniform float mixUp;
      void main(){ vec3 c = vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w = (x==0?2.:1.)*(y==0?2.:1.)/16.; c += w*texture2D(t, vUv + vec2(float(x),float(y))*px).rgb; }
      gl_FragColor = vec4(mixUp > 0. ? mix(texture2D(u, vUv).rgb, c, mixUp) : c, 1.); }`, { t: { value: null }, u: { value: null }, px: { value: new THREE.Vector2() }, mixUp: { value: 0 } });
    const U: Record<string, THREE.IUniform> = { tFilm: { value: this.sum.texture }, tNear: { value: null }, tFar: { value: null }, res: { value: new THREE.Vector2(w, h) }, seed: { value: 0 }, scale: { value: Math.min(w, h * 1.4) / 1080 }, aspect: { value: w / h }, weave: { value: new THREE.Vector2() }, shadows: { value: new THREE.Vector3() }, highlights: { value: new THREE.Vector3() } };
    for (const k of ["exposure", "contrast", "saturation", "blacks", "grain", "halation", "bloom", "vignette", "fringe"]) U[k] = { value: 0 };
    this.finish = pass(FINISH, U);

    // the sky, once: backdrop + reflections
    const { scene, sky } = stage;
    const EW = 512, EH = 256, px = new Float32Array(EW * EH * 4);
    for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) {
      const th = ((y + 0.5) / EH - 0.5) * Math.PI, ph = ((x + 0.5) / EW - 0.5) * 2 * Math.PI; // matches three's equirect lookup
      const c = sky.radiance([Math.cos(ph) * Math.cos(th), Math.sin(th), Math.sin(ph) * Math.cos(th)]);
      px.set([c[0], c[1], c[2], 1], (y * EW + x) * 4);
    }
    const eq = new THREE.DataTexture(px, EW, EH, THREE.RGBAFormat, THREE.FloatType);
    eq.mapping = THREE.EquirectangularReflectionMapping;
    eq.magFilter = eq.minFilter = THREE.LinearFilter;
    eq.wrapS = THREE.RepeatWrapping;
    eq.needsUpdate = true;
    scene.background = eq;
    const pm = new THREE.PMREMGenerator(R);
    scene.environment = pm.fromEquirectangular(eq).texture;

    const rad = sky.radius ?? 8;
    this.skyLight.castShadow = true;
    this.skyLight.shadow.mapSize.set(768, 768);
    this.skyLight.shadow.radius = 3; // melts the sampled directions into one soft sky
    Object.assign(this.skyLight.shadow.camera, { left: -rad, right: rad, top: rad, bottom: -rad, near: 0.1, far: rad * 8 });
    this.skyLight.shadow.bias = -0.0005;
    this.skyLight.shadow.normalBias = Math.max(0.01, rad * 0.004);
    this.bounce.groundColor.setRGB(...(sky.bounce ?? [0, 0, 0]));
    scene.add(this.skyLight, this.skyLight.target, this.bounce);
    scene.children.unshift(scene.children.splice(scene.children.indexOf(this.skyLight), 1)[0]); // first = index 0, see above

    // the air, at different depths in every exposure (see SLABS)
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const fwd = (stage.haze?.forward ?? 0.55).toFixed(3);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.airU);
      // uSlice: this exposure's share of the depth (start, size) · uAir: nearest, reach, density · uHalf: half the view at 1 m
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float slab; uniform vec2 uSlice, uHalf; uniform vec3 uAir; varying float vGain;")
        .replace("#include <begin_vertex>", `float u = uSlice.x + uSlice.y * (slab + .5) / ${SLABS}.; float d = uAir.x + u * u * uAir.y;
          vec3 transformed = vec3(position.xy * (uHalf * d * 1.3 + .5), -d);
          vGain = uAir.z * 2. * u * uAir.y * .25 / ${SLABS}. * exp(-uAir.z * d);`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vGain;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= vGain;")
        .replace("#include <lights_lambert_pars_fragment>", THREE.ShaderChunk.lights_lambert_pars_fragment.replace(
        "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );",
        `float hg = ${fwd}; float dotNL = (1. - hg*hg) / pow(1. + hg*hg + 2.*hg*dot(geometryViewDir, directLight.direction), 1.5);`));
    };
    this.air = new THREE.Mesh(slabs(), m);
    this.air.frustumCulled = false;
    this.air.receiveShadow = true;
    this.air.renderOrder = 999;
    this.air.visible = !!stage.haze;
    scene.add(this.air);
    scene.traverse((o) => {
      const l = o as THREE.Light;
      if (l.isLight && l.userData.size) this.lights.push({ l, base: l.position.clone() });
      const t = (o as THREE.SpotLight).target;
      if (l.isLight && t && !t.parent) l.parent!.add(t);
    });
  }

  blit(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  shoot(t: number, fps: number, samples: number, frame: number, look: Look, shutter = 180) {
    const { renderer: R, stage, cam } = this;
    const { scene, sky, haze } = stage;
    const aspect = this.w / this.h, pts = pattern(samples);
    const sensorW = aspect >= 1 ? 36 : 24; // a phone-shaped frame is the same sensor turned on its side
    R.setRenderTarget(this.sum);
    R.setClearColor(0x000000, 0);
    R.clear();
    this.add.uniforms.t.value = this.one.texture;
    this.add.uniforms.w.value = 1 / samples;
    const right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), pos = new THREE.Vector3();
    const thru = Math.round(samples / 4); // exposures that look through thin skin
    pts.forEach((s, i) => {
      const ti = t + (s.time * shutter) / 360 / fps;
      stage.update(ti);
      const l = stage.lens(ti), look3 = l.look;
      pos.set(...l.pos);
      cam.position.copy(pos);
      cam.up.set(0, 1, 0);
      cam.lookAt(...look3);
      if (l.roll) cam.rotateZ((l.roll * Math.PI) / 180);
      cam.updateMatrixWorld();
      cam.matrixWorld.extractBasis(right, up, fwd);
      fwd.negate();
      const F = typeof l.focus === "number" ? l.focus : Math.max(0.05, new THREE.Vector3(...(l.focus ?? look3)).sub(pos).dot(fwd));
      const ap = l.mm / 1000 / (l.fstop ?? 2.8) / 2; // radius of the opening, in metres
      const dx = s.lens[0] * ap, dy = s.lens[1] * ap;
      const near = Math.max(0.02, Math.min(0.1, F * 0.2)), far = 600;
      const hw = (sensorW / 2 / l.mm) * near, hh = hw / aspect;
      const ox = (-dx * near) / F + (s.px[0] * 1.1 * hw) / this.w, oy = (-dy * near) / F + (s.px[1] * 1.1 * hh) / this.h;
      cam.position.addScaledVector(right, dx).addScaledVector(up, dy);
      cam.updateMatrixWorld();
      cam.projectionMatrix.makePerspective(-hw + ox, hw + ox, hh + oy, -hh + oy, near, far);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

      const c = sky.center ?? [look3[0], look3[1], look3[2]], rad = sky.radius ?? 8, L = sky.radiance(s.sky);
      this.skyLight.position.set(c[0] + s.sky[0] * rad * 4, c[1] + s.sky[1] * rad * 4, c[2] + s.sky[2] * rad * 4);
      this.skyLight.target.position.set(c[0], c[1], c[2]);
      this.skyLight.color.setRGB(L[0], L[1], L[2]);
      this.skyLight.intensity = 2 * Math.PI;
      for (const { l: li, base } of this.lights) {
        const at = (li.userData.at as THREE.Vector3 | undefined) ?? base, z = li.userData.size as number;
        li.position.set(at.x + s.ball[0] * z, at.y + s.ball[1] * z, at.z + s.ball[2] * z);
      }
      SCATTER.uScat.value.set(s.ball[2], s.ball[0], s.ball[1], s.skin);
      SCATTER.uBled.value.set(0.82 + 0.36 * s.skin, 1.05 - 0.1 * s.skin, 1.1 - 0.2 * s.skin);
      SCATTER.uThin.value.set(...((i < thru ? [0, samples / thru] : [samples / (samples - thru), 0]) as [number, number]));
      if (haze) {
        const U = this.airU;
        U.uSlice.value.set(s.depth - 0.5 / samples, 1 / samples);
        U.uAir.value.set(near * 2, haze.far ?? 30, haze.density); // more sheets close by
        U.uHalf.value.set(hw / near, hh / near);
        this.air.position.copy(pos);
        this.air.quaternion.copy(cam.quaternion);
      }
      R.setRenderTarget(this.one);
      R.render(scene, cam);
      R.autoClear = false;
      this.blit(this.add, this.sum);
      R.autoClear = true;
    });
    // light spreading in the lens and the film base
    const step = (src: THREE.Texture, w: number, h: number, to: THREE.WebGLRenderTarget, up: THREE.Texture | null, m: number) => {
      const u = this.down.uniforms;
      u.t.value = src; u.px.value.set(1 / w, 1 / h); u.u.value = up; u.mixUp.value = m;
      this.blit(this.down, to);
    };
    let src = this.sum.texture, sw = this.w, sh = this.h;
    for (const m of this.mips) { step(src, sw, sh, m, null, 0); src = m.texture; sw = m.width; sh = m.height; }
    const u = this.finish.uniforms;
    u.tNear.value = this.mips[2].texture; u.tFar.value = this.mips[5].texture;
    u.seed.value = (frame * 0.61803) % 97;
    u.weave.value.set((hash(frame, 1) - 0.5) * look.weave, (hash(frame, 2) - 0.5) * look.weave);
    for (const k of ["exposure", "contrast", "saturation", "blacks", "grain", "halation", "bloom", "vignette", "fringe"] as const) u[k].value = look[k];
    u.shadows.value.set(...look.shadows); u.highlights.value.set(...look.highlights);
    this.blit(this.finish, null);
    R.getContext().finish();
  }
  dispose() {
    // hand the world back as it was found, so the next shot can film the SAME world without building it again
    const { scene } = this.stage;
    for (const { l, base } of this.lights) l.position.copy(base);
    scene.traverse((o) => { const sh = (o as THREE.SpotLight).shadow; if ((o as THREE.Light).isLight && sh?.map) { sh.map.dispose(); sh.map = null; } });
    scene.remove(this.skyLight, this.skyLight.target, this.bounce, this.air);
    (scene.background as THREE.Texture | null)?.dispose(); (scene.environment as THREE.Texture | null)?.dispose();
    scene.background = scene.environment = null;
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** Build the world ONCE per page and let every shot film it: `const set = once(world)`, then in each shot
 *  `{ ...(await set()), lens }`. A person takes seconds to sculpt; twelve shots that each call `world()` pay
 *  that twelve times. A shot may still change `sky.center / radius`, `look` and `update` on its own copy. */
export const once = <T,>(make: () => Promise<T> | T) => {
  let p: Promise<T> | undefined;
  return () => (p ??= Promise.resolve(make()));
};

// One shot. Put it in a <Sequence>; `start` is where in the shot's own time it begins (seconds), so two
// shots of the same action can be cut together in continuity.
export const Shot: React.FC<{ build: Build; look?: Look; start?: number; samples?: number; speed?: number }> = ({ build, look = LOOKS.natural, start = 0, samples, speed = 1 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const cam = useRef<FilmCamera | null>(null);
  const latest = useRef(0);
  latest.current = frame;
  const props = getInputProps() as { samples?: number; res?: number };
  // Drafts and stills: --props '{"samples":6}' takes a quarter of the exposures (about 3x faster: this is the real
  // saving). `res: 0.5` also draws a quarter of the pixels; that helps little by itself, because shadows and the
  // scene's draw calls cost the same at any size. Framing and timing are exactly the final ones either way.
  const res = Math.max(0.2, Math.min(1, props.res ?? 1)), bw = Math.round((width * res) / 2) * 2, bh = Math.round((height * res) / 2) * 2;
  const n = (stage: Stage) => props.samples ?? (getRemotionEnvironment().isRendering ? samples ?? stage.samples ?? 24 : 6);
  const draw = (f: number) => cam.current?.shoot(start + (f / fps) * speed, fps / speed, n(cam.current.stage), f, { ...look, ...cam.current.stage.look, exposure: look.exposure + (cam.current.stage.look?.exposure ?? 0) });
  useLayoutEffect(() => {
    const h = delayRender("Building the set");
    let gone = false;
    Promise.resolve(build()).then((stage) => {
      if (!gone && canvas.current) {
        cam.current = new FilmCamera(canvas.current, bw, bh, stage);
        draw(latest.current);
      }
      continueRender(h);
    }).catch((e) => cancelRender(e)); // a mistake in world.ts stops the render at once, with its message
    return () => { gone = true; cam.current?.dispose(); cam.current = null; };
  }, []);
  useLayoutEffect(() => { draw(frame); }, [frame]);
  return <canvas ref={canvas} width={bw} height={bh} style={{ position: "absolute", inset: 0, width, height }} />;
};
