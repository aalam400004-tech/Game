"""python3 tools/mirror.py : what the cars reflect while you drive.
assets/cars2/<car>/parts.json: for every triangle of a car, whether something else than paint is on it (coat) and whether it shines (mirror).
Assets/Textures/mirror.png and mirror_night.png: everything round a car in one round picture. Middle: straight up; further out: lower; the line of the horizon at MID of the way; right: east, up: north (the streets run north)."""
import json, os, struct, sys, math, numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LOW = 2.2  # the edge of the picture: 2.2 rad away from straight up, the same number as in DriftKSA.ts
def mesh(glb):
    b = open(glb, "rb").read(); k = struct.unpack("<I", b[12:16])[0]; J = json.loads(b[20:20 + k]); B = b[28 + k:]; n = next(n for n in J["nodes"] if n.get("name") == "body"); a = J["meshes"][n["mesh"]]["primitives"][0]
    def read(q, w): q = J["accessors"][q]; v = J["bufferViews"][q["bufferView"]]; t = {5126: "<f4", 5123: "<u2", 5125: "<u4"}[q["componentType"]]; return np.frombuffer(B, t, q["count"] * w, v.get("byteOffset", 0) + q.get("byteOffset", 0)).reshape(-1, w)
    p = read(a["attributes"]["POSITION"], 3).astype(float); return np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1), read(a["attributes"]["TEXCOORD_0"], 2), read(a["indices"], 1).reshape(-1, 3)
def car(n):
    d = f"{H}/assets/cars2/{n}"; p, u, f = mesh(d + "/car.glb"); has = lambda q: next((f"{d}/{q}{e}" for e in (".png", ".jpg") if os.path.exists(f"{d}/{q}{e}")), None); pic = lambda q: np.array(Image.open(has(q)).convert("L").resize((1024, 1024)), float); M = pic("mask"); G = pic("shiny") if has("shiny") else np.where((M > 128) | (pic("gloss") > 26), 255, 0)
    w = np.array([(a, b, 18 - a - b) for a in range(19) for b in range(19 - a)]) / 18; c = np.einsum("kc,tcd->tkd", w * .94 + .02, u[f]); c = (c * 1024).astype(int).clip(0, 1023); at = lambda x: x[c[..., 1], c[..., 0]]
    A = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); up = A[:, 2] / (np.linalg.norm(A, axis=1) + 1e-12); side = A[:, 1] / (np.linalg.norm(A, axis=1) + 1e-12); big = (np.linalg.norm(A, axis=1) > 2e-5) & ~((np.abs(side) > .6) & (side * p[f][..., 1].mean(1) < -.1));  # not the faces that look into the car
    shiny = big & (((at(G) > 128).mean(1) > .3) | (p[f][..., 2].mean(1) > .95) & (not has("shiny"))); bits = lambda x: "".join("1" if q else "0" for q in x)
    other = ((at(M) < 150).mean(1) > .001) & (up > -.5); json.dump(dict(coat=bits(other), mirror=bits(shiny & (up > -.2))), open(d + "/parts.json", "w")); print(n, "coat", other.sum(), "mirror", (shiny & (up > -.2)).sum(), "of", len(f))
def street(night, z=512):
    """Haze at the horizon, pale sky above, the houses of both sides, palms, dark road below. Alpha: how much of it you see in the paint"""
    y, x = np.mgrid[0:z * 2, 0:z * 2]; x, y = (x + .5) / z - 1, 1 - (y + .5) / z; r = np.hypot(x, y); up = 90 - np.degrees(r * LOW); a = np.degrees(np.arctan2(y, x)) % 360; rng = np.random.default_rng(5); out = np.zeros((z * 2, z * 2, 4)); g = lambda *q: np.stack([np.interp(up, [k[0] for k in q], [k[1][c] for k in q]) for c in range(4)], -1)
    if night: out = g((-40, (8, 8, 12, .10)), (-4, (26, 22, 24, .34)), (0, (120, 84, 50, .5)), (6, (40, 40, 66, .35)), (30, (14, 18, 40, .22)), (90, (8, 12, 30, .15)))
    else: out = g((-40, (44, 42, 40, .10)), (-10, (62, 60, 57, .32)), (-1, (100, 97, 92, .46)), (0, (236, 240, 243, .72)), (9, (214, 228, 242, .62)), (25, (150, 188, 226, .40)), (55, (110, 160, 214, .25)), (90, (120, 168, 218, .22)))
    for k in range(20):  # houses along the street: high beside the car, low far ahead; gaps between them
        lo = k * 18 + rng.uniform(0, 5); wide = rng.uniform(11, 17); mid = math.radians(lo + wide / 2); side = abs(math.cos(mid)); top = 2.5 + 20 * side ** 1.5 * rng.uniform(.65, 1.15); on = (a > lo) & (a < lo + wide) & (up > -.6) & (up < top); c = np.array([(150, 128, 102), (120, 104, 88), (70, 96, 120), (170, 152, 126)][rng.integers(4)]) * (.22 if night else .62); out[on, :3] = c; out[on, 3] = .5
        glass = on & (np.mod(a - lo, 3.8) > 1.9) & (up > 5); out[glass, :3] = ((255, 206, 130) if rng.random() < .55 else (30, 32, 44)) if night else (58, 70, 84)
        if night: sign = on & (up > 1.2) & (up < 3.4); out[sign, :3] = [(255, 226, 190), (226, 232, 244), (255, 206, 140), (240, 238, 232)][rng.integers(4)]; out[sign, 3] = .8
    if night:
        for k in range(24): q = math.radians(k * 15 + 7); h = 12 + 20 * abs(math.cos(q)); d = np.hypot((a - math.degrees(q) + 180) % 360 - 180, (up - h) * 1.0); w = np.exp(-(d / 2.6) ** 2)[..., None]; out = out * (1 - w) + np.array((255, 226, 170, 1.0)) * w
    else: d = np.degrees(np.arccos((np.cos(np.radians(up)) * np.cos(np.radians(a - 215)) * math.cos(math.radians(52)) + np.sin(np.radians(up)) * math.sin(math.radians(52))).clip(-1, 1))); w = (np.exp(-(d / 3.2) ** 2) + .35 * np.exp(-(d / 12) ** 2)).clip(0, 1)[..., None]; out = out * (1 - w) + np.array((255, 253, 244, 1.0)) * w
    out[..., 3] *= 255; out[r > 1, 3] = 0; pm = out.copy(); pm[..., :3] *= out[..., 3:] / 255; i = np.dstack([np.array(Image.fromarray(pm[..., c].clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(17)).resize((z, z), Image.Resampling.LANCZOS), float) for c in range(4)]); i[..., :3] /= np.maximum(i[..., 3:], 1) / 255
    import imagequant; imagequant.quantize_pil_image(Image.fromarray(i.clip(0, 255).round().astype(np.uint8)), dithering_level=.5, max_colors=72).save(f"{H}/Assets/Textures/mirror{'_night' if night else ''}.png", optimize=True)
if __name__ == "__main__":
    for n in sys.argv[1:] or ("elantra", "accord", "camry", "shas", "cruiser"): car(n)
    street(False); street(True)
