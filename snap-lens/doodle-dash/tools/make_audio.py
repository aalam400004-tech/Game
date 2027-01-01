#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet, the tune is our own."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(77)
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
def bell(m, d=.4, k=9): t = ax(d); return (np.sin(2 * np.pi * hz(m) * t) + .3 * np.sin(2 * np.pi * 3.01 * hz(m) * t) * np.exp(-t * 18)) * np.exp(-t * k) * np.minimum(t / .003, 1)
def kick(): t = ax(.28); return np.tanh(2 * osc(48 + 130 * np.exp(-t * 40)) * np.exp(-t * 10))
def snap(): t = ax(.16); return .4 * noise(len(t), 1200, 8000) * np.exp(-t * 32)
def hat(): t = ax(.05); return .16 * noise(len(t), 6500, 15000) * np.exp(-t * 75)
def bass(m, d): t = ax(d); return low(np.tanh(2 * sum(np.sin(2 * np.pi * hz(m) * h * t) / h for h in range(1, 5))), 800) * np.minimum(t / .005, 1) * np.minimum((d - t) / .03, 1)
def mallet(m): t = ax(.4); return (np.sin(2 * np.pi * hz(m) * t) + .5 * np.sin(2 * np.pi * 4 * hz(m) * t) * np.exp(-t * 30)) * np.exp(-t * 11) * np.minimum(t / .002, 1)
def whistle(m, d): t = ax(d); return osc(hz(m) * (1 + .008 * np.sin(2 * np.pi * 6 * t) + .04 * np.exp(-t * 40))) * np.minimum(t / .02, 1) * np.minimum((d - t) / .05, 1)
def music():  # a running tune, 150 beats a minute, 16 beats; a loop of 6.4 seconds
    b = .4; p = []
    for i in range(16): p += [(i * b, .7 * kick()), (i * b + b / 2, hat())] + ([(i * b, snap())] if i % 2 else [])
    for bar, (r, ch) in enumerate(((48, (60, 64, 67)), (45, (60, 64, 69)), (41, (60, 65, 69)), (43, (59, 62, 67)))):
        for j, k in enumerate((0, 12, 7, 12)): p.append(((bar * 4 + j) * b, .42 * bass(r + k - (12 if r > 44 and k else 0), .24)))
        p += [((bar * 4 + j / 2) * b, .2 * mallet(ch[(0, 1, 2, 1, 2, 1, 0, 1)[j]] + 12)) for j in range(8)]
    p += [(at * b, .3 * whistle(m, d * b * .9)) for at, m, d in ((0, 79, .5), (.5, 79, .5), (1, 84, 1), (2, 83, .5), (2.5, 84, .5), (3, 88, 1), (4, 86, .5), (4.5, 84, .5), (5, 81, 1), (6.5, 81, .5), (7, 84, 1), (8, 81, .5), (8.5, 81, .5), (9, 84, 1), (10, 86, .5), (10.5, 84, .5), (11, 89, 1), (12, 88, .5), (12.5, 86, .5), (13, 83, 1), (14, 79, .5), (14.5, 81, .5), (15, 83, .75))]
    n = int(16 * b * SR); x = mix(8, *p); x[: len(x) - n] += x[n:]; return x[:n]
def jump(): t = ax(.2); return osc(330 + 900 * (t / .2) ** .8) * np.sin(np.pi * np.minimum(t / .2, 1)) ** .6
def land(): t = ax(.1); return osc(170 * np.exp(-t * 12) + 60) * np.exp(-t * 34) + .25 * noise(len(t), 300, 2500) * np.exp(-t * 60)
def crash():
    t = ax(.6); return mix(1.0, (0, .9 * noise(4410, 300, 7000) * np.exp(-np.arange(4410) / SR * 40)), (0, .8 * kick()), (.05, .6 * osc(700 - 900 * t + 90 * np.sin(2 * np.pi * 13 * t)) * np.exp(-t * 3) * np.minimum((.6 - t) / .1, 1)))
def draw(): t = ax(.8); return noise(len(t), 1800, 6000) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 5.5 * t))) * np.minimum((.8 - t) / .1, 1)
seq = lambda ms, gap, d=.5, k=7, v=.5: mix(len(ms) * gap + d, *[(i * gap, v * bell(m, d, k)) for i, m in enumerate(ms)])
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("music", music(), .5), ("jump", jump(), .35), ("land", land(), .3), ("point", seq((88, 93), .06, .25, 14), .35), ("faster", seq((76, 79, 84, 88, 91), .06), .5), ("crash", crash(), .65), ("draw", draw(), .2), ("alive", mix(.9, (0, .6 * jump()), (.18, seq((79, 84, 91), .09))), .45), ("result", seq((79, 76, 72), .13, .6), .45), ("record", seq((72, 76, 79, 84, 79, 84, 88), .1, .8, 5), .55)]:
    x = x / np.abs(x).max()
    if n == "music": x = np.tanh(1.8 * x) / np.tanh(1.8)
    else: k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    x = x * peak
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
