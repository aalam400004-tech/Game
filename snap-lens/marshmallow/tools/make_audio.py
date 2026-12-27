#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(4)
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
def throw(): t = ax(.4); return .35 * noise(len(t), 400, 2600) * np.sin(np.pi * t / .4) ** 2 + .5 * osc(300 + 500 * np.sin(np.pi * t / .5)) * np.sin(np.pi * t / .4)
def hit(i):  # a soft gulp, then two notes that climb with the streak
    t = ax(.12); gulp = osc(190 + 1500 * t) * np.sin(np.pi * t / .12); m = (72, 74, 76, 79, 81)[i]
    return mix(.65, (0, 1.1 * gulp), (.1, .6 * bell(m)), (.19, .7 * bell(m + 7)))
def stick():  # a soft wet slap and a sticky stretch
    t = ax(.12); slap = noise(len(t), 200, 1800) * np.exp(-t / .02) + 1.3 * osc(240 - 900 * t) * np.exp(-t / .035)
    t = ax(.32); goo = osc(170 + 160 * t / .32 + 25 * np.sin(2 * np.pi * 19 * t)) * np.sin(np.pi * t / .32) * .55
    return mix(.5, (0, slap), (.14, goo))
def miss(): t = ax(.45); return osc(620 - 420 * (t / .45) ** .7 + 8 * np.sin(2 * np.pi * 9 * t)) * np.sin(np.pi * t / .45) ** .7
def star(i): return bell((76, 80, 83)[i], .5, 7)
def again(): t = ax(.09); return osc(420 + 5200 * t) * np.exp(-t / .025)
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("throw", throw(), .3), ("stick", stick(), .55), ("miss", miss(), .3), ("again", again(), .4)] + [(f"hit_{i + 1}", hit(i), .5) for i in range(5)] + [(f"star_{i + 1}", star(i), .45) for i in range(3)]:
    x = x / np.abs(x).max() * peak; k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
