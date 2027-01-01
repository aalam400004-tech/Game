"""python3 ground.py outdir : road, cracks, tyre marks, smoke, pavement, curb, sky and signs, all from noise and lines"""
import sys, os, numpy as np, cv2, math
from PIL import Image, ImageDraw, ImageFont
O = sys.argv[1]; os.makedirs(O, exist_ok=True); G = np.random.default_rng(7)
def fft_noise(h, w, lo, hi, seed, ax=1, ay=1):
    """Seamless noise between two sizes, in waves per picture"""
    g = np.random.default_rng(seed); F = np.fft.fft2(g.normal(size=(h, w))); fy = np.fft.fftfreq(h)[:, None] * h * ay; fx = np.fft.fftfreq(w)[None] * w * ax; f = np.hypot(fx, fy); F *= np.where(f > 0, np.maximum(f, 1) ** -1.0, 0) * np.exp(-(f / hi) ** 2) * (1 - np.exp(-(f / lo) ** 2)); x = np.fft.ifft2(F).real; return (x - x.mean()) / x.std()
def save(n, a): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f"{O}/{n}.png", optimize=True)
def blur(x, s): return cv2.GaussianBlur(x, (0, 0), s, borderType=cv2.BORDER_REFLECT)
wrapblur = lambda x, s: cv2.GaussianBlur(np.tile(x, (3, 3)).astype(np.float32), (0, 0), s)[x.shape[0]:2 * x.shape[0], x.shape[1]:2 * x.shape[1]]
# ---- asphalt: 10 x 10 m, stones of two sizes, dust, darker lanes of rubber, fine hairline cracks
N = 1024; big = fft_noise(N, N, 1, 7, 1); mid = fft_noise(N, N, 6, 60, 2); g = np.random.default_rng(3); stones = np.zeros((N, N), np.float32)
for n, r, lo, hi in ((26000, 1, -38, 62), (7000, 1, -40, 74), (120, 2, -30, 30)):
    y, x, v = g.integers(0, N, n), g.integers(0, N, n), g.uniform(lo, hi, n) * g.random(n)
    for a, b, c in zip(x, y, v): cv2.circle(stones, (int(a), int(b)), r - 1, float(c), -1, cv2.LINE_AA)
t = 88 + big * 3 + mid * 2.6 + wrapblur(stones, .55) + g.normal(0, 4.5, (N, N)); col = np.stack([t * 1.0, t * .985, t * .975], 2)
save("road", col)
# ---- cracks and repairs, see-through: 4 tiles of 512 (about 7 m wide each)
def crack(d, x, y, a, L, w, g, depth=0):
    p = [(x, y)]
    while L > 0:
        s = g.uniform(5, 15); a += g.normal(0, .42); x += math.cos(a) * s; y += math.sin(a) * s; L -= s; p.append((x, y)); w_ = max(1, w * g.uniform(.5, 1.5)); d.line(p[-2:], fill=255, width=int(round(w_)))
        if depth < 2 and g.random() < .13: crack(d, x, y, a + g.choice([-1, 1]) * g.uniform(.6, 1.3), L * g.uniform(.25, .6), w * .65, g, depth + 1)
