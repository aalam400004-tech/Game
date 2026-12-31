#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV, the music 22.05 kHz). Nothing from the internet, the music is Jingle Bells (James Lord Pierpont, 1857, public domain), arranged and played here."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(2027)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def low(x, f0): f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) / (1 + (f / f0) ** 4), len(x))
def mix(d, *parts):
    o = np.zeros(int(round(SR * d)))
    for at, x in parts: i = int(at * SR); x = x[: len(o) - i]; o[i:i + len(x)] += x
    return o
def bell(m, d=.45, k=9): t = ax(d); return (np.sin(2 * np.pi * hz(m) * t) + .25 * np.sin(2 * np.pi * 3.01 * hz(m) * t) * np.exp(-t * 18)) * np.exp(-t * k) * np.minimum(t / .003, 1)
def kick(k=1): t = ax(.34); return k * np.tanh(2.2 * osc(46 + 140 * np.exp(-t * 38)) * np.exp(-t * 8))
def clap(k=1): t = ax(.25); return k * .5 * noise(len(t), 900, 7000) * (np.exp(-t * 20) + .6 * (np.exp(-np.abs(t - .012) * 400) + np.exp(-np.abs(t - .024) * 400)))
def hat(k=1): t = ax(.06); return k * .2 * noise(len(t), 6500, 15000) * np.exp(-t * 60)
def crash(d=1.8): t = ax(d); return .3 * noise(len(t), 3000, 14000) * np.exp(-t * 2.6)
def bass(m, d): t = ax(d); return low(np.tanh(2.5 * sum(np.sin(2 * np.pi * hz(m) * h * t) / h for h in range(1, 6))), 900) * np.minimum(t / .006, 1) * np.minimum((d - t) / .03, 1)
def stab(ms, d): t = ax(d); return low(sum(np.sin(2 * np.pi * hz(m) * h * t * (1 + e)) / h for m in ms for h in range(1, 7) for e in (-.003, .003)), 4200) * np.minimum(t / .005, 1) * np.exp(-t * 5) * np.minimum((d - t) / .03, 1) / len(ms)
def lead(m, d): t = ax(d); return low(sum(np.sin(2 * np.pi * hz(m) * h * t) / h for h in range(1, 8, 2)), 5000) * np.minimum(t / .005, 1) * np.minimum((d - t) / .04, 1) * np.exp(-t * 2)
def sleigh(k=1): t = ax(.2); return k * .16 * (noise(len(t), 5200, 12000) * .5 + sum(np.sin(2 * np.pi * f * t) for f in (5230, 6110, 7340, 8420)) * .5) * np.exp(-t * 20)
def box(m, d=.7): t = ax(d); return (np.sin(2 * np.pi * hz(m) * t) + .35 * np.sin(2 * np.pi * 4 * hz(m) * t) * np.exp(-t * 14) + .12 * np.sin(2 * np.pi * 9.2 * hz(m) * t) * np.exp(-t * 40)) * np.exp(-t * 6) * np.minimum(t / .002, 1)
# the whole song, a verse and a chorus of 16 bars; one bar is a second: each note with its length in beats, and the chord of every bar
def tune(text):
    names = dict(g=67, a=69, b=71, c=72, d=74, e=76, f=77, G=79, A=81); o = []; at = 0
    for w in text.replace("|", " ").split(): d = float(w[1:] or 1); o.append((at, names[w[0]], d)); at += d
    assert at == 64, at; return o
