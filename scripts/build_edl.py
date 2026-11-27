"""Builds src/edl.json from the whisper word timestamps.

Each "talk" segment is a source range; inside it, pauses longer than
MAX_GAP are cut out (jump cuts), so awkward silences disappear.
"broll" segments are visual-only (speed-ramped, voice muted).
Captions are the corrected Malay text, timed to whisper's words.

Usage: python3 scripts/build_edl.py transcript.json src/edl.json
"""
import json, sys, re, wave
import numpy as np

_vcache = {}


def energy(clip):
    """20 ms RMS envelope (dBFS) of the cleaned voice track."""
    if clip not in _vcache:
        w = wave.open(f"public/voice/{clip}.wav")
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        x = x.reshape(-1, w.getnchannels()).mean(1)
        hop = w.getframerate() // 50
        n = len(x) // hop
        rms = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1) + 1e-10)
        _vcache[clip] = 20 * np.log10(rms)
    return _vcache[clip]


def speech_runs(clip, a, b, thresh_rel=-13, min_sil=None):
    min_sil = MAX_GAP if min_sil is None else min_sil
    """Non-silent intervals between a and b from the energy envelope."""
    db = energy(clip)
    i0, i1 = int(a * 50), int(b * 50)
    seg = db[i0:i1]
    floor = np.percentile(db, 98) + thresh_rel
    voiced = seg > floor
    # fill tiny holes / remove blips
    out, start = [], None
    for k, v in enumerate(voiced):
        if v and start is None:
            start = k
        if not v and start is not None:
            out.append([start, k]); start = None
    if start is not None:
        out.append([start, len(voiced)])
    merged = []
    for s_, e_ in out:
        if merged and (s_ - merged[-1][1]) / 50 < min_sil:
            merged[-1][1] = e_
        else:
            merged.append([s_, e_])
    merged = [m for m in merged if (m[1] - m[0]) / 50 >= 0.12]
    return [[max(a, a + s_ / 50 - PAD_IN), min(b, a + e_ / 50 + PAD_OUT)] for s_, e_ in merged]

FPS = 30
MAX_GAP = 0.28   # pauses longer than this get cut
PAD_IN = 0.06
PAD_OUT = 0.14

tr = json.load(open(sys.argv[1]))
A, B, C, D, E, F = ("20261127_144833", "20261127_145017", "20261127_145247",
                    "20261127_150012", "20261127_150239", "20261127_150417")

# (type, clip, in, out, caption text | None, extra)
# `video` lets a talk segment borrow visuals from another clip (hook).
PLAN = [
    # ---------- HOOK ----------
    dict(t="talk", clip=B, a=21.50, b=26.40, cap="Boleh tak lens ni, kita beli di harga bawah RM2000?",
         video=dict(clip=F, a=4.2), tag="hook"),
    # ---------- INTRO ----------
    dict(t="talk", clip=B, a=10.85, b=15.35, cap="Lens Viltrox 50mm f1.4 Pro", tag="title"),
    # ---------- UNBOXING ----------
    dict(t="talk", clip=C, a=15.80, b=20.85, cap="Excited sikit sebab orang cakap berbaloi lah", tag="unbox"),
    dict(t="broll", clip=C, a=21.0, b=31.0, speed=4.0, tag="ramp0"),
    dict(t="talk", clip=C, a=36.40, b=39.50, cap="Dapat free Kenko optical filter", tag="gift"),
    dict(t="broll", clip=C, a=60.0, b=87.0, speed=9.0, tag="ramp"),
    dict(t="broll", clip=C, a=118.0, b=151.0, speed=11.0, tag="ramp2"),
    dict(t="talk", clip=C, a=154.05, b=156.95, cap="This is the lens. Wow!", tag="reveal"),
    dict(t="talk", clip=C, a=158.15, b=161.80, cap="Rasanya lagi berat dari lens GM lah", tag="heavy"),
    # ---------- AF TEST ----------
    dict(t="talk", clip=D, a=1.30, b=6.40, cap="Aku dah attach lens ni dekat body Sony A7C", tag="body"),
    dict(t="talk", clip=D, a=69.40, b=73.40, cap="Kita try, 1, 2, 3!", tag="shutter"),
    dict(t="talk", clip=D, a=76.40, b=79.30, cap="Not bad juga color dia. Focusing pun laju!", tag="afgood"),
    # ---------- VERDICT ----------
    dict(t="talk", clip=E, a=14.90, b=19.95, cap="Gambar yang aku tangkap tadi, aku tengok sharp", tag="v_sharp"),
    dict(t="talk", clip=E, a=32.15, b=33.85, cap="Bokeh dia pun cantik", tag="v_bokeh"),
    dict(t="talk", clip=E, a=34.55, b=38.15, cap="Cuma kekurangan, lens ni agak berat sikit lah", tag="v_heavy"),
    dict(t="talk", clip=E, a=38.65, b=47.00, cap="Tapi aku rasa sangat okay sebab hasil dia confirm memuaskan hati", tag="v_ok"),
    # ---------- OUTRO ----------
    dict(t="talk", clip=F, a=10.45, b=16.35, cap="So far aku rasa berbaloi. Body dia sangat premium lah", tag="worth"),
    dict(t="talk", clip=F, a=16.90, b=21.70, cap="Untuk photographer semua, aku recommend lens ni", tag="reco"),
    dict(t="talk", clip=F, a=4.20, b=9.85, cap="Kalau korang berminat, aku share link dekat bawah", tag="cta"),
]


