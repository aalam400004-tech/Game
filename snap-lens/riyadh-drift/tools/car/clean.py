"""python car/clean.py : from every catalogue photo, two calm pictures for cars.real():
line_{F,B}.png  the fine lines of the paint (gaps, handles, creases) without the studio's big reflections; 128 = nothing
trim_{F,B}.png  what is not paint: R = not paint, G = window glass away from its frame"""
import numpy as np, cv2, sys
for n in sys.argv[1:] or ("camry", "elantra", "accord", "shas", "cruiser"):
    for w in "FB":
        d = f"/tmp/car/{n}"; a = cv2.imread(f"{d}/photo_{w}_own.png"); p = cv2.resize(np.load(f"{d}/paint_{w}.npy").astype(np.float32), (a.shape[1], a.shape[0]), interpolation=cv2.INTER_CUBIC).clip(0, 1); s = a.shape[1] / 1344
        g = a.astype(np.float32).max(2) / 255 + .03; b = lambda x, r: cv2.GaussianBlur(x, (0, 0), r * s); m = (p > .5).astype(np.float32)
        for k in (9, 4): low = b(g * m, k) / (b(m, k) + 1e-3); q = g / low if k == 9 else q
        q = b(q, .5); q = np.where(q < 1, 1 - np.clip((1 - q) * 1.25 - .05, 0, .75), 1 + np.clip((q - 1) * .55 - .03, 0, .25)); q = 1 + (q - 1) * b(m, 1.2).clip(0, 1) ** 2
        cv2.imwrite(f"{d}/line_{w}.png", (q * 128).clip(0, 255).astype(np.uint8))
        o = (p < .5).astype(np.uint8); r = int(round(4 * s)) * 2 + 1; e = cv2.erode(o, cv2.getStructuringElement(2, (r, r))); cv2.imwrite(f"{d}/trim_{w}.png", np.dstack([np.zeros_like(o), (b(e.astype(np.float32), .8) * 255).astype(np.uint8), ((1 - p) * 255).astype(np.uint8)]))