K = 2; sheet = np.zeros((1024, 1024, 4), np.float32)
for i in range(4):
    im = Image.new("L", (512 * K, 512 * K)); d = ImageDraw.Draw(im); q = np.random.default_rng(20 + i); patch = np.zeros((512, 512), np.float32)
    if i == 0: crack(d, 60, 500, .0, 950, 5, q)
    if i == 1: crack(d, 500, 60, 1.5, 950, 6, q); crack(d, 300, 500, .3, 520, 4, q)
    if i == 2: # crocodile skin
        from scipy.spatial import Voronoi
        pts = q.normal(512, 150, (130, 2)) * (1, 1); vo = Voronoi(pts)
        for a, b in vo.ridge_vertices:
            if a >= 0 and b >= 0 and np.hypot(*(vo.vertices[a] - 512)) < 330 and np.hypot(*(vo.vertices[b] - 512)) < 330 and q.random() < .85: m = (vo.vertices[a] + vo.vertices[b]) / 2 + q.normal(0, 4, 2); d.line([tuple(vo.vertices[a]), tuple(m), tuple(vo.vertices[b])], fill=255, width=int(q.integers(2, 5)))
    if i == 3: # a cut that was filled again, with tar round its edge
        d.rectangle((110, 190, 910, 830), outline=255, width=13); M = Image.new("L", (512, 512)); ImageDraw.Draw(M).rectangle((56, 96, 455, 415), fill=255); patch = np.array(M).astype(np.float32) / 255
    c = np.array(im.resize((512, 512), Image.LANCZOS)).astype(np.float32) / 255; c = c * (.75 + .25 * fft_noise(512, 512, 2, 40, 50 + i).clip(-1, 1)); dirt = blur(c, 5) * .9; al = np.maximum(c * .92, np.maximum(dirt * .35, patch * (.34 + .05 * fft_noise(512, 512, 4, 120, 60 + i)))); edge = np.minimum(np.minimum(*np.mgrid[0:512, 0:512]), 511 - np.maximum(*np.mgrid[0:512, 0:512])) / 26; al *= np.clip(edge, 0, 1)
    light = np.roll(c, (2, 2), (0, 1)) * (1 - c) * 46; v = 24 + light; y0, x0 = i // 2 * 512, i % 2 * 512; sheet[y0:y0 + 512, x0:x0 + 512] = np.dstack([v, v * .97, v * .95, al * 255])
save("cracks", sheet)
# ---- tyre mark: 0.28 m wide, 2 m long, repeats along its length. Two darker shoulders, ribs, streaks of rubber, ragged edges
h, w = 512, 128; u = np.linspace(-1, 1, w)[None]; streak = fft_noise(h, w, 3, 64, 5, ay=9, ax=1); fleck = fft_noise(h, w, 20, 200, 6, ay=2); edge = .86 + .022 * fft_noise(h, 1, 3, 40, 8); body = 1 / (1 + np.exp((np.abs(u) - edge) * 24)); rib = 1 - .30 * np.exp(-((np.abs(u) - .30) / .05) ** 2) - .24 * np.exp(-(u / .05) ** 2); shoulder = .74 + .30 * np.exp(-((np.abs(u) - .66) / .22) ** 2)
al = body * rib * shoulder * (1 + .13 * streak + .11 * fleck); save("skid", np.dstack([np.full((h, w), c) for c in (17, 16, 16)] + [al.clip(0, .97) * 255]))
# ---- smoke: four different puffs, lit from above, warm shade below
S = np.zeros((1024, 1024, 4), np.float32); yy, xx = np.mgrid[-1:1:512j, -1:1:512j]
for i in range(4):
    n = fft_noise(512, 512, 1.5, 26, 80 + i); n2 = fft_noise(512, 512, 5, 70, 90 + i); r = np.hypot(xx, yy); d = np.clip(1.02 - r - .0 + n * .17 + n2 * .03, 0, 1); a = (np.clip(d * 1.35, 0, 1) ** 1.35) * np.clip((1 - r) * 2.2, 0, 1); gy = blur(n, 9); shade = .93 + .05 * np.clip(-np.gradient(gy, axis=0) * 60, -1.4, 1.1) + .012 * n2 - yy * .06; y0, x0 = i // 2 * 512, i % 2 * 512
    S[y0:y0 + 512, x0:x0 + 512] = np.dstack([shade * 250, shade * 245, shade * 238, a * .93 * 255])