VERSE = tune("g e d c | g3 g.5 g.5 | g e d c | a4 | a f e d | b4 | G G f d | e4 | g e d c | g4 | g e d c | a3 a | a f e d | G G G G | A G f d | c2 G2"), "C C C F F G G C C C C F F G G C"
CHORUS = tune("e e e2 | e e e2 | e G c1.5 d.5 | e4 | f f f1.5 f.5 | f e e e.5 e.5 | e d d e | d2 G2 | e e e2 | e e e2 | e G c1.5 d.5 | e4 | f f f1.5 f.5 | f e e e.5 e.5 | G G f d | c4"), "C C C C F C D G C C C C F C G C"
CHORD = dict(C=(48, (60, 64, 67)), F=(41, (60, 65, 69)), G=(43, (59, 62, 67)), D=(38, (60, 62, 66)))
Q = .25
def around(p, n): x = mix(n + 2, *p); n *= SR; x[: len(x) - n] += x[n:]; return x[:n]
def beat():  # loud, after the bang: the chorus first, then the verse
    p = [(0, crash()), (0, .3 * sum(box(m, 1.4) for m in (72, 76, 88)))]
    for part, (notes, chords) in enumerate((CHORUS, VERSE)):
        o = part * 16
        for at, m, d in notes: p += [(o + at * Q, .34 * lead(m, d * Q * .95)), (o + at * Q, .5 * box(m + 12)), (o + at * Q, .16 * lead(m - 12, d * Q * .95))]
        for bar, c in enumerate(chords.split()):
            root, ch = CHORD[c]; b = o + bar; up = [m + 12 if m < 64 else m for m in ch]
            for j in range(2): p += [(b + j / 2, .8 * kick()), (b + j / 2, .5 * bass(root + (7 if j and root < 48 else -5 if j else 0), .2)), (b + j / 2 + Q, .5 * stab(up, .2)), (b + j / 2 + Q, .55 * clap())]
            p += [(b + j / 8, sleigh(1.3 if j % 2 == 0 else .7)) for j in range(8)]
            if bar in (7, 15): p += [(b + .5 + i * .125, .35 * box(m)) for i, m in enumerate((84, 88, 91, 96) if c == "C" else (83, 86, 91, 95))] + [(b + .5 + i / 8, .5 * clap()) for i in range(4)]
        p += [(o + 8, .7 * crash()), (o + 16 if part == 0 else 0, .4 * crash())]
    return around(p, 32)
def night():  # a music box with soft sleigh bells, for the hours before twelve: the verse, then the chorus
    p = []
    for part, (notes, chords) in enumerate((VERSE, CHORUS)):
        o = part * 16; p += [(o + at * Q, .6 * box(m, 1)) for at, m, d in notes] + [(o + at * Q, (.12 + .1 * part) * box(m - 12, 1)) for at, m, d in notes]
        for bar, c in enumerate(chords.split()): root, ch = CHORD[c]; p += [(o + bar + j * .25, .17 * box(ch[(0, 1, 2, 1)[j]], .6)) for j in range(4)] + [(o + bar, .3 * bass(root, .4))] + [(o + bar + j / 4, sleigh(.7 if j % 2 == 0 else .35)) for j in range(4)]
    return around(p, 32)
def half(x): f = np.fft.rfft(x); f[int(len(f) * .47):] = 0; return np.fft.irfft(f, len(x))[::2]  # the music is stored at 22050 a second, for a small lens
def pop(): t = ax(.5); return mix(1.1, (0, 1.4 * noise(len(t), 300, 12000) * np.exp(-t * 60)), (0, np.tanh(2 * osc(60 + 240 * np.exp(-t * 40)) * np.exp(-t * 11))), *[(.05 + i * .05, .3 * bell(m, .7, 6)) for i, m in enumerate((81, 84, 88, 93, 96))])
def tick(): t = ax(.2); return mix(.25, (0, bell(76, .2, 22)), (0, .5 * noise(len(t), 1500, 7000) * np.exp(-t * 130)), (0, .8 * osc(130 + 80 * np.exp(-t * 50)) * np.exp(-t * 26)))
def again(): return mix(.35, (0, .6 * bell(72, .2, 14)), (.1, .6 * bell(79, .25, 12)))
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("night", night(), .45), ("tick", tick(), .5), ("pop", pop(), .75), ("beat", beat(), .65), ("again", again(), .35)]:
    x = x / np.abs(x).max()
    if n in ("beat", "night"): x = np.tanh((3.2 if n == "beat" else 1.8) * x) / np.tanh(3.2 if n == "beat" else 1.8)
    x = x * peak
    if n not in ("beat", "night"): k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    rate = SR
    if n in ("beat", "night"): x = half(x); rate = SR // 2
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes((x * 32767).astype("<i2").tobytes())
