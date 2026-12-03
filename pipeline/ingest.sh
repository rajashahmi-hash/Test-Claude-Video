#!/usr/bin/env bash
# Stage 1 — download one product's raw clips from a shared Google Drive folder.
#
# Recovered from the session command log: every product was fetched with
#   gdown --folder "<folder-url>"            (gdown 6 warns --folder is deprecated;
#   gdown "<folder-url>"                      later runs used the plain form)
# run inside a fresh, empty directory per product.
#
# Usage:  pipeline/ingest.sh <product-id> <drive-folder-url>
# Env:    WORK_DIR  (default: <repo>/.work)  — raw downloads go to $WORK_DIR/<product-id>/raw
#
# The Drive URL is passed on the command line only; it is never written into the repo.
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "usage: $0 <product-id> <drive-folder-url>" >&2
  exit 2
fi
PRODUCT="$1"
URL="$2"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK_DIR="${WORK_DIR:-$ROOT/.work}"
RAW="$WORK_DIR/$PRODUCT/raw"

command -v gdown >/dev/null || { echo "gdown not found (pip install -r pipeline/requirements.txt)" >&2; exit 1; }

if [[ -d "$RAW" ]] && [[ -n "$(ls -A "$RAW" 2>/dev/null)" ]]; then
  echo "refusing to download: $RAW is not empty" >&2
  exit 1
fi
mkdir -p "$RAW"

# gdown recreates the Drive folder name as a sub-directory of the cwd.
( cd "$RAW" && gdown "$URL" )

# A Drive folder that is still uploading downloads as an empty folder (seen once in practice).
n=$(find "$RAW" -type f \( -iname '*.mp4' -o -iname '*.mov' \) | wc -l)
if [[ "$n" -eq 0 ]]; then
  echo "no video files downloaded — is the Drive upload finished and shared 'Anyone with the link'?" >&2
  exit 1
fi

echo "downloaded $n video file(s) to $RAW"
find "$RAW" -type f | sort | while read -r f; do
  printf '%s  ' "$(basename "$f")"
  ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate \
    -of csv=p=0 "$f" 2>/dev/null | tr '\n' ' '
  printf ' rotation=%s\n' "$(ffprobe -v error -select_streams v -show_entries stream_side_data=rotation -of csv=p=0 "$f" 2>/dev/null)"
done
