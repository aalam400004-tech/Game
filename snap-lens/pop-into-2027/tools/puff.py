"""How high each point of the puffed-up 2027 stands: python3 puff.py font.ttf out.npy   (needs scipy)"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
S = 420; f = ImageFont.truetype(sys.argv[1], S); W, H = 1300, 460; im = Image.new("L", (W, H)); d = ImageDraw.Draw(im); x = 30
for c in "2027": b = d.textbbox((0, 0), c, font=f); d.text((x - b[0], 60 - d.textbbox((0, 0), "0", font=f)[1]), c, 255, font=f); x += b[2] - b[0] + 40
a = np.asarray(im) > 127
a = nd.gaussian_filter(nd.binary_dilation(a, nd.generate_binary_structure(2, 1), 13).astype(float), 7) > .5  # fat, with soft corners
e = nd.distance_transform_edt(a); R = 58; u = np.clip(e / R, 0, 1); h = R * np.sqrt(1 - (1 - u) ** 2) * 1.15
s = nd.gaussian_filter(h, 5); h = np.where(a, s * np.clip(e / 6, 0, 1) ** .5, -1); ys, xs = np.where(a); np.save(sys.argv[2], h[ys.min() - 2:ys.max() + 3, xs.min() - 2:xs.max() + 3])
