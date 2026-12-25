#!/usr/bin/env python3
"""Synthesizes the sounds (44.1 kHz mono 16-bit WAV). Nothing from the internet."""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Assets", "Audio"); rng = np.random.default_rng(5)
ax = lambda d: np.arange(int(SR * d)) / SR
osc = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > lo) & (f < hi)), n); return x / x.std()
def mix(d, *parts):
    o = np.zeros(int(SR * d))
    for at, x in parts: i = int(at * SR); x = x[: len(o) - i]; o[i:i + len(x)] += x
    return o
def note(f, d, k=5.0, h=((1, 1), (2, .4), (3, .2))):
    t = ax(d); return sum(a * np.sin(2 * np.pi * f * m * t) for m, a in h) * np.exp(-t * k) * np.minimum(t / .005, 1)
def tick(): return note(1046.5, .16, 26)
def pigeon():  # wing flaps then two cartoon coos
    flap = lambda: noise(int(SR * .07), 300, 2600) * np.sin(np.pi * ax(.07) / .07) ** 2 * .5
    def coo(d): t = ax(d); return osc(430 + 90 * np.sin(np.pi * t / d) + 14 * np.sin(2 * np.pi * 26 * t)) * np.sin(np.pi * t / d) ** .7
    return mix(1.15, *[(i * .085, flap()) for i in range(5)], (.42, coo(.22)), (.7, coo(.38)))
def pop(): t = ax(.5); return noise(len(t), 200, 9000) * np.exp(-t / .018) + 1.6 * osc(70 + 260 * np.exp(-t / .02)) * np.exp(-t / .07)
def tickle():  # rising squeaky giggle
    def ha(f): t = ax(.1); return osc(f * (1 + .25 * np.sin(np.pi * t / .1))) * np.sin(np.pi * t / .1)
    return mix(1.0, *[(i * .125, ha(620 + 70 * i)) for i in range(7)])
def llama():  # nasal bleat with a wobble
    t = ax(.95); f = 250 + 60 * np.sin(np.pi * t / .95) + 26 * np.sin(2 * np.pi * 9 * t); x = sum(osc(f * m) * a for m, a in ((1, .6), (2, 1), (3, .9), (4, .5), (6, .3)))
    return x * (.65 + .35 * np.sin(2 * np.pi * 9 * t)) * np.minimum(t / .05, 1) * np.minimum((.95 - t) / .2, 1)
def shutter(): c = lambda: noise(int(SR * .03), 1500, 9000) * np.exp(-ax(.03) / .006); t = ax(.2); return mix(.3, (0, c()), (.075, c() * .8), (.02, .25 * noise(len(t), 600, 2500) * np.exp(-t / .05)))
def ruined():  # "wah wah wah waaah" that turns into a boing
    def wah(f, d): t = ax(d); return sum(osc(f * (1 - .05 * t / d) * m + 0 * t) * a for m, a in ((1, 1), (2, .6), (3, .45), (4, .25))) * (.55 + .45 * np.sin(np.pi * t / d)) * np.minimum(t / .02, 1) * np.minimum((d - t) / .04, 1)
    t = ax(.45); return mix(1.75, (0, wah(311, .26)), (.29, wah(293.7, .26)), (.58, wah(277.2, .26)), (.87, wah(261.6, .5)), (1.3, 1.6 * osc(200 + 130 * np.exp(-t / .15) * np.sin(2 * np.pi * 12 * t)) * np.exp(-t / .15)))
def frozen(): return mix(1.4, *[(i * .09, note(f, .9, 6, ((1, 1), (2.76, .35), (5.4, .12)))) for i, f in enumerate((1318.5, 1568, 1975.5, 2637))], (0, .12 * noise(int(SR * .7), 5000, 11000) * np.exp(-ax(.7) / .2)))
def tap(): t = ax(.08); return osc(900 - 3500 * t) * np.exp(-t / .016)
os.makedirs(OUT, exist_ok=True)
for n in ("tick", "pigeon", "pop", "tickle", "llama", "shutter", "ruined", "frozen", "tap"):
    x = globals()[n](); x = x / np.abs(x).max() * .8; k = min(200, len(x) // 8); x[-k:] *= np.linspace(1, 0, k)
    with wave.open(os.path.join(OUT, n + ".wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    print(n, round(len(x) / SR, 2), "s rms", round(float(np.sqrt((x ** 2).mean())), 3))
