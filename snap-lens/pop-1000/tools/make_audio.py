#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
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
def bell(m, d=.45, k=9): t = ax(d); return (np.sin(2 * np.pi * hz(m) * t) + .25 * np.sin(2 * np.pi * 3.01 * hz(m) * t) * np.exp(-t * 18)) * np.exp(-t * k) * np.minimum(t / .003, 1)
def chord(ms, d=.9, k=5): return sum(bell(m, d, k) for m in ms) / len(ms) ** .5
def pop(m):  # a dry kernel bang with a note in it; the note climbs with the chain
    t = ax(.13); f = hz(m); return .55 * noise(len(t), 700, 6000) * np.exp(-t / .006) + osc(f * (1 + 1.6 * np.exp(-t / .008))) * np.exp(-t / .03)
def launch(): t = ax(.35); return .5 * noise(len(t), 500, 5000) * np.sin(np.pi * t / .35) ** 1.5 + .5 * osc(320 + 1800 * t) * np.sin(np.pi * t / .35)
def gold(): return mix(.9, (0, pop(60)), *[(.04 + i * .045, .55 * bell(m, .5, 8)) for i, m in enumerate((79, 83, 86, 91, 95))])
def big():  # after a big chain: a warm boom and a cheer of notes
    t = ax(.5); return mix(1.1, (0, 1.2 * osc(48 + 90 * np.exp(-t * 14)) * np.exp(-t * 7)), (.03, .35 * noise(len(t), 200, 2500) * np.exp(-t * 11)), *[(.08 + i * .06, .5 * bell(m, .5, 7)) for i, m in enumerate((72, 76, 79, 84))])
def miss(): t = ax(.5); return osc(520 - 330 * (t / .5) ** .7 + 9 * np.sin(2 * np.pi * 8 * t)) * np.sin(np.pi * t / .5) ** .6
def goal():
    t = ax(.7); fire = noise(len(t), 300, 9000) * np.exp(-t * 5)
    return mix(2.8, (0, 1.3 * osc(45 + 100 * np.exp(-t * 12)) * np.exp(-t * 5)), (0, .3 * fire), *[(.1 + i * .1, .7 * bell(m, .6, 6)) for i, m in enumerate((67, 72, 76, 79, 84, 88))], (.75, 1.2 * chord((72, 76, 79, 84, 88), 1.9, 2.2)), *[(1.0 + float(rng.uniform(0, 1.2)), .25 * pop(int(rng.integers(74, 92)))) for _ in range(16)])
def over(): return mix(1.3, (0, .7 * bell(72, .5, 7)), (.14, .7 * bell(76, .5, 7)), (.28, chord((72, 79, 84), .9, 4)))
def tap(): t = ax(.09); return osc(420 + 5200 * t) * np.exp(-t / .025)
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("launch", launch(), .3), ("gold", gold(), .5), ("big", big(), .55), ("miss", miss(), .3), ("goal", goal(), .65), ("over", over(), .45), ("tap", tap(), .4)] + [(f"pop_{i + 1}", pop(m), .34) for i, m in enumerate((64, 67, 69, 72, 74, 76, 79, 81))]:
    x = x / np.abs(x).max() * peak; k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
