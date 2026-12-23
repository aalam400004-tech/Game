#!/usr/bin/env python3
"""Synthesizes the lens sounds (44.1 kHz, mono, 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio")


def tone(f, d, tau):
    t = np.arange(int(SR * d)) / SR
    return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.exp(-t / tau)


def seq(notes, step):
    out = np.zeros(int(SR * (step * len(notes) + .45)))
    for k, f in enumerate(notes):
        s, i = tone(f, .5, .16), int(SR * step * k)
        out[i:i + len(s)] += s[:len(out) - i]
    return out


os.makedirs(OUT, exist_ok=True)
# tap: keys and delete, bloom: a flower is added, tie: bow chosen, done: finished bouquet
for name, s in {"tap": tone(1400, .06, .012), "bloom": seq([988, 1319], .05), "tie": seq([784, 988], .08), "done": seq([523, 659, 784, 1047], .1)}.items():
    a, b = int(SR * .003), int(SR * .02)
    s[:a] *= np.linspace(0, 1, a); s[-b:] *= np.linspace(1, 0, b)
    s = s / np.abs(s).max() * .8
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((s * 32767).astype("<i2").tobytes())
