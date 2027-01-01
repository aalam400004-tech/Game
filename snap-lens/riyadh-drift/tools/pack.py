"""python3 pack.py texdir carsdir assetsdir : the finished pictures, small enough for the phone. See-through ones are .png, the rest .jpg"""
import sys, os, shutil, numpy as np
from PIL import Image
T, C, A = sys.argv[1:4]; street, cars = f"{A}/street", f"{A}/cars2"; os.makedirs(street, exist_ok=True); total = 0
JPG = dict(road=(1024, 84), pavement=(512, 82), curb=(256, 86), sand=(512, 80), signs=(1024, 88), sky_day=(2048, 84), sky_sunset=(2048, 84), sky_night=(2048, 84), shop0=(1024, 84), shop1=(1024, 84), shop2=(1024, 84), shop3=(1024, 84), office0=(768, 82), office1=(768, 82), office2=(768, 82), shop_night0=(1024, 82), shop_night1=(1024, 82), shop_night2=(1024, 82), shop_night3=(1024, 82), office_night0=(768, 80), office_night1=(768, 80), office_night2=(768, 80)); PNG = dict(cracks=1024, skid=128, smoke=512, palm=512, palmshade=256, kingdom=384, faisaliah=384, skyline=2048, shadow=512)
fit = lambda im, w: im if im.width == w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def bleed(im): # the colour goes on under the see-through edge, so no dark outline shows
    import cv2; a = np.array(im.convert("RGBA")); al = a[..., 3].astype(np.float32) / 255; c = a[..., :3].astype(np.float32)
    for r in (2, 6, 20): w = cv2.GaussianBlur(al, (0, 0), r)[..., None]; f = cv2.GaussianBlur(c * al[..., None], (0, 0), r) / (w + 1e-4); k = (al < .02) & (w[..., 0] > .004); c[k] = f[k]; al2 = np.where(k, 1, al); al = al2
    a[..., :3] = c.clip(0, 255); return Image.fromarray(a)
for n, (w, q) in JPG.items():
    if os.path.exists(f"{T}/{n}.png"):
        im = fit(Image.open(f"{T}/{n}.png"), w)
        im = bleed(im) if im.mode == "RGBA" else im; im.convert("RGB").save(f"{street}/{n}.jpg", quality=q, optimize=True)
for n, w in PNG.items(): im = fit(bleed(Image.open(f"{T}/{n}.png")), w); im = Image.fromarray((np.array(im) // (16, 16, 16, 4) * (16, 16, 16, 4) + (8, 8, 8, 0) * (np.array(im)[..., 3:] > 0)).astype(np.uint8)) if n == "smoke" else im.quantize(256, Image.Quantize.FASTOCTREE); im.save(f"{street}/{n}.png", optimize=True)
for n in ("elantra", "camry", "accord", "shas", "cruiser"):
    if not os.path.exists(f"{C}/{n}/body.png"): continue
    o = f"{cars}/{n}"; os.makedirs(o, exist_ok=True); [shutil.copy(f"{C}/{n}/{f}", o) for f in ("car.glb", "car.json")]; [Image.open(f"{C}/{n}/{f}.png").convert("RGB").save(f"{o}/{f}.jpg", quality=q, optimize=True) for f, q in (("body", 88), ("gloss", 84), ("wheel", 88))]; Image.open(f"{C}/{n}/mask.png").convert("L").save(f"{o}/mask.png", optimize=True)
for r in (street, cars): print(r, sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(r) for f in fs) // 1024, "KB")
