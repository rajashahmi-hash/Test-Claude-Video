# Config-driven product videos

Each product is one folder with a hand-written `product.json`. A generated `edl.json` sits next to it.
`src/templates/ProductReel.tsx` turns that config into a video using the existing engine
(`src/engine/`). `src/templates/registry.ts` finds every product folder automatically, so
**`src/Root.tsx` never needs editing for a new product.**

```
products/
  product.schema.json        JSON Schema (draft-07) for product.json
  <id>/product.json          written by you
  <id>/edl.json              generated: python3 scripts/build_product.py <id>
```

For each product, Remotion lists two compositions:

| Composition | What it is |
|---|---|
| `Product-<id>` | The video: cover on the first frames, then the edit, then the end card |
| `ProductCover-<id>` | The cover image as a still, for the Shopee cover upload |

The older hand-written products in `src/<name>/` (BagV2, ChairReel, …) are unchanged and still registered in `Root.tsx`.

## Adding a new product
1. **Footage and transcript.** Follow `pipeline/README.md` stages 1–3: `ingest.sh` → `preprocess.sh` → `transcribe.py` → `clean_transcript.py`. That gives you `public/footage/`, `public/voice/` and `data/transcript_<id>.json`.
2. **Read the transcript.** Note the clip ids and the timestamps of the lines worth keeping.
3. **Write `products/<id>/product.json`.** Start from `products/ulanzi-bc08/product.json`.
   - **`clips`:** short aliases mapped to clip ids.
   - **`segments`:** in story order. For `talk` segments, `caption` is the *corrected* Malay text of what was actually said. Never add words that weren't spoken.
   - **`graphics`:** callouts timed with anchors (below). Only show what was said or is visible.
   - **`layout.keepOut`:** boxes covering the product and hands. Validation warns when text overlaps them.
   - **`cover`:** cover text and a frame image in `public/covers/`.
4. **Build and validate:**
   ```bash
   python3 scripts/build_product.py <id>
   ```
   Fix every `ERROR`. Read every `WARN`.
5. **Look at it:**
   ```bash
   npx remotion studio                                                   # open Product-<id>
   npx remotion render Product-<id> out/<id>_preview.mp4 --crf=24        # preview file
   npx remotion still ProductCover-<id> out/covers/Cover_<id>.jpg --image-format=jpeg --jpeg-quality=92
   ```
6. **Final, only after approval:**
   ```bash
   pipeline/render_final.sh Product-<id> <Name> --max-seconds 59
   ```

## Anchors (timing)
Graphics, SFX, zooms and flashes are timed to the edit, not to fixed frame numbers.
If the cut changes, they follow.

| Anchor | Meaning |
|---|---|
| `"start:<tag>"` / `"end:<tag>"` | Segment start / end on the output timeline |
| `"word:<tag>:<prefix>"` | Start of the first word in that segment beginning with `<prefix>` (lowercase, punctuation ignored), e.g. `"word:part:partition"` |
| `"wordEnd:<tag>:<prefix>"` | End of that word |
| `"total"` | Start of the end card |
| `123` | Absolute output frame (avoid) |
| `{"at": "<anchor>", "offset": -2}` | Anchor plus or minus frames |

Words come from `segment.caption`, timed against the transcript.

## Subtitle timing (`style.subtitleTiming`)
| Value | Behaviour |
|---|---|
| `"legacy"` (default) | Exactly the timing every existing product uses (`scripts/build_edl2.py`). If the corrected caption has the same word count as Whisper, word *i* takes Whisper word *i*'s time; otherwise the whole segment is spread by word length. That drifts when the caption omits spoken words. |
| `"aligned"` | `scripts/word_align.py`. A sequence alignment (longest common subsequence on lowercase, punctuation-free words) matches each caption word to Whisper words. See the details below. |

