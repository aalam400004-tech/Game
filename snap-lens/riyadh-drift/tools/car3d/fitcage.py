"""python fitcage.py camry elantra : bends a finished car's cage until it meets another car's measured points and its outline in both catalogue views"""
import sys, importlib, numpy as np, cv2; from cc import *; from skin import project, cKDTree; from scipy.interpolate import RBFInterpolator as RBF
name, base = sys.argv[1:3]; B = importlib.import_module(base); K = importlib.import_module("marks_" + name); P, Q, sharp, tag, m, cap, crease = B.cage(); M, q = surface(len(P), Q, sharp, 3); S = through(M, P); F = np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
import os; ca = np.load(f"cam_{name}.npz", allow_pickle=True); cb = np.load(f"cam_{base}.npz", allow_pickle=True) if os.path.exists(f"cam_{base}.npz") else dict(names=[], P=[]); names = lambda c: dict(zip([str(x) for x in c["names"]], c["P"])); a, b = names(ca), names(cb); skip = {"flow", "rlow", "fground", "rground"} | set(getattr(K, "SKIP", ())); mir = np.array((1, -1, 1))
same = [(b[k], a[k]) for k in a if k in b and k not in skip and k not in getattr(K, "OTHER", ())] + [(np.array(x, float), np.array(y, float)) for x, y in getattr(K, "PAIRS", ())]
pic = cv2.imread(f"../../data/catalogue/{K.PIC}"); half = dict(F=(0, 672), B=(672, 1344)); hsv = None; out = {}
for w in "BF":
    x0, x1 = half[w]; I = pic[:, x0:x1].astype(np.int16); bg = np.median(np.r_[I[:60].reshape(-1, 3)], 0); k = (np.abs(I - bg).max(2) > K.EDGE).astype(np.uint8); k = cv2.morphologyEx(k, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); c = max(cv2.findContours(k, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0] + (x0, 0); c = c[~np.any([(c[:, 0] > a) & (c[:, 0] < b) & (c[:, 1] > e) & (c[:, 1] < f) for a, b, e, f in K.NO], 0)]; out[w] = c.astype(float)
def nrm(v): g = np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]); n = np.zeros_like(v); [np.add.at(n, F[:, i], g) for i in range(3)]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; return n if n[v[:, 0].argmax(), 0] > 0 else -n
STIFF = float(sys.argv[3]) if len(sys.argv) > 3 else getattr(K, "STIFF", .3) # how stiff the metal is: too soft makes waves
def bend(src, dst, x, smoothing): src, dst = np.r_[src, src * mir], np.r_[dst, dst * mir]; return x + RBF(src, dst - src, kernel="cubic", smoothing=smoothing, degree=1)(x)
X = bend(*[np.array(t) for t in zip(*same)], P, STIFF) if len(same) > 4 else P.copy(); v_ = M @ S
low = getattr(K, "LOW", .45)
for it in range(24):
    v = M @ through(M, X); n = nrm(v); src, dst, I0 = [], [], []; err = {}
    for w in "BF":
        p = ca[w + "_cam"]; k = np.array((1, float(ca[w + "_side"]), 1)); uv, d = project(p, v * k); mask = np.zeros((756, 1344), np.uint8); ok = np.ones(len(F), bool)
        for t in np.round(uv[F]).astype(np.int32): cv2.fillConvexPoly(mask, t, 1)
        C = max(cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0].astype(float); dd, i = cKDTree(uv).query(C); i = np.unique(i[dd < 2.5]); i = i[v[i, 2] > low]; T = cKDTree(out[w]); e, j = T.query(uv[i], k=12); near = out[w][j]
        # local direction of the photo's edge -> only the distance across it counts
        g = near - near.mean(1, keepdims=True); _, _, V = np.linalg.svd(g); nn = V[:, 1]; off = ((near.mean(1) - uv[i]) * nn).sum(1)[:, None] * nn; good = e[:, 0] < 20; i, off = i[good], off[good]; err[w] = np.abs(off).max(1).mean(); step = 1e-3; J = np.stack([(project(p, (v[i] + np.eye(3)[c] * step) * k)[0] - uv[i]) / step for c in range(3)], -1); N3 = n[i]; jn = (J @ N3[:, :, None])[:, :, 0]; s = (off * jn).sum(1) / ((jn ** 2).sum(1) + 1e-9); s = np.clip(s, -.05, .05); I0 += list(i[::4]); dst += list((v[i] + N3 * s[:, None])[::4])
    T = cKDTree(v); keys = [k for k in a if k not in skip and k not in ("fwheel", "rwheel", "fin") and not k.endswith("'")]; mk = np.array([a[k] for k in keys]); dm, i = T.query(mk); nn = n[i]; s = ((mk - v[i]) * nn).sum(1)
    for r in range(1): I0 += list(i); dst += list(v[i] + nn * np.clip(s, -.05, .05)[:, None])
    if it in (0, 23): print(it, {k: "%.1f px" % e for k, e in err.items()}, "marks", "%.3f" % np.abs(s).mean(), [(k, "%.3f" % t) for k, t in zip(keys, s) if abs(t) > .02])
    u, ix = np.unique(np.array(I0), return_index=True); dst = np.array(dst)[ix]; src = v_[u]; k = src[:, 1] >= -1e-6; src, dst = src[k] + (0, 1e-5, 0), dst[k] + (0, 1e-5, 0); X = bend(src, dst, P, STIFF)
    mid = np.abs(P[:, 1]) < 1e-9; X[mid, 1] = 0; X = (X + X[mirror] * mir) / 2 if (mirror := np.array([np.argmin(((P - x * mir) ** 2).sum(1)) for x in P])) is not None else X
# the lowest rows are hidden in shadow: they follow the base car's profile under the third row, with this car's own heights
for (c, *t), i in tag.items():
    if c in (0, 1, 2) and isinstance(c, int):
        r = tag[3, t[0]]; z = P[i, 2] + getattr(K, "DZ", (0, 0, 0))[c]; dx, dy = getattr(K, "DX", lambda c, x: (0, 0))(c, P[i, 0]); X[i] = (X[r, 0] + P[i, 0] - P[r, 0] + dx, X[r, 1] + P[i, 1] - P[r, 1] + dy if P[i, 1] else 0, z); X[mirror[i]] = X[i] * mir
for (c, *t), i in tag.items():
    if isinstance(c, int) and t[0] in getattr(K, "MOVE", {}): dx, dy = K.MOVE[t[0]]; X[i] += (dx, dy, 0); X[mirror[i]] = X[i] * mir
np.save(f"cage_{name}.npy", np.round(X, 4)); np.savez(f"/tmp/v3/out_{name}.npz", v=v, f=F, **{f"o{w}": out[w] for w in "BF"})
dbg = pic.copy()
for w in "BF":
    k = np.array((1, float(ca[w + "_side"]), 1)); uv = project(ca[w + "_cam"], (M @ through(M, X)) * k)[0]; mask = np.zeros((756, 1344), np.uint8)
    for t in np.round(uv[F]).astype(np.int32): cv2.fillConvexPoly(mask, t, 1)
    cv2.drawContours(dbg, cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], -1, (255, 255, 0), 1); [cv2.circle(dbg, tuple(int(c) for c in p), 0, (0, 255, 0), -1) for p in out[w][::3]]
cv2.imwrite(f"/tmp/v3/fit_{name}.png", dbg[200:620])
