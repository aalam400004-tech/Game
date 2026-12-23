#!/usr/bin/env python3
"""Synthesizes the lens sounds (44.1 kHz, mono, 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio")
rng = np.random.default_rng(7)
ax = lambda d: np.arange(int(SR * d)) / SR


def tone(f, d, tau):
    t = ax(d)
    return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t / tau)


def stamp():
    t = ax(.35)
    f = 60 + 120 * np.exp(-t / .03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .09) + .6 * rng.standard_normal(len(t)) * np.exp(-t / .012)


def seq(notes, step):
    out = np.zeros(int(SR * (step * len(notes) + .4)))
    for k, f in enumerate(notes):
        s, i = tone(f, .45, .15), int(SR * step * k)
        out[i:i + len(s)] += s[:len(out) - i]
    return out


os.makedirs(OUT, exist_ok=True)
for name, s in {"tap": tone(1400, .06, .012), "line": tone(988, .15, .05), "stamp": stamp(), "cheer": seq([523, 659, 784, 1047], .1)}.items():
    a, b = int(SR * .003), int(SR * .02)
    s[:a] *= np.linspace(0, 1, a); s[-b:] *= np.linspace(1, 0, b)
    s = s / np.abs(s).max() * .8
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((s * 32767).astype("<i2").tobytes())
