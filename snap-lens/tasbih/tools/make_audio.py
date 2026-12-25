#!/usr/bin/env python3
"""Synthesizes the three sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet, and no melody: one click, one bell strike, one double click."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(3)
ax = lambda d: np.arange(int(SR * d)) / SR
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def click(bright=1.0, d=.05):  # a plastic key: a short snap over a small hollow knock
    t = ax(d); return .5 * bright * noise(len(t), 1800, 7500) * np.exp(-t / .0022) + np.sin(2 * np.pi * 1450 * t) * np.exp(-t / .006) + .8 * np.sin(2 * np.pi * 420 * t) * np.exp(-t / .011)
def mix(d, *parts):
    o = np.zeros(int(SR * d))
    for at, x in parts: i = int(at * SR); x = x[: len(o) - i]; o[i:i + len(x)] += x
    return o
def tick(): return mix(.11, (0, click()), (.055, .28 * click(.6)))  # down, then the softer way back up
def done():  # a single soft bell strike that fades by itself
    t = ax(1.8); return sum(a * np.sin(2 * np.pi * 587.33 * m * t) * np.exp(-t * k) for m, a, k in ((1, 1, 2.6), (2.0, .35, 4), (2.76, .22, 6), (5.4, .06, 11))) * np.minimum(t / .006, 1)
def reset(): return mix(.24, (0, click(.8)), (.1, .8 * click(.4)))
os.makedirs(OUT, exist_ok=True)
for n, peak in (("tick", .7), ("done", .5), ("reset", .6)):
    x = globals()[n](); x = x / np.abs(x).max() * peak; k = min(400, len(x) // 6); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(n, round(len(x) / SR, 2), "s, peak", peak)
