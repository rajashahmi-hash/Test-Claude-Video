"""Stage 3 — word-level transcription of every clip of one product.

One parameterised version of the nine copies used so far
(transcribe.py … transcribe8.py). Those differed only in the input folder,
the output path, VAD on/off and the vocabulary prompt; everything below is
otherwise identical to them:

  WhisperModel("large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=4)
  transcribe(language="ms", word_timestamps=True, beam_size=5, initial_prompt=…)
  VAD (when on): vad_filter=True, vad_parameters=dict(min_silence_duration_ms=600)

Audio is read with the stdlib `wave` module and passed as a float32 array,
because faster-whisper's own decoder failed with av 19 (TypeError on
`metadata_errors`) when this pipeline was first run.

Input : <WORK_DIR>/<product>/asr/*.wav  (16 kHz mono, written by preprocess.sh)
Output: JSON  {clip: [{start, end, text, words: [{w, s, e, p}]}]}
        — the schema scripts/build_edl2.py reads.

Usage:
  python3 pipeline/transcribe.py <product-id> --out data/transcript_<product>.json \
      [--prompt "product vocabulary …"] [--no-vad] [--model large-v3-turbo] [--language ms]

`--model large-v3` was used for short re-check passes on unclear words.
"""
import argparse
import glob
import json
import os
import sys
import wave

import numpy as np


def load_wav(path):
    with wave.open(path) as w:
        if w.getframerate() != 16000 or w.getnchannels() != 1 or w.getsampwidth() != 2:
            raise SystemExit(f"{path}: expected 16 kHz mono 16-bit WAV (run preprocess.sh)")
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("product")
    ap.add_argument("--out", required=True, help="output JSON path, e.g. data/transcript_<product>.json")
    ap.add_argument("--prompt", default="", help="initial_prompt: product names and vocabulary")
    ap.add_argument("--no-vad", action="store_true", help="disable the VAD filter (it was off for 3 of 9 runs)")
    ap.add_argument("--model", default="large-v3-turbo")
    ap.add_argument("--language", default="ms")
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--work-dir", default=os.environ.get("WORK_DIR", os.path.join(root, ".work")))
    a = ap.parse_args()

    files = sorted(glob.glob(os.path.join(a.work_dir, a.product, "asr", "*.wav")))
    if not files:
        raise SystemExit(f"no ASR wavs in {os.path.join(a.work_dir, a.product, 'asr')} (run preprocess.sh)")
    if os.path.exists(a.out):
        raise SystemExit(f"refusing to overwrite {a.out}")

    from faster_whisper import WhisperModel  # imported late so --help works without it

    model = WhisperModel(a.model, device="cpu", compute_type="int8", cpu_threads=a.threads)
    vad = dict(vad_filter=False) if a.no_vad else dict(vad_filter=True, vad_parameters=dict(min_silence_duration_ms=600))

    out = {}
    for f in files:
        clip = os.path.basename(f)[:-4]
        segs, _ = model.transcribe(load_wav(f), language=a.language, word_timestamps=True, beam_size=5,
                                   initial_prompt=a.prompt or None, **vad)
        rows = []
        for s in segs:
            rows.append({"start": s.start, "end": s.end, "text": s.text,
                         "words": [{"w": w.word, "s": w.start, "e": w.end, "p": w.probability} for w in s.words]})
            print(clip, f"{s.start:.2f}-{s.end:.2f}", s.text, flush=True)
        out[clip] = rows
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, "w") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(f"wrote {a.out} ({len(out)} clips)", file=sys.stderr)


if __name__ == "__main__":
    main()
