import importlib.util, os
_s = importlib.util.spec_from_file_location("u", os.path.join(os.path.dirname(__file__), "ugreen.py"))
_m = importlib.util.module_from_spec(_s); _s.loader.exec_module(_m)
E = _m.E
PLAN = []
for p in _m.PLAN:
    if p["tag"] in ("ramp0", "ramp", "bye"):
        continue
    p = dict(p)
    if p["tag"] == "test":
        p.update(b=7.70, cap="Sekarang aku tengah test quality sound")
    if p["tag"] == "cta":
        p.update(a=11.05, cap="Boleh tekan produk di bawah video ni lah.")
    PLAN.append(p)
