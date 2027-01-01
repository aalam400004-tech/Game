"""python camfit.py elantra out.npz : finds both cameras and moves our guesses of the marks to where the picture puts them"""
import sys, importlib, numpy as np
from scipy.optimize import least_squares
sys.path.insert(0, "../car"); from fit import project, start
K = importlib.import_module("marks_" + sys.argv[1]); names = list(K.M); G = np.array([K.M[k][0] for k in names], float); S = K.SIDE; see = {}
for i, w in enumerate("BF"): ix = [j for j, k in enumerate(names) if K.M[k][1 + i]]; see[w] = ix, np.array([np.array(K.M[names[j]][1 + i]) / 3 + K.CROP[w] for j in ix])
tie = [(names.index(k), names.index(k + "'")) for k in names if k + "'" in names]; free = np.full(G.shape, .05); free[[names.index(k) for k in ("fwheel", "rwheel", "fground", "rground")]] = (.012, .02, .006); 
for k in names:
    if G[names.index(k), 1] == 0: free[names.index(k)] = (.08, .002, .04)
def cam(w, p): return np.r_[p, K.PP[w]]
def err(x, full=False):
    P = G + x[14:].reshape(-1, 3); e = []
    for i, w in enumerate("BF"): ix, T = see[w]; e.append((project(cam(w, x[i * 7:i * 7 + 7]), P[ix] * (1, S[w], 1))[0] - T) / .8)
    if full: return P, e
    t = [(P[a] * (1, -1, 1) - P[b]) / .004 for a, b in tie]; return np.concatenate([q.ravel() for q in e + t + [(P - G) / free]] + [np.log(x[[5, 12]] / getattr(K, "DEPTH", 12)) * getattr(K, "HOLD", 3)])
x = least_squares(err, np.r_[start(S["B"], "B", 0), start(S["F"], "F", 0), np.zeros(G.size)], loss="soft_l1", x_scale=np.r_[np.tile([.05, .05, .05, .1, .1, .5, .1], 2), np.full(G.size, .05)], max_nfev=400).x; P, e = err(x, True)
for i, w in enumerate("BF"): print(w, "depth %.1f zoom %.2f mean %.1f px" % (x[i * 7 + 5], x[i * 7 + 6], np.hypot(*e[i].T).mean() * .8))
for j, k in enumerate(names): print(k.ljust(12), G[j], "->", P[j].round(3), *[w + "%.1f" % (np.hypot(*e[i][see[w][0].index(j)]) * .8) for i, w in enumerate("BF") if j in see[w][0]])
np.savez(sys.argv[2], B_cam=cam("B", x[:7]), F_cam=cam("F", x[7:14]), B_side=S['B'], F_side=S['F'], crop=np.array([K.CROP['B'], K.CROP['F']]), P=P, names=names)
