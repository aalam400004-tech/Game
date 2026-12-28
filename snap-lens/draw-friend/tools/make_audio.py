#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(12)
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
def scribble():  # a crayon on paper; the end meets the beginning, so it can loop while the finger moves
    n = int(SR * .8); t = np.arange(n) / SR; return noise(n, 900, 5200) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 3.75 * t)) ** .7)
def boing(m):  # a line opens its eyes
    t = ax(.42); f = hz(m) * (1 + .22 * np.sin(2 * np.pi * 13 * t) * np.exp(-t * 7)) * (1 + .5 * np.exp(-t / .02)); return mix(.6, (0, (osc(f) + .3 * osc(2 * f)) * np.exp(-t * 8) * np.minimum(t / .004, 1)), (.1, .35 * bell(m + 24, .4, 9)))
def tick(): return pop(76)
def time_up(): return mix(.8, *[(i * .09, .7 * bell(m, .6, 7)) for i, m in enumerate((84, 84, 84))])
def lift(): t = ax(.6); return mix(.75, (0, .6 * noise(len(t), 500, 5000) * np.sin(np.pi * t / .6) ** 2), (0, .5 * osc(300 + 1100 * (t / .6) ** 2) * np.sin(np.pi * t / .6) ** 2), (.56, .8 * pop(55)))
def count():  # drum roll with climbing ticks, as long as PLAY.count
    p = []; at = 0
    while at < 1.14: p.append((at, (.35 + .5 * at) * pop(60 + 14 * at))); at += .062
    return mix(1.2, *p)
def score(): return mix(1.5, (0, .7 * pop(52)), *[(i * .07, .5 * bell(m, .6, 6)) for i, m in enumerate((67, 72, 76))], (.24, chord((72, 76, 79, 84), 1.2, 3.4)))
def record(): return mix(1.3, *[(at, .5 * bell(m, .7, 6)) for at, m in ((0, 79), (.13, 79), (.26, 84), (.44, 88))])
def crown(): t = ax(.3); return mix(1.2, (0, .5 * osc(1300 - 2300 * t) * np.sin(np.pi * t / .3)), (.28, pop(57)), (.32, .8 * chord((76, 79, 84, 88), .8, 5)))
def again(): return mix(.35, (0, .6 * bell(72, .2, 14)), (.1, .6 * bell(79, .25, 12)))
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("scribble", scribble(), .16), ("tick", tick(), .35), ("time", time_up(), .45), ("lift", lift(), .4), ("count", count(), .4), ("score", score(), .55), ("record", record(), .5), ("crown", crown(), .5), ("next", again(), .35)] + [(f"wake_{i + 1}", boing(m), .5) for i, m in enumerate((60, 64, 67, 72))]:
    x = x / np.abs(x).max() * peak; k = 0 if n == "scribble" else min(300, len(x) // 8)
    if k: x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
