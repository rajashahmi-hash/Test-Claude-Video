#!/usr/bin/env bash
# Stage 6 — final render + audio limiter + loudness report.
#
# Recovered from the session command log (identical across all 12 final renders):
#   npx remotion render <Comp> out/<Comp>_raw.mp4 --crf=16 --log=error
#   ffmpeg -i out/<Comp>_raw.mp4 -c:v copy \
#     -af "alimiter=limit=0.89:level=disabled:attack=3:release=60" \
#     -c:a aac -b:a 256k -ar 48000 -movflags +faststart out/<Name>_FINAL.mp4
#   ffmpeg -i out/<Name>_FINAL.mp4 -af ebur128=peak=true -f null -   (read I: and Peak:)
# One product (Viva) additionally used loudnorm=I=-14.5:TP=-1.5:LRA=9 before the limiter: --loudnorm.
#
# Usage:  pipeline/render_final.sh <CompositionId> <OutputName> [--loudnorm] [--max-seconds N] [--skip-render] [--dry-run]
#   --skip-render  reuse an existing out/<Comp>_raw.mp4 (only re-run limiter + report)
#   --max-seconds  fail if the final is longer (Shopee Video: use 59)
#   --dry-run      print the commands without running them
set -euo pipefail

usage() { echo "usage: $0 <CompositionId> <OutputName> [--loudnorm] [--max-seconds N] [--skip-render] [--dry-run]" >&2; exit 2; }
[[ $# -ge 2 ]] || usage
COMP="$1"; NAME="$2"; shift 2
LOUDNORM=0; MAX=""; SKIP=0; DRY=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --loudnorm) LOUDNORM=1 ;;
    --max-seconds) shift; [[ $# -gt 0 ]] || usage; MAX="$1" ;;
    --skip-render) SKIP=1 ;;
    --dry-run) DRY=1 ;;
    *) usage ;;
  esac
  shift
done

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
RAW="out/${COMP}_raw.mp4"
FINAL="out/${NAME}_FINAL.mp4"
AF="alimiter=limit=0.89:level=disabled:attack=3:release=60"
[[ "$LOUDNORM" -eq 1 ]] && AF="loudnorm=I=-14.5:TP=-1.5:LRA=9,$AF"

do_run() { if [[ "$DRY" -eq 1 ]]; then printf '+'; printf ' %q' "$@"; echo; else "$@"; fi; }

mkdir -p out
if [[ "$SKIP" -eq 0 ]]; then
  do_run npx remotion render "$COMP" "$RAW" --crf=16 --log=error
elif [[ "$DRY" -eq 0 && ! -f "$RAW" ]]; then
  echo "--skip-render given but $RAW does not exist" >&2; exit 1
fi
do_run ffmpeg -v error -y -i "$RAW" -c:v copy -af "$AF" -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$FINAL"
[[ "$DRY" -eq 1 ]] && exit 0

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$FINAL")
stats=$(ffmpeg -i "$FINAL" -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):' | tr -s ' ' | tr '\n' ' ')
printf '%s  %.2fs  %s bytes  %s\n' "$FINAL" "$dur" "$(stat -c %s "$FINAL")" "$stats"
if [[ -n "$MAX" ]] && awk -v d="$dur" -v m="$MAX" 'BEGIN{exit !(d>m)}'; then
  echo "FAIL: ${dur}s is longer than --max-seconds $MAX" >&2; exit 1
fi
