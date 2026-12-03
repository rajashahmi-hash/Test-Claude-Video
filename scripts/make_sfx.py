"""Sound-design generator for the reel's SFX.

Builds layered, stereo, 48 kHz SFX (whooshes, impacts, riser, shutter,
cha-ching, pop, tick, sparkle) with numpy only, so every sound is owned
outright and safe for TikTok/IG (no copyright claims).

Usage: python3 scripts/make_sfx.py public/sfx
"""
import sys, os, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)
out_dir = sys.argv[1] if len(sys.argv) > 1 else "public/sfx"
os.makedirs(out_dir, exist_ok=True)


def t(d):
    return np.arange(int(SR * d)) / SR


def biquad_bp(x, f, q):
    """Time-varying band-pass (state-variable filter). f may be an array."""
    f = np.broadcast_to(np.asarray(f, dtype=float), x.shape)
    y = np.zeros_like(x)
    low = band = 0.0
    for i in range(len(x)):
        fc = 2 * np.sin(np.pi * min(f[i], SR / 6) / SR)
        high = x[i] - low - band / q
        band += fc * high
        low += fc * band
        y[i] = band
    return y


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def env_adsr(n, a, d, s_level, r):
    e = np.ones(n) * s_level
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na)
    e[na:na + nd] = np.linspace(1, s_level, nd)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def reverb(x, mix=0.25, decay=1.2):
    """Cheap stereo reverb: convolve with decaying noise IRs."""
    n = int(decay * SR)
    tt = np.arange(n) / SR
    irs = []
    for _ in range(2):
        ir = rng.standard_normal(n) * np.exp(-tt * 6.0 / decay)
        ir = lowpass(ir, 6000)
        ir /= np.sqrt((ir ** 2).sum())
        irs.append(ir)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    wet = np.stack([np.convolve(x[:, c], irs[c]) for c in range(2)], 1)
    dry = np.vstack([x, np.zeros((n - 1, 2))])
    return dry * (1 - mix) + wet * mix


def pan(x, p):
    """p: -1..1 (scalar or array)."""
    p = np.broadcast_to(np.asarray(p, dtype=float), x.shape)
    ang = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(ang), x * np.sin(ang)], 1)


def write(name, x, peak_db=-1.0):
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    # short fade-out to avoid clicks
    fo = min(len(x), int(0.01 * SR))
    x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    x = x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)
    pcm = (x * 32767).astype(np.int16)
    with wave.open(os.path.join(out_dir, name + ".wav"), "w") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print("wrote", name, f"{len(x)/SR:.2f}s")


# ---------- WHOOSH (air sweep, panned L->R) ----------
def whoosh(d=0.55, f0=300, f1=3200, peak=0.45, direction=1):
    tt = t(d)
    n = rng.standard_normal(len(tt))
    x = tt / d
    shape = np.exp(-((x - peak) ** 2) / 0.035)  # bell-shaped swell
    freq = f0 * (f1 / f0) ** np.clip(x / peak, 0, 1) * np.where(x > peak, (1 - (x - peak)) ** 1.5, 1)
    body = biquad_bp(n, freq, 1.6) * shape
    air = biquad_bp(rng.standard_normal(len(tt)), freq * 2.2, 3) * shape * 0.35
    s = body + air
    st = pan(s, direction * (x * 1.6 - 0.8))
    return reverb(st, 0.18, 0.6)


write("whoosh_a", whoosh())
write("whoosh_b", whoosh(0.4, 500, 4500, 0.55, -1))
write("whoosh_long", whoosh(0.9, 200, 2600, 0.6, 1))


# ---------- IMPACT (sub boom + transient + tail) ----------
def impact(d=1.6, sub_f=55):
    tt = t(d)
    sweep = sub_f * (1 + 2.5 * np.exp(-tt * 30))
    phase = 2 * np.pi * np.cumsum(sweep) / SR
    sub = np.sin(phase) * np.exp(-tt * 3.2)
    click = rng.standard_normal(len(tt)) * np.exp(-tt * 90)
    click = lowpass(click, 5000)
    body = lowpass(rng.standard_normal(len(tt)), 900) * np.exp(-tt * 9) * 1.4
    x = sub * 1.0 + click * 0.5 + body * 0.6
    x = np.tanh(x * 1.6)
    return reverb(x, 0.3, 1.5)


write("impact", impact())
write("impact_soft", impact(1.2, 70) * 0.8)


# ---------- RISER (noise + rising tone, into a hit) ----------
def riser(d=1.4):
    tt = t(d)
    x = tt / d
    f = 200 * (12 ** x)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.12
    noise = biquad_bp(rng.standard_normal(len(tt)), f * 3, 1.2)
    e = x ** 2.2
    s = (tone + noise * 0.8) * e
    return reverb(pan(s, np.sin(tt * 9) * 0.4), 0.25, 0.9)


write("riser", riser())


