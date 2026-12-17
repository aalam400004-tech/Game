#!/usr/bin/env python3
"""Light music bed + sound effects + narrator for a «ماذا لو» short (all synthesized, no samples).
Usage: python3 tools/whatif/audio.py <vo.mp3 | -> <cues.json> <out.wav>   ("-" = voice files + offsets from cues["vo"])
cues.json: {"dur": 64.2, "pop": [t...], "cut": [t...], "drain": [t...], "ding": [t...], "fall": [t...]}"""
import json, subprocess, sys, wave
import numpy as np

SR = 44100
vo_path, cue_path, out = sys.argv[1:4]
CUE = json.load(open(cue_path))
N = int(CUE['dur'] * SR)
rng = np.random.default_rng(404)
tt = lambda d: np.arange(int(d * SR)) / SR

def put(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i]; buf[i:i + len(x)] += x * g

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

def lp(x, cut):
    a = np.exp(-2 * np.pi * cut / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y

def note(f, d, g=.2, bright=.35):
    t = tt(d); x = np.sin(2 * np.pi * f * t) + bright * np.sin(4 * np.pi * f * t) + .15 * np.sin(6 * np.pi * f * t)
    return x * env(len(t), .004, d * .35) * g

# ---- music: playful plucked loop (C – Am – F – G), 100 bpm ----
bpm = CUE.get('bpm', 100); beat = 60 / bpm
mus = np.zeros(N)
chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]]
bass = [130.8, 110.0, 87.3, 98.0]
k = 0; tpos = 0.0
while tpos < CUE['dur']:
    ch = chords[(k // 4) % 4]; b = bass[(k // 4) % 4]
    put(mus, note(b, beat * .9, .32, .1), tpos)
    for j, f in enumerate([ch[0], ch[2], ch[1], ch[2]]):
        put(mus, note(f * 2, beat * .45, .07), tpos + j * beat / 2 * (1 if j < 2 else 1))
    # soft shaker
    sh = rng.standard_normal(int(.05 * SR)); sh = (sh - lp(sh, 6000)) * env(len(sh), .002, .02) * .05
    put(mus, sh, tpos + beat / 2)
    if CUE.get('drums') and tpos >= CUE.get('drums_from', 0):
        kt = tt(.3); kf = 45 + 110 * np.exp(-kt * 28); put(mus, np.sin(2 * np.pi * np.cumsum(kf) / SR) * np.exp(-kt * 10) * .7, tpos)
        if k % 2 == 1:
            cn = rng.standard_normal(int(.18 * SR)); put(mus, lp(cn, 3000) * env(len(cn), .001, .05) * .35, tpos)
    k += 1; tpos += beat
quiet = np.ones(N); qf = int(CUE.get('quiet_until', 0) * SR); quiet[:qf] = CUE.get('quiet_gain', 1.0); mus *= quiet
fade = np.ones(N); fl = int(1.5 * SR); fade[-fl:] = np.linspace(1, 0, fl); mus *= fade

# ---- sfx ----
sfx = np.zeros(N)
def pop():
    t = tt(.12); f = 500 + 900 * np.exp(-t * 40); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * .5
def whoosh(d=.3):
    x = rng.standard_normal(int(d * SR)); x = lp(x, 1800) - lp(x, 300); e = np.sin(np.linspace(0, np.pi, len(x))) ** 2; return x * e * .35
def drain(d=1.6):
    t = tt(d); f = 900 * np.exp(-t * 1.2) + 120; x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5
    return lp(x, 2500) * np.minimum(1, t / .02) * np.exp(-t * .6) * .18
def ding(f=1568):
    return note(f, .6, .35, .1) + note(f * 1.5, .6, .15, .05)
def fall():
    t = tt(.5); f = 300 * np.exp(-t * 5) + 50; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) * .6
for a in CUE.get('pop', []): put(sfx, pop(), a)
for a in CUE.get('cut', []): put(sfx, whoosh(), a - .1)
for a in CUE.get('drain', []): put(sfx, drain(), a)
for a in CUE.get('ding', []): put(sfx, ding(), a)
for a in CUE.get('fall', []): put(sfx, fall(), a)

# ---- narrator + duck ----
vo = np.zeros(N)
for f, at in (CUE['vo'] if vo_path == '-' else [[vo_path, 0.0]]):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    put(vo, np.frombuffer(raw, np.int16).astype(np.float64) / 32768, at)
e = np.convolve(np.abs(vo), np.ones(int(.2 * SR)) / int(.2 * SR), mode='same'); duck = 1 - .5 * np.clip(e / .04, 0, 1)
mix = mus * .55 * duck + sfx * .7 + vo * 1.2
mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix /= max(1e-9, np.abs(mix).max()) / .92
with wave.open(out, 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.stack([mix, mix], 1) * 32767).astype(np.int16).tobytes())
print('wrote', out, round(N / SR, 2), 's')
