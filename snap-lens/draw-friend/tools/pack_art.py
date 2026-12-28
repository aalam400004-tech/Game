"""Shrinks drawn pictures in place, and makes the grain of the crayon: python pack_art.py folder"""
import sys, os
import numpy as np
from PIL import Image
import imagequant
D = sys.argv[1]
for f in sorted(os.listdir(D)):
    if f.endswith(".png") and f not in ("crayon.png", "white.png"): imagequant.quantize_pil_image(Image.open(os.path.join(D, f)).convert("RGBA"), dithering_level=1.0, max_colors=256).save(os.path.join(D, f), optimize=True)
# white with holes: along the line it repeats without a seam, across it the edges are rough
W, H = 256, 64; rng = np.random.default_rng(5); fx, fy = np.meshgrid(np.fft.fftfreq(W) * W, np.fft.fftfreq(H) * H)
def field(lo, hi, stretch=1): r = np.hypot(fx * stretch * H / W, fy); x = np.fft.ifft2(np.fft.fft2(rng.standard_normal((H, W))) * ((r > lo) & (r < hi))).real; return x / x.std()
y = np.abs((np.arange(H) + .5) / H * 2 - 1)[:, None]; edge = np.clip((.86 + .06 * field(1, 6) - y) * 9, 0, 1); holes = np.clip(1.25 + .55 * field(6, 26, .6) - .5 * y ** 2, .25, 1)
a = (edge * holes * 255).astype("u1"); Image.fromarray(np.dstack([np.full_like(a, 255)] * 3 + [a]), "RGBA").save(os.path.join(D, "crayon.png"), optimize=True)
