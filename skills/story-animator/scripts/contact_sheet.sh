#!/bin/bash
# Look at frames of the film without rendering it: one bundle, one browser, one sheet.
# Run inside the film project:
#   bash contact_sheet.sh [out/sheet.jpg] [--comp Ad-A] [--pairs] [--cols 4] <frame | 2.5s | time word> ...
#   bash contact_sheet.sh start miss rain see pat+0.3 end        -> out/sheet.jpg
#   bash contact_sheet.sh out/hook.jpg --comp Ad-B 0 12 hookB.e  (the old form, a file first, still works)
# Time words: start, end, a voiced line (<line>, <line>.e), a beat from beats.json, each with +s / -s.
# --pairs adds the frame 0.2 s before and after each time (to judge a cut or a move).
# It is a thin wrapper over cinematic-film/scripts/stills.mjs, which has more options (--full, --scale).
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
STILLS="$HERE/../../cinematic-film/scripts/stills.mjs"
ARGS=()
case "$1" in *.jpg|*.jpeg|*.png) ARGS+=(--out "$1"); shift ;; esac
if [ -f "$STILLS" ]; then exec node "$STILLS" "${ARGS[@]}" "$@"; fi

# stills.mjs is not installed next to this skill: the slow way, plain frame numbers only
OUT="out/sheet.jpg"; COMP=""; FRAMES=()
[ "${#ARGS[@]}" -gt 0 ] && OUT="${ARGS[1]}"
while [ $# -gt 0 ]; do
  case "$1" in
    --comp) COMP="$2"; shift 2 ;;
    --out) OUT="$2"; shift 2 ;;
    --*) shift ;;
    *) FRAMES+=("$1"); shift ;;
  esac
done
[ -n "$COMP" ] || COMP="$(npx remotion compositions src/index.ts -q 2>/dev/null | tr ' ' '\n' | grep -m1 .)"
TMP="$(mktemp -d)"; i=0
for fr in "${FRAMES[@]}"; do
  case "$fr" in *[!0-9]*) echo "Install the cinematic-film skill next to story-animator to use time words like \"$fr\"."; exit 1 ;; esac
  npx remotion still src/index.ts "$COMP" "$TMP/raw_$i.png" --frame="$fr" --log=error
  ffmpeg -v error -y -i "$TMP/raw_$i.png" -vf "scale=480:-2" "$TMP/$(printf 'seq_%03d' $i).png"
  i=$((i+1))
done
COLS=$(( i < 4 ? i : 4 )); ROWS=$(( (i + COLS - 1) / COLS ))
mkdir -p "$(dirname "$OUT")"
ffmpeg -v error -y -framerate 1 -i "$TMP/seq_%03d.png" -vf "tile=${COLS}x${ROWS}:padding=6:color=white" -frames:v 1 "$OUT"
echo "-> $OUT ($COMP, $i frames: ${FRAMES[*]})"
