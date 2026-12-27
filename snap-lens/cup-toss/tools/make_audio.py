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
def chord(ms, d=.9, k=5): return sum(bell(m, d, k) for m in ms) / len(ms) ** .5
def throw(): t = ax(.45); return .3 * noise(len(t), 400, 2400) * np.sin(np.pi * t / .45) ** 2 + .45 * osc(280 + 420 * np.sin(np.pi * t / .6)) * np.sin(np.pi * t / .45)
def knock(f, d=.12): t = ax(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * 2.7 * f * t) * np.exp(-t * 60)) * np.exp(-t * 34)
def hit(i):  # the ball rattles into a wooden pot, then two notes, higher for each one in a row
    m = (72, 76, 79)[i]
    return mix(.75, (0, knock(420)), (.07, .6 * knock(520)), (.12, .35 * knock(600)), (.14, .6 * bell(m)), (.23, .7 * bell(m + 7)))
def rim(): return mix(.4, (0, knock(900, .1)), (.1, .5 * knock(1150, .1)), (.2, .25 * knock(1300, .1)))
def miss(): return mix(.55, (0, knock(170, .2)), (.16, .5 * knock(190, .2)), (.28, .25 * knock(205, .2)))
def send(): t = ax(.5); return .5 * noise(len(t), 700, 5000) * (t / .5) ** 1.5 * (1 - t / .5) * 4 + .5 * osc(350 + 1500 * (t / .5) ** 2) * np.sin(np.pi * t / .5)
def win(): return mix(1.9, *[(i * .12, .7 * bell(m, .5, 7)) for i, m in enumerate((67, 72, 76, 79))], (.5, 1.1 * chord((72, 76, 79, 84), 1.4, 3)))
def lose(): return mix(1.1, (0, .8 * bell(67, .5, 6)), (.2, .8 * bell(64, .5, 6)), (.4, .9 * bell(60, .7, 5)))
def draw(): return mix(1.2, (0, .8 * bell(72, .5, 7)), (.18, .8 * bell(72, .5, 7)), (.36, chord((67, 72, 76), .8, 5)))
def refill(): return mix(.6, *[(i * .05, .7 * knock(420 + 70 * i)) for i in range(6)])
def record(): return mix(1.5, *[(i * .08, .6 * bell(m, .5, 7)) for i, m in enumerate((72, 76, 79, 84, 88))], (.42, chord((76, 84, 91), 1, 4)))
def tap(): t = ax(.09); return osc(420 + 5200 * t) * np.exp(-t / .025)
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("throw", throw(), .3), ("rim", rim(), .45), ("miss", miss(), .45), ("send", send(), .35), ("win", win(), .55), ("lose", lose(), .4), ("draw", draw(), .45), ("refill", refill(), .4), ("record", record(), .5), ("tap", tap(), .4)] + [(f"hit_{i + 1}", hit(i), .5) for i in range(3)]:
    x = x / np.abs(x).max() * peak; k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
