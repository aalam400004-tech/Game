"""Turns font glyphs into pen paths with pressure: each path is [[x, y, radius], ...] in font units/1000, y up."""
import numpy as np, freetype, uharfbuzz as hb
from skimage.morphology import skeletonize
from scipy.ndimage import distance_transform_edt, gaussian_filter1d, label, convolve
PX = 420  # raster pixels per em
class Font:
    def __init__(s, path, smooth=5, prune=1.5, calt=True):
        s.calt = calt; s.arabic = any(t in path for t in ('Lateef', 'Mirza'))
        s.ft = freetype.Face(path); s.ft.set_pixel_sizes(PX, PX)
        s.hb = hb.Font(hb.Face(hb.Blob.from_file_path(path))); s.upem = s.hb.face.upem
        s.cache = {}; s.smooth = smooth; s.prune = prune
    def shape(s, text):
        b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
        hb.shape(s.hb, b, {"liga": False, "dlig": False, "calt": s.calt}); x = 0; out = []
        for i, p in zip(b.glyph_infos, b.glyph_positions):
            out.append((i.codepoint, i.cluster, (x + p.x_offset) / s.upem, p.y_offset / s.upem)); x += p.x_advance
        return out, x / s.upem
    def glyph(s, gid):
        if gid not in s.cache: s.cache[gid] = s.trace(gid)
        return s.cache[gid]
    def trace(s, gid):
        s.ft.load_glyph(gid, freetype.FT_LOAD_RENDER | freetype.FT_LOAD_NO_HINTING); g = s.ft.glyph; bm = g.bitmap
        if not bm.width: return {"strokes": [], "dots": [], "marks": []}
        a = np.array(bm.buffer, np.uint8).reshape(bm.rows, bm.pitch)[:, :bm.width] > 127
        a = np.pad(a, 6); ox, oy = g.bitmap_left - 6, g.bitmap_top + 6
        dist = distance_transform_edt(a); blobs, n = label(a, np.ones((3, 3))); strokes, dots, marks = [], [], []; big = max(((blobs == k).sum() for k in range(1, n + 1)), default=0); rows = {k: np.nonzero((blobs == k).any(1))[0] for k in range(1, n + 1)}; main = [k for k, r in rows.items() if (oy - r[0]) / PX > .03 and (oy - r[-1]) / PX < .06]; isdot = s.isdot(gid)
        conv = lambda p: [[(q[1] + ox) / PX, (oy - q[0]) / PX, q[2] / PX] for q in p]
        for k in range(1, n + 1):
            m = blobs == k; ys, xs = np.nonzero(m)
            if len(ys) < 12: continue
            h, w = np.ptp(ys) + 1, np.ptp(xs) + 1; rmax = dist[m].max()
            if max(h, w) < rmax * 3.4 and rmax * 2 > .45 * min(h, w): dots.append(conv([[ys.mean(), xs.mean(), np.sqrt(len(ys) / np.pi)]])[0]); continue
            (marks if isdot or (s.arabic and main and k not in main) or (not s.arabic and len(ys) < .6 * big) else strokes).extend(conv(p) for p in s.graph(skeletonize(m), dist))
        return {"strokes": strokes, "dots": dots, "marks": marks}
    def isdot(s, gid):
        return s.hb.get_glyph_h_advance(gid) == 0
    def graph(s, sk, dist):
        px = set(map(tuple, np.argwhere(sk)))
        N = [(0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)]
        def nb(q):
            o = [(q[0] + a, q[1] + b) for a, b in N[:4] if (q[0] + a, q[1] + b) in px]
            for a, b in N[4:]:
                r = (q[0] + a, q[1] + b)
                if r in px and (q[0] + a, q[1]) not in px and (q[0], q[1] + b) not in px: o.append(r)
            return o
        def edges():
            deg = {q: len(nb(q)) for q in px}; nodes = {q for q in px if deg[q] != 2}; seen = set(); E = []
            for n0 in nodes:
                for r in nb(n0):
                    if (n0, r) in seen: continue
                    path = [n0, r]
                    while path[-1] not in nodes:
                        c = [t for t in nb(path[-1]) if t != path[-2]]
                        if not c: break
                        path.append(c[0])
                    seen.add((n0, r)); seen.add((path[-1], path[-2])); E.append(path)
            used = {q for e in E for q in e}
            for q in sorted(px - used):  # closed loops with no node
                if q in used or len(nb(q)) < 2: continue
                path = [q, nb(q)[0]]
                while path[-1] != q:
                    c = [t for t in nb(path[-1]) if t != path[-2]]
                    if not c or len(path) > 9999: break
                    path.append(c[0])
                used |= set(path); E.append(path)
            return E, deg
        for _ in range(4):  # remove the little whiskers a skeleton grows at blunt pen ends and corners
            E, deg = edges(); cut = set()
            for e in E:
                a, b = deg.get(e[0], 0), deg.get(e[-1], 0)
                if (a == 1) != (b == 1):
                    tip, base = (e[0], e[-1]) if a == 1 else (e[-1], e[0])
                    if len(e) < s.prune * dist[base] + 2: cut |= set(e) - {base}
            if not cut: break
            px -= cut
        E, deg = edges()
        E = [e for e in E if len(e) > 2 or len(E) == 1]
        # pass straight through crossings: join the two edges that continue each other best
        ends = {}
        for i, e in enumerate(E):
            for side in (0, 1): ends.setdefault(e[0] if side == 0 else e[-1], []).append((i, side))
        keys = list(ends); group = {k: k for k in keys}
        def find(k):
            while group[k] != k: k = group[k]
            return k
        for i, k in enumerate(keys):
            for j in keys[i + 1:]:
                if deg.get(k, 0) > 2 and deg.get(j, 0) > 2 and np.hypot(k[0] - j[0], k[1] - j[1]) < max(3, .9 * dist[k]): group[find(k)] = find(j)
        merged = {}
        for k in keys: merged.setdefault(find(k), []).extend(ends[k])
        def out(i, side):
            e = E[i] if side == 0 else E[i][::-1]; n = min(len(e) - 1, max(8, int(1.8 * dist[e[0]]))); v = np.subtract(e[n], e[min(3, n - 1) if n > 3 else 0]); return v / (np.linalg.norm(v) or 1)
        link = {}
        for k, L in merged.items():
            pairs = sorted((float(np.dot(out(*a), out(*b))), a, b) for x, a in enumerate(L) for b in L[x + 1:] if a != b)
            for d, a, b in pairs:
                if d < -.25 and a not in link and b not in link: link[a] = b; link[b] = a
        done = set(); res = []
        def walk(i, side):
            p = []
            while i not in done:
                done.add(i); e = E[i] if side == 0 else E[i][::-1]; p += e; nx = link.get((i, 1 - side))
                if not nx: break
                i, side = nx
            return p
        for i in range(len(E)):
            for side in (0, 1):
                if i not in done and (i, side) not in link: res.append(walk(i, side))
        for i in range(len(E)):
            if i not in done: res.append(walk(i, 0))
        final = []
        for p in res:
            q = np.array([[a, b, dist[a, b]] for a, b in p], float)
            if len(q) < 4: continue
            tips = (deg.get(p[0], 0) == 1, deg.get(p[-1], 0) == 1)
            closed = np.hypot(*(q[0, :2] - q[-1, :2])) < 2.5 and len(q) > 20
            mode = "wrap" if closed else "nearest"; f = q.copy()
            for c, sg in ((0, s.smooth), (1, s.smooth), (2, s.smooth * 1.6)): f[:, c] = gaussian_filter1d(q[:, c], sg, mode=mode)
            if closed: f = np.vstack([f, f[:1]])
            else:  # the skeleton stops one radius short of the real tip: extend it
                for idx, inner in ((0, min(6, len(f) - 1)), (-1, -min(7, len(f)))):
                    if not tips[0 if idx == 0 else 1]: continue  # it ends inside another stroke, not at a pen tip
                    v = f[idx, :2] - f[inner, :2]; v = v / (np.linalg.norm(v) or 1); tip = [*(q[idx, :2] * .5 + f[idx, :2] * .5 + v * q[idx, 2] * .75), q[idx, 2] * .45]
                    f = np.vstack([tip, f]) if idx == 0 else np.vstack([f, tip])
            final.append(f[::3].tolist() + ([f[-1].tolist()] if (len(f) - 1) % 3 else []))
        return final
