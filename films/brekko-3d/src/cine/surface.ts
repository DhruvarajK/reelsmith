import * as THREE from "three";
import type { V3 } from "./math";

// Materials you could touch. Perfectly even colour is the first thing that reads as computer-made, so
// every surface here has variation in colour, shine and relief, sticking to the object as it moves.

const NOISE = /* glsl */ `
float n_h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n_v(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(n_h(i), n_h(i+vec3(1,0,0)), f.x), mix(n_h(i+vec3(0,1,0)), n_h(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(n_h(i+vec3(0,0,1)), n_h(i+vec3(1,0,1)), f.x), mix(n_h(i+vec3(0,1,1)), n_h(i+vec3(1,1,1)), f.x), f.y), f.z); }
float n_f(vec3 p){ return .5*n_v(p) + .25*n_v(p*2.03+7.1) + .15*n_v(p*4.1+3.7) + .1*n_v(p*8.3+1.3); }
`;

// Light does not stop at skin: it goes in, spreads a few millimetres and comes out redder. The film camera
// looks up each exposure's shadow from a slightly different spot under the skin and tints it by how far it
// went, so shadow edges on faces go soft and red. A quarter of the exposures look THROUGH thin parts (ears).
export const SCATTER = {
  uScat: { value: new THREE.Vector4() }, // direction, and how far this exposure's light travelled 0..1
  uBled: { value: new THREE.Vector3(1, 1, 1) }, // what survives that far
  uThin: { value: new THREE.Vector2(1, 0) }, // weight of front light, and of light through thin parts
};
const scatterVertex = /* glsl */ `
  #ifdef USE_SHADOWMAP
  { vec3 wn = inverseTransformDirection(transformedNormal, viewMatrix); vThin = thin.x;
    worldPosition.xyz += uThin.y > 0. && thin.x > .05 ? -wn * (thin.y + .006) : (wn + uScat.xyz * .7) * uScat.w * .009; }
  #endif
  #include <shadowmap_vertex>`;
const scatterLight = (chunk: string) => chunk
  .replace("vec3 irradiance = dotNL * directLight.color;", `float thinHere = step(.05, vThin), front = mix(1., uThin.x, thinHere);
    vec3 irradiance = dotNL * front * directLight.color;
    float facing = dot(geometryNormal, directLight.direction); vec3 wr = vec3(.18, .08, .05);
    vec3 under = clamp((facing + wr) / ((1. + wr) * (1. + .5 * wr)), 0., 1.) * front * mix(vec3(1.), uBled, uShine)
      + thinHere * uThin.y * vThin * saturate(.2 - .8 * facing) * vec3(1., .25, .1);`)
  .replace("reflectedLight.directDiffuse += irradiance *", "reflectedLight.directDiffuse += under * directLight.color *");

export type SurfaceSpec = {
  color: THREE.ColorRepresentation;
  second?: THREE.ColorRepresentation; // the colour it drifts toward in patches (wear, stain, grain)
  mottle?: number; // how strongly it drifts: 0..1
  rough?: number;
  metal?: number;
  sheen?: number; // soft fuzz at grazing angles: cloth, felt, skin
  bump?: number; // relief depth in metres (0.0005 skin · 0.002 wool · 0.01 bark)
  size?: number | V3; // size of the pattern in metres; three numbers stretch it (wood grain, brushed metal)
  coat?: number; // clear varnish: wet, glazed, lacquered
  settle?: { color: THREE.ColorRepresentation; amount: number }; // snow or dust lying on upward faces
  glow?: THREE.ColorRepresentation;
  glowPower?: number;
  vertexColors?: boolean; // set for you by sculpt()
  scatter?: boolean; // light spreads under the surface: skin, wax
};

