#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet, the beat is our own."""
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
def beat():  # 12 beats of half a second; it may play again without a gap
    b = .5; p = [(0, crash())]
    for i in range(12): p += [(i * b, kick()), (i * b + b / 2, hat(1.4)), (i * b + b / 4, hat(.6)), (i * b + 3 * b / 4, hat(.6))] + ([(i * b, clap(.9))] if i % 2 else [])
    for bar, (root, ch) in enumerate(((45, (69, 72, 76)), (41, (69, 72, 77)), (43, (71, 74, 79)))):
        for j in range(4): p += [((bar * 4 + j + .5) * b, .55 * bass(root, .2)), ((bar * 4 + j + .75) * b, .4 * bass(root + (12 if j % 2 else 0), .11))]
        p += [((bar * 4 + at) * b, .5 * stab(ch, .3)) for at in (0, .75, 1.5, 2.5, 3.25)]
    p += [(at * b, .22 * lead(m, d * b)) for at, m, d in ((0, 76, .5), (.5, 81, .5), (1, 84, 1), (2, 83, .5), (2.5, 81, .5), (3, 76, .75), (4, 77, .5), (4.5, 81, .5), (5, 84, 1), (6, 86, .5), (6.5, 84, .5), (7, 81, .75), (8, 83, .5), (8.5, 86, .5), (9, 91, 1), (10, 88, .5), (10.5, 86, .5), (11, 83, .75))]
    return mix(12 * b, *p)
def night():  # soft, for the hours before twelve; a loop of 4 seconds with a clock that ticks every second
    p = []; pad = lambda ms, d: (lambda t: low(sum(np.sin(2 * np.pi * hz(m) * t * (1 + e)) + .3 * np.sin(4 * np.pi * hz(m) * t) for m in ms for e in (-.002, .002)), 1800) * np.sin(np.pi * np.minimum(t / d, 1)) ** .6)(ax(d))
    for i, (root, ch) in enumerate(((45, (57, 60, 64, 67)), (41, (57, 60, 65, 69)))): p += [(i * 2, .07 * pad(ch, 2)), (i * 2, .5 * bass(root, .45)), (i * 2 + 1.25, .35 * bass(root, .25))]
    for i in range(4): p += [(i, .45 * kick()), (i + .5, .5 * hat(1.4)), (i, .35 * tick()), (i + .75, .3 * hat())]
    p += [(i * .25, .11 * bell(m, .5, 7)) for i, m in enumerate((81, 84, 88, 84, 91, 88, 84, 88, 81, 84, 89, 84, 93, 89, 84, 81)) if i % 8 != 7]
    n = 4 * SR; x = mix(5, *p); x[: len(x) - n] += x[n:]; return x[:n]
def pop(): t = ax(.5); return mix(1.1, (0, 1.4 * noise(len(t), 300, 12000) * np.exp(-t * 60)), (0, np.tanh(2 * osc(60 + 240 * np.exp(-t * 40)) * np.exp(-t * 11))), *[(.05 + i * .05, .3 * bell(m, .7, 6)) for i, m in enumerate((81, 84, 88, 93, 96))])
def tick(): t = ax(.2); return mix(.25, (0, bell(76, .2, 22)), (0, .5 * noise(len(t), 1500, 7000) * np.exp(-t * 130)), (0, .8 * osc(130 + 80 * np.exp(-t * 50)) * np.exp(-t * 26)))
def again(): return mix(.35, (0, .6 * bell(72, .2, 14)), (.1, .6 * bell(79, .25, 12)))
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("night", night(), .45), ("tick", tick(), .5), ("pop", pop(), .75), ("beat", beat(), .65), ("again", again(), .35)]:
    x = x / np.abs(x).max()
    if n in ("beat", "night"): x = np.tanh(1.8 * x) / np.tanh(1.8)
    x = x * peak
    if n not in ("beat", "night"): k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
