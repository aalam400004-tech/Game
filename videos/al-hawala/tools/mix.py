# Builds the full soundtrack: voiceover + synthesized music bed + sound effects.
# Event times mirror the animation in index.html (both read timeline.json).
import json, os, sys, subprocess
import numpy as np
from scipy.signal import butter, sosfilt

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO, OUT = sys.argv[1], sys.argv[2]
SR = 44100
TL = json.load(open(os.path.join(BASE, "timeline.json")))
DUR = TL["duration"] + 0.2
N = int(DUR * SR)
voice, sfx, music = np.zeros(N), np.zeros(N), np.zeros(N)
rng = np.random.default_rng(7)
SC = {s["id"]: s for s in TL["scenes"]}

def L(sid, i): return SC[sid]["lines"][i]["start"]
def tt(d): return np.arange(int(d * SR)) / SR
def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, btype=kind, fs=SR, output="sos"), x)
def add(buf, t0, x, g=1.0):
    i = int(t0 * SR)
    if i < 0: x, i = x[-i:], 0
    j = min(N, i + len(x))
    buf[i:j] += g * x[: j - i]
def load(p):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
    return np.frombuffer(raw, np.float32).astype(np.float64)

# ---- sound effects ----
def impact(d=1.6, f0=95, f1=32):
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t * 6)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.6)
    n = filt(rng.standard_normal(len(t)), "low", 900) * np.exp(-t * 14)
    return 0.9 * body + 0.5 * n
def whoosh(d=0.7):
    t = tt(d); env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return filt(rng.standard_normal(len(t)), "band", [500, 5000]) * env * 0.5
def tone(f, d, decay=6, harm=(1, .3)):
    t = tt(d); return sum(a * np.sin(2 * np.pi * f * (k + 1) * t) for k, a in enumerate(harm)) * np.exp(-t * decay)
def ding(): return tone(1568, 0.9, 5) + 0.7 * np.pad(tone(2093, 0.9, 5), (int(0.09 * SR), 0))[: int(0.9 * SR)]
def cash(): x = 0.8 * ding(); y = np.pad(tone(2637, 0.7, 7), (int(0.16 * SR), 0)); x[:len(y)] += 0.4 * y[:len(x)]; return x
def buzz(d=0.32):
    t = tt(d); x = np.sign(np.sin(2 * np.pi * 160 * t)) * 0.4 + np.sin(2 * np.pi * 160 * t)
    return filt(x, "low", 700) * np.clip(np.minimum(t, d - t) * 40, 0, 1) * 0.6
def pop(): t = tt(0.08); return np.sin(2 * np.pi * (1100 - 5000 * t) * t) * np.exp(-t * 50) * 0.6
def tick(): t = tt(0.03); return filt(rng.standard_normal(len(t)), "high", 2500) * np.exp(-t * 200) * 0.5
def thump(): t = tt(0.25); return np.sin(2 * np.pi * (70 - 60 * t) * t) * np.exp(-t * 18)
def heartbeat(): x = np.zeros(int(0.6 * SR)); x[: len(thump())] += thump(); add2 = thump() * 0.7; x[int(.24 * SR):int(.24 * SR) + len(add2)] += add2; return x
def shimmer():
    x = np.zeros(int(1.6 * SR))
    for k, f in enumerate([1318, 1568, 1976, 2637, 3136, 2349]):
        y = tone(f, 1.0, 4, (1,)); i = int(k * 0.09 * SR); x[i:i + len(y)] += y * 0.3
    return x
def ring_cycle():
    x = np.zeros(int(1.1 * SR))
    for k, f in enumerate([659, 784, 988, 784, 659, 988]):
        y = tone(f, 0.25, 12, (1, .5, .2)); i = int(k * 0.17 * SR); x[i:i + len(y)] += y * 0.45
    return x
def beep(): return tone(880, 0.12, 2, (1,)) * 0.3

# ---- voice ----
for s in TL["scenes"]:
    if not s.get("voice"): continue
    v = load(f"{AUDIO}/{s['id']}.mp3")
    if s["voice"] == "caller":   # phone-line filter
        v = filt(v, "band", [320, 3300], 4); v = np.tanh(v * 2.2) / 2.2 * 1.6
    v = v / (np.max(np.abs(v)) + 1e-9) * 0.9
    add(voice, s["voiceStart"], v)

