#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(27)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def mix(d, *parts):
    o = np.zeros(int(SR * d))
    for at, x in parts: i = int(at * SR); x = x[: len(o) - i]; o[i:i + len(x)] += x
    return o
def bell(m, d=.45, k=9): t = ax(d); return (np.sin(2 * np.pi * hz(m) * t) + .25 * np.sin(2 * np.pi * 3.01 * hz(m) * t) * np.exp(-t * 18)) * np.exp(-t * k) * np.minimum(t / .003, 1)
def chord(ms, d=.9, k=5): return sum(bell(m, d, k) for m in ms) / len(ms) ** .5
def pop(m):
    t = ax(.13); f = hz(m); return .55 * noise(len(t), 700, 6000) * np.exp(-t / .006) + osc(f * (1 + 1.6 * np.exp(-t / .008))) * np.exp(-t / .03)
def bang(d=.9, low=48): t = ax(d); return osc(low + 130 * np.exp(-t * 14)) * np.exp(-t * 5.5) + .5 * noise(len(t), 200, 7000) * np.exp(-t * 16)
def crackle(d, k=3): t = ax(d); n = int(SR * .009); return noise(len(t), 2500, 11000) * np.exp(-t * k) * (rng.random(len(t) // n + 1).repeat(n)[: len(t)] > .72) * np.minimum(t / .08, 1)
def fuse(): t = ax(1.4); return noise(len(t), 3000, 10000) * (.6 + .4 * rng.random(len(t) // 400 + 1).repeat(400)[: len(t)]) * np.minimum(t / .05, 1) * np.minimum((1.4 - t) / .1, 1)
def launch(): t = ax(.56); return .55 * osc(500 + 2100 * (t / .56) ** 1.4 + 30 * np.sin(2 * np.pi * 24 * t)) * np.sin(np.pi * t / .56) ** .5 + .5 * noise(len(t), 500, 5000) * np.exp(-t * 5)
def boom(): return mix(2.4, (0, 1.2 * bang(1.1, 42)), (.12, .32 * crackle(2.1, 1.9)), *[(.14 + i * .07, .42 * bell(m, .9, 4)) for i, m in enumerate((67, 71, 74, 79, 83))])
def year(): return mix(2.2, (0, .7 * bang(.8, 55)), (.05, .9 * chord((72, 76, 79, 84), 2, 2.4)), (.25, .5 * chord((79, 84, 88), 1.8, 2.6)), (.1, .2 * crackle(1.6, 2.4)))
def shot(): t = ax(.4); return mix(.45, (0, pop(48)), (.02, .45 * osc(420 + 1500 * t) * np.sin(np.pi * t / .4)))
def burst(low): return mix(1.3, (0, bang(.7, low)), (.08, .3 * crackle(1.1, 3.2)))
def again(): return mix(.35, (0, .6 * bell(72, .2, 14)), (.1, .6 * bell(79, .25, 12)))
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("fuse", fuse(), .14), ("launch", launch(), .4), ("boom", boom(), .75), ("year", year(), .6), ("shot", shot(), .4), ("again", again(), .35)] + [(f"burst_{i + 1}", burst(l), .42) for i, l in enumerate((58, 66, 74))]:
    x = x / np.abs(x).max() * peak; k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
