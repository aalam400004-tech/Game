#!/usr/bin/env python3
"""Music + sound effects + voiceover mix for the promo short, all synthesized here (no samples).
Usage: python3 tools/promo/audio.py <voiceover dir with scene-1..7.mp3> <out.wav>"""
import json, os, subprocess, sys
import numpy as np

SR = 44100
here = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(here, 'timeline.json'), encoding='utf-8'))
DUR = TL['dur']
N = int(DUR * SR)
rng = np.random.default_rng(404)
tt = lambda d: np.arange(int(d * SR)) / SR

def put(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i]
    buf[i:i + len(x)] += x * g

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

def lowpass(x, cut):
    # one-pole low-pass, cut in Hz
    a = np.exp(-2 * np.pi * cut / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y

def bandnoise(d, f0, f1, q=0.25):
    """noise swept through a crude band-pass from f0 to f1"""
    n = int(d * SR); x = rng.standard_normal(n)
    f = np.geomspace(f0, f1, n)
    y = np.zeros(n); lp1 = 0.0; lp2 = 0.0
    for i in range(n):
        a = np.exp(-2 * np.pi * f[i] / SR); b = np.exp(-2 * np.pi * f[i] * (1 + q) / SR)
        lp1 = (1 - a) * x[i] + a * lp1; lp2 = (1 - b) * x[i] + b * lp2
        y[i] = lp2 - lp1
    return y / (np.abs(y).max() + 1e-9)

# ---------- drum + synth voices ----------
def kick():
    t = tt(0.35); f = 45 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.95
def clap():
    t = tt(0.22); n = rng.standard_normal(len(t))
    e = np.exp(-t * 22) + 0.6 * np.exp(-np.maximum(0, t - 0.012) * 30) * (t > 0.012) + 0.4 * np.exp(-np.maximum(0, t - 0.024) * 30) * (t > 0.024)
    return lowpass(n, 3500) * e * 0.55
def hat(open_=False):
    t = tt(0.25 if open_ else 0.06); n = rng.standard_normal(len(t))
    hp = n - lowpass(n, 7000)
    return hp * np.exp(-t * (14 if open_ else 70)) * 0.22
def pluck(freq, d=0.22, wave='saw', g=0.3):
    t = tt(d); ph = (freq * t) % 1
    x = (2 * ph - 1) if wave == 'saw' else np.sign(np.sin(2 * np.pi * freq * t)) * 0.7
    return lowpass(x * env(len(t), 0.003, d * 0.45), 2400) * g
def sq(freq, d, g=0.12):
    t = tt(d); x = np.sign(np.sin(2 * np.pi * freq * t)) * 0.6 + np.sign(np.sin(2 * np.pi * freq * 2.005 * t)) * 0.2
    return x * env(len(t), 0.004, d * 0.5) * g
def pad(freqs, d, g=0.08):
    t = tt(d); x = sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t) for f in freqs)
    a = np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.3)
    return x * a * g / len(freqs)
def ding(f=1320, g=0.25):
    t = tt(0.6); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.5 * t)) * np.exp(-t * 7) * g
def chime(g=0.3):
    x = np.zeros(int(0.8 * SR)); put(x, ding(1046, 1), 0); put(x, ding(1318, 1), 0.07); put(x, ding(1568, 1), 0.14); return x * g
def glitch_sfx(d=0.35, g=0.35):
    n = int(d * SR); x = np.zeros(n); i = 0
    while i < n:
        L = int(rng.uniform(0.01, 0.05) * SR); f = rng.choice([180, 360, 720, 1440, 2880])
        seg = np.sign(np.sin(2 * np.pi * f * np.arange(L) / SR)) if rng.random() < .6 else rng.standard_normal(L)
        x[i:i + L] = seg[: n - i] * rng.uniform(.3, 1); i += L + int(rng.uniform(0, 0.02) * SR)
    return np.round(x * 4) / 4 * g
def whoosh(d=1.1, f0=200, f1=4000, g=0.5):
    x = bandnoise(d, f0, f1); t = np.arange(len(x)) / SR
    return x * np.sin(np.pi * t / d) ** 1.5 * g
def boom(g=0.8):
    t = tt(1.2); f = 30 + 70 * np.exp(-t * 6)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3) + lowpass(rng.standard_normal(len(t)), 600) * np.exp(-t * 8) * .5) * g
def cheer(d=2.2, g=0.25):
    x = bandnoise(d, 700, 1400, 0.6) + 0.5 * bandnoise(d, 1800, 2600, 0.5); t = np.arange(len(x)) / SR
    wob = 1 + 0.3 * np.sin(2 * np.pi * 7 * t) * np.sin(2 * np.pi * 0.7 * t)
    return x * wob * np.minimum(1, t / 0.15) * np.exp(-t * 1.1) * g
