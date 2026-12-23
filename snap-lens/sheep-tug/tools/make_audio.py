#!/usr/bin/env python3
"""Synthesizes the lens sounds (44.1 kHz, mono, 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio")
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)


def tone(f, d, tau):
    t = ax(d)
    return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t / tau)


def pull():
    t = ax(.11)
    return osc(260 + 2600 * t) * np.exp(-t / .05)


def baa():
    t = ax(.7)
    f = 330 - 60 * t + 14 * np.sin(2 * np.pi * 9 * t)
    s = sum(a * osc(f * h) for h, a in enumerate([1, .8, .9, .6, .4, .25], 1))
    return s * (.65 + .35 * np.sin(2 * np.pi * 9 * t)) * np.minimum(1, t / .05) * np.exp(-t / .4)


def seq(notes, step):
    out = np.zeros(int(SR * (step * len(notes) + .4)))
    for k, f in enumerate(notes):
        s, i = tone(f, .45, .15), int(SR * step * k)
        out[i:i + len(s)] += s[:len(out) - i]
    return out


os.makedirs(OUT, exist_ok=True)
sounds = {"tick": tone(880, .09, .025), "go": tone(1320, .25, .08), "pull": pull(), "baa": baa(),
          "win": seq([523, 659, 784, 1047], .1), "lose": seq([392, 330, 262], .18)}
for name, s in sounds.items():
    a, b = int(SR * .003), int(SR * .02)
    s[:a] *= np.linspace(0, 1, a); s[-b:] *= np.linspace(1, 0, b)
    s = s / np.abs(s).max() * .8
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((s * 32767).astype("<i2").tobytes())
