"""python make.py elantra out.npz : the whole car"""
import sys, os, importlib, numpy as np; from cc import *; from skin import *; import time
name, out = sys.argv[1:3]; K = importlib.import_module(name); P, Q, sharp, tag, m, cap, crease = K.cage(); getattr(K, "creases", lambda *a: 0)(cap, tag, crease)
M, q = surface(len(P), Q, sharp, 4); C = through(M, P); e = getattr(K, "EASE", 1.); v = M @ (P + (C - P) * e); f = np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
def normals(v, f): a = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); n = np.zeros_like(v); [np.add.at(n, f[:, i], a) for i in range(3)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
n = normals(v, f); i = np.argmax(v[:, 0])
if n[i, 0] < 0: f = f[:, ::-1]; n = -n
s = Skin(v, n, f, np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), f"cam_{name}.npz"), allow_pickle=True)); t = time.time(); K.shape(s); K.details(s); v, f, mm = s.whole(); mats = list(s.mats)
parts = K.parts(s) if hasattr(K, "parts") else []
for pv, pf, pm in parts:
    f = np.r_[f, pf + len(v)]; v = np.r_[v, pv]; mats += [pm] if pm not in mats else []; mm = np.r_[mm, np.full(len(pf), mats.index(pm))]
print(len(f), "triangles", [(a, int((mm == i).sum())) for i, a in enumerate(mats)], "%.0f s" % (time.time() - t)); np.savez(out, v=v, n=normals(v, f), f=f, m=mm, mats=mats, cam=os.path.abspath(f'cam_{name}.npz'))
