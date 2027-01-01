"""Cuts lamps, windows and gaps into a smooth car skin. Outlines are traced on the catalogue picture and land on the surface through the solved camera"""
import numpy as np, sys, os
import os; sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../car")); from fit import project
from scipy.spatial import cKDTree
def bow(pts, n=10):
    """A smooth line through points; a third number 1 makes a sharp corner"""
    p = [np.array(q[:2], float) for q in pts]; c = [len(q) > 2 for q in pts]; N = len(p); out = []
    for i in range(N - 1):
        a, b = p[i], p[i + 1]; t0 = (b - a) if c[i] or i == 0 else (b - p[i - 1]) / 2; t1 = (b - a) if c[i + 1] or i + 2 == N else (p[i + 2] - a) / 2
        for j in range(n): t = j / n; out.append((2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * t0 + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * t1)
    return np.array(out + [p[-1]])
def ring(pts, n=10):
    c = [len(q) > 2 for q in pts]; i = c.index(True) if True in c else 0; q = list(pts[i:]) + list(pts[:i]); return bow(q + [q[0]], n)[:-1]
X2 = lambda a, b: a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Skin:
    ends = (-1.5, 1.5) # how far back / forward the tail and the nose begin
    def __init__(s, v, n, f, cams):
        keep = (v[f][:, :, 1] > -1e-6).all(1); f = f[keep]; u, i = np.unique(f, return_inverse=True); s.v, s.n, s.f = v[u].copy(), n[u].copy(), i.reshape(-1, 3); s.v[np.abs(s.v[:, 1]) < 1e-6, 1] = 0; s.m = np.zeros(len(s.f), int); s.mats = ["paint"]; s.cams = cams; s.v0 = s.v.copy(); s.n0 = s.n.copy(); s.f0 = s.f.copy(); s.cache = {}
    # picture -> surface
    def screen(s, w):
        if w not in s.cache: p = np.array(s.cams[w + "_cam"]); k = (1, float(s.cams[w + "_side"]), 1); q, d = project(p, s.v0 * k); s.cache[w] = (q - np.array(s.cams['crop'])['BF'.index(w)]) * 3, d
        return s.cache[w]
    def cast(s, w, pts):
        q, d = s.screen(w); T = q[s.f0]; lo, hi = T.min(1), T.max(1); out = []
        for p in np.array(pts, float):
            i = np.where((lo <= p + .01).all(1) & (hi >= p - .01).all(1))[0]; a, b, c = T[i, 0], T[i, 1], T[i, 2]; D = X2(b - a, c - a); D = np.where(np.abs(D) < 1e-9, 1e-9, D); l1 = X2(c - b, p - b) / D; l2 = X2(a - c, p - c) / D; l3 = 1 - l1 - l2; ok = (l1 > -1e-4) & (l2 > -1e-4) & (l3 > -1e-4)
            if not ok.any(): out.append(None); continue
            i, L = i[ok], np.stack([l1, l2, l3], 1)[ok]; z = (L * d[s.f0[i]]).sum(1); k = z.argmin(); out.append(L[k] @ s.v0[s.f0[i[k]]])
        good = [j for j, o in enumerate(out) if o is not None]
        if not good: raise SystemExit("line misses the car")
        return np.array([out[min(good, key=lambda g: abs(g - j))] for j in range(len(out))])
    def drop(s, plane, pts, side=1):
        """Points given in metres on a flat view -> surface. plane: side (x,z), top (x,y), back or front (y,z)"""
        ax = dict(side=(0, 2), top=(0, 1), back=(1, 2), front=(1, 2))[plane]; look = dict(side=(1, 1), top=(2, 1), back=(0, -1), front=(0, 1))[plane]; T = s.v0[s.f0][:, :, ax]; lo, hi = T.min(1), T.max(1); out = []
        for p in pts:
            p = np.array((abs(p[0]) if plane in ("back", "front") else p[0], abs(p[1]) if plane == "top" else p[1])); i = np.where((lo <= p + 1e-4).all(1) & (hi >= p - 1e-4).all(1))[0]; a, b, c = T[i, 0], T[i, 1], T[i, 2]; D = X2(b - a, c - a); D = np.where(np.abs(D) < 1e-12, 1e-12, D); l1 = X2(c - b, p - b) / D; l2 = X2(a - c, p - c) / D; L = np.stack([l1, l2, 1 - l1 - l2], 1); ok = (L > -1e-3).all(1)
            if not ok.any(): out.append(None); continue
            i, L = i[ok], L[ok]; z = (L * s.v0[s.f0[i]][:, :, look[0]]).sum(1) * look[1]; k = z.argmax(); out.append(L[k] @ s.v0[s.f0[i[k]]])
        good = [j for j, o in enumerate(out) if o is not None]; return np.array([out[min(good, key=lambda g: abs(g - j))] for j in range(len(out))])
    # distances on the skin, measured on the untouched surface
    def dist(s, line, closed=False):
        L = np.r_[line, line[:1]] if closed else line; t = [L[:1]]
        for a, b in zip(L[:-1], L[1:]): k = max(1, int(np.linalg.norm(b - a) / .003)); t.append(a + (b - a) * (np.arange(1, k + 1) / k)[:, None])
        t = np.concatenate(t); d, i = cKDTree(t).query(s.v0, distance_upper_bound=.25); i = np.clip(i, 1, len(t) - 2); a, b = t[i - 1], t[i + 1]; e = b - a; u = np.clip(((s.v0 - a) * e).sum(1) / ((e * e).sum(1) + 1e-12), 0, 1); w = s.v0 - a - e * u[:, None]; d2 = np.linalg.norm(w, axis=1); past = (d2 > .004) & (((i <= 1) & (((s.v0 - t[0]) * (t[1] - t[0])).sum(1) < 0)) | ((i >= len(t) - 2) & (((s.v0 - t[-1]) * (t[-1] - t[-2])).sum(1) > 0))) & (not closed); s.sign = np.where(((w * np.cross(e, s.n0)).sum(1) >= 0) | past, 1., -1.); return np.where(d < .2, np.minimum(d, d2), .25)
    def inside(s, poly, pts):
        r = np.zeros(len(pts), bool); x, y = pts.T; P = np.r_[poly, poly[:1]]
        for (a, b), (c, d) in zip(P[:-1], P[1:]): k = (b > y) != (d > y); r ^= k & (x < a + (y - b) * (c - a) / (d - b if d != b else 1e-12))
        return r
    def area(s, view, pts, mid=False, plane=None, where=None):
        """Signed distance to an outline (+ inside). view B/F: traced pixels; else metres. mid: the outline is half of a shape that crosses the middle"""
        q = bow(pts) if mid else ring(pts)
        if view in "BF": L = s.cast(view, q); vis = s.seen(view)
        else: L = s.drop(view, q); plane = view; vis = np.ones(len(s.v0), bool)
        ax = dict(side=(0, 2), top=(0, 1), back=(1, 2), front=(1, 2))[plane] if plane else None
        if mid:
            L[0, 1] = L[-1, 1] = 0; d = s.dist(L)
            o = L[:, ax].copy(); k = np.array((1, -1)) if plane == "top" else np.array((-1, 1)); poly = np.r_[o, o[::-1] * k]; r = s.inside(poly, s.v0[:, ax])
        else:
            d = s.dist(L, True); r = s.inside(L[:, ax], s.v0[:, ax]) if plane else s.inside(q, s.screen(view)[0])
        N = s.n0; face = dict(side=N[:, 1] > .1, top=N[:, 2] > .1, back=(N[:, 0] < -.05) & (s.v0[:, 0] < s.ends[0]), front=(N[:, 0] > .05) & (s.v0[:, 0] > s.ends[1])).get(plane, vis); r &= face
        r &= ((s.v0 > L.min(0) - .08) & (s.v0 < L.max(0) + .08)).all(1) # not what merely lies behind it in the picture
        if where is not None: r &= where(s.v0)
        return np.where(r, d, -d)
    def seen(s, w): p = np.array(s.cams[w + "_cam"]); import math; from scipy.spatial.transform import Rotation as Ro; R = Ro.from_rotvec(p[:3]).as_matrix(); c = -R.T @ p[3:6] * (1, float(s.cams[w + "_side"]), 1); return ((c - s.v0) * s.n0).sum(1) > 0
    def line(s, view, pts, closed=False):
        q = ring(pts) if closed else bow(pts); L = s.cast(view, q) if view in "BF" else s.drop(view, q)
        if not closed and abs(L[-1, 1]) < .05: L = np.r_[L[:-1], [L[-1] * (1, 0, 1)], (L[-6:-1] * (1, -1, 1))[::-1]] # runs on over the middle
        return s.dist(L, closed)
    # cutting
    def split(s, h, near=None):
        r = s.split_(h, near); return r
    def split_(s, h, near=None):
        """Cuts every triangle along h = 0, so an edge is exactly where it should be. near: cut only where this is under 4 cm"""
        h = np.where(np.abs(h) < 4e-4, 0, h); g = np.sign(h)[s.f]; cut = (g.min(1) < 0) & (g.max(1) > 0)
        if near is not None: cut &= near[s.f].min(1) < .04
        if not cut.any(): return s
        F = s.f[cut]; mm = s.m[cut]; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel().reshape(3, -1).T; x = np.sign(h[u[:, 0]]) * np.sign(h[u[:, 1]]) < 0
        if near is not None: x &= near[u].max(1) < .04
        ix = np.full(len(u), -1); ix[x] = len(s.v) + np.arange(x.sum()); a, b = u[x].T; t = (h[a] / (h[a] - h[b]))[:, None]; mix = lambda A: np.r_[A, A[a] * (1 - t) + A[b] * t]
        s.v, s.v0, s.n, s.n0 = mix(s.v), mix(s.v0), mix(s.n), mix(s.n0); s.h = mix(s.h[:, None])[:, 0] if getattr(s, 'h', None) is not None and len(s.h) == len(h) else None; s.n0 /= np.linalg.norm(s.n0, axis=1, keepdims=True); X = ix[inv]; c = X >= 0; k = c.sum(1); new, nm = [F[k == 0]], [mm[k == 0]]
        q = np.where(k == 1)[0]; e = c[q].argmax(1); A, B, C = F[q, e], F[q, (e + 1) % 3], F[q, (e + 2) % 3]; Y = X[q, e]; new += [np.stack([A, Y, C], 1), np.stack([Y, B, C], 1)]; nm += [mm[q]] * 2
        q = np.where(k == 2)[0]; e = (c[q].argmin(1) + 2) % 3; A, B, C = F[q, e], F[q, (e + 1) % 3], F[q, (e + 2) % 3]; Y, Z = X[q, e], X[q, (e + 2) % 3]; new += [np.stack([A, Y, Z], 1), np.stack([Y, B, C], 1), np.stack([Y, C, Z], 1)]; nm += [mm[q]] * 3
        s.f = np.r_[s.f[~cut], np.concatenate(new)]; s.m = np.r_[s.m[~cut], np.concatenate(nm)]; s.cache = {}; s.f0 = s.f; return s
    def mat(s, name):
        if name not in s.mats: s.mats.append(name)
        return s.mats.index(name)
    def side_of(s, h): return h[s.f].sum(1) > 0
    def push(s, d): s.v = s.v - s.n0 * d[:, None]
    def region(s, field, name=None, deep=0., wall=.003, soft=0, only=None):
        """field: a function giving the signed distance. The inside gets the material and sinks by deep (metres) over a small wall"""
        wall = min(wall, max(abs(deep) * .7, .0008))
        s.h = field(); s.split(s.h, np.abs(s.h) * .5) # the distance travels with the new points, so every edge stays one clean line
        if deep and not soft: s.split(s.h - wall, np.abs(s.h) * .5)
        h = s.h
        if name is not None:
            k = s.side_of(h); k = k & only(s) if only else k; s.m[k] = s.mat(name)
        if deep: s.push(deep * (np.clip(h / wall, 0, 1) if not soft else smooth(0, soft, h)))
        return s
    def gap(s, field, w=.0022, deep=.008, name="gap"):
        """A narrow gap between two panels, with softly rolled edges"""
        d = field(); s.h = d * s.sign
        for k in (0, w, -w, w * .55, -w * .55): s.split(s.h - k, np.abs(s.h) * .75)
        h = np.abs(s.h); s.push(deep * np.interp(h, (w * .55, w), (1, 0))); k = (h[s.f].mean(1) < w * .8); s.m[k] = s.mat(name); return s
    def strip(s, field, w, high, name):
        """A moulding that stands a little proud of the skin"""
        d = field(); s.h = d * s.sign
        for k in (0, w, -w, w * .6, -w * .6): s.split(s.h - k, np.abs(s.h) * .75)
        h = np.abs(s.h); s.push(-high * np.interp(h, (w * .6, w), (1, 0))); k = h[s.f].mean(1) < w * .9; s.m[k] = s.mat(name); return s
    def fold(s, field, high, wide):
        """A pressed line in the metal: sharp on top, soft to both sides"""
        s.push(-high * np.exp(-(field() / wide) ** 2)); return s
    def fine(s, where, step):
        """Smaller triangles in one place"""
        for ax in (1, 2, 0):
            a = s.v0[where(s.v0)][:, ax]
            if not len(a) or ax == 0 and np.ptp(a) < .1: continue
            for c in np.arange(a.min() + step / 2, a.max(), step): s.split(s.v0[:, ax] - c, np.where(where(s.v0), 0., 1.))
        return s
    def whole(s):
        """Both halves"""
        k = len(s.v); md = np.abs(s.v0[:, 1]) < 1e-6; s.v[md, 1] = 0; ix = np.where(md, np.arange(k), k + np.cumsum(~md) - 1); v = np.r_[s.v, s.v[~md] * (1, -1, 1)]; f = np.r_[s.f, ix[s.f][:, ::-1]]; return v, f, np.r_[s.m, s.m]

def honey(y, z, r, wide, bar):
    """Honeycomb: + inside the holes. r: half the height of a hole, wide: how much longer it is than high"""
    R = r * 2 / 3 ** .5; a = y / wide; best = np.full(len(y), -1e9)
    i0 = np.round(a / (1.5 * R))
    for di in (-1, 0, 1): i = i0 + di; off = r * (i % 2); j = np.round((z - off) / (2 * r)); da = np.abs(a - 1.5 * R * i); db = np.abs(z - off - 2 * r * j); best = np.maximum(best, r - np.maximum(db, db / 2 + da * 3 ** .5 / 2))
    return best - bar
def net(s, G, field, step, where, deep=.028, edge=.010, mat="matt"):
    """Cuts a pattern of holes into an area G"""
    s.fine(where, step); s.h = np.minimum(field(s.v0), G() - edge); near = lambda: -np.minimum(G(), 0); s.split(s.h, near()); s.split(s.h - .005, near()); h = s.h; k = h[s.f].mean(1) > 0; s.m[k] = s.mat(mat); s.push(deep * np.clip(h / .005, 0, 1))
def arches(s, xs, zc, r):
    for x in xs:
        s.h = np.where(s.v0[:, 1] > .45, r - np.hypot(s.v0[:, 0] - x, s.v0[:, 2] - zc), -1.); s.split(s.h); k = s.side_of(s.h); s.f = s.f[~k]; s.m = s.m[~k]; s.f0 = s.f; s.push(-.006 * np.exp(np.minimum(s.h, 0) / .018) * (s.h < .02))
def tools(s):
    """Short names used by every car's details()"""
    return (lambda *p, **k: (lambda: s.area("B", p, **k))), (lambda *p, **k: (lambda: s.area("F", p, **k))), (lambda *p, **k: (lambda: s.line("B", p, **k))), (lambda *p, **k: (lambda: s.line("F", p, **k))), (lambda *p, where=None: (lambda: s.area("top", p, mid=True, where=where)))

def onside(s, *parts):
    """An outline on the car's side, each stretch traced in the view that sees it best: ("F", points), ("B", points) -> points in metres"""
    out = []
    for w, p in parts: L = s.cast(w, [q[:2] for q in p]); out += [(a[0], a[2], *q[2:]) for a, q in zip(L, p)]
    return lambda: s.area("side", out)
def swell(s, pts, high, up, down, a, b, fa=.3, fb=.3):
    """A long soft rise (high > 0) or hollow along a line (x, z) on the side, fading out at both ends"""
    from scipy.interpolate import PchipInterpolator as PC
    x, y, z = s.v0.T; p = sorted(pts); t = z - PC(*zip(*p))(np.clip(x, p[0][0], p[-1][0])); w = np.clip((x - a) / fa, 0, 1) * np.clip((b - x) / fb, 0, 1); w = w * w * (3 - 2 * w); s.push(-high * np.exp(-(t / np.where(t > 0, up, down)) ** 2) * w * np.clip((s.n0[:, 1] - .3) / .3, 0, 1))
