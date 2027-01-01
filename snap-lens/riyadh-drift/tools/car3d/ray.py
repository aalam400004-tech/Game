"""Where a picture point lies on a flat plane of the car: at("shas", "B", [(px, py)], "y", .80)"""
import numpy as np, cv2
def at(name, w, pts, axis, val):
    c = np.load(f"cam_{name}.npz", allow_pickle=True); p = c[w + "_cam"]; R = cv2.Rodrigues(p[:3])[0]; o = -R.T @ p[3:6]; out = []; k = np.array((1, float(c[w + "_side"]), 1)); i = "xyz".index(axis); val = val * k[i]
    for q in pts: u = np.array(q[:2]) / 3 + c["crop"]["BF".index(w)]; d = R.T @ np.array((*(u - p[7:9]) / (p[6] * 1000), 1.)); out.append((o + d * (val - o[i]) / d[i]) * k)
    return np.array(out)
