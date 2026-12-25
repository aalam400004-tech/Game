"""The glittery stone body of the counter: a Voronoi mosaic, drawn here (nothing from the internet)."""
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
W, H, S = 720, 900, 2; r = np.random.default_rng(11); g = 15 * S
ys, xs = np.mgrid[-g:H * S + g:g, -g:W * S + g:g]; p = np.c_[xs.ravel(), ys.ravel()] + r.uniform(-.46, .46, (xs.size, 2)) * g
Y, X = np.mgrid[0:H * S, 0:W * S]; d, i = cKDTree(p).query(np.c_[X.ravel(), Y.ravel()], k=2, workers=-1); i = i[:, 0]
pal = np.array([[14, 92, 100], [20, 124, 132], [31, 152, 160], [44, 178, 186], [78, 208, 212], [140, 240, 238]], float); c = pal[r.choice(6, len(p), p=[.16, .24, .26, .2, .1, .04])] * r.uniform(.9, 1.08, (len(p), 1))
e = np.clip((d[:, 1] - d[:, 0]) / (1.6 * S) - .35, 0, 1); q = p[i]; sh = 1 + .16 * np.clip(((q[:, 0] - X.ravel()) + (q[:, 1] - Y.ravel())) / g, -1, 1)
im = c[i] * sh[:, None] * e[:, None] + np.array([8, 48, 54]) * (1 - e[:, None])
Image.fromarray(np.clip(im, 0, 255).astype("uint8").reshape(H * S, W * S, 3)).resize((W, H), Image.LANCZOS).save("mosaic.png")
