"""Everything that is bolted on: mirrors, handles, plates, fin, wheels. Each part is (points, triangles, material)"""
import numpy as np
def grid(P, close_u=False, close_v=False):
    """Triangles of a grid of points (rows, columns, 3)"""
    a, b = P.shape[:2]; i = np.arange(a * b).reshape(a, b); A = np.r_[i, i[:1]] if close_u else i; A = np.c_[A, A[:, :1]] if close_v else A; q = np.stack([A[:-1, :-1], A[1:, :-1], A[1:, 1:], A[:-1, 1:]], -1).reshape(-1, 4); return P.reshape(-1, 3), np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
def out_(v, f):
    """Turn a closed shape the right way out"""
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; return v, f if (np.cross(a, b) * c).sum() > 0 else f[:, ::-1]
def blob(c, r, p=2.5, n=28, lean=(0, 0)):
    """A rounded box (superellipsoid). lean: how much x moves with y and with z"""
    u, w = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, n // 2 + 1), np.linspace(-np.pi, np.pi, n + 1)[:-1], indexing="ij"); S = lambda a: np.sign(a) * np.abs(a) ** (2 / p); q = np.stack([S(np.cos(u)) * S(np.cos(w)), S(np.cos(u)) * S(np.sin(w)), S(np.sin(u))], -1) * r; q[..., 0] += lean[0] * q[..., 1] + lean[1] * q[..., 2]; v, f = grid(q, close_v=True); v, f = out_(v, f); return v + np.array(c), f
def both(part, mat): v, f = part; return [(v, f, mat), (v * (1, -1, 1), f[:, ::-1], mat)]
def fin(p, l, w, h):
    t = np.linspace(0, 1, 9); R = []
    for k in np.linspace(0, 1, 7): x0, x1 = l * (.5 - .95 * k ** 1.0), -l * (.5 + .06 * k); b = w * (1 - k) ** .7 + .002; X = x0 + (x1 - x0) * t; Y = b * np.sin(np.pi * np.clip(t, 0, 1) ** .6) ** .8; R.append(np.r_[np.stack([X, Y, np.full(9, h * k - .008)], 1), np.stack([X, -Y, np.full(9, h * k - .008)], 1)[::-1][1:-1]])
    v, f = grid(np.array(R), close_v=True); v, f = out_(v, f); return v + p, f
def box(c, s, r=None): v = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float) * np.array(s) / 2; q = np.array([(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); f = np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]]; v = v[f.ravel()]; f = np.arange(len(v)).reshape(-1, 3); v, f = out_(v, f); v = v @ r.T if r is not None else v; return v + np.array(c), f
def plate(two, face):
    """A number plate through two points of its edge (top, bottom), 52 x 11 cm"""
    a, b = two; c = (a + b) / 2; t = a - b; t = t * (1, 0, 1) / np.linalg.norm(t * (1, 0, 1)); n = np.array((t[2], 0, -t[0])) * (1 if face > 0 else -1); R = np.stack([n, (0, 1, 0), t], 1); c = np.array((c[0], 0, c[2])) + n * .012; return [(*box(c, (.012, .53, .125), R), "black"), (*box(c + n * .004, (.010, .515, .110), R), "plate")]
def lathe(prof, n=64):
    """prof: (distance outwards y, radius) -> round shape about the y axis"""
    a = np.linspace(0, 2 * np.pi, n + 1)[:-1]; p = np.array(prof, float); return grid(np.stack([p[:, 1, None] * np.cos(a), np.repeat(p[:, :1], n, 1), p[:, 1, None] * np.sin(a)], -1), close_v=True)