# ---- events ----
s1 = SC["s1"]["start"]
add(sfx, s1 + 0.02, whoosh(0.6), 0.5)
add(sfx, s1 + 0.55, ding(), 0.5)
add(sfx, L("s1", 0), impact(), 0.9)
for k in range(14): add(sfx, L("s1", 0) + k * 0.06, tick(), 0.35)
add(sfx, L("s1", 2), impact(1.2, 140, 40), 0.7)
add(sfx, L("s1", 2) + 0.25, impact(1.8, 70, 28), 0.9)
ti = SC["title"]["start"]
add(sfx, ti - 0.25, whoosh(0.5), 0.6); add(sfx, ti, impact(2.0, 60, 25), 0.8)
add(sfx, L("s2", 0) - 0.1, pop(), 0.4); add(sfx, L("s2", 2), pop(), 0.5); add(sfx, L("s2", 3), pop(), 0.5)
a = SC["s2"]; add(sfx, a["start"], filt(rng.standard_normal(int((a["end"] - a["start"]) * SR)), "low", 400) * 0.08)
for k in range(3): add(sfx, L("s3", 0) + k * 0.45, buzz(), 0.8)
for k in range(20): add(sfx, L("s3", 1) + 0.4 + k * 0.06, tick(), 0.3)
add(sfx, L("s3", 1) + 1.55, cash(), 0.55); add(sfx, L("s3", 2), whoosh(0.4), 0.4); add(sfx, L("s3", 3), impact(1.0, 120, 50), 0.5)
add(sfx, L("s4", 0), pop(), 0.3); add(sfx, L("s4", 0) + .25, pop(), 0.3)
add(sfx, L("s4", 1), pop(), 0.5); add(sfx, L("s4", 2), pop(), 0.5); add(sfx, L("s4", 3) + .6, shimmer(), 0.7)
r0 = L("s5", 1); t = r0
while t < SC["s5"]["end"] - 0.2: add(sfx, t, ring_cycle(), 0.8); t += 1.6
add(sfx, SC["s6"]["start"] + 0.05, beep(), 0.6); add(sfx, SC["s6"]["start"] + 0.22, beep(), 0.6)
for x in [L("s7", 0) + .1, L("s7", 1), L("s7", 1) + .35]: add(sfx, x, pop(), 0.55)
add(sfx, L("s7", 2), impact(1.2, 110, 40), 0.6)
for i, x in enumerate([L("s8", 0) + .1, L("s8", 0) + .55, L("s8", 1), L("s8", 1) + .7, L("s8", 2), L("s8", 2) + .6, L("s8", 3), L("s8", 3) + 1.1]):
    add(sfx, x, pop(), 0.55); add(sfx, x, buzz(0.18), 0.25)
add(sfx, L("s8", 3), impact(1.2, 100, 35), 0.6)
add(sfx, L("s9", 0), whoosh(0.5), 0.4); add(sfx, L("s9", 1), thump(), 0.6); add(sfx, L("s9", 2), thump(), 0.6)
add(sfx, L("s9", 2) + 1.3, impact(1.6, 90, 30), 0.85)
s10 = SC["s10"]; add(sfx, L("s10", 0) + .2, pop(), 0.5); add(sfx, L("s10", 1), impact(1.2, 100, 40), 0.6)
t = s10["start"]
while t < s10["end"]: add(sfx, t, heartbeat(), 0.75); t += 0.8
t = L("s10", 1)
while t < s10["end"]: add(sfx, t, tick(), 0.45); t += 0.25
add(sfx, L("s10", 2) + 1.0, impact(1.6, 120, 35), 0.85)
add(sfx, L("s11", 0) - 0.1, impact(2.0, 80, 28), 0.85)
for i in (1, 2, 3): add(sfx, L("s11", i) - 0.1, whoosh(0.45), 0.5)
t = L("s11", 0) + 0.3
while t < SC["s11"]["end"]: add(sfx, t, tick(), 0.5); t += 1.0
add(sfx, SC["s12"]["start"] + 0.05, whoosh(0.5), 0.5); add(sfx, SC["s12"]["start"] + 0.5, pop(), 0.5)
add(sfx, L("s12", 1), impact(2.2, 70, 25), 0.6)

# ---- music bed: dark drone + tension layer ----
t = np.arange(N) / SR
def saw(f): return 2 * ((t * f) % 1) - 1
drone = sum(saw(f) + saw(f * 1.004) for f in (55, 82.41, 110, 130.81)) / 8
drone = filt(drone, "low", 380) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.12 * t))
pulse = np.zeros(N); k = 0.0
while k < DUR: add(pulse, k, thump(), 1.0); k += 1.0
tension = (np.sin(2 * np.pi * 880 * t) + np.sin(2 * np.pi * 932.3 * t) + 0.5 * np.sin(2 * np.pi * 1318.5 * t)) / 3
tension *= 0.5 + 0.5 * np.sin(2 * np.pi * 4.5 * t)
def env(points):
    xs, ys = zip(*points); return np.interp(t, xs, ys)
g_drone = env([(0, 0), (0.7, .5), (SC["s5"]["start"], .55), (SC["s8"]["start"], .8), (L("s11", 0) - .1, .95), (L("s11", 0), .35), (SC["s12"]["start"], .4), (DUR - 1.0, .2), (DUR, 0)])
g_pulse = env([(0, 0), (SC["s2"]["start"], 0), (SC["s2"]["start"] + 1, .25), (SC["s5"]["start"], .3), (SC["s8"]["start"], .45), (SC["s10"]["start"], 0), (SC["s11"]["start"] + 1, .35), (SC["s12"]["start"], 0), (DUR, 0)])
g_ten = env([(0, 0), (SC["s7"]["start"], 0), (SC["s8"]["start"], .04), (SC["s10"]["end"], .07), (L("s11", 0), 0), (DUR, 0)])
music = drone * g_drone + pulse * g_pulse * 0.6 + tension * g_ten
# duck music under voice
venv = np.convolve(np.abs(voice), np.ones(4410) / 4410, mode="same")
duck = 1 - 0.45 * np.clip(venv / 0.05, 0, 1)
mix = voice * 1.0 + sfx * 0.55 + music * 0.32 * duck
mix = mix / np.max(np.abs(mix)) * 0.95
tmp = OUT + ".raw.wav"
import wave
with wave.open(tmp, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "2", OUT], check=True)
os.remove(tmp)
print("mixed", OUT, round(DUR, 2), "s")
