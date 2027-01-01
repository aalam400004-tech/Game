"""Finds the camera of every catalogue photo, then the small shifts that lay our car exactly on the photo.  python fit.py name /tmp/car catalogueDir"""
import sys, os, numpy as np, cv2
from scipy.optimize import least_squares
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from marks import V
from carve import Sheet
RNG = dict(side=(-2.65, 2.65, .1), top=(-2.65, 2.65, -.05), front=(-.05, 1.35, .1), back=(-.05, 1.35, .1))
def project(p, q):
    """p: 6 numbers of the camera and its zoom; q: points -> photo pixels, depth"""
    R = cv2.Rodrigues(p[:3])[0]; c = q @ R.T + p[3:6]; return c[:, :2] / c[:, 2:] * p[6] * 1000 + p[7:9], c[:, 2]
def start(side, view, cx):
    """A camera looking at the car from a corner"""
    a = np.radians(42 if view == "F" else 142) * side; e = np.radians(8); D = 11; c = np.array([np.cos(a) * np.cos(e), np.sin(a) * np.cos(e), np.sin(e)]) * D + (0, 0, .7); f = np.array((0, 0, .7)) - c; f /= np.linalg.norm(f); r = np.cross(f, (0, 0, 1)); r /= np.linalg.norm(r); d = np.cross(f, r); R = np.stack([r, d, f]); return np.r_[cv2.Rodrigues(R)[0].ravel(), -R @ c, 1.4]
def bend_at(fit, q):
    half = lambda a: np.stack([a[:, 0], np.abs(a[:, 1]), a[:, 2]], 1); q = q * fit["scale3"]; d = ((half(q)[:, None] - half(fit["at"])[None]) ** 2).sum(-1); return q + ((.10 ** 2 * np.exp(-d / 2 / .9 ** 2) + .035 ** 2 * np.exp(-d / 2 / .32 ** 2)) @ fit["pull"])
