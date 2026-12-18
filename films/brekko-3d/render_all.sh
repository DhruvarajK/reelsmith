#!/bin/bash
# Renders each hook once, the shared body once (from variant A), and joins them:
#   out/hook_<V>.mp4, out/hooks_reel.mp4 (each hook + 1.2 s of the body), out/ad_<V>.mp4
# The body after the first shared line is identical in every variant, so it is rendered only once.
# HOOKS_ONLY=1 stops after the reel.
set -e
mkdir -p out/parts
node -e '
const T = require("./src/timeline.json"), B = require("./beats.json");
const off = Math.round((B.voice_start_s ?? 0.1) * 30), tail = Math.round((B.tail_s ?? 1.5) * 30);
for (const v of Object.keys(T)) {
  const mon = T[v].find((r) => r.k === "mon"), last = T[v][T[v].length - 1];
  const cut = off + Math.round(mon.s * 30) + Math.round(-0.15 * 30);   // the "mon" beat: where the body starts
  console.log(v, cut, off + Math.round(last.e * 30) + tail);
}' > out/parts/cuts
read va ca ea < <(head -1 out/parts/cuts)
R="npx remotion render src/index.ts"
while read v c e; do
  echo "hook $v: frames 0-$((c-1))"
  [ -f "out/parts/hook_$v.mp4" ] && [ -z "$FRESH" ] || $R "Ad-$v" "out/parts/hook_$v.mp4" --frames=0-$((c-1)) --muted --codec h264 --crf 14 --log=error < /dev/null
done < out/parts/cuts
echo "body: frames $ca-$((ca+35)) (for the reel)"
[ -n "$HOOKS_ONLY" ] && $R Ad-A out/parts/body_head.mp4 --frames=$ca-$((ca+35)) --muted --codec h264 --crf 14 --log=error < /dev/null
[ -z "$HOOKS_ONLY" ] && { echo "body: frames $ca-$((ea-1))"; [ -f out/parts/body.mp4 ] && [ -z "$FRESH" ] || $R Ad-A out/parts/body.mp4 --frames=$ca-$((ea-1)) --muted --codec h264 --crf 14 --log=error; ffmpeg -nostdin -v error -y -i out/parts/body.mp4 -frames:v 36 -c:v libx264 -crf 14 out/parts/body_head.mp4; }
: > out/parts/reel.txt
while read v c e; do
  ffmpeg -nostdin -v error -y -i out/parts/hook_$v.mp4 -i out/parts/body_head.mp4 -i public/audio/mix_$v.wav -filter_complex "[0:v][1:v]concat=n=2:v=1[v]" -map "[v]" -map 2:a -shortest -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k out/hook_$v.mp4
  echo "file '$PWD/out/hook_$v.mp4'" >> out/parts/reel.txt
  if [ -z "$HOOKS_ONLY" ]; then
    ffmpeg -nostdin -v error -y -f concat -safe 0 -i <(printf "file '%s'\nfile '%s'\n" "$PWD/out/parts/hook_$v.mp4" "$PWD/out/parts/body.mp4") -i public/audio/mix_$v.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/ad_$v.mp4
    echo "-> out/ad_$v.mp4"
  fi
done < out/parts/cuts
ffmpeg -nostdin -v error -y -f concat -safe 0 -i out/parts/reel.txt -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k out/hooks_reel.mp4
echo "-> out/hooks_reel.mp4"
