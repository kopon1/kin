"""Mechanical sound design for the Kin demo cut: synthesises short UI sounds and places
one at every cue the composition exported (clicks, keys, pops, whooshes, shutter...).
Usage: python promo-sfx.py cues.json out.wav   (needs numpy)
No music: the builder adds their own."""
import json, sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def env(n, a=0.002, d=0.08):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
    return e


def noise(n):
    return rng.uniform(-1, 1, n)


def hp(x, k=0.9):  # one-pole high-pass
    y = np.zeros_like(x); p = 0.0; px = 0.0
    for i, v in enumerate(x):
        p = k * (p + v - px); px = v; y[i] = p
    return y


def lp(x, k=0.2):
    y = np.zeros_like(x); p = 0.0
    for i, v in enumerate(x):
        p += k * (v - p); y[i] = p
    return y


def sine(f, n, f2=None):
    f2 = f if f2 is None else f2
    fr = np.linspace(f, f2, n)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR)


def ms(x):
    return int(SR * x / 1000)


def click():
    n = ms(40); x = hp(noise(n), 0.97) * env(n, 0.0005, 0.006) * 0.9
    x += sine(2600, n) * env(n, 0.0005, 0.004) * 0.3
    return x


def tick():
    n = ms(30); return sine(3400, n) * env(n, 0.0003, 0.004) * 0.55 + hp(noise(n), 0.98) * env(n, 0.0003, 0.002) * 0.3


def key(seed=[0]):
    seed[0] += 1
    n = ms(55); body = lp(noise(n), 0.35) * env(n, 0.0008, 0.012)
    clack = hp(noise(n), 0.95) * env(n, 0.0003, 0.003)
    f = 1800 + (seed[0] * 137) % 900
    return (body * 0.7 + clack * 0.8 + sine(f, n) * env(n, 0.0003, 0.003) * 0.25) * 0.8


def pop():
    n = ms(110); return sine(520, n, 1100) * env(n, 0.001, 0.03) * 0.75


def ding():
    n = ms(500)
    return (sine(1320, n) * 0.5 + sine(1980, n) * 0.25 + sine(2640, n) * 0.1) * env(n, 0.001, 0.14) * 0.55


def whoosh(dur=0.42):
    n = ms(dur * 1000); x = noise(n)
    # band sweep: low-pass coefficient rises then falls
    y = np.zeros(n); p = 0.0
    for i in range(n):
        k = 0.02 + 0.25 * np.sin(np.pi * i / n) ** 2
        p += k * (x[i] - p); y[i] = p
    e = np.sin(np.pi * np.arange(n) / n) ** 1.5
    return hp(y, 0.995) * e * 1.6


def swoosh():
    return whoosh(0.28) * 1.1


def thud():
    n = ms(220); return (sine(130, n, 55) * env(n, 0.001, 0.06) + lp(noise(n), 0.08) * env(n, 0.0005, 0.02) * 0.6) * 0.95


def stamp():
    return thud() * 0.9 + np.pad(click(), (0, ms(220) - ms(40))) * 0.6


def boing():
    n = ms(380); f = 300 + 140 * np.sin(np.linspace(0, 9 * np.pi, n)) * np.exp(-np.linspace(0, 4, n))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.12) * 0.55


def send():
    return np.concatenate([swoosh() * 0.7, np.zeros(ms(10))])


def shutter():
    a = hp(noise(ms(35)), 0.9) * env(ms(35), 0.0003, 0.006)
    b = hp(noise(ms(60)), 0.85) * env(ms(60), 0.0003, 0.012)
    out = np.zeros(ms(140)); out[: len(a)] += a; out[ms(70): ms(70) + len(b)] += b * 0.9
    return out * 1.1


def scan():
    n = ms(900); return sine(900, n, 1500) * 0.08 * np.sin(np.pi * np.arange(n) / n) + hp(noise(n), 0.99) * 0.05 * np.sin(np.pi * np.arange(n) / n)


def blip():
    n = ms(80); return sine(1500, n, 2200) * env(n, 0.0005, 0.02) * 0.4


def switch():
    out = np.zeros(ms(120)); c = click(); out[: len(c)] += c; out[ms(60): ms(60) + len(c)] += c * 0.7
    return out * 1.1


GEN = dict(click=click, tick=tick, key=key, pop=pop, ding=ding, whoosh=whoosh, swoosh=swoosh, thud=thud,
           stamp=stamp, boing=boing, send=send, shutter=shutter, scan=scan, blip=blip, switch=switch)

cues = json.load(open(sys.argv[1]))
dur = cues["duration"] + 1
mix = np.zeros(int(SR * dur))
for c in cues["cues"]:
    s = GEN[c["type"]]() * c.get("vol", 1)
    i = int(c["t"] * SR)
    j = min(len(mix), i + len(s))
    mix[i:j] += s[: j - i]
mix /= max(1e-6, np.abs(mix).max())
mix *= 0.5  # peak -6 dB; level against the voice is set in the ffmpeg mix
st = np.stack([mix, mix], 1)
with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print("cues", len(cues["cues"]), "→", sys.argv[2])
