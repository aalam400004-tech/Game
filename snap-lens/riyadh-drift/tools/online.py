"""python3 tools/online.py (after online.cjs): makes the reaction pictures light, and makes the horn: two reeds, 420 and 528 Hz, mono 16000 Hz, 0.5 s -> assets/sounds/horn.wav"""
import os, glob, wave, numpy as np
from PIL import Image
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../assets/"); total = 0
for f in sorted(glob.glob(H + "ui/react_*.png") + [H + "ui/tag_mine.png"]):
    Image.open(f).convert("RGBA").quantize(48, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f, optimize=True); total += os.path.getsize(f); print(os.path.basename(f), os.path.getsize(f))
R = 16000; n = int(R * .5); x = np.arange(n) / R; y = np.zeros(n)
for f0, a in ((420, 1), (528, .85)):
    f = f0 * (1 - .035 * np.exp(-x * 60)); ph = 2 * np.pi * np.cumsum(f) / R
    y += a * sum(g * np.sin(k * ph + k * k * .7) for k, g in ((1, .6), (2, .9), (3, 1), (4, .7), (5, .55), (6, .35), (7, .25), (8, .15)))
y = np.tanh(y * .55) * np.minimum(1, x * 120) * np.minimum(1, (x[-1] - x) * 16); y *= .7 / np.abs(y).max()
with wave.open(H + "sounds/horn.wav", "wb") as w: w.setparams((1, 2, R, 0, "NONE", "")); w.writeframes((y * 32767).astype("<i2").tobytes())
s = os.path.getsize(H + "sounds/horn.wav"); print("horn.wav", s, "| all", round((total + s) / 1024, 1), "KB")
