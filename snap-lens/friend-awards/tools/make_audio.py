#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(31)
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
def tap(k): t = ax(.12); return (noise(len(t), 250, 6500) * np.exp(-t * 45) + .8 * osc(190 + 60 * np.exp(-t * 60)) * np.exp(-t * 30)) * k
def drums():  # as long as the longest wait; the lens stops it when the envelope opens
    p = []; at = 0; i = 0
    while at < 1.95: p.append((at, tap((.35 + .3 * at) * (.8 + .35 * rng.random())))); at += .045; i += 1
    return mix(2.1, *p)
def claps(d, many):  # many hands, each its own clap
    p = []
    for _ in range(int(many * d)): at = d * rng.random() ** 1.25; n = int(SR * .03); f = 900 + 900 * rng.random(); p.append((at, noise(n, f, f * 2.6) * np.exp(-np.arange(n) / SR * 170) * (1 - at / d) ** .8 * (.4 + .6 * rng.random())))
    return mix(d + .1, *p)
def brass(m, d): t = ax(d); f = hz(m) * (1 + .004 * np.sin(2 * np.pi * 5.5 * t)); return sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) * np.exp(-k * .33) * (1 - np.exp(-t * (60 / k))) for k in range(1, 9)) * np.minimum((d - t) / .06, 1)
def open_(): t = ax(.3); return mix(.9, (0, .7 * noise(len(t), 1500, 9000) * np.sin(np.pi * t / .3) ** 1.5), *[(.12 + i * .06, .5 * bell(m, .6, 7)) for i, m in enumerate((79, 84, 88, 91))])
def drop(): t = ax(.42); return osc(1500 - 1000 * t / .42) * np.sin(np.pi * t / .42) ** .6
def land():
    t = ax(.5); clang = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in ((523, 6), (1310, 9), (2230, 12), (3390, 16)))
    fan = sum(mix(3.4, (.16, .5 * brass(m, .15)), (.33, .5 * brass(m, .15)), (.5, .6 * brass(m + s, 1.1))) for m, s in ((60, 0), (64, 3), (67, 5), (72, 4)))
    return mix(3.4, (0, tap(1.6)), (0, .5 * clang), (0, .55 * fan), (.2, .55 * claps(3, 130)))
def cheer(): return mix(1.7, (0, pop(60)), (0, .9 * claps(1.5, 110)), *[(i * .07, .4 * bell(m, .4, 9)) for i, m in enumerate((76, 79, 84))])
def pick(): return mix(.35, (0, .6 * bell(76, .2, 14)), (.08, .6 * bell(83, .25, 12)))
def again(): return mix(.35, (0, .6 * bell(72, .2, 14)), (.1, .6 * bell(79, .25, 12)))
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("drums", drums(), .45), ("open", open_(), .45), ("drop", drop(), .25), ("land", land(), .7), ("cheer", cheer(), .45), ("pick", pick(), .35), ("again", again(), .35)]:
    x = x / np.abs(x).max() * peak; k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
