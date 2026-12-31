#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet, the music is Jingle Bells (James Lord Pierpont, 1857, public domain), arranged and played here."""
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
# the chorus, one bar is a second: (beat, note, beats)
JINGLE = [(0, 76, 1), (1, 76, 1), (2, 76, 2), (4, 76, 1), (5, 76, 1), (6, 76, 2), (8, 76, 1), (9, 79, 1), (10, 72, 1.5), (11.5, 74, .5), (12, 76, 4)]
Q = .25
def beat():  # "jingle all the way" with the last line of the chorus, 6 seconds; it may play again without a gap
    p = [(0, crash()), (0, .3 * sum(box(m, 1.4) for m in (72, 76, 88)))]; tune = JINGLE[:-1] + [(12, 76, 3), (15, 76, 1), (16, 79, 1), (17, 79, 1), (18, 77, 1), (19, 74, 1), (20, 72, 3)]
    for at, m, d in tune: p += [(at * Q, .34 * lead(m, d * Q * .95)), (at * Q, .5 * box(m + 12)), (at * Q, .16 * lead(m - 12, d * Q * .95))]
    for bar, (root, ch) in enumerate(((48, (67, 72, 76)), (48, (67, 72, 76)), (48, (67, 72, 76)), (45, (69, 72, 76)), (43, (67, 71, 77)), (48, (67, 72, 76)))):
        for j in range(2): p += [((bar + j / 2) * 1., .8 * kick()), ((bar + j / 2) * 1., .5 * bass(root - (5 if j and root != 43 else 0), .2)), (bar + j / 2 + Q, .5 * stab(ch, .2)), (bar + j / 2 + Q, .55 * clap())]
        p += [(bar + j / 8, sleigh(1.3 if j % 2 == 0 else .7)) for j in range(8)]
    p += [(5.5 + i * .125, .35 * box(m)) for i, m in enumerate((84, 88, 91, 96))]
    n = 6 * SR; x = mix(8, *p); x[: len(x) - n] += x[n:]; return x[:n]
def night():  # the first line on a music box with soft sleigh bells, for the hours before twelve; a loop of 4 seconds
    p = [(at * Q, .6 * box(m, 1)) for at, m, d in JINGLE] + [(at * Q, .16 * box(m - 12, 1)) for at, m, d in JINGLE]
    for bar, (root, ch) in enumerate(((48, (60, 64, 67)), (48, (60, 64, 67)), (48, (60, 64, 67)), (43, (59, 62, 67)))): p += [(bar + j * .25, .17 * box(ch[(0, 1, 2, 1)[j]], .6)) for j in range(4)] + [(bar, .3 * bass(root, .4))] + [(bar + j / 4, sleigh(.7 if j % 2 == 0 else .35)) for j in range(4)]
    n = 4 * SR; x = mix(6, *p); x[: len(x) - n] += x[n:]; return x[:n]
def pop(): t = ax(.5); return mix(1.1, (0, 1.4 * noise(len(t), 300, 12000) * np.exp(-t * 60)), (0, np.tanh(2 * osc(60 + 240 * np.exp(-t * 40)) * np.exp(-t * 11))), *[(.05 + i * .05, .3 * bell(m, .7, 6)) for i, m in enumerate((81, 84, 88, 93, 96))])
def tick(): t = ax(.2); return mix(.25, (0, bell(76, .2, 22)), (0, .5 * noise(len(t), 1500, 7000) * np.exp(-t * 130)), (0, .8 * osc(130 + 80 * np.exp(-t * 50)) * np.exp(-t * 26)))
def again(): return mix(.35, (0, .6 * bell(72, .2, 14)), (.1, .6 * bell(79, .25, 12)))
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("night", night(), .45), ("tick", tick(), .5), ("pop", pop(), .75), ("beat", beat(), .65), ("again", again(), .35)]:
    x = x / np.abs(x).max()
    if n in ("beat", "night"): x = np.tanh((3.2 if n == "beat" else 1.8) * x) / np.tanh(3.2 if n == "beat" else 1.8)
    x = x * peak
    if n not in ("beat", "night"): k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
