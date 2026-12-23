#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(7)
ax = lambda d: np.arange(int(SR * d)) / SR
def band(n, lo, hi):  # circular band-passed noise, so a loop made of it has no seam
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(rng.standard_normal(n)); s *= np.exp(-((np.log(np.maximum(f, 1)) - np.log(np.sqrt(lo * hi))) / np.log(hi / lo) * 2) ** 2)
    x = np.fft.irfft(s, n); return x / x.std()
def pen():  # 1.6 s loop: nib scratching paper, pressure rising and falling with the strokes
    t = ax(1.6); w = lambda k, p: np.sin(2 * np.pi * k * t / 1.6 + p)
    press = np.clip(.55 + .3 * w(5, 0) + .2 * w(8, 1.1) + .12 * w(13, 2), .12, 1)
    return (band(len(t), 1800, 6500) + .35 * band(len(t), 500, 1400)) * press * (1 + .25 * np.clip(band(len(t), 40, 160), -2, 2))
def tap():
    t = ax(.09); return np.sin(2 * np.pi * (900 * t - 1800 * t * t)) * np.exp(-t / .016) + .25 * band(len(t), 2000, 7000) * np.exp(-t / .005)
def done():  # a pen flick, then two warm bells
    o = np.zeros(int(SR * 1.1)); t = ax(.16); o[:len(t)] += .3 * band(len(t), 2000, 7000) * np.sin(np.pi * t / .16) ** 2
    for at, f in ((.12, 783.99), (.24, 1174.66)):
        t = ax(1.1 - at - .001); i = int(at * SR); o[i:i + len(t)] += sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, a, d in ((1, 1, 5), (2, .35, 8), (3.01, .15, 13))) * np.minimum(t / .004, 1)
    o[-2000:] *= np.linspace(1, 0, 2000); return o
for name, peak in (("pen", .5), ("tap", .6), ("done", .7)):
    x = globals()[name](); x = np.clip(x / np.percentile(np.abs(x), 99.9) , -1, 1) * peak
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(name, round(len(x) / SR, 2), "s peak", round(float(np.abs(x).max()), 2), "seam", round(float(abs(x[0] - x[-1])), 3), "typical step", round(float(np.abs(np.diff(x)).mean()), 3))
