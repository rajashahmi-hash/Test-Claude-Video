# Pipeline Audit — Shopee affiliate product-video workflow

_Audit date: 2026-12-03 · branch `claude/remotion-video-editing-zczs05` · commit `4f0128b`_
_Scope: recovery and documentation only. No source file was modified, nothing was installed, deleted or rendered._

**Evidence labels used below**

| Label | Meaning |
|---|---|
| **[REPO]** | Verified in a tracked file in this repository |
| **[DISK]** | Verified on this cloud machine, outside the repository (lost when the session container is recycled) |
| **[LOG]** | Verified in the local session command log `~/.claude/projects/-home-user-Test-Claude-Video/<session>.jsonl` (214 logged Bash commands; local only, not in the repo) |
| **[ASSUMPTION]** | Inferred, not verified |

Pipeline as it actually ran:

```
Google Drive ─► gdown ─► raw .mp4  (/tmp/claude-0/dl*/…)
  ├─► 16 kHz mono WAV ─► faster-whisper ─► transcript.json ─► (manual clean-up) ─► data/transcript_*.json
  ├─► voice chain ─► public/voice/<clip>.wav
  ├─► proxy       ─► public/footage/<clip>.mp4
  └─► ambient     ─► public/amb/<clip>.wav
scripts/plans/<product>.py  (hand-written)  ─► scripts/build_edl2.py ─► src/<product>/edl.json
src/<product>/<X>Reel.tsx   (hand-written)  ─► src/Root.tsx (hand-registered)
npx remotion render ─► out/<id>_raw.mp4 ─► ffmpeg alimiter ─► out/<Name>_FINAL.mp4
```

---

## A. Existing components (inside the repository)

| Component | File(s) | Status |
|---|---|---|
| Remotion entry and registry | `src/index.ts`, `src/Root.tsx` | [REPO] 17 reels + 11 `Cover-*` stills, all 1080×1920 @ 30 fps |
| Shared editing engine | `src/engine/Reel.tsx` (`ReelBase`), `Captions.tsx`, `edl.ts`, `ui.tsx` | [REPO] used by 15 of 17 reels |
| Cover renderer | `src/covers/Covers.tsx` (`COVERS` record + `Cover` component) | [REPO] |
| Local fonts loader | `src/fonts.ts` + `public/fonts/Poppins-*.woff2` | [REPO] |
| EDL builder (current) | `scripts/build_edl2.py` | [REPO] reads `public/voice/<clip>.wav` (line 20) and `scripts/plans/<plan>.py` (line 109) |
| EDL builder (legacy, Viltrox only) | `scripts/build_edl.py` | [REPO] |
| Cut plans | `scripts/plans/*.py` (15 plans; `rk60`, `tnw60`, `ugreen60` derive from their parent plan) | [REPO] |
| SFX generator | `scripts/make_sfx.py` → `public/sfx/*.wav` | [REPO] 16 generated SFX |
| Face tracker | `scripts/face_track.py` | [REPO] **not referenced by any other file** |
| Transcripts | `data/transcript*.json` (8 files), `data/face_170218.json` | [REPO] |
| Generated EDLs | `src/*/edl*.json` | [REPO] |
| Audio and graphic assets | `public/music` (6), `public/sfx` (22), `public/covers` (13), `public/images` (3), `public/amb` (31, 158 MB) | [REPO] |
| npm scripts | `package.json`: `studio`, `preview`, `render` (Viltrox only), 16 `preview:*`, `render:ugreen`, `render:tnw` | [REPO] |
| Remotion config | `remotion.config.ts`: jpeg frames, overwrite, concurrency 4 | [REPO] |

---

## B. External components (outside the repository)

### B1. Google Drive download (gdown)
- **[DISK]** gdown 6.5.2 installed. A gdown cookie file exists at `~/.cache/gdown/cookies.txt` (contents not read).
- **[DISK]** Raw downloads are kept in `/tmp/claude-0/dl`, `dl2` … `dl9` (≈5.6 GB, one folder per product).
- **[LOG]** Commands used: `gdown --folder "<drive-folder-url>"`, and later plain `gdown "<drive-folder-url>"` (gdown 6 warned that `--folder` is deprecated). They were run inside an empty per-job directory.
- **[LOG]** One failure mode was seen: a Drive folder that was still uploading returned an empty folder, and a retry later succeeded.
- **Not in repo:** no download script, no record of which Drive folder belongs to which product.

### B2. FFmpeg preprocessing  — [DISK] ffmpeg 6.1.1
All commands below come from **[LOG]**. Only the voice-chain description appears in the repo (README.md line 14, prose only).

