"""Builds a signature for any typed name: big first letter, small quick remainder, one tail growing out of the last letter."""
import os, sys, re, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
from pen import Font
DOTS = {**dict.fromkeys("بجخذزضظغفن", 1), **dict.fromkeys("تقية", 2), **dict.fromkeys("ثش", 3)}
def quick(n, c, r, flip):
    # dots the way a hand signs them: one touch, a short dash for two, a small tick for three
    x, y = c
    if n == 1: return np.array([[x + .012, y + .008, r * 1.25], [x, y, r * 1.35], [x - .014, y - .008, r]])
    t = np.linspace(0, 1, 30)
    if n == 2: return np.c_[x + .075 - .15 * t, y + .02 * np.sin(np.pi * t) - .02 * t, r * (1.1 - .5 * t)]
    K = np.array([[.085, -.035], [.0, .05], [-.085, -.04]]); q = CubicSpline([0, .5, 1], K)(t); return np.c_[x + q[:, 0], y + q[:, 1], r * (1.1 - .5 * t)]
ONEWAY = set("اأإآدذرزوؤةىء")
_F = {}
def font(n):
    if n not in _F: _F[n] = Font(os.environ.get("FONTS", "/tmp/sig2/f") + f"/{n}.ttf", calt=n != "Mirza-Regular")
    return _F[n]
def press(r, o):  # thin the pen, but keep filled heads (waw, feh, meem) as heads
    m = o.get("med", .03); r = np.asarray(r); return np.where(r < m, r, m) * o["ink"] + np.maximum(r - m, 0) * o.get("head", .9)
def even(p, step=.008):
    n = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]; keep = np.r_[True, np.diff(n) > 1e-6]; p, n = p[keep], n[keep]
    t = np.linspace(0, n[-1], max(4, int(n[-1] / step))); return np.c_[[np.interp(t, n, p[:, i]) for i in range(3)]].T
def soft(p, sg):
    if len(p) < 12: return p
    q = p.copy(); f = gaussian_filter1d(p, sg, axis=0, mode="nearest"); k = np.clip(np.minimum(np.arange(len(p)), np.arange(len(p))[::-1]) / (sg * 2.5), 0, 1)[:, None]
    q[:, :2] = p[:, :2] * (1 - k) + f[:, :2] * k; q[:, 2] = gaussian_filter1d(p[:, 2], sg * 2, mode="nearest") if len(p) > 30 else p[:, 2]; return q
def chain(P, grp, tail, e, o):
    S = [[p[0], p[0], p[2]] for p in P if p[1] == "s"]; rest = [p for p in P if p[1] != "s"]
    # the tail continues the stroke it starts from
    for z in S:
        for flip in (0, 1):
            q = z[2][::-1] if flip else z[2]
            if tail is not None and np.hypot(*(q[-1, :2] - e[:2])) < 1e-6: z[2] = np.vstack([q[:-1], tail]); z.append("tail"); tail = None
    if tail is not None: S.append([99, 99, tail, "tail"])
    go = True
    while go:  # join a letter's exit to the next letter's entry when they already touch
        go = False; best = (o.get("join", .07), None)
        for i, A in enumerate(S):
            for j, B in enumerate(S):
                if i == j or not (A[1] + 1 == B[0]) or grp.get(A[1]) != grp.get(B[0]): continue
                for fa in ((0, 1) if len(A) == 3 else ()):
                    for fb in ((0, 1) if len(B) == 3 else (0,)):
                        a, b = (A[2][::-1] if fa else A[2]), (B[2][::-1] if fb else B[2]); d = np.hypot(*(a[-1, :2] - b[0, :2]))
                        if d < best[0]: best = (d, (i, j, a, b))
        if best[1]:
            i, j, a, b = best[1]; ca, cb = min(3, len(a) - 2), min(3, len(b) - 2); N = [S[i][0], S[j][1], np.vstack([a[:-ca], b[cb:]])] + S[j][3:]
            S = [z for k, z in enumerate(S) if k not in (i, j)] + [N]; go = True
    S = [[z[0], "s", soft(even(z[2]), o.get("soft", 2.5)), z[1]] for z in S]; near = o.get("near", .03)
    for i, z in enumerate(S):
        others = [y[2] for j, y in enumerate(S) if j != i and (grp.get(y[0]) == grp.get(z[0]) or grp.get(y[3]) == grp.get(z[0]) or grp.get(y[0]) == grp.get(z[3]))]
        if not others: continue
        B = np.vstack(others); T = cKDTree(B[:, :2])
        for side in (0, -1):
            D, I = T.query(z[2][side, :2])
            if .004 < D < near: q = B[I].copy(); q[2] = min(q[2], z[2][side, 2]); z[2] = np.vstack([q, z[2]]) if side == 0 else np.vstack([z[2], q])
    for p in rest:
        if p[1] != 'k' and len(p[2]) > 3 and False:
            a, b = p[2][0], p[2][-1]; L = np.hypot(*(b - a)[:2]); arc = np.hypot(*np.diff(p[2][:, :2], axis=0).T).sum()
            if L > .55 * arc and L > 2.2 * p[2][:, 2].mean(): t = np.linspace(0, 1, 24)[:, None]; r = p[2][:, 2].mean(); p[2] = np.c_[a[:2] * (1 - t) + b[:2] * t + [0, 1] * (np.sin(np.pi * t) * L * .1), r * (1 - .5 * t)]
    return [z[:3] for z in S] + rest
