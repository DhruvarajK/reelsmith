#!/usr/bin/env python3
"""Give any finished MP4 a film finish: grade, highlight glow, vignette, real-sized moving grain.

Usage:  python3 finish.py in.mp4 [--look natural] [--out in_finished.mp4] [--amount 1] [--grain 0.5]
                          [--glow 0.3] [--vignette 0.3] [--shape scope|flat|16:9|4:5|1:1|9:16] [--lut my.cube]
                          [--still 4.2]      one before|after frame at 4.2 s instead of the whole film
Looks:  natural  winter  amber  silver  sixteen  mono

Do NOT run it on a film from the cinematic-film skill: that one is already finished in the camera, and a
second layer of grain and contrast is how a picture starts to look processed.
--shape crops (never squashes, never adds bars). Sound is copied untouched. Only needs ffmpeg.
"""
import argparse, json, os, subprocess, sys

# curve = the tone curve (toe, middle, shoulder); bal = colour balance: shadows r g b, highlights r g b
LOOKS = {
    "natural": dict(curve="0/0.012 0.25/0.235 0.5/0.505 0.75/0.765 1/0.975", sat=0.94, bal=(0, 0, 0.02, 0.01, 0, -0.02), grain=0.35, glow=0.2, vig=0.25),
    "winter": dict(curve="0/0.014 0.25/0.215 0.5/0.49 0.75/0.765 1/0.97", sat=0.86, bal=(-0.03, 0, 0.05, 0.03, 0.005, -0.03), grain=0.5, glow=0.3, vig=0.35),
    "amber": dict(curve="0/0.022 0.25/0.25 0.5/0.52 0.75/0.775 1/0.97", sat=0.92, bal=(0.02, 0, -0.02, 0.05, 0.01, -0.06), grain=0.5, glow=0.35, vig=0.3),
    "silver": dict(curve="0/0 0.25/0.18 0.5/0.49 0.75/0.81 1/0.985", sat=0.45, bal=(0, 0, 0.015, 0, 0, -0.01), grain=0.7, glow=0.2, vig=0.4),
    "sixteen": dict(curve="0/0.045 0.25/0.27 0.5/0.52 0.75/0.755 1/0.94", sat=0.86, bal=(0.025, 0.01, -0.01, 0.04, 0.01, -0.05), grain=1.0, glow=0.4, vig=0.5),
    "mono": dict(curve="0/0.01 0.25/0.21 0.5/0.5 0.75/0.79 1/0.975", sat=0.0, bal=(0, 0, 0, 0, 0, 0), grain=0.65, glow=0.25, vig=0.35),
}
SHAPES = {"scope": 2.388, "flat": 1.85, "16:9": 16 / 9, "4:5": 0.8, "1:1": 1.0, "9:16": 9 / 16}

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("video")
ap.add_argument("--look", default="natural", choices=LOOKS)
ap.add_argument("--out")
ap.add_argument("--amount", type=float, default=1.0)
for k in ("grain", "glow", "vignette"):
    ap.add_argument(f"--{k}", type=float)
ap.add_argument("--shape", choices=SHAPES)
ap.add_argument("--lut")
ap.add_argument("--still", type=float)
a = ap.parse_args()
L = LOOKS[a.look]
grain, glow, vig = (L["grain"] if a.grain is None else a.grain), (L["glow"] if a.glow is None else a.glow), (L["vig"] if a.vignette is None else a.vignette)

p = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate", "-of", "json", a.video], capture_output=True, text=True)
try:
    v = json.loads(p.stdout)["streams"][0]
except (ValueError, KeyError, IndexError):
    sys.exit(f"Can't read a video stream in {a.video}\n{p.stderr}")
W, H = v["width"], v["height"]
crop = "null"
if a.shape:
    r = SHAPES[a.shape]
    w, h = (int(H * r), H) if W / H > r else (W, int(W / r))
    W, H = w - w % 2, h - h % 2
    crop = f"crop={W}:{H}"
k = min(W, H * 1.4) / 1080
gw, gh = int(W / 1.35 / max(k, 0.5)) // 2 * 2, int(H / 1.35 / max(k, 0.5)) // 2 * 2
b = [x * a.amount for x in L["bal"]]
sat = 1 + (L["sat"] - 1) * a.amount
pts = [tuple(map(float, q.split("/"))) for q in L["curve"].split()]
curve = " ".join(f"{x}/{x + (y - x) * a.amount:.4f}" for x, y in pts)
look = f"curves=master='{curve}',colorbalance=rs={b[0]}:gs={b[1]}:bs={b[2]}:rh={b[3]}:gh={b[4]}:bh={b[5]},hue=s={sat}"
if a.lut:
    look = f"lut3d=file='{a.lut}'," + look
g = (f"[0:v]{crop},format=gbrp,split[m][h];"
     f"[h]curves=master='0/0 0.72/0 1/1',gblur=sigma={14 * k:.1f},colorchannelmixer=rr=1:gg=0.5:bb=0.3[gl];"  # glow leans red, as film base does
     f"[m][gl]blend=all_mode=screen:all_opacity={glow},{look}" + (f",vignette=angle={0.2 + vig * 0.55:.3f}" if vig > 0 else "") + "[c]")
if grain > 0:
    g += (f";color=c=0x808080:s={gw}x{gh}:r={v['r_frame_rate']},format=gbrp,noise=alls={int(20 + 46 * grain)}:allf=t+u,gblur=sigma=0.55,hue=s=0.35,scale={W}:{H}:flags=bicubic,format=gbrp[n];"
          f"[c][n]blend=all_mode=softlight:all_opacity={min(1, 0.35 + 0.5 * grain):.2f}:shortest=1[o]")
else:
    g += ";[c]null[o]"
base = os.path.splitext(a.video)[0]
if a.still is not None:
    out = a.out or f"{base}_{a.look}_{a.still}s.png"
    g += f";[0:v]{crop},format=gbrp[orig];[orig][o]hstack[s]"
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", str(a.still), "-i", a.video, "-filter_complex", g, "-map", "[s]", "-frames:v", "1", out]
else:
    out = a.out or f"{base}_finished.mp4"
    if os.path.abspath(out) == os.path.abspath(a.video):
        sys.exit("Refusing to overwrite the original. Choose another --out.")
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", a.video, "-filter_complex", g, "-map", "[o]", "-map", "0:a?", "-c:a", "copy", "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]
r = subprocess.run(cmd, capture_output=True, text=True)
if r.returncode:
    sys.exit(r.stderr)
print(f"{a.look} · grain {grain} · glow {glow} · vignette {vig} · {W}x{H} -> {out}")