| Output | Exact command (per clip `$f`, basename `$b`) |
|---|---|
| ASR audio | `ffmpeg -v error -y -i "$f" -vn -ac 1 -ar 16000 <work>/audio/$b.wav` |
| Cleaned voice | `ffmpeg -v error -y -i "$f" -vn -af "highpass=f=85,lowpass=f=14000,afftdn=nf=-30:nr=10,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=3,loudnorm=I=-15:TP=-1.5:LRA=7" -ar 48000 -ac 2 public/voice/$b.wav` |
| Portrait proxy | `ffmpeg -v error -y -i "$f" -vf "scale=1080:1920:flags=lanczos,fps=30" -c:v libx264 -preset veryfast -crf 18 -g 15 -pix_fmt yuv420p -an public/footage/$b.mp4` |
| Landscape proxy (dashcam) | same as above but `scale=1920:1080` |
| Ambient | `ffmpeg -v error -y -i "$f" -vn -af "highpass=f=50" -ar 48000 -ac 2 public/amb/$b.wav` |
| Ambient (one-off boost, Viva) | `… -af "highpass=f=50,volume=7dB,alimiter=limit=0.6:level=disabled" …` |

Notes:
- Rotation metadata (`rotation=-90`) was handled automatically by ffmpeg's autorotate. Clips tagged 120/240 fps were already conformed and averaged about 30 fps, so they were processed like normal clips.
- **[DISK]** One intermediate script survives, `/tmp/claude-0/scripts/prep2.sh`. It contains the voice and proxy commands for one batch only, with hard-coded `/tmp` paths.

### B3. Transcription
- **[DISK]** Python 3.13.18 with faster-whisper 1.2.1, ctranslate2 4.9.1, av 19.0.2 and numpy 2.5.5.
- **[DISK]** Models are cached in `~/.cache/huggingface` (4.4 GB): `faster-whisper-large-v3-turbo` (main pass) and `faster-whisper-large-v3` (re-check pass).
- **[DISK]** Scripts: `/tmp/claude-0/scripts/transcribe.py` … `transcribe8.py` (plus `transcribe2.py`, `transcribe4b.py`). They are **copies of one template**. Only three things change: the glob directory, the output path, and the `initial_prompt` (product vocabulary). `vad_filter` was also switched on from `transcribe2` onwards.
- Settings that are constant across all of them **[DISK]**: `WhisperModel("large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=4)`, `language="ms"`, `word_timestamps=True`, `beam_size=5`. Audio is read with the standard `wave` module, because faster-whisper's own decoder failed with av 19 (`metadata_errors` TypeError, **[LOG]**).
- Output schema: `{clip: [{start, end, text, words:[{w, s, e, p}]}]}`. This matches what `build_edl2.py` reads at line 64.
- **[DISK]** Re-check scripts `snip.py`, `snip2.py` and `snip4.py` re-transcribe short, unclear windows with `large-v3`.

### B4. Transcript clean-up (manual, not a script)
- **[LOG]** Hallucinated phrases on silence ("Terima kasih kerana menonton!", "Terima kasih.") were removed with one-off inline Python before copying to `data/`.
- **[LOG]** For Viva, a VAD and a non-VAD transcript were merged by hand.
- **[LOG]** Mis-heard words (e.g. "berbalu" → "berbaloi", "megah" → "merah") were corrected **only in the caption text of the plans**, not in the transcript JSON.

### B5. Music and SFX provenance
- **[DISK]** Source music is in `/tmp/claude-0/musdl/`. The saved opengameart pages all state **CC0**.
- **[LOG]** Normalisation commands:
  - `bgm.mp3`: from `CVP701Jam_0.ogg`, **no loudnorm**.
  - `bgm_tnw`, `bgm_ugreen`, `bgm_rk`: `loudnorm=I=-21.5:TP=-2`.
  - `bgm_viva`, `bgm_ddpai`: `loudnorm=I=-16:TP=-1.5`.

  Measured now **[REPO]**: −21.5, −21.0, −20.7, −21.1, −15.8 and −15.8 LUFS. That's two loudness targets in use.
- **[DISK]** Kenney Interface Sounds (CC0, `License.txt` present) are in `/tmp/claude-0/sfxdl/`. Converted with `ffmpeg -i $K/$n.ogg -ar 48000 -ac 2 public/sfx/k_$n.wav` **[LOG]**. `swishes.zip` was downloaded but **never used** **[REPO]**.

