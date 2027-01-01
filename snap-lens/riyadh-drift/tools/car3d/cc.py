"""Catmull-Clark surfaces as plain matrices, so a cage can also be solved backwards: the surface passes exactly through the points we give"""
import numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import lsqr, spsolve
def edges(Q):
    e = np.stack([Q, np.roll(Q, -1, 1)], -1).reshape(-1, 2); fi = np.repeat(np.arange(len(Q)), 4); s = np.sort(e, 1); u, inv = np.unique(s, axis=0, return_inverse=True); return u, inv.ravel().reshape(-1, 4), fi
def step(nv, Q, sharp):
    """One subdivision. sharp: {(a,b): strength}. Returns matrix, new quads, new sharp"""
    E, qe, fi = edges(Q); nf, ne = len(Q), len(E); F = sp.csr_matrix((np.full(nf * 4, .25), (np.repeat(np.arange(nf), 4), Q.ravel())), (nf, nv)); EF = sp.csr_matrix((np.ones(nf * 4), (qe.ravel(), np.repeat(np.arange(nf), 4))), (ne, nf)); cnt = np.asarray(EF.sum(1)).ravel()
    mid = sp.csr_matrix((np.full(ne * 2, .5), (np.repeat(np.arange(ne), 2), E.ravel())), (ne, nv)); s = np.array([sharp.get((a, b), 0) for a, b in E], float); s[cnt < 2] = 9; k = np.clip(s, 0, 1); D = sp.diags
    soft = .5 * mid + .5 * D(1 / cnt) @ EF @ F; Em = D(k) @ mid + D(1 - k) @ soft
    VE = sp.csr_matrix((np.ones(ne * 2), (E.ravel(), np.repeat(np.arange(ne), 2))), (nv, ne)); VF = sp.csr_matrix((np.ones(nf * 4), (Q.ravel(), np.repeat(np.arange(nf), 4))), (nv, nf)); n = np.asarray(VE.sum(1)).ravel(); nq = np.asarray(VF.sum(1)).ravel(); I = sp.identity(nv, format="csr")
    smooth = D(1 / (n * nq)) @ VF @ F + D(2 / (n * n)) @ VE @ mid + D((n - 3) / n) @ I; kk = VE @ (s > 0).astype(float); w = np.clip(VE @ s / np.maximum(kk, 1), 0, 1); cr = .75 * I + .25 * (D(1 / np.maximum(kk, 1)) @ VE @ D((s > 0).astype(float)) @ (2 * mid) - I); a = np.where(kk == 2, w, 0); b = np.where(kk > 2, w, 0); Vm = D(1 - a - b) @ smooth + D(a) @ cr + D(b) @ I
    M = sp.vstack([Vm, Em, F]).tocsr(); q = np.stack([np.stack([Q[:, i], nv + qe[:, i], np.full(nf, 0) + nv + ne + np.arange(nf), nv + qe[:, i - 1]], 1) for i in range(4)], 1).reshape(-1, 4); t = {}
    for j in np.where((s > 1) & (s < 9) | (s >= 9))[0]:
        for v in E[j]: t[(v, nv + j)] = s[j] - 1 if s[j] < 9 else 9
    return M, q, t
def surface(nv, Q, sharp, levels):
    M = sp.identity(nv, format="csr"); n = nv; q = np.array(Q); sh = {tuple(sorted(k)): v for k, v in sharp.items()}
    for _ in range(levels): m, q, sh = step(n, q, sh); M = m @ M; n = m.shape[0]
    return M, q
def through(M, P, stiff=.02, L=None):
    """The cage whose surface goes through P (M's first rows belong to the cage's own points)"""
    A = M[:len(P)]; return np.stack([spsolve((A.T @ A + stiff ** 2 * sp.identity(len(P))).tocsc(), A.T @ P[:, i] + stiff ** 2 * P[:, i]) for i in range(3)], 1)
