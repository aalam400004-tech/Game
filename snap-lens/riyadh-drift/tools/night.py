"""python3 night.py texdir : the shops and offices at night, made from their day pictures. Dark walls, lit signs and shop fronts, and a light on in some of the rooms"""
import sys, numpy as np, cv2
from scipy import ndimage as nd
D = sys.argv[1]; blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
def read(n): a = cv2.imread(f"{D}/{n}.png", -1).astype(np.float32); return a[..., 2::-1] / 255, a[..., 3:]
def write(n, c, al): cv2.imwrite(f"{D}/{n}.png", np.dstack([c[..., ::-1].clip(0, 1) * 255, al]).astype(np.uint8))
warm = (np.array((1.0, .80, .50)), np.array((1.0, .88, .68)), np.array((.86, .93, 1.0)))
for kind, n in [("office", i) for i in range(3)] + [("shop", i) for i in range(4)]:
    c, al = read(f"{kind}{n}"); h, w = al.shape[:2]; R = np.random.default_rng(n + 7); L = c.mean(-1); out = c ** 1.25 * np.array((.15, .17, .26)); glow = np.zeros_like(c); yy, xx = np.mgrid[0:h, 0:w]
    glass = (c[..., 2] > c[..., 0] * 1.08) if kind == "office" else (L < .30) & (yy < h * .46); glass = nd.binary_opening(glass, iterations=2); lab, k = nd.label(nd.binary_closing(glass, iterations=3) if kind == "shop" else glass)
    for j, s in enumerate(nd.find_objects(lab), 1):
        m = lab[s] == j
        if m.sum() < 120: continue
        if kind == "shop": m = nd.binary_opening(nd.binary_closing(np.pad(m, 12), np.ones((9, 9))), np.ones((21, 13)))[12:-12, 12:-12]
        if not m.any(): continue
        if R.random() < (.46 if kind == "office" else .55):
            hue = warm[R.choice(3, p=(.55, .3, .15))]; y = np.linspace(1, .55, m.shape[0])[:, None]; x = .85 + .15 * np.cos(np.linspace(-2, 2, m.shape[1]))[None]; cur = R.random() < .35; lit = y * x * R.uniform(.55, 1.0) * (.7 if cur else 1) * np.clip(.65 + L[s] * .7, .6, 1.15); glow[s] += (lit * m)[..., None] * hue
        else: out[s] = np.where(m[..., None], c[s] * np.array((.10, .13, .20)) + .01, out[s])
    if kind == "shop":
        low = yy > h * .59; lamp = np.clip((c[..., 0] - .18) * 1.9, 0, 1) * low; wall = np.clip((c[..., 0] - c[..., 2]) * 2, 0, 1); pil = nd.uniform_filter1d((np.abs(c - np.median(c[int(h * .47)], 0)).sum(-1) < .35).astype(np.float32), 21, axis=0) * low; glow += (lamp * (1 - .7 * pil))[..., None] * np.array((1.0, .84, .58)) * .95; sign = (yy > h * .495) & (yy < h * .60); glow += c * sign[..., None] * 1.05
    else: low = np.clip((yy / h - .80) / .2, 0, 1) ** 1.5; glow += c * low[..., None] * np.array((.9, .72, .45)) * .8
    out = out * (1 - np.clip(glow.max(-1, keepdims=True) * 4, 0, 1) * .6) + glow * 1.0; out += blur(glow, w / 60) * .16 + blur(glow, w / 18) * .10; write(f"{kind}_night{n}", out, al)
