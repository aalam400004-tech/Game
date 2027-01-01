"""Carves a car out of a block from its three views (side, front, above), then wraps our drawings of windows, lamps and gaps around it.
Metres, front towards +X, one half is made and mirrored. Needs numpy, scipy, scikit-image, pillow."""
import numpy as np, math
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
from PIL import Image, ImageDraw, ImageFilter
def P(*k):
    """A smooth line through (x, value) points"""
    k = sorted(k); x, y = zip(*k); f = PchipInterpolator(x, y); return lambda t: f(np.clip(t, x[0], x[-1]))
def smax(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * k / 4
def smin(a, b, k): return -smax(-a, -b, k)
def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def inside(poly, a, b, soft=.01):
    """1 inside the outline, 0 outside, with a soft edge"""
    d = np.full(np.broadcast(a, b).shape, 9.); s = np.zeros(d.shape, bool); n = len(poly)
    for i in range(n):
        (x0, y0), (x1, y1) = poly[i], poly[(i + 1) % n]; ex, ey = x1 - x0, y1 - y0; t = np.clip(((a - x0) * ex + (b - y0) * ey) / (ex * ex + ey * ey + 1e-12), 0, 1); d = np.minimum(d, np.hypot(a - x0 - ex * t, b - y0 - ey * t)); c = (y0 > b) != (y1 > b); s ^= c & (a < ex * (b - y0) / (ey if abs(ey) > 1e-9 else 1e-9) + x0)
    return st(-soft, soft, np.where(s, d, -d))
def mesh(field, lo, hi, h):
    """Surface of field(x, y, z) <= 0, with its exact soft normals"""
    ax = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; X, Y, Z = np.meshgrid(*ax, indexing="ij", sparse=True); F = np.broadcast_to(field(X, Y, Z), [len(a) for a in ax]).astype(np.float32); F = gaussian_filter(F, .6, mode="nearest"); v, f, _, _ = marching_cubes(F, 0)
    g = np.stack([map_coordinates(d, v.T, order=1, mode="nearest") for d in np.gradient(gaussian_filter(F, .8, mode="nearest"))], 1); g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9; return v * h + np.array(lo), f, g
def mirror(v, f, n):
    """The other half; the seam in the middle is closed on y = 0"""
    v = v.copy(); n = n.copy(); s = v[:, 1] < .006; v[s, 1] = 0; n[s, 1] = 0; k = np.array([1, -1, 1]); return np.r_[v, v * k], np.r_[f, f[:, ::-1] + len(v)], np.r_[n, n * k]

class Sheet:
    """One drawing laid on the car: colour, and how it shines (rough, metal, glow) and how deep it lies"""
    def __init__(s, a0, a1, b0, b1, ppm=900):
        s.a, s.b, s.p = (a0, a1), (b0, b1), ppm; z = (int((a1 - a0) * ppm), int((b1 - b0) * ppm)); s.c = Image.new("RGBA", z, (0, 0, 0, 0)); s.m = Image.new("RGBA", z, (60, 0, 0, 0)); s.h = Image.new("L", z, 128); s.g = Image.new("L", z, 0); s.z = z
    def xy(s, pts): return [((a - s.a[0]) * s.p, (s.b[1] - b) * s.p) for a, b in pts]
    def put(s, draw, col, rough=.3, metal=0, glow=0, deep=None, see=0):
        k = 2; M = Image.new("L", (s.z[0] * k, s.z[1] * k), 0); draw(ImageDraw.Draw(M), k); M = M.resize(s.z, Image.LANCZOS); rgb = tuple(int(col[i:i + 2], 16) for i in (1, 3, 5))
        for im, c in ((s.c, rgb + (255,)), (s.m, (int(rough * 255), int(metal * 255), int(glow * 255), 255))): im.paste(Image.new("RGBA", s.z, c), (0, 0), M)
        s.g.paste(int(see * 255), (0, 0), M)
        if deep is not None: s.h.paste(int(128 + deep * 127), (0, 0), M)
        return s
    def poly(s, pts, mat, **k): return s.put(lambda d, q: d.polygon([(x * q, y * q) for x, y in s.xy(pts)], fill=255), **{**MAT[mat], **k})
    def line(s, pts, w, mat, **k):
        def f(d, q): p = [(x * q, y * q) for x, y in s.xy(pts)]; r = w * s.p * q / 2; d.line(p, fill=255, width=max(1, int(r * 2)), joint="curve"); [d.ellipse((x - r, y - r, x + r, y + r), fill=255) for x, y in (p[0], p[-1])]
        return s.put(f, **{**MAT[mat], **k})
    def fade(s, pts, mat, edge=.03, **k):
        """A shape with a soft edge"""
        def f(d, q): d.polygon([(x * q, y * q) for x, y in s.xy(pts)], fill=255); d._image.paste(d._image.filter(ImageFilter.GaussianBlur(edge * s.p * q)))
        return s.put(f, **{**MAT[mat], **k})
    def save(s, path): s.c.save(path + "_c.png"); s.m.save(path + "_m.png"); s.g.save(path + "_g.png"); s.h.filter(ImageFilter.GaussianBlur(1.1)).save(path + "_h.png")
MAT = dict(glass=dict(col="#0B0F13", rough=.03, deep=-.35, see=1), black=dict(col="#0A0B0D", rough=.12), matt=dict(col="#16171A", rough=.55), dark=dict(col="#050506", rough=.7, deep=-.6), gap=dict(col="#08090A", rough=.8, deep=-1), chrome=dict(col="#E4E8EC", rough=.08, metal=1, deep=.4), satin=dict(col="#A9AFB6", rough=.25, metal=1, deep=.3), lens=dict(col="#1A2026", rough=.03), lamp=dict(col="#FFFFFF", rough=.05, glow=.35), red=dict(col="#C20812", rough=.04, glow=.10), glow=dict(col="#F0141A", rough=.04, glow=.30), deepred=dict(col="#4C0408", rough=.03), clear=dict(col="#A4ABB2", rough=.06, metal=.7), amber=dict(col="#F07A12", rough=.05, glow=.08), plate=dict(col="#F4F4F0", rough=.35, deep=.3), silver=dict(col="#BFC5CC", rough=.1, metal=1))
def bow(*pts, n=14):
    """A curved outline through points (Catmull-Rom); a point given as (x, y, 1) stays a sharp corner"""
    p = [q[:2] for q in pts]; c = [len(q) > 2 for q in pts]; N = len(p); out = []
    for i in range(N - 1):
        a, b = np.array(p[i]), np.array(p[i + 1]); t0 = (b - a) if c[i] or i == 0 else (b - np.array(p[i - 1])) / 2; t1 = (b - a) if c[i + 1] or i + 2 == N else (np.array(p[i + 2]) - a) / 2
        for j in range(n): t = j / n; out.append(tuple((2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * t0 + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * t1))
    return out + [tuple(p[-1])]
def ring(*pts, n=14):
    """Closed curved outline"""
    c = [len(q) > 2 for q in pts]; i = c.index(True) if True in c else 0; q = pts[i:] + pts[:i]; return bow(*q, q[0], n=n)[:-1]

def ridge(x, z, pts, high, wide, a, b, soft=.25):
    """A pressed line in the sheet metal along pts, sharp on top, fading out at both ends"""
    return high * np.exp(-np.abs(z - P(*pts)(x)) / wide) * st(a, a + soft, x) * (1 - st(b - soft, b, x))
def body(k, h=.0105):
    """k: the numbers of one car. See cars3.py"""
    L = k["len"] / 2; ax = k["axles"]; R = k["r"]; top, roof, W, G = k["top"], k["roof"], k["wide"], k["glass"]; fx, bx = k["nose"], k["tail"]; cf, cb = k["round"]
    def field(x, y, z):
        sl = lambda f, t: (f(t + .01) - f(t - .01)) / .02
        t = (z - top(x) + k["crown"](x) * (y / .9) ** 2) / np.sqrt(1 + np.clip(sl(top, x), -3, 3) ** 2); w = W(x, z); 
        for a in ax: d = np.hypot(x - a, z - R); w = w + k["flare"] * (1 - st(k["arch"] + .01, k["arch"] + .1, d))
        for a, b, l in k["handles"]: w = w + .02 * np.maximum(0, 1 - ((x - a - l / 2) / (l / 2)) ** 4) * np.maximum(0, 1 - ((z - b) / .017) ** 2)
        s = y - w; f = smax(t, s, k["shoulder"]); dz = k.get("dz", 0); front = (x - fx(z + dz) + cf * np.abs(y / .9) ** 2.35 - k["relief"](y, z + dz)) * .9; back = (bx(z) + cb * np.abs(y / .9) ** 3 - x + k["relief_b"](y, z)) * .95
        f = smax(smax(f, front, k.get("rf", .07)), back, k.get("rb", .04)); f = smax(f, k["floor"](x) - z, .04)
        g = (z - roof(x + k["bend"] * (y / .7) ** 2 * np.sign(x - k["mid"]) * st(.15, .5, np.abs(x - k["mid"]))) + k.get("dome", .05) * (y / .6) ** 2) / np.sqrt(1 + np.clip(sl(roof, x), -2, 2) ** 2); g = smax(g, (y - G(x, z)) * .93, k["edge"]); g = np.maximum(g, .8 - z); g = np.maximum(g, np.maximum(x - k["cabin"][1], k["cabin"][0] - x)); g = smax(g, back, .05); f = smin(f, g, k.get("join", .03))
        for a in ax: f = smax(f, -np.maximum(np.hypot(x - a, z - R) - k["arch"], k["well"] - y), .012)
        return f
    v, f, n = mesh(field, (-L - .06, -.02, .1), (L + .06, k["w"] + .09, k["h"] + .05), h); v, f, n = mirror(v, f, n); return v, f, n