def build(name, o):
    ar = not re.search("[A-Za-z]", name); F = font(o["font"])
    ownm = ar and len(name) > 1 and name[-1] == "م" and name[-2] not in ONEWAY
    gl, _ = F.shape(name[:-1] + "د" if ownm else name); last = max(g[1] for g in gl)
    joins = lambda i: ar and i < last and name[i] not in ONEWAY and name[i + 1] != "ء"
    grp, k = {}, 0
    for i in range(last + 1): grp[i] = k; k += 0 if joins(i) else 1
    size = {}
    for i, g in enumerate(gl): size.setdefault(g[1], []).append((F.hb.get_glyph_h_advance(g[0]), i))
    base = {max(z)[1] for z in size.values()} if ar else set(range(len(gl)))
    P = []  # each part: [cluster, kind, points]
    for gi, (gid, c, x, y) in enumerate(gl):
        G = F.glyph(gid)
        for s in G["strokes"]: P.append([c, "s" if gi in base else "m", np.array(s) + [x, y, 0]])
        for m in G["marks"]: P.append([c, "m", np.array(m) + [x, y, 0]])
        for q in G["dots"]: P.append([c, "d", np.array([q]) + [x, y, 0]])
    for p in P: p[2][:, 2] = press(p[2][:, 2], o)
    if ar:  # a few letters are written by hand here, because calligraphic fonts fill or break them
        def own(c, strokes):
            nonlocal P
            r = np.median(np.concatenate([p[2][:, 2] for p in P if p[1] == "s"])); keep = [p for p in P if not (p[0] == c and p[1] == "s")]
            for pts in strokes:
                q = np.array(pts, float); n = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T) ** .6)]; f = CubicSpline(n, q)(np.linspace(0, n[-1], 70)); D = np.gradient(f, axis=0)
                w = r * (.6 + .75 * np.abs(np.sin(np.arctan2(D[:, 1], D[:, 0]) - .5))); w = gaussian_filter1d(w, 4); w *= np.clip(.25 + np.arange(70) / 16, 0, 1) if pts is strokes[0] and c == 0 else 1; keep.append([c, "s", np.c_[f, w]])
            P = keep
        def box(c): A = np.vstack([p[2] for p in P if p[0] == c and p[1] == "s"]); A = A[A[:, 1] > -.08] if c == 0 else A; return A[:, 0].min(), A[:, 0].max(), A[:, 1].max(), A[A[:, 0].argmin(), 1]
        if ownm:
            _, x, h, _y = box(last); y = 0; k = max(h, .2) * 1.15
            own(last, [[(x + k * a, y + k * b) for a, b in [(0, .04), (-.35, -.03), (-.8, .12), (-.82, .55), (-.45, .62), (-.3, .3), (-.62, -.0), (-1.0, -.16), (-1.25, -.55), (-1.6, -.85)]]])
        if joins(0) and name[0] in "بتثنيئ":
            if name[0] in DOTS and not any(p[0] == 0 and p[1] != "s" for p in P):  # this font keeps the dots inside the letter
                l, r, h, y0 = box(0); P.append([0, "d", np.array([[l + .09, y0 - .16 if name[0] in "بي" else .34, .02]])])
            l, r, h, y0 = box(0); own(0, [[(l + a, h * b) for a, b in [(.17, 1), (.165, .6), (.13, .2)]] + [(l + .06, y0 - .012), (l, y0)]])
        if joins(0) and name[0] in "عغ":
            l, r, h, y0 = box(0); k = r - l; own(0, [[(l + k * a, h * b) for a, b in [(.95, .82), (.68, 1), (.38, .84), (.36, .5), (.6, .3), (.98, .34)]], [(l + k * a, h * b) for a, b in [(.98, .34), (.72, .12)]] + [(l + k * .35, y0 - .01), (l, y0)]])
        for c in {p[0] for p in P}:
            M = [p for p in P if p[0] == c and p[1] != "s"]; ch = name[c]
            if not M or ch in "أإآؤئء": continue
            P = [p for p in P if not (p[0] == c and p[1] != "s")]
            if ch in DOTS: A = np.vstack([p[2] for p in M]); P.append([c, "k", quick(DOTS[ch], (A[:, :2].min(0) + A[:, :2].max(0)) / 2, o["dotr"], 0)])
    # enlarge the first letter around the point where it joins the next one
    first = [p for p in P if p[0] == 0]; ink = np.vstack([p[2] for p in first if p[1] == "s"])
    a = ink[ink[:, 0].argmin()] if ar else np.array([min(p[2][:, 0].min() for p in P if p[0] == 1) if last else ink[:, 0].max(), 0, 0])
    a = np.array([a[0], a[1] if joins(0) else 0])
    bx, by = o["big"]
    if ar:  # low letters (teeth) grow more than tall ones, so every first letter reaches a similar height
        h = max(.15, ink[:, 1].max() - a[1]); by = float(np.clip(o["cap"] / h, 1.25, by))
    for p in [p for p in first if p[1] != "s"]:
        m = p[2][:, :2].mean(0); p[2][:, :2] += (a[:2] + (m - a[:2]) * [bx, by]) - m; p[2][:, :2] = m2 + (p[2][:, :2] - m2) * 1.25 if (m2 := p[2][:, :2].mean(0)) is not None else 0; p[2][:, 2] *= 1.2
    for p in [p for p in first if p[1] == "s"]: p[2][:, 0] = a[0] + (p[2][:, 0] - a[0]) * bx; p[2][:, 1] = a[1] + (p[2][:, 1] - a[1]) * by; p[2][:, 2] *= o.get("bigink", 1.2)
    for p in P:
        if p[0]: p[2][:, 0] *= o.get("tight", 1) ; 
    if o.get("tight", 1) != 1 and last:  # keep the join closed after tightening
        dx = a[0] * (1 - o["tight"])
        for p in P:
            if p[0]: p[2][:, 0] += dx
    # a bigger first letter must not leave its dot floating
    ink = np.vstack([p[2] for p in first if p[1] == "s"]); T = cKDTree(ink[:, :2])
    for p in first:
        if p[1] != "s":
            D, I = T.query(p[2][:, :2]); i = D.argmin(); far = D[i] - o.get("dot", .13)
            if far > 0: g = ink[I[i], :2] - p[2][i, :2]; p[2][:, :2] += g / np.linalg.norm(g) * far
    # pull separate pieces together by real ink distance instead of font spacing
    if ar:
        for g in range(1, max(grp.values()) + 1):
            A = np.vstack([p[2] for p in P if grp[p[0]] == g - 1]); B = np.vstack([p[2] for p in P if grp[p[0]] == g]); T = cKDTree(A[:, :2])
            sh = -1.5
            while sh < 2.0 and T.query(B[:, :2] + [sh, 0])[0].min() > o["gap"] or sh < -1.45: sh += .01
            sh -= .01
            for p in P:
                if grp[p[0]] >= g: p[2][:, 0] += sh
    # which end of the last letter the pen leaves from, and in which direction
    ls = [p[2] for p in P if p[0] == last and p[1] == "s"]; ends = []
    for s in ls:
        for e, q in ((s[0], s[min(9, len(s) - 1)]), (s[-1], s[-min(10, len(s))])): ends.append((e, e[:2] - q[:2], s))
    ch = name[last]
    if not ar: key = lambda t: -t[0][0] + .5 * abs(t[0][1])
    elif ch in "عغجحخم": key = lambda t: t[0][1]
    elif ch in "اأإآ": key = lambda t: t[0][1] * (-1 if grp[last] == grp.get(last - 1) else 1)
    else: key = lambda t: t[0][0]
    e, v, s0 = min(ends, key=key)
    if ar and ch in "ةه" : s0 = max(ls, key=len); e = s0[s0[:, 1].argmin()]; v = np.array([-1., -.12])
    if ar and ch in "دذ":
        i = [j for j, p in enumerate(P) if p[2] is s0][0]; q = s0 if np.allclose(s0[-1], e) else s0[::-1]; pass
        low = q[len(q) // 2:, 1].argmin() + len(q) // 2; cut = min(len(q) - 1, low + 3); P[i][2] = q[:cut + 1].copy(); e = P[i][2][-1]; v = np.array([-1., -.1])
    e = e.copy(); v = v / (np.linalg.norm(v) or 1)
    # slant and climb
    sl, rise = o["slant"], o["rise"] * (-1 if ar else 1)
    def warp(p): x, y = p[:, 0], p[:, 1]; p[:, 0], p[:, 1] = x + y * sl, y + (x + y * sl) * rise; return p
    for p in P: warp(p[2])
    e = warp(e[None].copy())[0]; v = warp(np.array([[v[0], v[1], 0.]]))[0, :2]; v /= np.linalg.norm(v)
    A = np.vstack([p[2] for p in P if p[1] == "s"]); fl = A[:, 1] - A[:, 0] * rise; l, r, b, t = A[:, 0].min(), A[:, 0].max(), fl.min(), fl.max(); M = [p[2] for p in P if p[1] != 's']; b = min([b] + [(m[:, 1] - m[:, 0] * rise - m[:, 2]).min() for m in M]); W, H = r - l, t - b
    if ar and any(ch2 in 'بيجإ' for ch2 in name[:-1]) or ar and name[-1] in 'ي': b -= .09 if o['tail'] is T3 else .03
    base = np.percentile(fl, 12); d = -1 if ar else 1; fin = l if ar else r
    # tail points: u = 0 at the end of the name, 1 at its start; w = height below(-)/above(+) the lowest ink, in name heights
    U = .8 * H + .2 * W
    hU = max(H, .3 * W)
    def at(q): u, w = q; x = fin - d * u * W if u > 0 else fin - d * u * U * 1.4; return np.array([x, (b + w * hU) + x * rise])
    pts = [e[:2]] + [at(q) for q in o["tail"]]; n = np.r_[0, np.cumsum([max(1e-3, np.hypot(*(y - x))) ** .62 for x, y in zip(pts, pts[1:])])]
    sp = CubicSpline(n, np.array(pts), bc_type=((1, v * 1.15 * (np.hypot(*(pts[1] - pts[0])) / n[1])), (2, [0, 0]))); q = sp(np.linspace(0, n[-1], 260)); D = np.gradient(q, axis=0)
    ang = np.arctan2(D[:, 1], D[:, 0]); s = np.linspace(0, 1, 260); R = o["pen"]
    w = R * (.38 + .62 * np.abs(np.sin(ang - .9)) ** 1.3) * (1 - .25 * np.sin(np.pi * s)); w = np.convolve(np.pad(w, 12, "edge"), np.ones(25) / 25, "valid")
    k = np.clip(s / .1, 0, 1); r0 = R * .35 if ar and ch in 'ةه' else max(e[2], R * .4); w = r0 * (1 - k) + w * k; w *= np.clip((1 - s) / .22, .12, 1) ** .7
    P = chain(P, grp if ar else {i: 0 for i in range(last + 1)}, np.c_[q, w], e, o)
    if o.get("lead") and ar and name[0] in o.get("leadon", ""):  # entry curl: the pen swings in before it starts the first letter
        c = [p[2] for p in P if p[0] == 0 and p[1] == "s"]; E = [(s[0], s[0][:2] - s[min(8, len(s) - 1)][:2]) for s in c] + [(s[-1], s[-1][:2] - s[-min(9, len(s))][:2]) for s in c]
        f, fv = max(E, key=lambda t: t[0][0] + .3 * t[0][1]); fv = fv / np.linalg.norm(fv); Lp = [f[:2]] + [f[:2] + np.array(z) * H for z in o["lead"]]
        n = np.r_[0, np.cumsum([np.hypot(*(y - x)) ** .6 for x, y in zip(Lp, Lp[1:])])]; q = CubicSpline(n, np.array(Lp), bc_type=((1, fv * np.hypot(*(Lp[1] - Lp[0])) / n[1]), (2, [0, 0])))(np.linspace(0, n[-1], 90)); s = np.linspace(0, 1, 90)
        P.append([0, "l", np.c_[q, f[2] * (1 - s) + R * .45 * s * np.clip((1 - s) / .25, .15, 1)]])
    return P
def render(P, w, h, ss=3, ink=(21, 34, 74), paper=(251, 248, 240), pad=.08):
    im = Image.new("RGB", (w * ss, h * ss), paper); d = ImageDraw.Draw(im); A = np.vstack([p[2] for p in P]); lo, hi = A[:, :2].min(0), A[:, :2].max(0)
    S = min(w * (1 - 2 * pad) / (hi[0] - lo[0]), h * (1 - 2.4 * pad) / (hi[1] - lo[1])) * ss; c = (lo + hi) / 2
    for _, kind, p in P:
        q = np.c_[w * ss / 2 + (p[:, 0] - c[0]) * S, h * ss / 2 - (p[:, 1] - c[1]) * S, np.maximum(p[:, 2] * S, .45 * ss)]
        if len(q) == 1: q = np.vstack([q + [-q[0, 2] * .35, q[0, 2] * .2, -q[0, 2] * .1], q + [q[0, 2] * .35, -q[0, 2] * .2, -q[0, 2] * .1]])
        for a, b in zip(q[:-1], q[1:]):
            for t in np.linspace(0, 1, max(2, int(np.hypot(*(b[:2] - a[:2])) / 1.2) + 1)):
                x, y, r = a + (b - a) * t; d.ellipse([x - r, y - r, x + r, y + r], fill=ink)
    return im.resize((w, h), Image.LANCZOS)
T1 = [(-.28, -.06), (.12, -.2), (.6, -.17), (1.12, .02)]
T2 = [(-.3, .0), (.1, -.22), (.65, -.2), (1.1, -.1), (.9, -.3), (.35, -.36)]
T3 = [(-.42, .26), (-.2, .0), (.3, -.08), (.75, .1), (1.2, .44)]
T4 = [(-.3, -.04), (.08, -.3), (.46, -.26), (.62, -.12), (.55, -.05), (.49, -.17), (.7, -.33), (1.18, -.2)]
STYLES = [
 {"id": "السريع", "en": dict(font="MrDeHaviland-Regular", ink=1.05, big=(1.3, 1.3), bigink=1.1, slant=.08, rise=.09, pen=.017, tail=T3),
  "ar": dict(font="Lateef-Regular", ink=.6, med=.05, head=.6, big=(2.2, 2.8), cap=1.05, dotr=.02, gap=.06, slant=.42, rise=.1, pen=.014, tail=T3, soft=3.5, near=.12)},
 {"id": "الفخم", "en": dict(font="PinyonScript-Regular", ink=1, big=(1.4, 1.4), bigink=1.1, slant=0, rise=.03, pen=.018, tail=T2),
  "ar": dict(font="Mirza-Regular", ink=.55, med=.05, head=.6, big=(2.9, 3.8), cap=1.7, dotr=.021, gap=.07, slant=.28, rise=.03, pen=.018, tail=T2, near=.12, join=.13)},
 {"id": "العريض", "en": dict(font="Waterfall-Regular", ink=1.1, big=(1.45, 1.4), bigink=1.1, slant=.12, rise=.04, pen=.017, tail=T4),
  "ar": dict(font="Mirza-Regular", ink=.5, med=.05, head=.6, big=(3.6, 3.2), cap=1.35, dotr=.019, gap=.07, slant=.55, rise=.0, pen=.015, tail=T4, soft=4, near=.12, join=.13)},
]
def sheet(names, file, w=620, h=380, styles=STYLES):
    W = len(names) * (w + 20) + 220; im = Image.new("RGB", (W, len(styles) * (h + 20) + 20), (42, 46, 64)); d = ImageDraw.Draw(im); f = ImageFont.truetype("/tmp/sig/fonts/Tajawal-Bold.ttf", 52)
    for i, st in enumerate(styles):
        d.text((W - 105, 20 + i * (h + 20) + h / 2), st["id"], font=f, fill=(241, 203, 106), anchor="mm", direction="rtl") if __import__("PIL.features").features.check("raqm") else None
        for j, n in enumerate(names): im.paste(render(build(n, st["en" if re.search("[A-Za-z]", n) else "ar"]), w, h), (20 + j * (w + 20), 20 + i * (h + 20)))
    im.save(file)
if __name__ == "__main__": sheet(sys.argv[2].split(","), sys.argv[1])
