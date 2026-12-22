#!/usr/bin/env python3
"""Synthesizes the lens sounds (44.1 kHz, mono, 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio")


def tone(f, dur, tau, harm=(1, .3, .1)):
    t = np.arange(int(SR * dur)) / SR
    return sum(a * np.sin(2 * np.pi * f * (i + 1) * t) for i, a in enumerate(harm)) * np.exp(-t / tau)


def seq(notes, step, dur, tau):
    out = np.zeros(int(SR * (step * (len(notes) - 1) + dur)))
    for k, f in enumerate(notes):
        s, i = tone(f, dur, tau), int(SR * step * k)
        out[i:i + len(s)] += s[:len(out) - i]
    return out


SOUNDS = {
    "tick": tone(880, .09, .025),
    "go": tone(1320, .25, .08),
    "good": seq([784, 988, 1319], .09, .4, .14),
    "meh": seq([392, 311], .16, .35, .15),
    "end": seq([523, 659, 784, 1047], .12, .55, .2),
}
os.makedirs(OUT, exist_ok=True)
for name, s in SOUNDS.items():
    n_in, n_out = int(SR * .003), int(SR * .03)
    s[:n_in] *= np.linspace(0, 1, n_in)
    s[-n_out:] *= np.linspace(1, 0, n_out)
    s = s / np.abs(s).max() * .8
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((s * 32767).astype("<i2").tobytes())
    print(name, f"{len(s) / SR:.2f}s")
