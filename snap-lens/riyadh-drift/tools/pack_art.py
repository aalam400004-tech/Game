"""python tools/pack_art.py [assets/street] : the pictures of the new street -> four sheets in Assets/Textures. Their places are written down in World.ts (FLOOR, TOWN, FAR).
A picture that is missing becomes a plain one, so the game can be tried before everything is ready."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import uniform_filter
import imagequant
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); D = sys.argv[1] if len(sys.argv) > 1 else H + "/assets/street"; T = H + "/Assets/Textures/"; missing = []
PLAIN = dict(shop="#CDB48E", office="#8FA9B8", kingdom="#A9BBC8", faisaliah="#A9BBC8", kafd="#A9BBC8", skyline="#B9C6CE", palm="#4E6F38", wall="#BFA98A")
def get(n, w, h, mode="RGBA"):
    f = next((f for f in (f"{D}/{n}.png", f"{D}/{n}.jpg") if os.path.exists(f)), None)
    if f: return Image.open(f).convert(mode).resize((w, h), Image.Resampling.LANCZOS)
    missing.append(n); i = Image.new("RGBA", (w, h), PLAIN.get(n.rstrip("0123456789"), "#888888"))
    if n in ("palm", "kingdom", "faisaliah", "kafd", "palmshade"): a = np.zeros((h, w), np.uint8); a[:, int(w * .35):int(w * .65)] = 255; i.putalpha(Image.fromarray(a))
    if n == "skyline": a = np.zeros((h, w), np.uint8); a[int(h * .7):] = 200; i.putalpha(Image.fromarray(a))
    return i.convert(mode)
def light(i, name, n=256, dither=.8): imagequant.quantize_pil_image(i.convert("RGBA"), dithering_level=dither, max_colors=n).save(T + name + ".png", optimize=True)
def photo(i, name, q=88): # no see-through part: a JPG is much smaller
    i.convert("RGB").save(T + name + ".jpg", quality=q, optimize=True, subsampling=2)
    if os.path.exists(T + name + ".png"): os.remove(T + name + ".png")
def faded(i, k): a = np.array(i.convert("RGBA")).astype(float); a[..., 3] *= k; return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def bled(i):
    """The colour goes on under the see-through part: no white edge when it gets small"""
    a = np.array(i.convert("RGBA")).astype(float); c, w = a[..., :3] * a[..., 3:] / 255, a[..., 3] / 255; out = a.copy(); done = w > .6
    for r in (2, 6, 20, 80):
        f = lambda x: uniform_filter(x, 2 * r + 1); W = f(w); C = np.dstack([f(c[..., k]) for k in range(3)]) / np.maximum(W, 1e-4)[..., None]; m = ~done & (W > .004); out[m, :3] = C[m]; done |= m
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))
road = get("road", 1024, 1024, "RGB"); photo(road.resize((768, 768), Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 0)), "road", 70)
grain = np.array(road.crop((0, 0, 96, 96))).astype(float)
def tinted(k): return Image.fromarray((((grain / 255) ** 2.2 * np.array(k)).clip(0, 1) ** (1 / 2.2) * 255).astype(np.uint8))
# floor.png: pavement two times, kerb four times, paint, the shade of a palm, old marks, cracks
f = Image.new("RGBA", (2048, 1024), (60, 58, 56, 0)); p = get("pavement", 512, 512); f.paste(p, (0, 0)); f.paste(p, (0, 512)); k = get("curb", 128, 64)
for i in range(4): f.paste(k, (512 + i * 128, 0))
f.paste(tinted((4.4, 4.3, 4.0)), (512, 80)); f.paste(tinted((4.9, 3.1, .55)), (608, 80)); s = get("palmshade", 256, 384) if os.path.exists(D + "/palmshade.png") else get("palm", 256, 384); a = np.array(s); a[..., :3] = 12; f.paste(faded(Image.fromarray(a), .42), (512, 192)); f.paste(faded(get("skid", 128, 512), .34), (800, 192)); f.paste(get("cracks", 1024, 1024), (1024, 0)); light(f.resize((1536, 768), Image.Resampling.LANCZOS), "floor", 40, .25)
# town.png: shops, offices, signs, one-coloured things, the side of a house
t = Image.new("RGB", (2048, 2048), "#B9A78C"); [t.paste(get(f"shop{i}", 1024, 400, "RGB"), (0, i * 400)) for i in range(4)]; [t.paste(get(f"office{i}", 682, 682, "RGB"), (1024, i * 682)) for i in range(3)]; g = get("signs", 1024, 768, "RGB")
for i in range(6): t.paste(g.crop((i % 2 * 512, i // 2 * 256, i % 2 * 512 + 512, i // 2 * 256 + 256)).resize((341, 171), Image.Resampling.LANCZOS), (i % 3 * 341, 1604 + i // 3 * 171))
for i, c in enumerate(("#7F868C", "#E9EBEA", "#15171A", "#3A0D0D", "#3A2A0A", "#3DF08A", "#5B6168", "#E4E4E0", "#9EA4AA", "#3E4348")): t.paste(Image.new("RGB", (96, 96), c), (i * 96, 1952))
w = np.array(get("sand", 336, 672, "RGB")).astype(float) * (.80, .74, .68); t.paste(Image.fromarray(w.clip(0, 255).astype(np.uint8)), (1712, 0))
def evening(t):
    """The same houses at night: dark blue, the glass and the signs lit"""
    a = np.array(t).astype(float) / 255; m = a.max(2); out = a * (.30, .33, .46); r, g_, b = a[..., 0], a[..., 1], a[..., 2]
    H_, W_ = m.shape; yy, xx = np.mgrid[0:H_, 0:W_]; rnd = np.random.default_rng(4)
    shop = (xx < 1024) & (yy < 1600); low = shop & (yy % 400 > 240); board = shop & (yy % 400 > 196) & (yy % 400 < 242); up = shop & ~low & ~board & (m < .36)
    out[low] = a[low] * (1.06, .92, .70); out[board] = a[board] * 1.08; cell = rnd.random((64, 64)); lit = cell[(yy // 100) % 64, (xx // 64) % 64] < .45; out[up & lit] = a[up & lit] * (1.9, 1.5, .9) + (.28, .2, .08)
    off = (xx >= 1024) & (xx < 1706); glass = off & (b > r * 1.08); cell = rnd.random((64, 64)); lit = cell[(yy // 57) % 64, ((xx - 1024) // 57) % 64] < .42; out[glass & lit] = a[glass & lit] * .35 + (.72, .56, .32); sg = (xx < 1024) & (yy > 1600) & (yy < 1948); out[sg] = a[sg] * .95; out[(yy > 1950) & (xx < 960) & (((xx // 96) == 1) | ((xx // 96) == 5))] = a[(yy > 1950) & (xx < 960) & (((xx // 96) == 1) | ((xx // 96) == 5))]
    return Image.fromarray((out.clip(0, 1) * 255).astype(np.uint8))
photo(t.resize((1536, 1536), Image.Resampling.LANCZOS), "town", 74); night = evening(t)
for kind, n, at, size in (("shop_night", 4, lambda i: (0, i * 400), (1024, 400)), ("office_night", 3, lambda i: (1024, i * 682), (682, 682))):
    for i in range(n):
        if os.path.exists(f"{D}/{kind}{i}.jpg"): night.paste(get(f"{kind}{i}", *size, "RGB"), at(i))
photo(night.resize((1024, 1024), Image.Resampling.LANCZOS), "town_night", 74)
# far.png: the towers above, the skyline below
F = Image.new("RGBA", (2048, 1024), (185, 200, 210, 0)); [F.paste(faded(get(n, w_, 640), .90), (x, 0)) for n, x, w_ in (("kingdom", 0, 320), ("faisaliah", 330, 320))]; F.paste(faded(get("skyline", 2048, 358), .92), (0, 658)); light(bled(F).resize((1024, 512), Image.Resampling.LANCZOS), "far", 96, .4)
light(bled(get("palm", 384, 576)), "palm", 96); light(bled(get("skid", 128, 512)), "mark"); light(get("shadow", 256, 128) if os.path.exists(D + "/shadow.png") else Image.open(T + "shadow.png"), "shadow", 64)
# smoke.png: two clouds, eight steps from thick to nearly gone
s = get("smoke", 512, 512); S = Image.new("RGBA", (2048, 512), (245, 240, 233, 0))
for q in range(2):
    c = s.crop((q * 256, q * 256, q * 256 + 256, q * 256 + 256))
    for k in range(8): S.paste(faded(c, .66 * (1 - k / 8) ** 1.25), (k * 256, 256 * (1 - q)))
light(S.resize((1024, 256), Image.Resampling.LANCZOS), "smoke", 64, .6)
for n in ("day", "sunset", "night"):
    photo(get("sky_" + n, *((1536, 384) if n == "day" else (1024, 256)), "RGB"), "sky_" + n, 84)
for n in ("city", "city_night", "asphalt", "road2", "road3", "sand", "lines"):
    if os.path.exists(T + n + ".png"): os.remove(T + n + ".png")
print("missing:", *missing)
