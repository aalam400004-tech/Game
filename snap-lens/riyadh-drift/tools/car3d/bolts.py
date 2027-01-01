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
    a = np.cross(v[f[:n - 2, 1]] - v[f[:n - 2, 0]], v[f[:n - 2, 2]] - v[f[:n - 2, 0]])[:, 1].sum(); return v, f if a > 0 else f[:, ::-1]
def wheel(c, side, R=.326, W=.215, rim=.232, spokes=5, turn=0., style="blade", spread=5.6, fat=1.):
    """One wheel: tyre with grooves, deep rim, brake disc and twisted two-tone spokes. Faces +y; side -1 is its mirror"""
    h = W / 2; P = []; add = lambda part, m: P.append((part[0], part[1], m))
    groove = [(-h * .55, R), (-h * .55, R - .008), (-h * .45, R - .008), (-h * .45, R), (-.006, R + .001), (-.006, R - .008), (.006, R - .008), (.006, R + .001), (h * .45, R), (h * .45, R - .008), (h * .55, R - .008), (h * .55, R)]
    tyre = [(-h * .9, rim - .012), (-h * 1.02, rim + .02), (-h * 1.04, rim + .05), (-h * .97, R - .020), (-h * .86, R - .004)] + groove + [(h * .86, R - .004), (h * .97, R - .020), (h * 1.04, rim + .05), (h * 1.03, rim + .025), (h * .95, rim + .004), (h * .9, rim - .012)]
    add(lathe(tyre, 72), "tyre"); add(lathe([(h * .90, rim + .004), (h * .97, rim + .002), (h * .97, rim - .006), (h * .88, rim - .014)], 72), "rim"); add(lathe([(h * .88, rim - .014), (h * .2, rim - .030), (-h * .8, rim - .030), (-h * .8, .01)], 48), "rimdark"); add(lathe([(-h * .15, .155), (-h * .02, .155), (-h * .02, .07), (h * .1, .06), (h * .1, .0)], 48), "disc"); add(lathe([(h * .2, .062), (h * .72, .050), (h * .78, .034), (h * .74, .030), (h * .74, 0)], 32), "rimdark")
    pt = lambda r, a: (r * np.cos(a), r * np.sin(a)); d = np.pi / 180
    for k in range(spokes if style == "fine" else 0): # pairs of thin straight spokes
        a = turn + np.pi / 2 + 2 * np.pi * k / spokes; ro = rim - .010
        for e, w in ((-1, 1), (1, 1)): i, o = a + e * spread * d, a + e * (spread + (spread < 10)) * d; add(prism([pt(.050, i - 5.6 * fat * d), pt(.13, i - 4.0 * fat * d), pt(ro, o - 3.7 * fat * d), pt(ro, o + 3.7 * fat * d), pt(.13, i + 4.0 * fat * d), pt(.050, i + 5.6 * fat * d)], h * .45, [h * .74, h * .80, h * .93, h * .93, h * .80, h * .74]), "rim")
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
def under(ax, zc, r, s=None, h=.24):
    """Dark wheel houses and a floor, so nobody looks through the car"""
    P = []
    for x in ax:
        a = np.linspace(-.35, np.pi + .35, 81); arc = lambda y, k: np.stack([x + k * np.cos(a), np.broadcast_to(y, 81), zc + k * np.sin(a)], 1); rim = .85 if s is None else s.drop('side', np.stack([x + (r + .012) * np.cos(a), np.maximum(zc + (r + .012) * np.sin(a), .22)], 1))[:, 1] - .016; v, f = grid(np.array([arc(.50, .01), arc(.50, r + .004), arc(rim, r + .006)])); n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f = f if n[:, 1].sum() > 0 else f[:, ::-1]; P += both((v, f), "matt")
    lo, hi = min(ax), max(ax); return P + [(*box((0, 0, h), (4.2, 1.0, .06)), "matt"), (*box(((lo + hi) / 2, 0, h), (hi - lo - 2 * r - .02, 1.66, .06)), "matt")]

def pipe(c, r, l=.10, m="black"):
    """A tail pipe that looks backwards: one closed bar with a dark mouth"""
    c = np.array(c, float); return [(*tube([c + (l, 0, 0), c + (l / 2, 0, 0), c], r, 20), m), (*tube([c, c + (-.002, 0, 0), c + (-.004, 0, 0)], r * .72, 20), "gap")]
def tube(P, r, n=14, flat=1.):
    """A bar along a line of points, closed at both ends. flat: how wide against how high"""
    P = np.array(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); up = np.where(np.abs(T[:, 2:]) > .9, (1., 0, 0), (0, 0, 1.)); a = np.cross(T, up); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(a, T); t = np.linspace(0, 2 * np.pi, n + 1)[:-1]; r = np.broadcast_to(r, len(P))[:, None, None]
    R = P[:, None] + r * (np.cos(t)[None, :, None] * a[:, None] * flat + np.sin(t)[None, :, None] * b[:, None]); R = np.r_[np.repeat(P[:1, None], n, 1), R, np.repeat(P[-1:, None], n, 1)]; v, f = grid(R, close_v=True); q = v[f]; g = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); c = np.repeat(np.r_[P[:1], P, P[-1:]], n, 0); w = ((q - c[f]) * g[:, None]).sum(); return v, f if w > 0 else f[:, ::-1]