export const surface = (s: SurfaceSpec) => {
  const m = new THREE.MeshPhysicalMaterial({
    color: s.vertexColors ? 0xffffff : s.color, vertexColors: !!s.vertexColors, roughness: s.rough ?? 0.75, metalness: s.metal ?? 0,
    sheen: s.sheen ?? 0, sheenRoughness: 0.5, sheenColor: s.vertexColors ? new THREE.Color("#7a4a38") : new THREE.Color(s.color).lerp(new THREE.Color(0xffffff), 0.12),
    clearcoat: s.coat ?? 0, clearcoatRoughness: 0.15, emissive: s.glow ?? 0x000000, emissiveIntensity: s.glowPower ?? 1,
  });
  const z = typeof s.size === "number" ? [s.size, s.size, s.size] : s.size ?? [0.05, 0.05, 0.05];
  const U = {
    uFreq: { value: new THREE.Vector3(1 / z[0], 1 / z[1], 1 / z[2]) }, uBump: { value: s.bump ?? 0 }, uMottle: { value: s.mottle ?? 0.25 },
    uSecond: { value: new THREE.Color(s.second ?? new THREE.Color(s.color).multiplyScalar(0.55)) }, uTint: { value: s.vertexColors ? 1 : 0 },
    uSettle: { value: new THREE.Color(s.settle?.color ?? 0xffffff) }, uSettleAmt: { value: s.settle?.amount ?? 0 },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObj; varying vec3 vUp;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vObj = position;
        #ifdef USE_INSTANCING
          vObj += instanceMatrix[3].xyz * 3.7;
        #endif`)
      .replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\nvUp = inverseTransformDirection(transformedNormal, viewMatrix);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vObj; varying vec3 vUp; uniform vec3 uFreq, uSecond, uSettle; uniform float uBump, uMottle, uSettleAmt, uTint; float gLay; ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { float a = n_f(vObj * uFreq * .35 + 11.), b = n_f(vObj * uFreq);
          vec3 sec = uTint > .5 ? diffuseColor.rgb * .6 : uSecond;
          diffuseColor.rgb = mix(diffuseColor.rgb, sec, clamp((.6*a + .4*b - .38) * 2.6, 0., 1.) * uMottle);
          gLay = uSettleAmt <= 0. ? 0. : smoothstep(0., .22, normalize(vUp).y - 1. + uSettleAmt * 1.1 + (n_f(vObj * 14.) - .5) * .5);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSettle, gLay); }`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * (.8 + .45 * n_f(vObj * uFreq * .6 + 5.)), .04, 1.); roughnessFactor = mix(roughnessFactor, .95, gLay);`)
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - gLay;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        if (uBump > 0.) {
          vec3 q = vObj * uFreq, sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          float far = smoothstep(1.2, .3, length(fwidth(q)));                      // relief smaller than a pixel only sparkles
          float h0 = n_f(q), hx = n_f(q + dFdx(q)) - h0, hy = n_f(q + dFdy(q)) - h0;
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
          vec3 gr = sign(det) * (hx * r1 + hy * r2) * uBump * far * (1. - .6 * gLay);
          normal = normalize(abs(det) * normal - gr);
        }`);
  };
  if (s.scatter) {
    const base = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      base.call(m, sh, r);
      Object.assign(sh.uniforms, SCATTER);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 thin; varying float vThin; uniform vec4 uScat; uniform vec2 uThin;")
        .replace("#include <shadowmap_vertex>", scatterVertex);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vThin; uniform vec3 uBled; uniform vec2 uThin;")
        .replace("#include <lights_physical_pars_fragment>", scatterLight(THREE.ShaderChunk.lights_physical_pars_fragment))
        .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
          float deep = smoothstep(.004, .03, max(diffuseColor.r, diffuseColor.g)); // the inside of a mouth reflects no sky
          material.specularColor *= deep; material.specularF90 *= deep; material.sheenColor *= deep;`)
        .replace("diffuseColor.rgb * .6 : uSecond", "diffuseColor.rgb * vec3(.86, .6, .54) : uSecond"); // blotches are blood, not dirt
    };
  }
  m.customProgramCacheKey = () => (s.scatter ? "skin-v1" : "surface-v1");
  return m;
};

// Starting points. Override anything: MAT.wool("#7a2f22", { settle: { color: "#eef3ff", amount: 0.5 } })
type O = Partial<SurfaceSpec>;
export const MAT = {
  skin: (color: string, o: O = {}) => surface({ color, rough: 0.5, sheen: 0.3, bump: 0.0004, size: 0.011, mottle: 0.3, scatter: true, ...o }),
  clay: (color: string, o: O = {}) => surface({ color, rough: 0.7, sheen: 0.1, bump: 0.003, size: 0.035, mottle: 0.18, ...o }),
  wool: (color: string, o: O = {}) => surface({ color, rough: 0.95, sheen: 0.8, bump: 0.0016, size: 0.009, mottle: 0.35, ...o }),
  felt: (color: string, o: O = {}) => surface({ color, rough: 1, sheen: 0.6, bump: 0.0012, size: 0.006, mottle: 0.25, ...o }),
  wood: (color: string, o: O = {}) => surface({ color, rough: 0.72, bump: 0.003, size: [0.02, 0.3, 0.02], mottle: 0.6, ...o }),
  paint: (color: string, o: O = {}) => surface({ color, rough: 0.38, coat: 0.35, bump: 0.0006, size: 0.08, mottle: 0.15, ...o }),
  metal: (color: string, o: O = {}) => surface({ color, rough: 0.35, metal: 1, bump: 0.0004, size: 0.03, mottle: 0.35, ...o }),
  rust: (color: string, o: O = {}) => surface({ color, second: "#5b2a14", rough: 0.8, metal: 0.4, bump: 0.002, size: 0.05, mottle: 0.7, ...o }),
  stone: (color: string, o: O = {}) => surface({ color, rough: 0.9, bump: 0.012, size: 0.12, mottle: 0.5, ...o }),
  plaster: (color: string, o: O = {}) => surface({ color, rough: 0.92, bump: 0.004, size: 0.25, mottle: 0.2, ...o }),
  paper: (color: string, o: O = {}) => surface({ color, rough: 0.9, bump: 0.0008, size: 0.01, mottle: 0.12, ...o }),
  snow: (color = "#e9eef6", o: O = {}) => surface({ color, second: "#b9c8e0", rough: 0.85, sheen: 0.25, bump: 0.012, size: 0.09, mottle: 0.25, ...o }),
  glass: (color = "#0a0f12", o: O = {}) => surface({ color, rough: 0.06, metal: 0.2, coat: 1, mottle: 0, ...o }),
  light: (color: string, power = 8) => surface({ color: "#000000", glow: color, glowPower: power, mottle: 0 }),
};