if __name__ == "__main__":
    name, out, cat = sys.argv[1:4]; q = np.load(f"{out}/{name}/mesh.npz"); v, n, info = q["v"], q["n"], q["info"]; h = 2.0 if name in ("cruiser", "shas") else 1.5; w = 1.05 if h > 1.9 else 1.0; res = {}
    size = {k: (Sheet(*RNG[k], dict(side=h, top=w, front=1.3, back=h)[k])) for k in RNG}; facing = dict(side=(np.abs(n[:, 1]) > .35) & (v[:, 1] > .45) & (q['well'] < .5), top=(n[:, 2] > .2) & (v[:, 2] > .62), front=(n[:, 0] > .15) & (v[:, 0] > info[3] + .45), back=(n[:, 0] < -.15) & (v[:, 0] < info[4] - .45)); near = v[:, 1] >= 0
    def find(part, a, b):
        s = size[part]; i = np.where(near & facing[part])[0]; fa = -a if a < 0 and part in ("front", "back") else a; fb = -b if b < 0 and part == "top" else b; t = np.array([(fa - s.a[0]), (fb - s.b[0])]); u = q[part][i] * (s.a[1] - s.a[0], s.b[1] - s.b[0]); d, j = cKDTree(u).query(t); p = v[i[j]].copy()
        if os.environ.get("SHOW"): print(part, a, b, np.round(p, 2))
        if d > .05: print("  far mark", part, a, b, round(float(d), 3))
        if part in ('front', 'back') and abs(a) < .3: p[1] = abs(a)
        if fa != a or fb != b: p[1] *= -1
        return p
    sets, mids = {}, {}
    for view in "FB":
        K = V[name, view]; P3, P2 = [], []
        for m in K["m"]: P3.append(np.array(m[1:4]) if m[0] == "p" else find(*m[:3])); P2.append(m[-2:])
        cx, cy, rx, ry, ax = K["rim"]; yw = {"shas": .955, "cruiser": info[1]}.get(name, info[1] - .02); P3.append(np.array([info[3 + ax], yw, info[5]])); P2.append((cx, cy)); P3, P2 = np.array(P3), np.array(P2, float) / 3 + K["o"]; sets[view] = K, P3, P2; mid = []
        for i in range(len(P3)):
            for j in range(i):
                if P3[i][1] * P3[j][1] < 0 and np.abs(P3[i] * (1, -1, 1) - P3[j]).max() < .02: mid.append((P3[i] * (1, 0, 1), i, j))
        mids[view] = mid
    # both photos share one car: it may be a little longer or wider than ours
    centre = dict(F=np.array([336., 400.]), B=np.array([1008., 400.])); k = lambda s, K: np.array([s[0], K["side"] * s[1], 1])
    def err(p): return np.concatenate([(project(np.r_[p[i:i + 7], centre[w]], sets[w][1] * k(p[14:], sets[w][0]))[0] - sets[w][2]).ravel() for i, w in ((0, "F"), (7, "B"))])
    def mid_to(w, p, P3): # where the middle of a pair falls, seen in perspective
        out_ = []
        for m, i, j in mids[w]: z = project(p, P3[[i, j]])[1]; a = (1 / z[0]) / (1 / z[0] + 1 / z[1]); out_.append(a * sets[w][2][i] + (1 - a) * sets[w][2][j])
        return np.array(out_).reshape(-1, 2)
    def err_mid(p):
        e = []
        for i, w in ((0, "F"), (7, "B")):
            if mids[w]: c = np.r_[p[i:i + 7], centre[w]]; s_ = k(p[14:], sets[w][0]); e.append((project(c, np.array([m[0] for m in mids[w]]) * s_)[0] - mid_to(w, c, sets[w][1] * s_)).ravel())
        return np.concatenate(e)
    def full(p): return np.r_[err(p), 4 * err_mid(p), 25 * np.log(p[[5, 12]] / 12), (400 if name == "cruiser" else 60) * (p[14:] - 1)]
    p0 = np.r_[start(sets["F"][0]["side"], "F", 0), start(sets["B"][0]["side"], "B", 0), 1, 1]; r = least_squares(full, p0, loss="soft_l1", f_scale=8, x_scale=np.r_[np.tile(np.r_[.05, .05, .05, .1, .1, .5, .1], 2), .05, .05], max_nfev=4000); E = err(r.x).reshape(-1, 2); print(name, "length x%.3f width x%.3f" % tuple(r.x[14:])); i = 0
    for j, w in ((0, "F"), (7, "B")):
        K, P3, P2 = sets[w]; e = E[i:i + len(P2)]; i += len(P2); d = np.hypot(*e.T); p = np.r_[r.x[j:j + 7], centre[w]]; print(" ", w, "zoom %.2f depth %.1f mean %.1f worst %.1f px" % (p[6], p[5], d.mean(), d.max()), "|", *[f"{(K['m'][t][:-2] if t < len(K['m']) else 'rim')} {np.round(e[t])}" for t in np.argsort(-d)[:4]])
        res.update({w + "_cam": p, w + "_p3": P3 * k(r.x[14:], K), w + "_to": P2, w + "_side": K["side"], "scale": r.x[14:]})
    # one smooth bend of the whole car that puts every mark of both photos in its place
    sc = np.array([r.x[14], r.x[15], 1.]); W = v * sc; obs = []
    for w in "FB":
        K, P3, P2 = sets[w]; p = res[w + "_cam"]
        for a, b in zip(P3 * sc, P2): obs.append((w, a, b, None, 1.5 if a[1] >= 0 else 9.))
        c_ = P3 * sc * (1, K["side"], 1)
        for (m, i, j), t in zip(mids[w], mid_to(w, p, c_)): obs.append((w, m * sc, t, None, 2.))
        ps = [i for i, m in enumerate(K["m"]) if m[0] == "p" and m[3] == 1.2]
        for i in ps:
            for j in ps:
                if i < j and np.abs(P3[i] - P3[j]).astype(bool).sum() == 1: # the rim of the bed is straight
                    for f_ in (.2, .4, .6, .8): z = project(p, c_[[i, j]])[1]; u = f_ / z[1] / (f_ / z[1] + (1 - f_) / z[0]); obs.append((w, (P3[i] * (1 - f_) + P3[j] * f_) * sc, P2[i] * (1 - u) + P2[j] * u, None, 1.5))
    half = lambda q: q * (1, 0, 1) + np.abs(q[..., 1:2]) * (0, 1, 0)
    def ker(a, b): a, b = half(a), half(b); d2 = ((a[:, None] - b[None]) ** 2).sum(-1); return .10 ** 2 * np.exp(-d2 / 2 / .9 ** 2) + .035 ** 2 * np.exp(-d2 / 2 / .32 ** 2)
    soft = lambda q: np.clip(np.abs(q[:, 1]) / .35, 0, 1)
    field_data = {}
    def bend(obs, turns=4):
        """obs: photo, point, pixel, direction (only across an outline) or None, how sure"""
        P = np.array([o[1] for o in obs]); D = np.zeros_like(P); KK = ker(P, P); g = soft(P); sgn = np.where(P[:, 1] < 0, -1., 1.)
        for _ in range(turns):
            rows, rhs, sig = [], [], []
            for i, (w, _, b, dr, sure) in enumerate(obs):
                p = res[w + "_cam"]; s_ = np.array([1, res[w + "_side"], 1.]); at = (P[i] + D[i] * (1, sgn[i], 1)); u0 = project(p, (at * s_)[None])[0][0]; J = np.stack([(project(p, ((at + e * (1, sgn[i], 1)) * s_)[None])[0][0] - u0) / .001 for e in np.eye(3) * .001], 1); t = b - u0 + J @ D[i]
                if dr is not None: J, t = (dr @ J)[None], np.array([dr @ t])
                for jj, tt in zip(J, t): rows.append((i, jj)); rhs.append(tt); sig.append(sure)
            I = np.array([a for a, _ in rows]); J = np.array([b for _, b in rows]); G = np.stack([np.ones(len(I)), g[I], np.ones(len(I))], 1); JG = J * G; A = KK[np.ix_(I, I)] * (JG @ JG.T) + np.diag(np.array(sig) ** 2); al = np.linalg.solve(A, np.array(rhs)); D = (KK[:, I] @ (JG * al[:, None])) * np.stack([np.ones(len(P)), g, np.ones(len(P))], 1)
        field_data.clear(); field_data.update(at=P[I], pull=JG * al[:, None])
        def field(q):
            out_ = np.zeros_like(q)
            for c in range(0, len(q), 20000): z = q[c:c + 20000]; out_[c:c + 20000] = (ker(z, P[I]) @ (JG * al[:, None])) * np.stack([np.ones(len(z)), soft(z) * np.where(z[:, 1] < 0, -1, 1), np.ones(len(z))], 1)
            return out_
        return field
    pics = {}; names = dict(camry=0, elantra=1, accord=2, shas=3, cruiser=4); im = cv2.imread(f"{cat}/i-00{names[name]}.jpg"); Y0 = im.shape[0]
    def outline(q, w):
        """Where our car lies on the photo"""
        m = np.zeros(im.shape[:2], np.uint8); u = project(res[w + "_cam"], q * (1, res[w + "_side"], 1))[0]; i = np.round(u).astype(int); ok = (i[:, 0] >= 0) & (i[:, 0] < m.shape[1]) & (i[:, 1] >= 0) & (i[:, 1] < m.shape[0]); m[i[ok, 1], i[ok, 0]] = 1; return cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)), u
    F = bend(obs); wheel_r = float(info[5])
    for turn in range(3):
        q = W + F(W); more = []
        for w in "FB":
            m, u = outline(q, w)
            if w not in pics:
                big = cv2.dilate(m, np.ones((31, 31), np.uint8)); g = np.where(cv2.erode(m, np.ones((23, 23), np.uint8)) > 0, 1, np.where(big > 0, 3, 0)).astype(np.uint8); cv2.grabCut(im, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK); pics[w] = ((g == 1) | (g == 3)).astype(np.uint8); pics[w] = cv2.morphologyEx(pics[w], cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
            c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0].astype(float); t = max(cv2.findContours(pics[w], cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0].astype(float); tr = cKDTree(u); far = cKDTree(t); gaps = []
            for a in range(0, len(c), 14):
                d = c[(a + 6) % len(c)] - c[a - 6]; nr = np.array([d[1], -d[0]]) / (np.linalg.norm(d) + 1e-9); near_ = [i for i in tr.query_ball_point(c[a], 2.5)]
                if not near_: continue
                i = near_[0]; pt = W[i]
                if pt[2] < .62 * (1.35 if name in ("cruiser", "shas") else 1): continue
                rel = t - c[a]; al_ = rel @ nr; ac = np.abs(rel @ np.array([-nr[1], nr[0]])); k_ = np.where((ac < 1.5) & (np.abs(al_) < 16))[0]
                if len(k_) == 0: continue
                b = al_[k_[np.argmin(np.abs(al_[k_]))]]; gaps.append(abs(b)); more.append((w, pt, u[i] + nr * b, nr, 7.0))
            print("  turn", turn, w, "outline off by %.1f px at %d places" % (np.mean(gaps), len(gaps)))
        F = bend(obs + more)
    q = W + F(W); d = np.linalg.norm(q - W, axis=1); print("  moved: mean %.3f most %.3f m" % (d.mean(), d.max())); res["v"] = q.astype(np.float32)
    for w in "FB":
        K, P3, P2 = sets[w]; cv2.imwrite(f"{out}/{name}/mask_{w}.png", pics[w] * 255)
        a = P3 * sc; a = a + F(a); e = project(res[w + "_cam"], a * (1, K["side"], 1))[0] - P2; print("  marks now", w, "%.1f px" % np.hypot(*e.T).mean())
        m, u = outline(q, w); L = im.copy(); cs = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]; cv2.drawContours(L, cs, -1, (0, 255, 0), 1); cv2.drawContours(L, cv2.findContours(pics[w], cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], -1, (255, 0, 255), 1); x0 = 0 if w == "F" else 672; cv2.imwrite(f"{out}/{name}/over_{w}.png", L[180:620, x0:x0 + 672])
    # where the parts go: a few points of the bend for wheels and mirrors
    np.savez(f"{out}/{name}/fit.npz", scale3=sc, **field_data, obs_w=[o[0] for o in obs + more], **{k: v_ for k, v_ in res.items() if k != "scale"})
