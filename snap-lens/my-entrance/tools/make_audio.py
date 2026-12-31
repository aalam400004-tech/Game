#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet, all tunes are our own.
music_1..3 are loops: whatever rings over the end is laid over the beginning."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(27)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def low(x, f0): f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) / (1 + (f / f0) ** 4), len(x))
def mix(d, *parts, loop=False):
    n = int(round(SR * d)); o = np.zeros(n)
    for at, x in parts:
        i = int(at * SR)
        if loop: np.add.at(o, (i + np.arange(len(x))) % n, x)
        else: x = x[: n - i]; o[i:i + len(x)] += x
    return o
def kick(k=1): t = ax(.32); return k * np.tanh(2 * osc(48 + 130 * np.exp(-t * 38)) * np.exp(-t * 9))
def snare(k=1): t = ax(.24); return k * (.45 * noise(len(t), 900, 9000) * np.exp(-t * 17) + .7 * osc(185 + 0 * t) * np.exp(-t * 26))
def hat(k=1): t = ax(.05); return k * .25 * noise(len(t), 6000, 15000) * np.exp(-t * 70)
def tom(m, k=1): t = ax(.4); return k * osc(hz(m) * (1 + .6 * np.exp(-t * 22))) * np.exp(-t * 8)
def guitar(m, d):  # two strings a fifth apart through an amplifier
    t = ax(d); x = sum(np.sin(2 * np.pi * hz(m + a) * k * t * (1 + b)) / k for a in (0, 7, 12) for b in (0, .003) for k in range(1, 7))
    return low(np.tanh(3.2 * x), 3000) * np.minimum(t / .004, 1) * np.minimum((d - t) / .02, 1) * np.exp(-t * 1.4)
def brass(m, d, k=1): t = ax(d); f = hz(m) * (1 + .004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(t / .3, 1)); return k * sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR) * np.exp(-h * .33) * (1 - np.exp(-t * (60 / h))) for h in range(1, 9)) * np.minimum((d - t) / .05, 1)
def bell(m, d=.6, k=7): t = ax(d); return (np.sin(2 * np.pi * hz(m) * t) + .3 * np.sin(2 * np.pi * 3.01 * hz(m) * t) * np.exp(-t * 18)) * np.exp(-t * k) * np.minimum(t / .003, 1)
def kazoo(m, d): t = ax(d); f = hz(m) * (1 + .012 * np.sin(2 * np.pi * 7 * t) + .06 * np.exp(-t * 30)); p = np.cumsum(f) / SR; return low(np.tanh(2.5 * np.sin(2 * np.pi * p)) * (1 + .5 * np.sin(4 * np.pi * p + 1)), 2600) * np.minimum(t / .012, 1) * np.minimum((d - t) / .03, 1)
def tuba(m, d=.2): t = ax(d); return sum(np.sin(2 * np.pi * hz(m) * h * t) / h ** 1.4 for h in range(1, 6)) * np.minimum(t / .012, 1) * np.minimum((d - t) / .05, 1)
def quack(m=62, d=.2):
    t = ax(d); f = hz(m) * (1.25 - .45 * t / d); p = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * p * h) * np.exp(-((h * f - 1250) / 520) ** 2) + .5 * np.sin(2 * np.pi * p * h) * np.exp(-((h * f - 2500) / 500) ** 2) for h in range(1, 14))
    return x * np.sin(np.pi * np.minimum(t / d, 1)) ** .5
def crash(d=1.6, k=3): t = ax(d); return noise(len(t), 3000, 14000) * np.exp(-t * k) * .3

def music_1():  # heavy: stomping drums and a low guitar
    b = .6; p = []
    for i in range(8):
        p += [(i * b, kick(1.1))] + ([(i * b, snare(1))] if i % 2 else [(i * b + b * .75, kick(.8))]) + [(i * b + j * b / 2, hat(1)) for j in range(2)]
    p += [(7 * b + j * b / 4, tom(48 - 3 * j, .8)) for j in range(1, 4)]
    for at, m, d in ((0, 40, .5), (.75, 40, .22), (1.25, 43, .28), (1.75, 45, .3), (2.25, 43, .55), (3.25, 40, .3), (4, 40, .5), (4.75, 40, .22), (5.25, 43, .28), (5.75, 46, .3), (6.25, 45, .4), (7, 43, .5)): p.append((at * b, .24 * guitar(m, d)))
    return mix(8 * b, *p, loop=True)
