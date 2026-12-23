"""Compares Signature.ts with sign.py: largest distance (em) between the two inks. Usage: check_port.py ts.json"""
import json, sys
import numpy as np
from scipy.spatial import cKDTree
from sign import build, STYLES
bad = 0
def dense(ps):
    o = []
    for p in ps:
        p = np.asarray(p, float)
        if len(p) == 1: o.append(p); continue
        for a, b in zip(p[:-1], p[1:]): o.append(a + (b - a) * np.linspace(0, 1, max(2, int(np.hypot(*(b - a)[:2]) / .004) + 1))[:, None])
    return np.vstack(o)
for k, ts in json.load(open(sys.argv[1])).items():
    n, s = k.rsplit(":", 1); A = dense([p[2] for p in build(n, STYLES[int(s)]["en" if n.isascii() else "ar"])]); B = dense(ts); A[:, :2] -= A[:, :2].min(0); B[:, :2] -= B[:, :2].min(0)
    d1, i1 = cKDTree(A[:, :2]).query(B[:, :2]); d2, _ = cKDTree(B[:, :2]).query(A[:, :2]); m = max(d1.max(), d2.max()); h = np.ptp(A[:, 0]); bad += m / h > .01
    print(f"{n:9} {s}  worst {m:.3f} em = {100*m/h:.1f}% of width   median radius diff {np.median(np.abs(A[i1, 2] - B[:, 2])):.4f}")
print("over 1% of width:", bad)
