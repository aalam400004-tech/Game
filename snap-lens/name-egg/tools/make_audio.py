#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(6)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def mix(d, *parts, loop=False):
    n = int(SR * d); o = np.zeros(n)
    for at, x in parts:
        i = int(at * SR)
        if loop: np.add.at(o, (i + np.arange(len(x))) % n, x)
        else: x = x[: n - i]; o[i:i + len(x)] += x
    return o
def bell(m, d=.45, k=9): t = ax(d); return (np.sin(2 * np.pi * hz(m) * t) + .25 * np.sin(2 * np.pi * 3.01 * hz(m) * t) * np.exp(-t * 18)) * np.exp(-t * k) * np.minimum(t / .003, 1)
def pluck(m, d=.3): t = ax(d); f = hz(m); return sum(np.sin(2 * np.pi * f * h * t) / h ** 1.4 * np.exp(-t * (7 + 5 * h)) for h in range(1, 7)) * np.minimum(t / .002, 1)
def chord(ms, d=.9, k=5): return sum(bell(m, d, k) for m in ms) / len(ms) ** .5
def key(): t = ax(.08); return osc(520 + 2600 * t) * np.exp(-t / .02)
def wobble(): return mix(.4, *[(i * .07, (.8 - .15 * i) * osc(210 + 60 * (i % 2) + 0 * ax(.07)) * np.exp(-ax(.07) / .02)) for i in range(4)])
def crack(i):  # dry snaps, more of them each time
    parts = []
    for k in range(4 + 3 * i): t = ax(.05); parts.append((float(rng.uniform(0, .05 + .05 * i)), rng.uniform(.4, 1) * noise(len(t), 900, 7000) * np.exp(-t / .006)))
    t = ax(.12); return mix(.35, (0, .9 * osc(230 - 700 * t) * np.exp(-t / .03)), *parts)
def hatch():  # the shell opens with a pop, then a run upwards
    t = ax(.14); return mix(1.5, (0, crack(2)), (.05, 1.4 * osc(260 + 2600 * t) * np.exp(-t / .05)), *[(.16 + i * .055, .55 * bell(m, .4, 8)) for i, m in enumerate((72, 76, 79, 84, 88))], (.46, .9 * chord((72, 79, 84, 88), 1, 4)))
def rare():  # longer and brighter, with a shimmer
    t = ax(1.9); sh = noise(len(t), 5000, 12000) * np.sin(np.pi * t / 1.9) ** 2 * .1 * (1 + .6 * np.sin(2 * np.pi * 11 * t))
    return mix(2.4, (0, crack(2)), (.1, sh), *[(.12 + i * .075, .6 * bell(m, .7, 5)) for i, m in enumerate((67, 71, 74, 79, 83, 86, 91))], (.72, 1.1 * chord((67, 74, 79, 83, 86), 1.6, 2.6)), (1.0, .4 * bell(98, .8, 5)))
def squeak():  # hello from the creature
    a, b = ax(.11), ax(.17); return mix(.34, (0, osc(850 + 650 * np.sin(np.pi * a / .11)) * np.sin(np.pi * a / .11)), (.14, osc(1000 + 900 * np.sin(np.pi * b / .17 * .7)) * np.sin(np.pi * b / .17)))
def jump(): t = ax(.5); return osc(300 + 900 * np.sin(np.pi * t / .75)) * np.sin(np.pi * t / .5) * .8
def dance():  # 120 bpm, two bars, loops without a seam: soft drums, bass, marimba and claps
    b = .5; p = []
    for i in range(8):
        t = ax(.2); p.append((i * b, 1.15 * osc(52 + 110 * np.exp(-t * 32)) * np.exp(-t * 13)))
        if i % 2: t = ax(.12); p.append((i * b, .33 * noise(len(t), 900, 4500) * np.exp(-t * 32)))
        t = ax(.05); p.append((i * b + b / 2, .13 * noise(len(t), 6500, 12000) * np.exp(-t * 80)))
    for i, m in enumerate((48, 48, 55, 48, 45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43)): t = ax(.22); p.append((i * b / 2, .5 * (np.sin(2 * np.pi * hz(m) * t) + .3 * np.sin(4 * np.pi * hz(m) * t)) * np.exp(-t * 9) * np.minimum(t / .004, 1)))
    tune = [(0, 76), (.75, 79), (1.5, 84), (2, 83), (2.5, 79), (3, 76), (3.5, 74), (4, 72), (4.75, 77), (5.5, 81), (6, 79), (6.5, 83), (7, 86), (7.5, 83)]
    for q, m in tune: p.append((q * b, .5 * pluck(m)))
    for k, c in enumerate(((60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62))):
        for o in (.5, 1.5): p += [((k * 2 + o) * b, .16 * pluck(m + 12, .2)) for m in c]
    return mix(4, *p, loop=True)
os.makedirs(OUT, exist_ok=True)
for n, x, peak, cut in [("key", key(), .3, 1), ("wobble", wobble(), .3, 1), ("hatch", hatch(), .55, 1), ("rare", rare(), .6, 1), ("squeak", squeak(), .35, 1), ("jump", jump(), .3, 1), ("dance", dance(), .5, 0)] + [(f"crack_{i + 1}", crack(i), .5, 1) for i in range(3)]:
    x = x / np.abs(x).max() * peak; k = min(300, len(x) // 8)
    if cut: x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
