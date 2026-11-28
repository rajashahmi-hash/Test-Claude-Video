"""Generic EDL builder: python3 scripts/build_edl2.py <plan> <transcript.json> <out.json>

Plans live in scripts/plans/<plan>.py and export PLAN (list of dicts):
  talk : dict(t="talk", clip, a, b, cap, tag, [video=dict(clip, a)])
  broll: dict(t="broll", clip, a, b, speed, tag)
Talk segments are cut on the voice energy envelope so pauses > MAX_GAP disappear.
"""
import importlib.util, json, re, sys, wave
import numpy as np

FPS = 30
MAX_GAP = 0.28
PAD_IN = 0.06
PAD_OUT = 0.14
_cache = {}


def energy(clip):
    if clip not in _cache:
        w = wave.open(f"public/voice/{clip}.wav")
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        x = x.reshape(-1, w.getnchannels()).mean(1)
        hop = w.getframerate() // 50
        n = len(x) // hop
        _cache[clip] = 20 * np.log10(np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1) + 1e-10))
    return _cache[clip]


def speech_runs(clip, a, b, rel=-13):
    db = energy(clip)
    seg = db[int(a * 50): int(b * 50)]
    voiced = seg > np.percentile(db, 98) + rel
    out, st = [], None
    for k, v in enumerate(voiced):
        if v and st is None:
            st = k
        if not v and st is not None:
            out.append([st, k]); st = None
    if st is not None:
        out.append([st, len(voiced)])
    merged = []
    for s, e in out:
        if merged and (s - merged[-1][1]) / 50 < MAX_GAP:
            merged[-1][1] = e
        else:
            merged.append([s, e])
    merged = [m for m in merged if (m[1] - m[0]) / 50 >= 0.12]
    return [[max(a, a + s / 50 - PAD_IN), min(b, a + e / 50 + PAD_OUT)] for s, e in merged]


def f(x):
    return int(round(x * FPS))


def build(plan, tr):
    edl, cur = [], 0
    for p in plan:
        if p["t"] == "broll":
            dur = f((p["b"] - p["a"]) / p["speed"])
            edl.append(dict(kind="broll", tag=p["tag"], clip=p["clip"], from_=f(p["a"]), dur=dur,
                            speed=p["speed"], start=cur, amb=bool(p.get("amb"))))
            cur += dur
            continue
        ws = [w for s in tr[p["clip"]] for w in s["words"] if w["s"] >= p["a"] - 0.05 and w["e"] <= p["b"] + 0.05]
        pieces, seg_start = [], cur
        runs = [[p["a"], p["b"]]] if p.get("raw") else speech_runs(p["clip"], p["a"], p["b"])
        for s, e in runs:
            fs, fe = f(s), f(e)
            if fe - fs < 3:
                continue
            pieces.append(dict(src=fs, dur=fe - fs, start=cur))
            cur += fe - fs
        if not pieces:
            raise SystemExit(f"no speech found for {p['tag']}")

        def s2o(ts):
            fr = ts * FPS
            for pc in pieces:
                if pc["src"] <= fr <= pc["src"] + pc["dur"]:
                    return pc["start"] + fr - pc["src"]
            best = min(pieces, key=lambda pc: min(abs(fr - pc["src"]), abs(fr - pc["src"] - pc["dur"])))
            return best["start"] if fr < best["src"] else best["start"] + best["dur"]

        cw = p["cap"].split()
        if not cw:
            ws = []
        if not cw:
            times = []
        elif ws and len(ws) == len(cw):
            times = [(s2o(w["s"]), s2o(w["e"])) for w in ws]
        else:
            st = s2o(ws[0]["s"]) if ws else pieces[0]["start"]
            en = s2o(ws[-1]["e"]) if ws else cur
            lens = [len(re.sub(r"\W", "", w)) + 2 for w in cw]
            tot, acc, times = sum(lens), 0, []
            for L in lens:
                times.append((st + (en - st) * acc / tot, st + (en - st) * (acc + L) / tot))
                acc += L
        seg = dict(kind="talk", tag=p["tag"], clip=p["clip"], pieces=pieces, start=seg_start, dur=cur - seg_start,
                   words=[dict(w=w, s=round(a), e=round(b)) for w, (a, b) in zip(cw, times)])
        if "video" in p:
            seg["videoClip"] = p["video"]["clip"]
            seg["videoFrom"] = f(p["video"]["a"])
        edl.append(seg)
    return dict(fps=FPS, total=cur, segments=edl)


if __name__ == "__main__":
    spec = importlib.util.spec_from_file_location("plan", f"scripts/plans/{sys.argv[1]}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    out = build(mod.PLAN, json.load(open(sys.argv[2])))
    json.dump(out, open(sys.argv[3], "w"), indent=1)
    print("total", out["total"], "frames =", round(out["total"] / FPS, 2), "s")
    for s in out["segments"]:
        print(f'{s["tag"]:10s} {s["start"]/FPS:6.2f}s dur {s["dur"]/FPS:5.2f}s {s["kind"]} pieces={len(s.get("pieces", []))}')
