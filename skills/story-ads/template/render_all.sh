#!/bin/bash
# Render every hook variant from ONE bundle (run inside the ad project).
#   ./render_all.sh            full size: out/ad_A.mp4, out/ad_B.mp4 ... and a cover frame for each
#   ./render_all.sh --draft    a third of the size in a fraction of the time: out/draft_A.mp4 ...
#                              FOR REVIEW ONLY (timing, acting, cuts). Never deliver a draft.
#                              (the scale is an exact third, so every shape gives whole, even pixels)
#   ./render_all.sh B          only variant B (works with --draft too)
set -e
DRAFT=""; ONLY=""
for a in "$@"; do case "$a" in --draft) DRAFT=1 ;; *) ONLY="$ONLY $a" ;; esac; done
mkdir -p out
echo "bundling once"
npx remotion bundle src/index.ts --out-dir out/bundle --log=error
touch out/bundle/.built # contact_sheet.sh reuses this bundle until a source file changes
[ -n "$ONLY" ] || ONLY="$(node -e 'console.log(Object.keys(require("./src/timeline.json")).join(" "))')"
for v in $ONLY; do
  if [ -n "$DRAFT" ]; then
    echo "draft of variant $v"
    npx remotion render out/bundle "Ad-$v" "out/draft_$v.mp4" --scale=0.3333333333333333 --crf 30 --jpeg-quality 70 --log=error
  else
    echo "rendering variant $v"
    npx remotion render out/bundle "Ad-$v" "out/ad_$v.mp4" --codec h264 --pixel-format yuv420p --crf 18 --log=error
    npx remotion still out/bundle "Ad-$v" "out/ad_${v}_cover.png" --frame=0 --log=error
  fi
done
ls -la out/*_*.mp4