def words_in(clip, a, b):
    out = []
    for s in tr[clip]:
        for w in s["words"]:
            if w["s"] >= a - 0.05 and w["e"] <= b + 0.05:
                out.append(w)
    return out


def runs(ws, a, b):
    """Group words into speech runs; split where gap > MAX_GAP."""
    groups = [[ws[0]]]
    for w in ws[1:]:
        if w["s"] - groups[-1][-1]["e"] > MAX_GAP:
            groups.append([w])
        else:
            groups[-1].append(w)
    rr = []
    for g in groups:
        s = max(a, g[0]["s"] - PAD_IN)
        e = min(b, g[-1]["e"] + PAD_OUT)
        if rr and s <= rr[-1][1]:
            rr[-1][1] = e
        else:
            rr.append([s, e])
    return rr


def f(x):
    return int(round(x * FPS))


edl = []
cursor = 0
for p in PLAN:
    if p["t"] == "broll":
        src_len = p["b"] - p["a"]
        dur = f(src_len / p["speed"])
        edl.append(dict(kind="broll", tag=p["tag"], clip=p["clip"], from_=f(p["a"]), dur=dur,
                        speed=p["speed"], start=cursor))
        cursor += dur
        continue
    ws = words_in(p["clip"], p["a"], p["b"])
    rr = speech_runs(p["clip"], p["a"], p["b"])
    cap_words = p["cap"].split()
    # time map: source time -> output time
    pieces = []
    seg_start = cursor
    for s, e in rr:
        fs, fe = f(s), f(e)
        if fe - fs < 3:
            continue
        pieces.append(dict(src=fs, dur=fe - fs, start=cursor))
        cursor += fe - fs

    def src_to_out(ts):
        fr = ts * FPS
        for pc in pieces:
            if pc["src"] <= fr <= pc["src"] + pc["dur"]:
                return pc["start"] + (fr - pc["src"])
        # snap to nearest piece edge
        best = min(pieces, key=lambda pc: min(abs(fr - pc["src"]), abs(fr - pc["src"] - pc["dur"])))
        return best["start"] if fr < best["src"] else best["start"] + best["dur"]

    # caption timing: align by index if counts match, else spread proportionally
    if len(ws) == len(cap_words):
        times = [(src_to_out(w["s"]), src_to_out(w["e"])) for w in ws]
    else:
        st, en = src_to_out(ws[0]["s"]), src_to_out(ws[-1]["e"])
        lens = [len(re.sub(r"\W", "", w)) + 2 for w in cap_words]
        tot = sum(lens)
        acc = 0
        times = []
        for L in lens:
            times.append((st + (en - st) * acc / tot, st + (en - st) * (acc + L) / tot))
            acc += L
    caps = [dict(w=w, s=round(t0), e=round(t1)) for w, (t0, t1) in zip(cap_words, times)]
    seg = dict(kind="talk", tag=p["tag"], clip=p["clip"], pieces=pieces, start=seg_start,
               dur=cursor - seg_start, words=caps)
    if "video" in p:
        seg["videoClip"] = p["video"]["clip"]
        seg["videoFrom"] = f(p["video"]["a"])
    edl.append(seg)

json.dump(dict(fps=FPS, total=cursor, segments=edl), open(sys.argv[2], "w"), indent=1)
print("total", cursor, "frames =", round(cursor / FPS, 2), "s")
for s in edl:
    print(f'{s["tag"]:9s} {s["start"]/FPS:6.2f}s  dur {s["dur"]/FPS:5.2f}s  {s["kind"]}  pieces={len(s.get("pieces", []))}')