# ---------- CAMERA SHUTTER (mirror slap + curtain) ----------
def shutter():
    d = 0.32
    tt = t(d)
    def clk(at, amp, fc):
        s = np.zeros(len(tt))
        i = int(at * SR)
        n = int(0.025 * SR)
        burst = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 260)
        s[i:i + n] += burst * amp
        return biquad_bp(s, fc, 1.4)
    x = clk(0.0, 1.0, 3500) + clk(0.006, 0.6, 1200) + clk(0.085, 0.8, 2800) + clk(0.092, 0.5, 900)
    mech = biquad_bp(rng.standard_normal(len(tt)), 1800, 4) * np.exp(-tt * 40) * 0.15
    return reverb(x + mech, 0.12, 0.35)


write("shutter", shutter())


# ---------- CHA-CHING (price) ----------
def chaching():
    d = 1.3
    tt = t(d)
    x = np.zeros(len(tt))
    # drawer clunk
    x += lowpass(rng.standard_normal(len(tt)), 600) * np.exp(-tt * 50) * 0.8
    # bell partials, two strikes
    for at, base in [(0.08, 2093), (0.2, 2637)]:
        m = tt >= at
        tl = tt[m] - at
        bell = sum(a * np.sin(2 * np.pi * base * r * tl) * np.exp(-tl * dcy)
                   for r, a, dcy in [(1, 1, 3.5), (2.76, 0.45, 6), (5.4, 0.25, 9), (8.9, 0.12, 14)])
        x[m] += bell * 0.5
    # coin shimmer
    sh = biquad_bp(rng.standard_normal(len(tt)), 7000, 6) * np.exp(-((tt - 0.3) ** 2) / 0.02) * 0.3
    return reverb(x + sh, 0.22, 1.0)


write("chaching", chaching())


# ---------- POP (text pop-in) ----------
def pop():
    d = 0.18
    tt = t(d)
    f = 900 * np.exp(-tt * 18) + 300
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 28)
    x += lowpass(rng.standard_normal(len(tt)), 3000) * np.exp(-tt * 200) * 0.3
    return reverb(x, 0.1, 0.3)


write("pop", pop())


# ---------- TICK / CHECK (soft marimba-like) ----------
def ding(freq=1318.5, d=0.9):
    tt = t(d)
    x = (np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 7)
         + 0.35 * np.sin(2 * np.pi * freq * 3.99 * tt) * np.exp(-tt * 18)
         + 0.2 * np.sin(2 * np.pi * freq * 2 * tt) * np.exp(-tt * 10))
    x *= np.minimum(1, tt / 0.002)
    return reverb(x, 0.25, 0.8)


write("ding", ding())
write("ding_hi", ding(1760))


# ---------- SPARKLE (reveal shimmer) ----------
def sparkle():
    d = 1.2
    tt = t(d)
    x = np.zeros(len(tt))
    notes = [2093, 2637, 3136, 3951, 4186, 5274]
    for k, fr in enumerate(notes):
        at = k * 0.045
        m = tt >= at
        tl = tt[m] - at
        x[m] += np.sin(2 * np.pi * fr * tl) * np.exp(-tl * 6) * (0.8 - k * 0.08)
    return reverb(pan(x, np.linspace(-0.6, 0.6, len(x))), 0.4, 1.2)


write("sparkle", sparkle())


# ---------- WARNING (soft low double-bonk for 'berat') ----------
def warn():
    d = 0.6
    tt = t(d)
    x = np.zeros(len(tt))
    for at, fr in [(0, 392), (0.14, 330)]:
        m = tt >= at
        tl = tt[m] - at
        x[m] += (np.sin(2 * np.pi * fr * tl) + 0.3 * np.sin(2 * np.pi * fr * 2 * tl)) * np.exp(-tl * 12)
    return reverb(x, 0.2, 0.5)


write("warn", warn())

# ---------- TAPE STOP-ish SWOOSH DOWN (for speed ramps) ----------
def swoosh_down(d=0.5):
    tt = t(d)
    x = tt / d
    f = 3000 * (0.08 ** x)
    s = biquad_bp(rng.standard_normal(len(tt)), f, 2) * np.sin(np.pi * x) ** 1.5
    return reverb(pan(s, 0.6 - 1.2 * x), 0.15, 0.5)


write("swoosh_down", swoosh_down())


# ---------- ZIPPER (fast teeth clicks through a filtered noise bed) ----------
def zipper(d=0.75):
    tt = t(d)
    x = np.zeros(len(tt))
    rate = np.linspace(55, 95, len(tt))          # teeth per second, speeding up
    phase = np.cumsum(rate) / SR
    ticks = np.where(np.diff(np.floor(phase), prepend=0) > 0)[0]
    for i in ticks:
        n = int(0.004 * SR)
        x[i:i + n] += rng.standard_normal(min(n, len(x) - i)) * np.exp(-np.arange(min(n, len(x) - i)) / SR * 900)
    bed = biquad_bp(rng.standard_normal(len(tt)), 3500, 1.5) * 0.25
    env = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 0.6
    s = biquad_bp(x, 2600, 1.2) + bed
    return reverb(pan(s * env, np.linspace(-0.5, 0.5, len(s))), 0.12, 0.4)


write("zipper", zipper())