### B6. EDL generation
- **[REPO]** `python3 scripts/build_edl2.py <plan> <transcript.json> <out.json>`, run from the repo root (it uses relative `public/voice/` paths). It depends on numpy.
- **[REPO]** Behaviour:
  - Speech is detected from the 20 ms RMS envelope, relative to the 98th percentile − 13 dB (lines 29–48).
  - Gaps shorter than `MAX_GAP` = 0.28 s are merged; longer gaps are cut.
  - Each speech run gets `PAD_IN` 0.06 s before and `PAD_OUT` 0.14 s after.
  - `raw=True` keeps the whole range; `amb=True` keeps the original sound on b-roll.
  - Captions are timed per word when the word count matches the transcript, otherwise spread proportionally by length (lines 89–98).

### B7. Remotion rendering
- **[REPO]** `npm run preview:<x>` → `remotion render <Comp> out/<x>_preview.mp4 --crf=24`.
- **[LOG]** Finals were rendered with `npx remotion render <Comp> out/<Comp>_raw.mp4 --crf=16 --log=error`. Only 3 of these exist as npm scripts (`render`, `render:ugreen`, `render:tnw`).
- **[LOG]** Covers: `npx remotion still Cover-<id> out/covers/Cover_<id>.jpg --image-format=jpeg --jpeg-quality=92`.
- **[LOG]** Layout QA: `npx remotion still <Comp> … --frame=<n> --scale=0.3`, with frame numbers computed from the EDL, then tiled with ffmpeg and checked by eye.

### B8. Final FFmpeg limiter
- **[LOG]** `ffmpeg -v error -y -i out/<id>_raw.mp4 -c:v copy -af "alimiter=limit=0.89:level=disabled:attack=3:release=60" -c:a aac -b:a 256k -ar 48000 -movflags +faststart out/<Name>_FINAL.mp4`
- **[LOG]** Viva only: `loudnorm=I=-14.5:TP=-1.5:LRA=9` placed before the limiter.
- **[LOG]** Verification: `ffmpeg -i <file> -af ebur128=peak=true -f null -`, reading `I:` and `Peak:`.
- **Not in repo** at all (no npm script, no README mention).

### B9. Other one-off external steps — [LOG]
- Poppins `.woff2` files fetched from the Google Fonts CSS API, because headless Chromium could not reach Google Fonts during render.
- Cover background frames grabbed with `ffmpeg -ss <t> -i public/footage/<clip>.mp4 -frames:v 1 public/covers/<name>.jpg`. The timestamps were chosen by eye.
- HEIC → JPG conversion with `pillow-heif` 1.9.0 **[DISK]** (`public/images/rk_photo.jpg`).
- Product cut-out `public/images/ugreen_car_charger.png`, made from a user-supplied screenshot with numpy + scipy (scipy 1.18.1 **[DISK]**).
- OpenCV: `opencv-python-headless` 4.14.0.94 **[DISK]**. Version 5.x lacks `CascadeClassifier`, which `scripts/face_track.py` needs **[LOG]**.
- `edge-tts` 7.3.1 is installed **[DISK]** but unusable here (WebSocket blocked), and it is not part of the pipeline.

---

## C. Missing or unrecoverable components

| Item | Status |
|---|---|
| Download, preprocess and transcribe scripts in the repo | **Missing from repo.** Recoverable: templates exist on [DISK] and exact commands in [LOG] (section B) |
| Python dependency list (`requirements.txt`) | **Completely undocumented.** Versions are recoverable from [DISK] (section B) |
| Mapping of Drive folder → product → clip IDs | **Undocumented.** Clip IDs are only implied by `scripts/plans/*.py` constants. Drive URLs exist only in the chat and in [LOG] |
| `public/footage/*.mp4` (55 files, 2.5 GB) and `public/voice/*.wav` (55, 344 MB) | Present on [DISK] only, git-ignored. **Unrecoverable after the container is recycled** unless re-downloaded from Drive and regenerated with the commands in B2 |
| Raw downloads `/tmp/claude-0/dl*` | [DISK] only; regenerable from Drive if the folders stay shared |
| Whisper model cache | [DISK] only; re-downloadable from Hugging Face (public models) |
| Transcript clean-up rules (hallucination list, merges) | **Undocumented.** Only the outcomes survive (`data/*.json` and plan caption text) |
| Cover timestamps and the reasoning behind graphic placement | **Undocumented.** Only the outcomes survive in code |
| Final limiter and loudness check | **Missing from repo.** Recoverable from [LOG] |
| Final `*_FINAL.mp4` files | [DISK] `out/` only (git-ignored); recoverable by re-rendering |
| Viltrox v1 preprocessing path (`/tmp/claude-0/work/proxy/`) | Superseded; the repo's README only describes it in prose |
| Session command log | [DISK] local file; not guaranteed to persist; contains Drive URLs, so **do not commit it** |