def prism(poly, y0, y1, side=.004):
    """An outline in the wheel's plane made solid; y1 (each point its own height) is the outer face"""
    poly = np.array(poly, float); n = len(poly); y1 = np.broadcast_to(y1, n); c = poly.mean(0); top = np.stack([poly[:, 0], y1, poly[:, 1]], 1); low = np.stack([poly[:, 0], np.full(n, y0), poly[:, 1]], 1); v = np.r_[top, top, low]; f = [(0, i, i + 1) for i in range(1, n - 1)] + [t for i in range(n) for j in ((i + 1) % n,) for t in ((n + i, 2 * n + i, 2 * n + j), (n + i, 2 * n + j, n + j))]; f = np.array(f)
    a = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][2]] - v[f[0][0]])[1]; return v, f if a > 0 else f[:, ::-1]
def wheel(c, side, R=.326, W=.215, rim=.232, spokes=5, turn=0., style="blade"):
    """One wheel: tyre with grooves, deep rim, brake disc and twisted two-tone spokes. Faces +y; side -1 is its mirror"""
    h = W / 2; P = []; add = lambda part, m: P.append((part[0], part[1], m))
    groove = [(-h * .55, R), (-h * .55, R - .008), (-h * .45, R - .008), (-h * .45, R), (-.006, R + .001), (-.006, R - .008), (.006, R - .008), (.006, R + .001), (h * .45, R), (h * .45, R - .008), (h * .55, R - .008), (h * .55, R)]
    tyre = [(-h * .9, rim - .012), (-h * 1.02, rim + .02), (-h * 1.04, rim + .05), (-h * .97, R - .020), (-h * .86, R - .004)] + groove + [(h * .86, R - .004), (h * .97, R - .020), (h * 1.04, rim + .05), (h * 1.03, rim + .025), (h * .95, rim + .004), (h * .9, rim - .012)]
    add(lathe(tyre, 72), "tyre"); add(lathe([(h * .90, rim + .004), (h * .97, rim + .002), (h * .97, rim - .006), (h * .88, rim - .014)], 72), "rim"); add(lathe([(h * .88, rim - .014), (h * .2, rim - .030), (-h * .8, rim - .030), (-h * .8, .01)], 48), "rimdark"); add(lathe([(-h * .15, .155), (-h * .02, .155), (-h * .02, .07), (h * .1, .06), (h * .1, .0)], 48), "disc"); add(lathe([(h * .2, .062), (h * .72, .050), (h * .78, .034), (h * .74, .030), (h * .74, 0)], 32), "rimdark")
    pt = lambda r, a: (r * np.cos(a), r * np.sin(a)); d = np.pi / 180
    for k in range(spokes if style == "fine" else 0): # pairs of thin straight spokes
        a = turn + np.pi / 2 + 2 * np.pi * k / spokes; ro = rim - .010
        for e, w in ((-1, 1), (1, 1)): i, o = a + e * 5.6 * d, a + e * 6.6 * d; add(prism([pt(.050, i - 5.6 * d), pt(.13, i - 4.0 * d), pt(ro, o - 3.7 * d), pt(ro, o + 3.7 * d), pt(.13, i + 4.0 * d), pt(.050, i + 5.6 * d)], h * .45, [h * .74, h * .80, h * .93, h * .93, h * .80, h * .74]), "rim")
    if style == "fine": add(lathe([(h * .4, .064), (h * .76, .060), (h * .79, .034), (h * .77, .030), (h * .77, 0)], 40), "rim")
    for k in range(spokes if style == "split" else 0): # two-tone split spokes: dark middle between two bright edges
        a = turn + np.pi / 2 + 2 * np.pi * k / spokes; ro = rim - .008
        add(prism([pt(.045, a - 34 * d), pt(.11, a - 17 * d), pt(ro, a - 17 * d), pt(ro, a + 17 * d), pt(.11, a + 17 * d), pt(.045, a + 34 * d)], h * .3, [h * .72, h * .74, h * .88, h * .88, h * .74, h * .72]), "rimdark")
        for e in (-1, 1): add(prism([pt(.050, a + e * 30 * d), pt(.105, a + e * 18.5 * d), pt(ro, a + e * 19.5 * d), pt(ro, a + e * 11 * d), pt(.11, a + e * 11 * d), pt(.060, a + e * 15 * d)][::e], h * .5, [h * .77, h * .80, h * .94, h * .94, h * .80, h * .77]), "rim")
    for k in range(5 if style != "blade" else 0): b = np.pi / 2 + (2 * k + 1) * np.pi / 5; q = pt(.030, b); v, f = lathe([(h * .6, .0055), (h * .83, .0055), (h * .83, 0)], 8); add((v + (q[0], 0, q[1]), f), "disc")
    for k in range(spokes if style == "blade" else 0):
        a = turn + np.pi / 2 + 2 * np.pi * k / spokes; ro = rim - .010
        # the dark arm under it, then the bright blade that opens towards the rim
        add(prism([pt(.040, a - 30 * d), pt(.12, a - 20 * d), pt(ro, a - 15 * d), pt(ro, a + 20 * d), pt(.12, a + 14 * d), pt(.040, a + 30 * d)], h * .2, [h * .70, h * .68, h * .80, h * .80, h * .68, h * .70]), "rimdark")
        add(prism([pt(.046, a - 24 * d), pt(.10, a - 11 * d), pt(.165, a - 3 * d), pt(ro, a - 7 * d), pt(ro + .001, a + 7 * d), pt(ro, a + 22 * d), pt(.150, a + 12 * d), pt(.085, a + 3 * d), pt(.046, a - 4 * d)], h * .5, [h * .76, h * .78, h * .84, h * .93, h * .93, h * .93, h * .84, h * .78, h * .76]), "rim")
        b = a + 36 * d; q = pt(.030, b); v, f = lathe([(h * .6, .0055), (h * .80, .0055), (h * .80, 0)], 8); add((v + (q[0], 0, q[1]), f), "disc")
    out = []
    for v, f, m in P:
        if m in ("rim", "rimdark", "tyre", "disc") and len(f) > 60: # lathes: turn them the right way out
            g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); q = v[f].mean(1); k = (g * (q * (1, 0, 1))).sum() + g[:, 1].sum() * .0; f = f if (g[:, 1] * (q[:, 1] > h * .6)).sum() > 0 else f[:, ::-1]
        out.append((v * (1, side, 1) + np.array(c), f if side > 0 else f[:, ::-1], "wheel_" + m))
    return out
