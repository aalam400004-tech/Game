#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet; the lullaby is our own tune."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(11)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def mix(d, *parts):
    o = np.zeros(int(SR * d))
    for at, x in parts: i = int(at * SR); x = x[: len(o) - i]; o[i:i + len(x)] += x
    return o
def bell(m, d=.5, k=8): t = ax(d); return (np.sin(2 * np.pi * hz(m) * t) + .25 * np.sin(2 * np.pi * 3.01 * hz(m) * t) * np.exp(-t * 18)) * np.exp(-t * k) * np.minimum(t / .003, 1)
def lullaby():  # music box, 12 beats of .55 s in three time; the tails wrap round, so it loops cleanly
    b = .55; n = int(SR * b * 12); o = np.zeros(n)
    def add(at, x, g): i = int(at * b * SR); np.add.at(o, (i + np.arange(len(x))) % n, x * g)
    for at, m in ((0, 76), (1, 72), (2, 67), (3, 74), (4.5, 72), (5, 69), (6, 72), (7, 69), (8, 65), (9, 67), (10, 71), (11, 74)): add(at, bell(m, 1.4, 3.2), .5)
    for at, m in ((0, 48), (3, 53), (6, 50), (9, 55)): add(at, bell(m, 1.8, 2), .45); add(at + 1, bell(m + 7, 1.2, 3), .2); add(at + 2, bell(m + 12, 1.2, 3), .2)
    return o
def wake(): return mix(.4, (0, .7 * bell(79, .2, 16)), (.07, bell(84, .33, 12)))
def shutter(): c = lambda f: (lambda t: noise(len(t), f, 7000) * np.exp(-t / .007))(ax(.05)); return mix(.2, (0, c(1800)), (.085, .8 * c(1100)))
def snore():  # one breath in, one little whistle out
    t = ax(.8); inn = noise(len(t), 90, 900) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 27 * t)) * .8) * np.sin(np.pi * t / .8) ** 1.2
    t = ax(.6); out = osc(620 - 180 * t / .6 + 14 * np.sin(2 * np.pi * 6 * t)) * np.sin(np.pi * t / .6) ** 1.5 * .5
    return mix(1.6, (0, inn), (.95, out))
def scribble(): t = ax(.7); return noise(len(t), 1500, 5200) * (.3 + .7 * np.abs(np.sin(2 * np.pi * 5.5 * t))) * np.minimum(t / .02, 1) * np.minimum((.7 - t) / .05, 1)
def pop(): t = ax(.09); return osc(420 + 5200 * t) * np.exp(-t / .025)
def win(): return mix(1.5, *[(i * .11, .7 * bell(m, .9, 5)) for i, m in enumerate((72, 76, 79, 84))], *[(.55 + .14 * i, (lambda t: .35 * osc(2300 + 500 * np.sin(2 * np.pi * 16 * t)) * np.sin(np.pi * t / .1))(ax(.1))) for i in range(4)])
os.makedirs(OUT, exist_ok=True)
for n, peak in (("lullaby", .3), ("wake", .45), ("shutter", .5), ("snore", .5), ("scribble", .25), ("pop", .45), ("win", .5)):
    x = globals()[n](); x = x / np.abs(x).max() * peak
    if n != "lullaby": k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(n, round(len(x) / SR, 2), "s; join", round(float(abs(x[0] - x[-1])), 3))