def ears(p):
    """Triangles of a flat outline that may also bend inwards"""
    p = np.array(p, float); i = list(range(len(p))); X = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); w = sum(p[j - 1][0] * p[j][1] - p[j][0] * p[j - 1][1] for j in i); i = i if w > 0 else i[::-1]; out = []
    while len(i) > 3:
        for k in range(len(i)):
            a, b, c = i[k - 1], i[k], i[(k + 1) % len(i)]
            if X(p[a], p[b], p[c]) > 1e-12 and not any(X(p[a], p[b], p[j]) >= 0 and X(p[b], p[c], p[j]) >= 0 and X(p[c], p[a], p[j]) >= 0 for j in i if j not in (a, b, c)): out.append((a, b, c)); i.pop(k); break
        else: i.pop(0)
    return out + [tuple(i)]
def slab(poly, lo, hi, axis="y"):
    """A plate cut to an outline, from lo to hi along an axis. outline in the other two axes (x,z / y,z / x,y)"""
    poly = np.array(poly, float); n = len(poly); t = np.array(ears(poly)); k = "xyz".index(axis); o = [j for j in range(3) if j != k]
    def put(h): v = np.zeros((n, 3)); v[:, o] = poly; v[:, k] = h; return v
    a, b = put(lo), put(hi); j = np.roll(np.arange(n), -1); i = np.arange(n); side = np.stack([a[i], a[j], b[j], a[i], b[j], b[i]], 1).reshape(-1, 3); v = np.r_[b, a, side]; m = np.arange(2 * n, 2 * n + len(side)).reshape(-1, 3); g = np.cross(b[t[:, 1]] - b[t[:, 0]], b[t[:, 2]] - b[t[:, 0]])[:, k].sum(); top = t if (g > 0) == (hi > lo) else t[:, ::-1]; f = np.r_[top, top[:, ::-1] + n, m]; q = v[m]; nn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); mid = q.mean(1); e = poly[j] - poly[i]; area = sum(poly[r - 1][0] * poly[r][1] - poly[r][0] * poly[r - 1][1] for r in range(n)); out = np.stack([e[:, 1], -e[:, 0]], 1) * np.sign(area); flip = (nn[:, o] * np.repeat(out, 2, 0)).sum(1) < 0; f[2 * len(t):][flip] = f[2 * len(t):][flip][:, ::-1]; return v, f
def turned(part, R, c=(0, 0, 0)): v, f = part; return v @ np.array(R, float).T + np.array(c), f
def steel(c, side, R=.40, W=.235, rim=.225):
    """A working wheel: chunky tyre, pressed steel dish with round holes, dark hub. Faces +y"""
    h = W / 2; out = []; prof = [(-h * .9, rim - .012), (-h * 1.0, rim + .03), (-h * 1.04, rim + .08), (-h * .98, R - .030), (-h * .82, R - .004), (-h * .5, R), (-h * .5, R - .011), (-h * .40, R - .011), (-h * .40, R), (-.012, R), (-.012, R - .011), (.012, R - .011), (.012, R), (h * .40, R), (h * .40, R - .011), (h * .5, R - .011), (h * .5, R), (h * .82, R - .004), (h * .98, R - .030), (h * 1.04, rim + .08), (h * 1.0, rim + .03), (h * .92, rim + .004), (h * .9, rim - .012)]
    P = [(lathe(prof, 72), "tyre"), (lathe([(h * .90, rim + .004), (h * .96, rim), (h * .94, rim - .010), (h * .55, rim - .022), (h * .40, rim - .045), (h * .55, .135), (h * .62, .115), (h * .60, .085), (h * .60, 0)], 64), "steel"), (lathe([(-h * .8, rim - .014), (-h * .8, 0)], 48), "rimdark"), (lathe([(h * .55, .062), (h * 1.02, .055), (h * 1.06, .040), (h * 1.06, 0)], 28), "rimdark")]
    for k in range(16): a = 2 * np.pi * k / 16; v, f = lathe([(h * .44, .0155), (h * .50 + .006, .0155), (h * .50 + .006, 0)], 14); P.append(((v + (.160 * np.cos(a), 0, .160 * np.sin(a)), f), "rimdark"))
    for k in range(5): a = 2 * np.pi * (k + .25) / 5; v, f = lathe([(h * .5, .012), (h * .74, .011), (h * .74, 0)], 8); P.append(((v + (.088 * np.cos(a), 0, .088 * np.sin(a)), f), "rimdark"))
    for (v, f), m in P: q = v[f]; g = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); k = (g[:, 1] * (q[:, :, 1].mean(1) > h * .42)).sum(); f = f if k > 0 else f[:, ::-1]; out.append((v * (1, side, 1) + np.array(c), f if side > 0 else f[:, ::-1], "wheel_" + m))
    return out
