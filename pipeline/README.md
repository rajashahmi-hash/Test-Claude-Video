# Pipeline — from Google Drive footage to a Shopee-ready video

These scripts preserve the steps that were previously run by hand outside the repository.
Every command was recovered from the session that produced the existing videos (see
`PIPELINE_AUDIT.md`, sections B and C). They are packaged, not redesigned: the FFmpeg filters,
Whisper settings and limiter values are unchanged.

```
ingest.sh ─► preprocess.sh ─► transcribe.py ─► clean_transcript.py
   │              │                 │                   │
 raw clips   voice / proxy /    transcript.json     data/transcript_<id>.json
 (.work/)    amb / ASR wav                               │
                                                        ▼
            scripts/plans/<id>.py  (written by hand) ─► scripts/build_edl2.py ─► src/<id>/edl.json
            src/<id>/<X>Reel.tsx   (written by hand) ─► src/Root.tsx
                                                        ▼
                                              render_final.sh ─► out/<Name>_FINAL.mp4
```

The two middle boxes (cut plan and composition) are still manual. Automating them is Step 2+.

## Setup

| Need | Version used | Notes |
|---|---|---|
| ffmpeg / ffprobe | 6.1.1 | system package |
| Node.js | 22 | `npm ci` in the repo root (Remotion 4.0.547) |
| Python | 3.13 | `pip install -r pipeline/requirements.txt` |
| Whisper model | `large-v3-turbo` (≈1.6 GB) | downloaded from Hugging Face on first run; `large-v3` only for re-checks |

## Paths

| Variable | Default | Holds |
|---|---|---|
| `WORK_DIR` | `<repo>/.work` (git-ignored) | `<product>/raw/` downloads, `<product>/asr/` 16 kHz WAVs |
| — | `public/footage/` (git-ignored) | upright H.264 proxies |
| — | `public/voice/` (git-ignored) | cleaned voice WAVs |
| — | `public/amb/` | ambient WAVs |
| — | `out/` (git-ignored) | renders |

No script contains a machine-specific path. Run every command from the repository root.
Raw footage, voice tracks, proxies and model caches must never be committed.

## Stages

### 1. Download — `ingest.sh`
```bash
pipeline/ingest.sh <product-id> "<google-drive-folder-url>"
```
- Downloads into `$WORK_DIR/<product-id>/raw/` and prints duration, resolution, fps and rotation of each clip.
- Refuses to run into a non-empty folder.
- Fails if no videos arrived. This happens when the Drive upload is unfinished or the folder isn't shared.
- Keep Drive URLs out of git. Pass them on the command line only.

### 2. Preprocess — `preprocess.sh`
```bash
pipeline/preprocess.sh <product-id>                         # phone footage (portrait)
pipeline/preprocess.sh <product-id> --landscape <clip-id>   # e.g. dashcam clips, repeatable
pipeline/preprocess.sh <product-id> --no-amb                # skip ambient tracks
```
| Output | Filter |
|---|---|
| `$WORK_DIR/<id>/asr/<clip>.wav` | 16 kHz mono (for Whisper) |
| `public/voice/<clip>.wav` | `highpass=f=85, lowpass=f=14000, afftdn=nf=-30:nr=10, acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=3, loudnorm=I=-15:TP=-1.5:LRA=7`, 48 kHz stereo |
| `public/amb/<clip>.wav` | `highpass=f=50`, 48 kHz stereo |
| `public/footage/<clip>.mp4` | `scale=1080:1920` (or `1920:1080` with `--landscape`), 30 fps, libx264 veryfast CRF 18, GOP 15, yuv420p, no audio |

- Existing outputs are skipped unless you pass `--force`.
- Phone clips tagged `rotation=-90` are made upright by ffmpeg's default autorotate.

### 3. Transcribe — `transcribe.py`, then `clean_transcript.py`
```bash
python3 pipeline/transcribe.py <product-id> --out .work/<product-id>/transcript.raw.json \
    --prompt "Okay guys, review <product>. <brand>, <feature words>"
python3 pipeline/clean_transcript.py .work/<product-id>/transcript.raw.json data/transcript_<product-id>.json
```
- **Model and settings:** `large-v3-turbo`, CPU int8, 4 threads, `language="ms"`, word timestamps, beam 5, VAD on with `min_silence_duration_ms=600`.
- **`--no-vad`:** if VAD drops real speech, try `--no-vad` (this was needed for footage with very quiet speech). Compare both outputs and keep the better one.
- **Hallucinations:** `clean_transcript.py` drops segments containing "Terima kasih", which Whisper invents on silence. It prints every dropped segment; check them, because a real spoken outro is dropped too.
- **Misheard words** (e.g. "berbalu" → "berbaloi") are fixed in the plan's `cap` text, not in the transcript.

### 4. Cut plan → EDL (unchanged, already in repo)
```bash
python3 scripts/build_edl2.py <plan> data/transcript_<product-id>.json src/<product-id>/edl.json
```
`scripts/plans/<plan>.py` is written by hand: hook, segment timestamps, corrected caption text, `raw` / `amb` / `video` options.

### 5. Composition (manual, already in repo)
1. Create `src/<product-id>/<X>Reel.tsx` on top of `src/engine/`.
2. Add a `COVERS` entry in `src/covers/Covers.tsx`.
3. Register the composition in `src/Root.tsx`.
4. Preview with `npx remotion render <Comp> out/<id>_preview.mp4 --crf=24`.

### 6. Final — `render_final.sh`
```bash
pipeline/render_final.sh <CompositionId> <OutputName> --max-seconds 59   # Shopee Video
pipeline/render_final.sh <CompositionId> <OutputName> --dry-run           # show commands only
pipeline/render_final.sh <CompositionId> <OutputName> --skip-render       # re-limit an existing raw render
```
1. Renders `out/<Comp>_raw.mp4` at CRF 16.
2. Applies `alimiter=limit=0.89:level=disabled:attack=3:release=60` with AAC 256k 48 kHz, faststart → `out/<Name>_FINAL.mp4`.
3. Prints duration, integrated loudness and true peak.

Options:
- `--loudnorm` adds `loudnorm=I=-14.5:TP=-1.5:LRA=9` before the limiter. It was used for one product whose mix came out quiet.
- Targets from past finals: about −14 to −15 LUFS, peak ≤ −1 dBFS.

## Not yet verified or automated
- **Full Drive → final run in one go.** These scripts were validated stage by stage (see the Step 1 commit message), not end to end.
- **Landscape detection.** `--landscape` must be chosen by looking at the ingest output; it isn't detected automatically.
- **Manual stages.** Cut plans, compositions, cover frames and Shopee captions are still written by hand.
