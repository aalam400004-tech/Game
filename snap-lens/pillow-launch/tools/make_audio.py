#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio")
rng = np.random.default_rng(3)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)


def smooth(x, n):
    return np.convolve(x, np.ones(n) / n, mode="same")


def whoosh():
    t = ax(.4)
    return smooth(rng.standard_normal(len(t)), 14) * np.sin(np.pi * t / .4) ** 2


def thump():
    t = ax(.35)
    return osc(50 + 130 * np.exp(-t / .03)) * np.exp(-t / .1) + 1.2 * smooth(rng.standard_normal(len(t)), 6) * np.exp(-t / .05)


def wind():  # 2 s seamless loop with a rising-falling whistle
    t = ax(2.0)
    n = smooth(rng.standard_normal(len(t)), 30)
    n[:2000] = n[:2000] * np.linspace(0, 1, 2000) + n[-2000:] * np.linspace(1, 0, 2000)
    return n * (1 + .35 * np.sin(2 * np.pi * t)) + .05 * osc(700 + 120 * np.sin(np.pi * t))


def boing():
    t = ax(.6)
    return osc(180 + 120 * np.exp(-t / .2) * np.sin(2 * np.pi * 11 * t)) * np.exp(-t / .22)


def cheer():
    out = np.zeros(int(SR * .9))
    for k, f in enumerate([523, 659, 784, 1047]):
        t = ax(.45)
        s, i = np.sin(2 * np.pi * f * t) * np.exp(-t / .15), int(SR * .1 * k)
        out[i:i + len(s)] += s[:len(out) - i]
    return out


os.makedirs(OUT, exist_ok=True)
for name, s in {"whoosh": whoosh(), "hit": thump(), "wind": wind(), "land": boing(), "result": cheer()}.items():
    if name != "wind":
        a, b = int(SR * .003), int(SR * .02)
        s[:a] *= np.linspace(0, 1, a); s[-b:] *= np.linspace(1, 0, b)
    s = s / np.abs(s).max() * .8
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((s * 32767).astype("<i2").tobytes())
