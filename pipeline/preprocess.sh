#!/usr/bin/env bash
# Stage 2 — FFmpeg preprocessing for every clip of one product.
#
# Commands are copied verbatim from the session command log (identical across all products):
#   ASR audio   : ffmpeg -vn -ac 1 -ar 16000                                     -> $WORK_DIR/<product>/asr/<clip>.wav
#   clean voice : highpass 85 / lowpass 14k / afftdn / acompressor / loudnorm -15  -> public/voice/<clip>.wav
#   ambient     : highpass 50, 48 kHz stereo                                     -> public/amb/<clip>.wav
#   proxy       : H.264 CRF 18, 30 fps, no audio, 1080x1920 (or 1920x1080)       -> public/footage/<clip>.mp4
# ffmpeg auto-rotates on input, so phone clips tagged rotation=-90 come out upright.
#
# Usage:  pipeline/preprocess.sh <product-id> [--landscape <clip-id> ...] [--no-amb] [--force]
#   --landscape  clips recorded in landscape (e.g. a dashcam): proxy is 1920x1080 instead of 1080x1920.
#                The original run chose this by hand after ffprobe; it is not auto-detected here.
#   --no-amb     skip the ambient track (only one product so far used it).
#   --force      overwrite outputs that already exist (default: skip existing files).
# Env:    WORK_DIR (default <repo>/.work)
set -euo pipefail

usage() { echo "usage: $0 <product-id> [--landscape <clip-id> ...] [--no-amb] [--force]" >&2; exit 2; }
[[ $# -ge 1 ]] || usage
PRODUCT="$1"; shift
LANDSCAPE=()
AMB=1
FORCE=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --landscape) shift; [[ $# -gt 0 ]] || usage; LANDSCAPE+=("$1") ;;
    --no-amb) AMB=0 ;;
    --force) FORCE=1 ;;
    *) usage ;;
  esac
  shift
done

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK_DIR="${WORK_DIR:-$ROOT/.work}"
RAW="$WORK_DIR/$PRODUCT/raw"
ASR="$WORK_DIR/$PRODUCT/asr"
[[ -d "$RAW" ]] || { echo "no raw folder: $RAW (run pipeline/ingest.sh first)" >&2; exit 1; }
mkdir -p "$ASR" "$ROOT/public/voice" "$ROOT/public/footage" "$ROOT/public/amb"

VOICE_CHAIN="highpass=f=85,lowpass=f=14000,afftdn=nf=-30:nr=10,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=3,loudnorm=I=-15:TP=-1.5:LRA=7"

is_landscape() { local c; for c in "${LANDSCAPE[@]:-}"; do [[ "$c" == "$1" ]] && return 0; done; return 1; }
run() { # run <output> <ffmpeg args...>
  local out="$1"; shift
  if [[ -e "$out" && "$FORCE" -eq 0 ]]; then echo "  skip (exists) $out"; return; fi
  ffmpeg -nostdin -v error -y "$@" "$out"
  echo "  wrote $out"
}

count=0
while IFS= read -r -d '' f; do
  b="$(basename "${f%.*}")"
  echo "$b"
  run "$ASR/$b.wav" -i "$f" -vn -ac 1 -ar 16000
  run "$ROOT/public/voice/$b.wav" -i "$f" -vn -af "$VOICE_CHAIN" -ar 48000 -ac 2
  if [[ "$AMB" -eq 1 ]]; then
    run "$ROOT/public/amb/$b.wav" -i "$f" -vn -af "highpass=f=50" -ar 48000 -ac 2
  fi
  if is_landscape "$b"; then scale="1920:1080"; else scale="1080:1920"; fi
  run "$ROOT/public/footage/$b.mp4" -i "$f" -vf "scale=$scale:flags=lanczos,fps=30" \
    -c:v libx264 -preset veryfast -crf 18 -g 15 -pix_fmt yuv420p -an
  count=$((count + 1))
done < <(find "$RAW" -type f \( -iname '*.mp4' -o -iname '*.mov' \) -print0 | sort -z)

[[ "$count" -gt 0 ]] || { echo "no video files under $RAW" >&2; exit 1; }
echo "preprocessed $count clip(s). ASR audio: $ASR"