save("smoke", S)
# ---- pavement (2.5 m), curb (1 m black, 1 m white), planted strip
N = 512; t = 176 + 7 * fft_noise(N, N, 1, 8, 11) + 5 * fft_noise(N, N, 20, 200, 12); tile = np.random.default_rng(13).normal(0, 6, (10, 5)); P = np.zeros((N, N))
for r in range(10):
    for c in range(6): x0 = int((c - (r % 2) * .5) * N / 5); P[int(r * N / 10):int((r + 1) * N / 10), max(0, x0):x0 + N // 5] += tile[r, c % 5]
    P[int(r * N / 10):int(r * N / 10) + 3] -= 42
    for c in range(6): x0 = int((c - (r % 2) * .5) * N / 5); P[int(r * N / 10):int((r + 1) * N / 10), max(0, x0):max(0, x0 + 3)] -= 42
t = t + P; save("pavement", np.dstack([t * 1.02, t * .93, t * .80]))
c = np.zeros((128, 256)); c[:, 128:] = 1; t = np.where(c > 0, 226, 34) + 7 * fft_noise(128, 256, 2, 12, 14) + 5 * fft_noise(128, 256, 10, 90, 15); t[:3] += 22; t[100:] *= np.linspace(1, .66, 28)[:, None]; t -= np.abs(fft_noise(128, 256, 8, 60, 16)).clip(1.3, 3) * 16 - 20; save("curb", np.dstack([t, t * .985, t * .95]))
t = fft_noise(N, N, 20, 250, 17); b = fft_noise(N, N, 1, 9, 18); save("grass", np.dstack([82 + 17 * t + 9 * b, 112 + 21 * t + 8 * b, 44 + 11 * t + 3 * b]))
t = 196 + 6 * fft_noise(N, N, 1, 9, 21) + 5 * fft_noise(N, N, 30, 250, 22); save("sand", np.dstack([t, t * .88, t * .68]))
# ---- sky: looks round once. Real perspective for the clouds: they get smaller and flatter towards the horizon
H, W = 512, 2048; el = np.linspace(62, 0, H)[:, None] * math.pi / 180; az = np.linspace(0, 2 * math.pi, W, endpoint=False)[None]
def sky(name, top, mid, low, cloud, shade, amount, sun=None, seed=31):
    k = np.clip(el / (62 * math.pi / 180), 0, 1); f = np.where(k > .3, (k - .3) / .7, 0) ** .85; c = np.array(mid)[None, None] * (1 - f)[..., None] + np.array(top)[None, None] * f[..., None]; f2 = np.clip(1 - k / .3, 0, 1) ** 1.35; c = c * (1 - f2)[..., None] + np.array(low)[None, None] * f2[..., None]; c = np.broadcast_to(c, (H, W, 3)).copy()
    T = 1024; base = fft_noise(T, T, 1, 120, seed) + .35 * fft_noise(T, T, 14, 260, seed + 1); big = fft_noise(T, T, 1, 5, seed + 2); D = 1 / np.tan(np.maximum(el, .045)); X = (D * np.cos(az) * 92).astype(np.float32) + 3000.; Y = (D * np.sin(az) * 92).astype(np.float32) + 3000.
    at = lambda m, x, y: cv2.remap(m.astype(np.float32), np.mod(x, T).astype(np.float32), np.mod(y, T).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); d = at(base + 1.0 * big, X, Y); d2 = at(base + 1.0 * big, X * 1.028 + 4, Y * 1.028 + 4); a = np.clip((d - amount) / 1.5, 0, 1); a = a * a * (3 - 2 * a); s = np.clip(.62 + (d - d2) * .5 + a * -.22 + .30, 0, 1)[..., None]; a = a * np.clip(el / .11, 0, 1) * .93; cc = np.array(cloud)[None, None] * s + np.array(shade)[None, None] * (1 - s); c = c * (1 - a[..., None]) + cc * a[..., None]
    if sun: sx, sy, sc, sr = sun; r = np.hypot(np.minimum(np.abs(az - sx), 2 * math.pi - np.abs(az - sx)) * np.cos(el), el - sy); g = (np.exp(-(r / sr) ** 2) + .55 * np.exp(-r / (sr * 3.2)))[..., None]; c = c + (np.array(sc)[None, None] - c) * np.clip(g, 0, 1)
    save(name, c)
sky("sky_day", (38, 104, 190), (96, 160, 222), (206, 221, 226), (255, 254, 250), (176, 194, 214), .55)
sky("sky_sunset", (74, 84, 138), (214, 142, 122), (255, 205, 142), (255, 200, 158), (150, 104, 128), .45, (math.pi * .62, .10, (255, 236, 190), .07), 41)
sky("sky_night", (7, 12, 32), (18, 28, 62), (74, 66, 92), (52, 58, 92), (18, 24, 50), .9, None, 51)
# ---- blue road signs, in two languages
F = lambda z: ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../assets/font.ttf"), z); im = Image.new("RGB", (1024, 768), "#174E9C"); d = ImageDraw.Draw(im)
def sign(x, y, w, h, ar, en, a):
    d.rounded_rectangle((x + 4, y + 4, x + w - 5, y + h - 5), 20, fill="#1C59AE", outline="#FFFFFF", width=7); cx, cy = x + 75, y + h / 2; c, s = math.cos(a), math.sin(a); R = lambda px, py: (cx + px * c - py * s, cy + px * s + py * c); d.line([R(0, 62), R(0, -30)], fill="white", width=17); d.polygon([R(-34, -18), R(0, -66), R(34, -18)], fill="white")
    fit = lambda t, z: F(min(z, int(z * 345 / F(z).getlength(t)))); d.text((x + 312, y + h * .34), ar, font=fit(ar, 60), fill="white", anchor="mm"); d.text((x + 312, y + h * .70), en, font=fit(en, 44), fill="white", anchor="mm")
for i, (ar, en, a) in enumerate((("طريق الملك فهد", "King Fahd Rd", 0), ("العليا", "Al Olaya", .8), ("المالية", "KAFD", 0), ("التحلية", "Tahlia St", .8), ("وسط الرياض", "Riyadh Center", 0), ("طريق الملك عبدالله", "King Abdullah Rd", -.8))): sign(i % 2 * 512, i // 2 * 256, 512, 256, ar, en, a)
im.save(f"{O}/signs.png", optimize=True)

# ---- shop signs, our own plain names: 4 x 4, each 6 x 1.1 m
im = Image.new("RGB", (2048, 768), "#222"); d = ImageDraw.Draw(im)
for i, (ar, en, c) in enumerate((("صيدلية", "Pharmacy", "#0E7C66"), ("قهوة", "Coffee", "#4A2C1E"), ("بخاري ومندي", "Bukhari & Mandi", "#B3261E"), ("مغسلة ملابس", "Laundry", "#1E5FA8"), ("تموينات", "Grocery", "#2E7D32"), ("حلاق", "Barber", "#1B1D22"), ("جوالات", "Mobiles", "#4B2A86"), ("عطور", "Perfumes", "#7A5A1E"), ("مكتبة", "Books", "#20507A"), ("شاورما", "Shawarma", "#D0661A"), ("ورد", "Flowers", "#9C2F62"), ("مخبز", "Bakery", "#8A5A2B"), ("عصيرات", "Juices", "#3F8F2F"), ("خياط", "Tailor", "#37474F"), ("زينة سيارات", "Car care", "#A81C1C"), ("بصريات", "Optics", "#0F6E8C"))):
    x, y = i % 4 * 512, i // 4 * 192; d.rectangle((x, y, x + 511, y + 191), fill=c); d.rectangle((x, y, x + 511, y + 8), fill="#FFFFFF"); d.rectangle((x, y + 180, x + 511, y + 191), fill="#00000055"); z = min(92, int(92 * 450 / F(92).getlength(ar))); d.text((x + 256, y + 78), ar, font=F(z), fill="white", anchor="mm"); d.text((x + 256, y + 148), en, font=F(40), fill="#F3E9D2", anchor="mm")
im.save(f"{O}/shopsigns.png", optimize=True)
