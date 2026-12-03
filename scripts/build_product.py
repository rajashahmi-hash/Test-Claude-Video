"""Validate a product config and build its EDL.

    python3 scripts/build_product.py <product-id>            # validate + write products/<id>/edl.json
    python3 scripts/build_product.py <product-id> --check    # validate only (needs an existing edl.json)

Run from the repository root.

1. Schema       products/product.schema.json (jsonschema, draft-07)
2. References   clip aliases, transcript, footage/voice/amb files, music, SFX, cover image
3. Source       segment ranges inside each clip's duration (ffprobe)
4. EDL          scripts/build_edl2.build(): the same pause-cutting and caption timing
                every existing product uses. Adds `narration` (the raw Whisper words in
                each talk range) next to the corrected `words`, so the original speech
                is kept beside the subtitle text.
5. Timing       every anchor resolves; graphics end after they start; total <= maxSeconds
6. Layout       text/graphics inside the TikTok/IG safe area (src/engine/edl.ts SAFE) and
                outside layout.keepOut (product / hands) — reported as warnings, because
                box sizes are estimates.

Exit code 1 on errors; warnings never fail.
"""
import importlib.util
import json
import os
import re
import subprocess
import sys

sys.dont_write_bytecode = True  # importing build_edl2 must not leave __pycache__ in scripts/

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAFE = dict(top=250, bottom=1500, left=70, right=930)  # mirrors src/engine/edl.ts
END_CARD = 45  # mirrors src/engine/edl.ts
FPS = 30

errors, warnings = [], []


