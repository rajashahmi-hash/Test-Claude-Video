import importlib.util, os
_s = importlib.util.spec_from_file_location("r", os.path.join(os.path.dirname(__file__), "rk.py"))
_m = importlib.util.module_from_spec(_s); _s.loader.exec_module(_m)
PLAN = []
for p in _m.PLAN:
    if p["tag"] in ("comfy", "bye"):
        continue
    p = dict(p)
    if p["tag"] == "title":
        p["speed"] = 2.0
    if p["tag"] == "rgb_roll":
        p["speed"] = 3.0
    PLAN.append(p)
