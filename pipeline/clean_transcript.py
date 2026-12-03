"""Stage 3b — drop Whisper hallucinations from a transcript.

Recovered rule: on silent stretches Whisper (language="ms") emits stock phrases
such as "Terima kasih kerana menonton!" / "Terima kasih." The session removed
them with a one-off filter equivalent to

    [s for s in segments if "Terima kasih" not in s["text"]]

before copying the transcript into data/. This script applies the same filter,
prints every dropped segment so a human can check it, and never edits the
input in place.

CAUTION: a real spoken "terima kasih" in an outro is dropped too. Review the
printed list; the outro is usually cut from the edit anyway.

Usage:
  python3 pipeline/clean_transcript.py <in.json> <out.json> [--phrase "Terima kasih" ...]
"""
import argparse
import json
import os


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("inp")
    ap.add_argument("out")
    ap.add_argument("--phrase", action="append", help='phrase to drop (default: "Terima kasih")')
    a = ap.parse_args()
    phrases = a.phrase or ["Terima kasih"]
    if os.path.abspath(a.inp) == os.path.abspath(a.out):
        raise SystemExit("refusing to overwrite the input; choose a different output path")
    if os.path.exists(a.out):
        raise SystemExit(f"refusing to overwrite {a.out}")

    data = json.load(open(a.inp))
    out, dropped = {}, 0
    for clip, segs in data.items():
        keep = []
        for s in segs:
            if any(p in s["text"] for p in phrases):  # case-sensitive, as in the original filter
                print(f"DROP {clip} {s['start']:.2f}-{s['end']:.2f} {s['text'].strip()}")
                dropped += 1
            else:
                keep.append(s)
        out[clip] = keep
    with open(a.out, "w") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(f"dropped {dropped} segment(s); wrote {a.out}")


if __name__ == "__main__":
    main()
