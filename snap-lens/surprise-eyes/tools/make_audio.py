#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet.
The whistle is soft and low (330 to 780 Hz, no overtones to speak of), with three versions, so it does not tire the ear when repeated."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio")
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
def rise(a, b):  # slide whistle that follows the face growing
    d = .42; t = ax(d); u = t / d; f = a + (b - a) * u ** .8 + 9 * u * np.sin(2 * np.pi * 7 * t)
    return (osc(f) + .1 * osc(2 * f)) * np.minimum(t / .05, 1) * np.minimum((d - t) / .12, 1) ** 1.5
def wobble():  # the eyes shake 7 times a second
    d = .9; t = ax(d); return osc(300 + 45 * np.sin(2 * np.pi * 7 * t)) * (.6 + .4 * np.abs(np.sin(np.pi * 7 * t))) * np.minimum(t / .04, 1) * np.minimum((d - t) / .35, 1)
def back():  # rubber band: a low spring that settles
    d = .5; t = ax(d); f = 150 + 230 * np.exp(-t / .05) + 70 * np.exp(-t / .16) * np.sin(2 * np.pi * 13 * t)
    return (osc(f) + .3 * osc(2 * f) * np.exp(-t / .06)) * np.exp(-t / .13) * np.minimum(t / .004, 1)
os.makedirs(OUT, exist_ok=True)
for n, x, peak in (("rise_1", rise(330, 700), .32), ("rise_2", rise(370, 780), .3), ("rise_3", rise(300, 620), .34), ("wobble", wobble(), .22), ("back", back(), .5)):
    x = x / np.abs(x).max() * peak; k = 300; x[-k:] *= np.linspace(1, 0, k)
    f = np.abs(np.fft.rfft(x)) ** 2; q = np.fft.rfftfreq(len(x), 1 / SR)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(n, round(len(x) / SR, 2), "s; share above 2 kHz", f"{f[q > 2000].sum() / f.sum():.4f}")
