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
def scrape(f, d=.1): t = ax(d); return .5 * noise(len(t), 900, 4500) * np.sin(np.pi * t / d) ** 2 * (.5 + .5 * np.abs(np.sin(2 * np.pi * 55 * t))) + .6 * osc(f * (1 + .5 * np.exp(-t / .01))) * np.exp(-t / .03)
def tear(): t = ax(.22); return osc(1500 - 3600 * t) * np.sin(np.pi * t / .22) ** 1.5 + .4 * osc(2300 - 5000 * t) * np.exp(-t / .05)
def buzz(): t = ax(.9); return (np.sign(np.sin(2 * np.pi * np.cumsum(205 + 16 * np.sin(2 * np.pi * 5 * t)) / SR)) * .5 + osc(410 + 32 * np.sin(2 * np.pi * 5 * t))) * np.sin(np.pi * t / .9) ** 1.2
def eaten(): t = ax(.12); return mix(.8, (0, osc(500 - 2600 * t) * np.sin(np.pi * t / .12)), *[(.18 + .17 * i, .8 * noise(int(SR * .06), 400, 3500) * np.exp(-ax(.06) / .014)) for i in range(3)])
def spit(): t = ax(.4); return mix(.6, (0, pop(60)), (.02, .8 * osc(380 + 2300 * t) * np.sin(np.pi * t / .4) ** 1.2), (.02, .25 * noise(len(t), 800, 6000) * np.exp(-t * 12)))
def top(): return mix(1.4, (0, .7 * pop(57)), *[(.05 + i * .09, .6 * bell(m, .6, 6)) for i, m in enumerate((67, 72, 76))], (.34, chord((72, 76, 79, 84), 1, 4)))
def goal():  # 1000 m: drums, a climbing fanfare, fireworks
    t = ax(.8); boom = osc(45 + 110 * np.exp(-t * 12)) * np.exp(-t * 5); crackle = noise(len(t), 1500, 9000) * np.exp(-t * 5) * (rng.random(len(t) // 300 + 1).repeat(300)[: len(t)] > .5)
    return mix(3.4, (0, 1.3 * boom), *[(.05 + i * .11, .7 * bell(m, .6, 6)) for i, m in enumerate((67, 72, 76, 79, 84, 88))], (.8, 1.2 * chord((72, 76, 79, 84, 88), 2.4, 1.8)), *[(at, k * boom[: SR // 2] + .3 * k * crackle[: SR // 2]) for at, k in ((.85, .8), (1.45, .6), (1.95, .7), (2.5, .5))])
def fall(): t = ax(.75); return osc(1250 - 1000 * (t / .75) ** .8 + 28 * np.sin(2 * np.pi * 9 * t)) * np.sin(np.pi * np.minimum(1, t / .75)) ** .5
def rope(): t = ax(.5); return mix(.6, (0, pop(50)), (.0, osc(150 + 60 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 6)) * np.exp(-t * 7)), (.16, .4 * scrape(500)), (.3, .3 * scrape(430)))
def record(): return mix(1.3, *[(at, .5 * bell(m, .7, 6)) for at, m in ((0, 79), (.13, 79), (.26, 84), (.44, 88))])
def again(): return mix(.35, (0, .6 * bell(72, .2, 14)), (.1, .6 * bell(79, .25, 12)))
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("tear", tear(), .22), ("buzz", buzz(), .2), ("eaten", eaten(), .5), ("spit", spit(), .5), ("top", top(), .55), ("goal", goal(), .65), ("fall", fall(), .4), ("rope", rope(), .5), ("record", record(), .5), ("again", again(), .35)] + [(f"step_{i + 1}", scrape(f), .2) for i, f in enumerate((420, 500, 460))]:
    x = x / np.abs(x).max() * peak; k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