Nothing found in the repository references a secret, an API key or a token. The only credential-like file is the gdown cookie jar, which lives outside the repo and was not opened.

---

## D. Manual operations (per new product)

Measured from the existing product files **[REPO]**:

| Product file | LOC | SFX cues (`add(...)`) | `word()` look-ups | Local components |
|---|---|---|---|---|
| `src/bag/BagReel.tsx` | 147 | 19 | 22 | GearHook |
| `src/bag2/BagV2.tsx` | 205 | 19 | 28 | Pill, PillRow, Hook, Brand |
| `src/chair/ChairReel.tsx` | 163 | 17 | 8 | Hotspot, MoveChip |
| `src/charger/ChargerReel.tsx` | 137 | 19 | 12 | FourDevices |
| `src/ddpai/DdpaiReel.tsx` | 165 | 19 | 3 | RecDot, PanelTag, SectionHead, Split |
| `src/drill/DrillReel.tsx` | 152 | 21 | 25 | Modes |
| `src/powerbank/PowerbankReel.tsx` | 124 | 20 | 18 | — |
| `src/rk/RkReel.tsx` | 224 | 28 | 21 | PopChips, TriMode |
| `src/tnw/TnwReel.tsx` | 146 | 25 | 14 | — |
| `src/ugreen/UgreenReel.tsx` | 137 | 28 | 22 | — |
| `src/viva/VivaReel.tsx` | 150 | 15 | 2 | StepCard |
| `src/viltrox60/Viltrox60.tsx` | 131 | 31 | 11 | — |

Plans: 7–17 hand-written segments each (`scripts/plans/*.py`).

Steps done by hand for every product:
1. Download from Drive, then inspect durations, rotation and fps with ffprobe.
2. Run preprocessing (B2) and transcription. The vocabulary prompt was edited by hand each time.
3. Clean transcript hallucinations and pick VAD or non-VAD.
4. Look at contact sheets (ffmpeg `tile`) to understand shots, product position, face presence, and the free bands for text.
5. **Write the plan**: choose the hook, start/end timestamps, drop repeats, retype corrected caption text, and set `raw` / `amb` / `video` options.
6. Run `build_edl2.py`, then iterate on the plan until the target duration is reached (≤ 60 s for Shopee).
7. **Write the composition TSX**: graphics, their timing via `word(tag, prefix)`, SFX cue list, `captionY`, `musicByTag`, `flashTags`, `zooms`, `grade`, `endShot`.
8. Add a `COVERS` entry and grab a cover background frame.
9. Register in `src/Root.tsx` and add an npm `preview:*` script.
10. Render QA stills at computed frames and fix overlaps by eye.
11. Render the preview, measure loudness and peak, adjust levels.
12. Render the final, then apply the limiter, then measure.
13. Write the Shopee / TikTok captions.

Repeated code (copied into every product file):
- The `add()` cue helper.
- `COVER_FRAMES = 9` plus the `Sequence` cover wrapper (6 files).
- The per-tag `musicByTag` map built with `Object.fromEntries(edl.segs.map(...))`.
- The standard SFX choreography: whoosh before a section, pop on a chip, riser plus impact on a stamp, click on the CTA, whoosh plus pop on the end card.

---

## E. Automation opportunities

### E1. Config-driven product (replaces hand-written TSX for typical products)
Every product file is the same set of decisions expressed in code. They can be data:

```jsonc
// products/<id>/product.json   (proposal — does not exist yet)
{
  "id": "ulanzi-bc08",
  "drive": "<folder url>",            // kept out of git if preferred
  "clips": { "B1": "20261203_204131", "B2": "20261203_204154" },
  "transcribe": { "language": "ms", "prompt": "Ulanzi sling bag, kamera, lens, iPad" },
  "accent": "#4FC3FF",
  "music": "music/bgm_viva.mp3",
  "grade": "contrast(1.06) saturate(1.03) brightness(1.05)",
  "layout": { "textBand": [250, 480], "keepOut": [[0, 500, 1080, 1500]] },
  "maxSeconds": 59,
  "segments": [
    { "tag": "hook", "type": "talk", "clip": "B1", "a": 2.25, "b": 12.2,
      "caption": "Guys, kamera, lens, bateri…", "showCaption": false,
      "graphics": [ { "kind": "pillRow", "items": [ {"at": "kamera", "t": "KAMERA"} ] },
                    { "kind": "slam", "at": "muat", "text": "1 BEG JE?!", "y": 1150 } ] },
    { "tag": "pack", "type": "broll", "clip": "B2", "a": 3.0, "b": 19.6, "speed": 3.5 }
  ],
  "cover": { "frame": ["B1", 1.0], "chip": "ULANZI BC08", "lines": ["SEMUA NI", "MUAT 1 BEG?!"], "banner": "KAMERA • LENS • iPAD" },
  "cta": { "at": "cta:link", "text": "LINK DEKAT BAWAH" }
}
```