def riser(d, g=0.3):
    t = tt(d); f = np.geomspace(200, 1600, len(t))
    return (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + bandnoise(d, 300, 6000) * 0.7) * (t / d) ** 2 * g

# ---------- music ----------
BPM = 128; beat = 60 / BPM; bar = 4 * beat
A = 55.0
note = lambda semis: A * 2 ** (semis / 12)
prog = [(0, [0, 3, 7]), (-4, [-4, 0, 3]), (3, [3, 7, 10]), (-2, [-2, 2, 5])]   # Am F C G
lead = [12, 15, 19, 15, 22, 19, 15, 12, 10, 12, 15, 12, 19, 17, 15, 12]
music = np.zeros(N)
S = {s['id'] + s.get('g', ''): s for s in TL['scenes']}
drop = S['clipbottle']['t0']; end_t = TL['dur'] - 0.5
# intro (room): muffled lo-fi pad + soft hats
t = 0.0
while t < S['phone']['t0']:
    k = int(t / bar) % 4; r, ch = prog[k]
    put(music, pad([note(24 + c) for c in ch], bar), t, 0.5)
    for b in range(4): put(music, hat(), t + b * beat + beat / 2, 0.4)
    put(music, lowpass(kick(), 300), t, 0.35); put(music, lowpass(kick(), 300), t + 2 * beat, 0.3)
    t += bar
# build (phone): riser + snare roll speeding up
b0 = S['phone']['t0']; d = drop - b0
put(music, riser(d), b0, 0.9)
x = b0 + 0.4; step = beat
while x < drop - 0.05:
    put(music, clap(), x, 0.35 + 0.5 * (x - b0) / d); step = max(beat / 4, step * 0.86); x += step
# main loop from the drop
t = drop; i = 0
while t < end_t:
    k = i % 4; r, ch = prog[k]
    for b in range(4):
        at = t + b * beat
        put(music, kick(), at)
        if b in (1, 3): put(music, clap(), at)
        put(music, hat(), at + beat / 2); put(music, hat(), at + beat * .75, .5)
        for s in range(2): put(music, pluck(note(12 + r), beat * .45), at + s * beat / 2, 0.9)
    for s in range(8):
        put(music, sq(note(24 + lead[(i * 8 + s) % 16]), beat * .45), t + s * beat / 2, 1.0)
    put(music, pad([note(36 + c) for c in ch], bar), t, 0.6)
    t += bar; i += 1
put(music, boom(), drop, 1.0)
fade = np.ones(N); a = int((TL['dur'] - 1.2) * SR); fade[a:] = np.linspace(1, 0, N - a); music *= fade

# ---------- sound effects ----------
sfx = np.zeros(N)
put(sfx, glitch_sfx(0.3), S['phone']['t0'] + 0.0)
put(sfx, glitch_sfx(0.2), S['phone']['t0'] + 0.5)
put(sfx, ding(880, 0.3), S['phone']['t0'] + 0.8)            # mascot pops out
put(sfx, whoosh(1.3, 150, 5000, 0.6), S['phone']['t0'] + 2.0)
put(sfx, glitch_sfx(0.45, 0.4), drop - 0.35)
for s in TL['scenes']:
    if s['id'] == 'clip':
        if s['g'] != 'bottle': put(sfx, whoosh(0.35, 600, 3000, 0.35), s['t0'])
        put(sfx, chime(), s['tres'])
duel = S['duel']
put(sfx, whoosh(0.4, 300, 2500, 0.4), duel['t0']); put(sfx, boom(0.6), duel['t0'] + 0.5)
for k in range(12): put(sfx, ding(1800 + k * 40, 0.08), duel['t0'] + 0.9 + k * 0.17)   # score ticking
put(sfx, chime(0.35), TL['win']); put(sfx, cheer(), TL['win'])
put(sfx, boom(0.5), S['end']['t0']); put(sfx, chime(0.3), TL['logo']); put(sfx, cheer(1.8, 0.18), TL['logo'] + 0.1)

# ---------- voiceover ----------
vo = np.zeros(N)
vdir = sys.argv[1]
for k, at in enumerate(TL['vo'], 1):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(vdir, f'scene-{k}.mp3'), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    put(vo, np.frombuffer(raw, np.int16).astype(np.float64) / 32768, at, 1.0)
# duck music under the voice
e = np.abs(vo); w = int(0.15 * SR)
e = np.convolve(e, np.ones(w) / w, mode='same'); duck = 1 - 0.55 * np.clip(e / 0.05, 0, 1)
mix = music * 0.42 * duck + sfx * 0.6 + vo * 1.15
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix /= max(1e-9, np.abs(mix).max()) / 0.92
st = np.stack([mix, mix], 1)
import wave
with wave.open(sys.argv[2], 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((st * 32767).astype(np.int16).tobytes())
print('wrote', sys.argv[2], round(N / SR, 2), 's')
