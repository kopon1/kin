"""Sound design from a real SFX library: places a sample at every cue the composition exported.
Hits are aligned by their peak, risers end on their beat, typing is a cut of a real keyboard take.
Usage: python promo-sfx-lib.py cues.json out.wav "<sfx library folder>"   (needs numpy + ffmpeg)"""
import json, subprocess, sys
import numpy as np

SR = 48000
cues = json.load(open(sys.argv[1]))
OUT, LIB = sys.argv[2], sys.argv[3]
rng = np.random.default_rng(3)

def load(rel):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f"{LIB}/{rel}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    return x / max(1e-6, np.abs(x).max())

def db(v): return 10 ** (v / 20)

def synth_pop():
    n = int(SR * 0.11); t = np.arange(n) / SR
    f = np.linspace(520, 1000, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.001) * np.exp(-t / 0.03)

def synth_scan():
    n = int(SR * 0.9); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(np.linspace(900, 1500, n)) / SR) * np.sin(np.pi * t / t[-1]) * 0.6

# type → (samples, gain dB, alignment)
K = {
    "click": ([load("Mechanical/CLOCK-STOPWATCH-STRT-CLICK.wav")], -15, "peak"),
    "tick": ([load("Mechanical/CLOCK-STOPWATCH-STOP-CLICK.wav")], -19, "peak"),
    "pop": ([synth_pop()], -17, "peak"),
    "whoosh": ([load("Whooshs/Whoosh 1.mp3"), load("Whooshs/Whoosh 2.mp3")], -23, "peak"),
    "swoosh": ([load("Whooshs/Special Effect, Flash, Fast Swoosh 16.wav")], -24, "peak"),
    "confirm": ([load("Camera Sounds/Sony A7III Focus Beep.wav")], -20, "start"),
    "blip": ([load("Camera Sounds/Canon 550D Focus Beep.wav")], -24, "start"),
    "shutter": ([load("Camera Sounds/CAMERA-35MM-SLR-SHUTTER.wav")], -11, "peak"),
    "switch": ([load("Camera Sounds/Click Open.mp3")], -12, "peak"),
    "stamp": ([load("Impacts/Clothing Impact.mp3")], -13, "peak"),
    "thud": ([load("Impacts/Clothing Impact.mp3")], -16, "peak"),
    "scan": ([synth_scan()], -28, "start"),
    "riser": ([load("Risers/Chord Riser 1.mp3")], -17, "end"),
}
TYPING = load("Keyboard Typing/Mechanical Keyboard Typing Treble Version.wav")

mix = np.zeros(int(SR * (cues["duration"] + 2)))
def place(x, at):
    i = int(round(at * SR))
    if i < 0: x, i = x[-i:], 0
    j = min(len(mix), i + len(x)); mix[i:j] += x[: j - i]

for n, c in enumerate(cues["cues"]):
    t, kind, vol = c["t"], c["type"], c.get("vol", 1)
    if kind == "type":
        d = c.get("dur", 1.0); L = int(SR * d)
        o = int(rng.uniform(5, len(TYPING) / SR - d - 5) * SR)
        x = TYPING[o:o + L].copy(); f = int(SR * 0.04)
        x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        place(x * db(-21) * vol, t); continue
    if kind not in K: print("skip", kind); continue
    samples, g, align = K[kind]
    x = samples[n % len(samples)].copy()
    if kind in ("click", "tick", "pop"):  # vary repeats a little: tiny pitch shift by resampling
        r = rng.uniform(0.94, 1.08); x = np.interp(np.arange(0, len(x), r), np.arange(len(x)), x)
    if align == "peak": at = t - np.argmax(np.abs(x[: int(SR * 1.2)])) / SR
    elif align == "end": at = c.get("endAt", t) - len(x) / SR
    else: at = t
    place(x * db(g) * vol, at)

peak = np.abs(mix).max()
if peak > db(-2): mix *= db(-2) / peak
st = np.stack([mix, mix], 1)
import wave
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").tobytes())
print(len(cues["cues"]), "cues →", OUT, "peak", round(20 * np.log10(max(peak, 1e-9)), 1), "dBFS")