def under(ax, zc, r, s=None):
    """Dark wheel houses and a floor, so nobody looks through the car"""
    P = []
    for x in ax:
        a = np.linspace(-.35, np.pi + .35, 81); arc = lambda y, k: np.stack([x + k * np.cos(a), np.broadcast_to(y, 81), zc + k * np.sin(a)], 1); rim = .85 if s is None else s.drop('side', np.stack([x + (r + .012) * np.cos(a), np.maximum(zc + (r + .012) * np.sin(a), .22)], 1))[:, 1] - .016; v, f = grid(np.array([arc(.50, .01), arc(.50, r + .004), arc(rim, r + .006)])); n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f = f if n[:, 1].sum() > 0 else f[:, ::-1]; P += both((v, f), "matt")
    lo, hi = min(ax), max(ax); return P + [(*box((0, 0, .24), (4.2, 1.0, .06)), "matt"), (*box(((lo + hi) / 2, 0, .24), (hi - lo - 2 * r - .02, 1.66, .06)), "matt")]

def pipe(c, r, l=.10):
    """A tail pipe that looks backwards"""
    v, f = lathe([(-l, r), (0, r), (.003, r - .003), (0, r - .006), (-l, r - .006)], 32); g, q = lathe([(-l * .6, r - .004), (-l * .6, 0)], 32); T = lambda v: np.stack([-v[:, 1], v[:, 0], v[:, 2]], 1) + np.array(c); return [(T(v), f, "chrome"), (T(v), f[:, ::-1], "chrome"), (T(g), q, "gap"), (T(g), q[:, ::-1], "gap")]
