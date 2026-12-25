#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(6)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def mix(d, *parts):
    o = np.zeros(int(SR * d))
    for at, x in parts: i = int(at * SR); x = x[: len(o) - i]; o[i:i + len(x)] += x
    return o
def bubble(f, d=.07): t = ax(d); return osc(f * (1 + 1.3 * t / d)) * np.sin(np.pi * t / d) ** .7
def drop(): t = ax(.14); return .5 * noise(len(t), 1500, 6000) * (t / .14) ** 2 + .5 * osc(900 - 3500 * t) * np.minimum(t / .02, 1)  # the straw falls, .12 s
def hit():  # foil pops, then a bright two-note chime
    t = ax(.06); pop = noise(len(t), 800, 7000) * np.exp(-t / .009) + osc(300 + 2500 * t) * np.exp(-t / .02)
    def bell(f): t = ax(.5); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 14)) * np.exp(-t * 8) * np.minimum(t / .003, 1)
    return mix(.75, (0, pop), (.08, .55 * bell(1046.5)), (.18, .65 * bell(1568)))
def miss():  # bent straw, squirt, then four wet splats at the times in Rules.ts
    t = ax(.12); bend = osc(520 - 2600 * t + 60 * np.sin(2 * np.pi * 40 * t)) * np.exp(-t / .05)
    t = ax(.45); squirt = noise(len(t), 700, 4500) * np.minimum(t / .02, 1) * np.exp(-t / .16) * (.7 + .3 * np.sin(2 * np.pi * 31 * t))
    def splat(f): t = ax(.13); return noise(len(t), 250, 2600) * np.exp(-t / .022) + 1.4 * osc(f - 900 * t) * np.exp(-t / .03)
    return mix(1.0, (0, bend), (.1, .5 * squirt), *[(.38 + .05 * i, .8 * splat(f)) for i, f in enumerate((300, 250, 340, 220, 270, 200))])
def drink():  # four pulls of .425 s, each ends with a gulp; the last one rattles, as the box is empty
    parts = []
    for i in range(4):
        d = .33; t = ax(d); rate = 26 if i < 3 else 17
        parts.append((i * .425, (.42 if i < 3 else .6) * noise(len(t), 500 + 120 * i, 2600 + 500 * i) * np.sin(np.pi * t / d) ** .6 * (.35 + .65 * np.abs(np.sin(np.pi * rate * t + rng.uniform(0, 2, 1))))))
        parts += [(i * .425 + rng.uniform(0, .26), .5 * bubble(rng.uniform(350, 800), .05)) for _ in range(6)]
        t = ax(.09); parts.append((i * .425 + .325, 1.5 * osc(170 + 900 * t) * np.sin(np.pi * t / .09)))
    return mix(1.75, *parts)
def crush(): t = ax(.28); return noise(len(t), 1200, 7000) * (rng.random(len(t) // 400 + 1).repeat(400)[: len(t)] ** 3) * np.exp(-t / .1)
def new_box(): return mix(.35, (0, bubble(260, .1)), (.1, bubble(390, .1)), (.2, .8 * bubble(520, .12)))
os.makedirs(OUT, exist_ok=True)
for n, peak in (("drop", .35), ("hit", .6), ("miss", .7), ("drink", .6), ("crush", .4), ("new_box", .45)):
    x = globals()[n](); x = x / np.abs(x).max() * peak; k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(n, round(len(x) / SR, 2), "s; rms", round(float(np.sqrt((x ** 2).mean())), 3))