def music_2():  # royal: trumpets in thirds, kettledrums, a small drum
    b = .6; p = []; tune = ((0, 67, .75), (.75, 67, .25), (1, 72, 1), (2, 76, .75), (2.75, 74, .25), (3, 72, 1), (4, 74, .75), (4.75, 76, .25), (5, 77, 1), (6, 79, 1.75))
    for at, m, d in tune: p += [(at * b, brass(m, d * b * .95, .32)), (at * b, brass(m - (4 if m in (76, 79, 72) else 3), d * b * .95, .2)), (at * b, brass(m - 12, d * b * .95, .16))]
    for i in range(8): p += [(i * b, tom((36, 43)[i % 2], .8))] + [(i * b + j * b / 4, snare(.16 + .1 * (j == 0))) for j in range(4)] + ([(i * b, .1 * bell(84 + (0, 4, 7, 12)[i // 2], 1, 4))] if i % 2 == 0 else [])
    p.append((6 * b, .35 * crash())); return mix(8 * b, *p, loop=True)
def music_3():  # silly: tuba, kazoo and ducks
    b = .5; p = []
    for i, (lo, hi) in enumerate(((48, 55), (48, 55), (43, 55), (43, 53), (48, 55), (45, 52), (43, 50), (48, 55))): p += [(i * b, .55 * tuba(lo)), (i * b + b / 2, .3 * tuba(hi + 5, .12)), (i * b, kick(.5)), (i * b + b / 2, snare(.3))]
    for at, m, d in ((0, 72, .5), (.5, 76, .5), (1, 79, .5), (1.5, 76, .5), (2, 77, .25), (2.25, 76, .25), (2.5, 74, .5), (4, 76, .5), (4.5, 72, .5), (5, 81, .5), (5.5, 79, .5), (6, 77, .25), (6.25, 74, .25), (6.5, 71, .5), (7, 72, .5)): p.append((at * b, .3 * kazoo(m, d * b * .85)))
    p += [(3 * b, .5 * quack(62)), (3.5 * b, .5 * quack(66)), (7.5 * b, .5 * quack(60, .22))]
    return mix(8 * b, *p, loop=True)
def boom(): t = ax(1.4); return np.tanh(1.8 * osc(38 + 90 * np.exp(-t * 14)) * np.exp(-t * 3.2))
def hit_1(): t = ax(1.3); return mix(1.6, (0, boom()), (0, .9 * crash()), (0, .35 * noise(len(t), 120, 1800) * np.exp(-t * 4) * (1 + .5 * np.sin(t * 60))))
def hit_2(): return mix(1.8, (0, .7 * boom()), (0, .8 * crash()), *[(i * .05, .3 * bell(m, .9, 4)) for i, m in enumerate((72, 76, 79, 84, 88, 91, 96))])
def hit_3():
    t = ax(.45); return mix(1.1, (0, .8 * osc(300 + 900 * (t / .45) ** 2 + 60 * np.sin(2 * np.pi * 14 * t)) * np.sin(np.pi * t / .45) ** .5), (.02, .5 * kick()), (.45, .9 * quack(60, .28)))
def dark(): t = ax(.42); return osc(620 * np.exp(-t * 6) + 45) * np.minimum((.42 - t) / .1, 1) + .25 * noise(len(t), 200, 2400) * np.exp(-t * 9)
def wait(): return mix(.5, (0, .6 * bell(76, .3, 10)), (.12, .6 * bell(81, .36, 9)))
def again(): return mix(.35, (0, .6 * bell(72, .2, 14)), (.1, .6 * bell(79, .25, 12)))
os.makedirs(OUT, exist_ok=True)
for n, x, peak in [("music_1", music_1(), .7), ("music_2", music_2(), .6), ("music_3", music_3(), .6), ("hit_1", hit_1(), .7), ("hit_2", hit_2(), .55), ("hit_3", hit_3(), .55), ("dark", dark(), .5), ("wait", wait(), .35), ("again", again(), .35)]:
    x = x / np.abs(x).max()
    if n.startswith(("music", "hit")): x = np.tanh(2.6 * x) / np.tanh(2.6)
    x = x * peak
    if not n.startswith("music"): k = min(300, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(n, round(len(x) / SR, 3), "s, loudness", round(float(np.sqrt(np.mean(x ** 2))), 3))