def err(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


def load_build_edl2():
    spec = importlib.util.spec_from_file_location("build_edl2", os.path.join(ROOT, "scripts", "build_edl2.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def probe_duration(path):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                             capture_output=True, text=True, check=True).stdout.strip()
        return float(out)
    except Exception:
        return None


def to_plan(cfg):
    clips = cfg["clips"]
    plan = []
    for s in cfg["segments"]:
        if s["type"] == "broll":
            p = dict(t="broll", clip=clips[s["clip"]], a=s["a"], b=s["b"], speed=s.get("speed", 1.0), tag=s["tag"])
            if s.get("amb"):
                p["amb"] = True
        else:
            p = dict(t="talk", clip=clips[s["clip"]], a=s["a"], b=s["b"], cap=s.get("caption", ""), tag=s["tag"])
            if s.get("raw"):
                p["raw"] = True
            if "video" in s:
                p["video"] = dict(clip=clips[s["video"]["clip"]], a=s["video"]["a"])
        plan.append(p)
    return plan


# ---------- anchors (same grammar as src/templates/anchors.ts) ----------
class Timeline:
    def __init__(self, edl):
        self.edl = edl
        self.by_tag = {s["tag"]: s for s in edl["segments"]}

    def resolve(self, a, where):
        offset = 0
        if isinstance(a, dict):
            offset = a.get("offset", 0)
            a = a["at"]
        if isinstance(a, int):
            return a + offset
        if a == "total":
            return self.edl["total"] + offset
        parts = a.split(":")
        kind, tag = parts[0], parts[1]
        s = self.by_tag.get(tag)
        if s is None:
            err(f"{where}: unknown segment '{tag}' in anchor '{a}'")
            return None
        if kind == "start":
            return s["start"] + offset
        if kind == "end":
            return s["start"] + s["dur"] + offset
        prefix = parts[2]
        for w in s.get("words", []):
            if re.sub(r"[^\w]", "", w["w"].lower()).startswith(prefix):
                return (w["s"] if kind == "word" else w["e"]) + offset
        err(f"{where}: no word starting with '{prefix}' in segment '{tag}' (anchor '{a}')")
        return None


def estimated_box(g, cfg):
    """(y0, y1) of a graphic, rough. None = full-frame/end-card, not checked."""
    k = g["kind"]
    if k == "pill":
        y = g.get("y", 392); return (y, y + 70)
    if k == "pillRow":
        y = g.get("y", 392); rows = 1 if len(g["items"]) <= 4 else 2; return (y, y + 62 * rows)
    if k == "slam":
        y = g.get("y", 1150); return (y, y + g.get("size", 150))
    if k == "stamp":
        y = g.get("y", SAFE["top"] + 30); return (y, y + g.get("size", 120) + 50)
    if k == "typeLabel":
        y = g.get("y", 392); return (y, y + 70)
    if k == "speedBadge":
        return (SAFE["top"] + 30, SAFE["top"] + 100)
    if k == "ctaLink":
        return (SAFE["top"] + 40, SAFE["top"] + 220)
    if k == "hookTitle":
        y = g.get("y", SAFE["top"] + 20); return (y, y + sum(l["size"] + 8 for l in g["lines"]) + (90 if "banner" in g else 0))
    if k == "titleCard":
        return (SAFE["top"] + 10, SAFE["top"] + 260)
    if k == "checklist":
        return (SAFE["top"] + 10, SAFE["top"] + 70 + 66 * len(g["rows"]))
    return None


def graphic_window(g, tl, i):
    w = f"graphics[{i}] ({g['kind']}{' ' + g['id'] if 'id' in g else ''})"
    if g["kind"] == "pillRow":
        a = tl.resolve(g["items"][0]["at"], w)
        for j, it in enumerate(g["items"]):
            tl.resolve(it["at"], f"{w}.items[{j}]")
        return w, a, tl.resolve(g["to"], w)
    if g["kind"] == "hookTitle":
        for j, l in enumerate(g["lines"]):
            tl.resolve(l["at"], f"{w}.lines[{j}]")
        if "banner" in g:
            tl.resolve(g["banner"]["at"], f"{w}.banner")
        return w, 0, tl.resolve(g["to"], w)
    if g["kind"] == "speedBadge":
        s = tl.by_tag.get(g["segment"])
        if s is None:
            err(f"{w}: unknown segment '{g['segment']}'"); return w, None, None
        if s["kind"] != "broll":
            warn(f"{w}: segment '{g['segment']}' is not b-roll (no speed to show)")
        return w, s["start"], s["start"] + s["dur"]
    if g["kind"] == "endCard":
        return w, tl.edl["total"], tl.edl["total"] + END_CARD
    if g["kind"] == "checklist":
        for j, r in enumerate(g["rows"]):
            tl.resolve(r["at"], f"{w}.rows[{j}]")
    a = tl.resolve(g["from"], w)
    b = tl.resolve(g["to"], w) if "to" in g else tl.edl["total"]
    return w, a, b


def overlaps(a0, a1, b0, b1):
    return a0 < b1 and b0 < a1


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    check_only = "--check" in sys.argv
    if len(args) != 1:
        raise SystemExit(__doc__)
    pid = args[0]
    pdir = os.path.join(ROOT, "products", pid)
    cfg_path = os.path.join(pdir, "product.json")
    cfg = json.load(open(cfg_path))

    # 1. schema
    import jsonschema
    schema = json.load(open(os.path.join(ROOT, "products", "product.schema.json")))
    v = jsonschema.Draft7Validator(schema)
    schema_errors = sorted(v.iter_errors(cfg), key=lambda e: list(e.path))
    for e in schema_errors:
        err(f"schema: {'/'.join(map(str, e.path)) or '<root>'}: {e.message[:200]}")
    if schema_errors:
        return report(pid)
    if cfg["id"] != pid:
        err(f"id '{cfg['id']}' does not match folder '{pid}'")

    # 2. references
    clips = cfg["clips"]
    tags = [s["tag"] for s in cfg["segments"]]
    if len(set(tags)) != len(tags):
        err("duplicate segment tags")
    used = {s["clip"] for s in cfg["segments"]} | {s["video"]["clip"] for s in cfg["segments"] if "video" in s} | {cfg["edit"]["endShot"]["clip"]}
    for alias in used:
        if alias not in clips:
            err(f"clip alias '{alias}' not in clips")
    durations = {}
    for alias, cid in clips.items():
        f = os.path.join(ROOT, cfg["media"]["footageDir"], cid + ".mp4")
        if not os.path.exists(f):
            err(f"missing footage {os.path.relpath(f, ROOT)} (run pipeline/preprocess.sh)")
        else:
            durations[alias] = probe_duration(f)
        if any(s["clip"] == alias and s["type"] == "talk" for s in cfg["segments"]):
            vf = os.path.join(ROOT, cfg["media"]["voiceDir"], cid + ".wav")
            if not os.path.exists(vf):
                err(f"missing voice {os.path.relpath(vf, ROOT)}")
        if any(s["clip"] == alias and s.get("amb") for s in cfg["segments"]):
            af = os.path.join(ROOT, cfg["media"]["ambDir"], cid + ".wav")
            if not os.path.exists(af):
                err(f"missing ambient {os.path.relpath(af, ROOT)}")
    tr_path = os.path.join(ROOT, cfg["transcript"])
    if not os.path.exists(tr_path):
        err(f"missing transcript {cfg['transcript']}")
    for rel in [os.path.join("public", cfg["audio"]["music"]), os.path.join("public", cfg["cover"]["image"])]:
        if not os.path.exists(os.path.join(ROOT, rel)):
            err(f"missing {rel}")
    sfx_files = {c["file"] for c in cfg.get("sfx", [])}
    for g in cfg["graphics"]:
        sfx_files |= {c["file"] for c in g.get("sfx", [])}
        if g.get("itemSfx"):
            sfx_files.add(g["itemSfx"]["file"])
    for name in sorted(sfx_files):
        if not os.path.exists(os.path.join(ROOT, "public", "sfx", name + ".wav")):
            err(f"missing public/sfx/{name}.wav")
    for k in cfg["audio"].get("musicBySegment", {}):
        if k not in tags:
            err(f"audio.musicBySegment: unknown segment '{k}'")
    for k in cfg["edit"].get("flashSegments", []):
        if k not in tags:
            err(f"edit.flashSegments: unknown segment '{k}'")

    # 3. source ranges
    for s in cfg["segments"]:
        if s["b"] <= s["a"]:
            err(f"segment {s['tag']}: b <= a")
        d = durations.get(s["clip"])
        if d is not None and s["b"] > d + 0.05:
            err(f"segment {s['tag']}: b={s['b']} beyond clip length {d:.2f}s")
        if s["type"] == "talk" and "speed" in s:
            warn(f"segment {s['tag']}: speed ignored on talk segments")
    if errors:
        return report(pid)

    # 4. EDL
    edl_path = os.path.join(ROOT, cfg["edl"])
    tr = json.load(open(tr_path))
    for s in cfg["segments"]:
        if clips[s["clip"]] not in tr and s["type"] == "talk":
            err(f"segment {s['tag']}: clip {clips[s['clip']]} not in transcript")
    if errors:
        return report(pid)
    if check_only:
        edl = json.load(open(edl_path))
    else:
        b2 = load_build_edl2()
        cwd = os.getcwd()
        os.chdir(ROOT)  # build_edl2 reads public/voice/ relative paths
        try:
            edl = b2.build(to_plan(cfg), tr)
        finally:
            os.chdir(cwd)
        for seg, s in zip(edl["segments"], cfg["segments"]):
            if seg["kind"] == "talk":
                ws = [w["w"].strip() for x in tr[seg["clip"]] for w in x["words"] if w["s"] >= s["a"] - 0.05 and w["e"] <= s["b"] + 0.05]
                seg["narration"] = " ".join(ws)
                if s.get("caption") and len(ws) != len(s["caption"].split()):
                    warn(f"segment {s['tag']}: caption has {len(s['caption'].split())} words, transcript {len(ws)} — word timing is estimated proportionally")
        os.makedirs(os.path.dirname(edl_path), exist_ok=True)
        with open(edl_path, "w") as fh:
            json.dump(edl, fh, indent=1, ensure_ascii=False)

    # 5. timing
    tl = Timeline(edl)
    cover = cfg["edit"].get("coverFrames", 9)
    total_frames = cover + edl["total"] + END_CARD
    secs = total_frames / FPS
    mx = cfg["format"].get("maxSeconds")
    if mx and secs > mx:
        err(f"duration {secs:.2f}s exceeds maxSeconds {mx}")
    windows = []
    for i, g in enumerate(cfg["graphics"]):
        w, a, b = graphic_window(g, tl, i)
        if a is not None and b is not None:
            if b <= a:
                err(f"{w}: ends ({b}) before it starts ({a})")
            windows.append((g, w, a, b))
    for i, z in enumerate(cfg["edit"].get("zooms", [])):
        a, b = tl.resolve(z["from"], f"edit.zooms[{i}]"), tl.resolve(z["to"], f"edit.zooms[{i}]")
        if a is not None and b is not None and b <= a:
            err(f"edit.zooms[{i}]: ends before it starts")
    for i, c in enumerate(cfg.get("sfx", [])):
        tl.resolve(c["at"], f"sfx[{i}]")
    for i, x in enumerate(cfg["edit"].get("extraFlashes", [])):
        tl.resolve(x, f"edit.extraFlashes[{i}]")

    # 6. layout
    seg_window = {s["tag"]: (s["start"], s["start"] + s["dur"]) for s in edl["segments"]}

    def keepout_hits(y0, y1, a, b):
        hits = []
        for box in cfg["layout"].get("keepOut", []):
            if not overlaps(y0, y1, box["y"], box["y"] + box["h"]):
                continue
            wins = [seg_window[t] for t in box.get("segments", []) if t in seg_window] or [(0, edl["total"])]
            if any(overlaps(a, b, s0, s1) for s0, s1 in wins):
                hits.append(box.get("label", "keepOut"))
        return hits

    for g, w, a, b in windows:
        box = estimated_box(g, cfg)
        if box is None:
            continue
        y0, y1 = box
        if y0 < SAFE["top"] or y1 > SAFE["bottom"]:
            warn(f"{w}: estimated y {y0}-{y1} outside safe area {SAFE['top']}-{SAFE['bottom']}")
        for h in keepout_hits(y0, y1, a, b):
            warn(f"{w}: estimated y {y0}-{y1} overlaps keep-out zone '{h}'")
    for s in cfg["segments"]:
        if s["type"] != "talk" or not s.get("caption") or s.get("showCaption") is False:
            continue
        y = s.get("captionY", cfg["layout"]["captionY"])
        lines = 1 if cfg["style"].get("captionMaxChars", 20) <= 16 else 2
        y0, y1 = y, y + 78 * lines
        if y0 < SAFE["top"] or y1 > SAFE["bottom"]:
            warn(f"caption '{s['tag']}': y {y0}-{y1} outside safe area")
        a, b = seg_window[s["tag"]]
        for h in keepout_hits(y0, y1, a, b):
            warn(f"caption '{s['tag']}': y {y0}-{y1} overlaps keep-out zone '{h}'")

    print(f"{pid}: {len(edl['segments'])} segments, edit {edl['total']} frames + cover {cover} + end card {END_CARD} = {total_frames} frames ({secs:.2f}s)")
    if not check_only:
        print(f"wrote {os.path.relpath(edl_path, ROOT)}")
    return report(pid)


def report(pid):
    for w in warnings:
        print("WARN ", w)
    for e in errors:
        print("ERROR", e)
    print(f"{pid}: {'FAILED' if errors else 'OK'} — {len(errors)} error(s), {len(warnings)} warning(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
