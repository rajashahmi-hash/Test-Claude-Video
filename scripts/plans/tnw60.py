import importlib.util, os
_s = importlib.util.spec_from_file_location("t", os.path.join(os.path.dirname(__file__), "tnw.py"))
_m = importlib.util.module_from_spec(_s); _s.loader.exec_module(_m)
PLAN = [dict(p) for p in _m.PLAN if p["tag"] not in ("ramp0", "case", "setup", "clip", "cta", "bye")]
for p in PLAN:
    if p["tag"] == "cta2":
        p["cap"] = "Korang boleh tekan produk dekat bawah video ni."
