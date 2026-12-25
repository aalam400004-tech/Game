#!/usr/bin/env python3
"""Synthesizes the sounds and the dance loop (44.1 kHz mono 16-bit WAV). Nothing from the internet; the tune is ours."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(8)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def mix(d, *parts):
    o = np.zeros(int(SR * d))
    for at, x in parts: i = int(at * SR); x = x[: len(o) - i]; o[i:i + len(x)] += x
    return o
def boing(a, b, d=.28): t = ax(d); return osc(a + (b - a) * (t / d) ** .6 + 25 * np.sin(2 * np.pi * 24 * t) * np.exp(-t * 9)) * np.exp(-t * 7) * np.minimum(t / .004, 1)
def tap(): t = ax(.08); return osc(900 - 3500 * t) * np.exp(-t / .016)
def clear(): t = ax(.32); return noise(len(t), 900, 5000) * np.sin(np.pi * np.minimum(t / .32, 1)) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 14 * t))
def scribble():  # loops while the finger moves
    d = .6; t = ax(d); x = noise(len(t), 1500, 5200); return x * (.45 + .55 * np.abs(np.sin(2 * np.pi * 5 / d * t / 2)))  # whole cycles, so the loop has no jump
def alive():  # two eye pops, legs stretching, a hop: matches pop() in Rig.ts
    bub = lambda f: boing(f, f * 2.2, .12)
    return mix(1.95, (.17, bub(420)), (.26, bub(560)), (.76, .9 * boing(180, 420, .34)), (.84, .7 * boing(230, 520, .3)), (1.25, boing(260, 700, .4)), (1.7, .9 * step()))
def step(): t = ax(.09); return osc(190 - 700 * t) * np.exp(-t / .018) + .25 * noise(len(t), 1200, 4000) * np.exp(-t / .006)
def leap(): t = ax(.6); return osc(260 + 900 * (t / .6) ** 1.4) * np.sin(np.pi * t / .6) ** .8 * .8
def dance():  # 8 beats at 120 a minute; note tails wrap round, so it loops cleanly
    n = int(SR * 4); o = np.zeros(n)
    def add(b, x, g=1.0): i = int(b * .5 * SR); k = (i + np.arange(len(x))) % n; np.add.at(o, k, x * g)
    def kick(): t = ax(.22); return osc(48 + 110 * np.exp(-t / .03)) * np.exp(-t / .08)
    def clap(): t = ax(.16); return noise(len(t), 900, 5000) * (np.exp(-t / .035) + .6 * np.exp(-((t - .014) / .004) ** 2)) * .5
    def hat(): t = ax(.05); return noise(len(t), 7000, 14000) * np.exp(-t / .011)
    def bass(m, d=.3): t = ax(d); return sum(np.sin(2 * np.pi * hz(m) * h * t) / h for h in (1, 2, 3)) * np.exp(-t * 7) * np.minimum(t / .004, 1)
    def mar(m): t = ax(.45); return (np.sin(2 * np.pi * hz(m) * t) + .35 * np.sin(2 * np.pi * hz(m) * 3.9 * t) * np.exp(-t * 22)) * np.exp(-t * 9) * np.minimum(t / .003, 1)
    for b in range(8): add(b, kick(), .95); add(b + .5, hat(), .16); add(b + .75, hat(), .07)
    for b in (1, 3, 5, 7): add(b, clap(), .42)
    for b, m in ((0, 41), (.75, 41), (1.5, 48), (2, 46), (2.75, 46), (3.5, 41), (4, 43), (4.75, 43), (5.5, 50), (6, 48), (6.5, 46), (7, 43), (7.5, 40)): add(b, bass(m), .5)
    for b, m in ((0, 77), (.5, 81), (.75, 84), (1.5, 81), (2, 82), (2.5, 79), (3.25, 77), (4, 79), (4.5, 82), (4.75, 86), (5.5, 84), (6, 81), (6.25, 82), (6.5, 84), (7, 79), (7.5, 76)): add(b, mar(m), .34)
    return np.tanh(o * 1.1)
os.makedirs(OUT, exist_ok=True)
for n, peak in (("tap", .6), ("clear", .4), ("scribble", .22), ("alive", .7), ("step", .5), ("leap", .5), ("dance", .6)):
    x = globals()[n](); x = x / np.abs(x).max() * peak
    if n not in ("scribble", "dance"): k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(n, round(len(x) / SR, 2), "s; join jump", round(float(abs(x[0] - x[-1])), 3), "biggest step inside", round(float(np.abs(np.diff(x)).max()), 3))