- **Timing by word anchors:** `"at": "kamera"` (or `"tag:word"`) resolves through the existing `edl.word()` (`src/engine/edl.ts:41`), the same mechanism every product file already uses.
- **Default SFX choreography:** cues come from the graphic kind (pill → pop, stamp → riser + impact, section start → whoosh, CTA → click). Optional `"sfx": [...]` overrides cover special cases such as the shutter, zipper or cha-ching.
- **Captions** keep using `Captions.tsx`. `textBand` replaces the per-tag `captionY` values.
- **One generic composition** (`src/templates/ProductReel.tsx`) maps `graphics[].kind` onto existing `ui.tsx` components plus the ones currently duplicated locally (Pill/PillRow, Hotspot, StepCard, Split …). `Root.tsx` registers every `products/*/product.json` automatically.
- **Bespoke products** (UgreenCar, Ddpai split screen) can still use a hand-written TSX. The template covers the common case and doesn't remove that option.

### E2. Scripts (wrap the recovered commands)
| Script | Wraps |
|---|---|
| `scripts/ingest.sh <product>` | B1 gdown → B2 ffmpeg (orientation-aware) → writes the clip list into `product.json` |
| `scripts/transcribe.py <product>` | the B3 template, parameterised (dir, prompt, VAD), plus the B4 hallucination filter |
| `scripts/plan_draft.py <product>` | **draft** segments from the transcript: sentence boundaries, flags repeated sentences and fillers ("okay", "jom kita tengok"). Output is a proposal for review, not a final cut |
| `scripts/build_edl2.py` | unchanged; extended to read segments from `product.json` |
| `scripts/qa_stills.sh <Comp>` | the B7 still grid at one frame per segment |
| `scripts/render_final.sh <Comp>` | B7 render → B8 limiter → ebur128 report → fail if over `maxSeconds` or peak above −1 dBFS |
| `scripts/make_cover.sh <product>` | B9 frame grab + `remotion still Cover-<id>` |

### E3. Safety checks that are currently done by eye
- Duration ≤ `maxSeconds` (Shopee < 60 s).
- Final true-peak ≤ −1 dBFS, integrated loudness about −14 LUFS.
- Overlay boxes inside `SAFE` (`src/engine/edl.ts:50`) and outside `layout.keepOut`.
- `face_track.py` used as an optional "faceless" check, warning when a face is detected.

---

## F. Recommended implementation sequence

Each step is additive. Existing product files and compositions stay untouched until a pilot proves parity.

1. **Preserve what exists (docs + scripts only).** Commit `scripts/ingest.sh`, `scripts/transcribe.py` and `scripts/render_final.sh`, built strictly from the commands in section B. Add `requirements.txt` pinned to the versions in B3/B9. Update the README with the reproduction steps. _No source changes._
2. **Product manifest without behaviour change.** Add `products/<id>/product.json` for one existing product (Ulanzi BC08), recording clips, the Drive reference and transcription settings. Have `ingest.sh` and `transcribe.py` read it.
3. **Render safety.** Add npm `final:<id>` scripts that call `render_final.sh` (limiter, loudness report, ≤ 60 s check).
4. **Template composition (new files).** Add `src/templates/ProductReel.tsx` plus graphic-kind adapters. Promote the duplicated local components into `src/engine/` as new exports, leaving the originals in place.
5. **Pilot parity.** Render the Ulanzi BC08 manifest as a new composition `UlanziTemplate` and compare it with `BagV2` using preview stills and loudness. No final render.
6. **Draft-plan helper.** `plan_draft.py` proposes segments from the transcript. Review stays human.
7. **New products by manifest only.** From here a new product needs `product.json` + ingest + review, with no new TSX.
8. **Optional housekeeping (needs explicit approval):** stop tracking `scripts/plans/__pycache__`, move v1 Viltrox files into `src/legacy/`, decide whether `public/amb` (158 MB, only used by `viva.py`) stays in git, and unify the music loudness targets.

_End of audit. Nothing above has been implemented._