How `"aligned"` works:
- **Order and reuse.** Word order is preserved, each Whisper timestamp is used once, and a repeated word can't jump to an unrelated occurrence.
- **Split compounds.** Whisper's split tokens such as `X` + `-T3` are re-joined.
- **Status of each word:**

  | Status | Timing |
  |---|---|
  | `MATCHED` | The real Whisper start and end |
  | `AMBIGUOUS` | A real Whisper time, but another occurrence fits equally well. Check it. |
  | `ESTIMATED` | Placed only inside the gap between its matched neighbours: over the speech it replaces (e.g. `berbalu` → `berbaloi`), or in a pause |
  | `MANUAL_REVIEW` | Not enough room, or its speech was removed by the pause cut. Shown as a build warning. |

- **Neighbours never move.** Matched words are never shifted to make room for estimates, and caption text is never changed.
- **Report.** Every build writes `products/<id>/alignment_report.md`, with Whisper words, subtitle words, status, source and output times, and the legacy timing for comparison.

Graphics anchored to words (`"word:<tag>:<prefix>"`) follow the corrected word times.
Switching a product to `"aligned"` can therefore move those graphics, and their SFX, to the moment the word is actually spoken.

Tests: `python3 -m unittest discover -s scripts/tests`

## Graphic kinds
| kind | Component | Default SFX |
|---|---|---|
| `pill` | `CheckPill` (`src/engine/graphics.tsx`) | pop 0.24 |
| `pillRow` | `PillRow` (`src/engine/graphics.tsx`) | pop 0.26 per item (`itemSfx`) |
| `slam` | `Slam` (`src/engine/graphics.tsx`) | impact 0.46 at −1 |
| `stamp` | `Stamp` (`src/engine/ui.tsx`) | riser 0.2 at −43, impact 0.42 |
| `typeLabel` | `TypeLabel` (`src/engine/graphics.tsx`) | — |
| `speedBadge` | `SpeedBadge` (`src/engine/ui.tsx`) | — |
| `ctaLink` | `CtaLink` (`src/engine/ui.tsx`) | click 0.38 |
| `endCard` | `EndCard` (`src/engine/ui.tsx`) | whoosh_long 0.3 at −4, pop 0.26 at +8 |
| `hookTitle` | `HookTitle` (`src/engine/ui.tsx`) | — |
| `titleCard` | `TitleCard` (`src/engine/ui.tsx`) | pops at +14 / +20 / +26 |
| `checklist` | `Checklist` (`src/engine/ui.tsx`) | ding 0.26 per row (`itemSfx`) |

How sound effects are set:
- **Override a graphic's sound:** give it `"sfx": [...]`. Offsets are relative to the graphic's `from`.
- **Silence a graphic:** `"sfx": []`.
- **Sounds not tied to a graphic** (section whooshes, clicks) go in the top-level `"sfx"` list with their own `at`.

Colours are hex, or one of the tokens `$accent`, `$yellow`, `$green`, `$red`.

## Validation done by `build_product.py`
- **Schema:** checks types, allowed fields per graphic kind, anchor syntax and colour tokens.
- **References:** clip aliases, footage, voice and ambient files, transcript, music, SFX files, cover image.
- **Source ranges:** each segment must fit inside its clip (checked with ffprobe).
- **Timing:** every anchor must resolve, graphics must end after they start, and the total must be within `format.maxSeconds`.
- **Warnings only:**
  - A caption whose word count differs from the transcript. Its word timing is then estimated proportionally (same behaviour as all existing products).
  - Text or graphics outside the TikTok/IG safe area or overlapping `layout.keepOut`. These use estimated box sizes, so confirm them on a still.

## Pilot: `ulanzi-bc08`
`products/ulanzi-bc08/product.json` re-expresses `src/bag2/BagV2.tsx` with no creative changes.
Checked against the original:

| Check | Result |
|---|---|
| `edl.json` | identical to `src/bag2/edl.json`, apart from the added `narration` field |
| Rendered frames | 144 stills sampled every 12 frames are pixel-identical |
| Audio mix | identical (same MD5) |
| Duration | identical (1717 frames) |
