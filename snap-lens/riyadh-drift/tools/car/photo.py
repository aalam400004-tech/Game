"""Prepares the catalogue photos for the cars: clean edges, flat round wheels, and the paint in any colour.  python photo.py name /tmp/car catalogueDir"""
import sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from marks import V
from fit import project
from scipy.ndimage import distance_transform_edt, map_coordinates
NUM = dict(camry=0, elantra=1, accord=2, shas=3, cruiser=4)
PAL = ["#F3F3F0", "#0B0C0E", "#9EA4AA", "#3E4348", "#CDB685", "#8A0F1B", "#1B2F8F", "#1E4A34"]
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, 1) ** (1 / 2.4) - .055)
# what is not paint although its colour is close: outlines read off the enlarged photos (the same numbers as in marks.py); the last one of a "car" entry is the car itself
NOT = {("camry", "F"): [[(1755, 255), (1815, 255), (1815, 310), (1790, 305)]],
    ("camry", "B"): [[(445, 425), (510, 385), (690, 360), (815, 385), (800, 420), (720, 460), (480, 460)], [(70, 350), (115, 350), (240, 400), (230, 435), (90, 425), (65, 390)], [(550, 665), (660, 668), (660, 690), (580, 685)], [(60, 615), (90, 620), (90, 632), (60, 630)]],
    ("accord", "F"): [[(492, 300), (720, 105), (1285, 115), (1200, 325)], [(1250, 318), (1310, 170), (1420, 88), (1560, 110), (1700, 215), (1690, 260)], [(75, 485), (170, 495), (560, 520), (1020, 480), (1010, 530), (890, 570), (690, 590), (640, 600), (585, 670), (140, 635), (75, 520)], [(60, 680), (210, 655), (455, 670), (740, 735), (900, 820), (1020, 820), (1020, 850), (300, 860), (50, 780)], (1140, 742, 96, 205), (1742, 583, 66, 172)],
    ("accord", "B"): [[(835, 140), (1345, 122), (1610, 282), (1035, 305), (980, 270)], [(280, 295), (420, 140), (570, 100), (740, 160), (866, 265), (850, 300), (760, 330)], [(928, 500), (1000, 420), (1760, 385), (1785, 385), (1785, 470), (1755, 480), (1670, 440), (1300, 460), (1190, 515)], [(1370, 475), (1590, 465), (1598, 555), (1380, 568)], [(1050, 680), (1085, 655), (1255, 648), (1245, 672)], [(1745, 615), (1812, 605), (1812, 625), (1760, 628)], [(845, 757), (1060, 765), (1110, 735), (1810, 680), (1810, 760), (1500, 800), (880, 815)], (716, 738, 96, 200), (92, 587, 64, 160)],
    ("cruiser", "F"): [[(470, 345), (680, 125), (1258, 138), (1208, 375), (1100, 375), (790, 350)], [(1262, 368), (1310, 160), (1420, 118), (1600, 105), (1685, 130), (1722, 235), (1690, 290), (1640, 318), (1335, 400)], [(90, 490), (190, 495), (680, 525), (760, 545), (1010, 530), (1030, 560), (1000, 635), (895, 645), (855, 800), (760, 825), (440, 815), (150, 770), (90, 740)], [(160, 810), (600, 840), (670, 885), (530, 890), (530, 940), (262, 915), (265, 860)], [(795, 870), (968, 865), (955, 935), (840, 935)], [(1330, 320), (1370, 305), (1475, 320), (1475, 390), (1400, 405), (1355, 465), (1305, 420)], [(440, 280), (520, 270), (470, 345), (440, 340)], (1143, 912, 68, 165), (1712, 735, 48, 132)],
    ("cruiser", "B"): [[(1075, 165), (1650, 155), (1730, 370), (1065, 395)], [(290, 348), (420, 160), (545, 128), (880, 135), (942, 178), (905, 320), (770, 390), (320, 375)], [(920, 450), (1000, 432), (1272, 430), (1215, 548), (925, 545)], [(1638, 410), (1785, 400), (1790, 475), (1690, 515)], [(1327, 563), (1572, 545), (1575, 612), (1338, 632)], [(995, 880), (1020, 815), (1200, 812), (1130, 885)], [(1710, 775), (1800, 755), (1790, 820), (1760, 815)], [(195, 290), (290, 290), (295, 380), (260, 430), (200, 370)], (702, 897, 74, 165), (112, 735, 52, 130)]}
CAR = {"F": [(60, 760), (60, 560), (90, 480), (210, 420), (420, 350), (450, 285), (520, 270), (680, 110), (800, 60), (960, 45), (1380, 45), (1410, 25), (1425, 45), (1620, 55), (1700, 80), (1745, 140), (1800, 290), (1825, 400), (1830, 560), (1800, 690), (1640, 790), (1270, 915), (1000, 995), (720, 1003), (200, 945), (110, 925), (60, 870)],
    "B": [(15, 560), (20, 440), (40, 390), (190, 340), (200, 300), (285, 285), (420, 150), (520, 90), (640, 70), (1000, 65), (1270, 60), (1290, 50), (1310, 65), (1500, 75), (1640, 110), (1665, 150), (1740, 360), (1785, 400), (1800, 560), (1800, 800), (1760, 870), (1500, 900), (1200, 930), (880, 945), (830, 900), (570, 895), (210, 820), (40, 700)]}
def area(shapes, o):
    m = np.zeros((756 * 2, 1344 * 2), np.uint8); z = lambda p: (np.array(p) / 3 + o) * 2
    for s in shapes:
        if isinstance(s, tuple): cv2.ellipse(m, tuple(int(q) for q in z(s[:2])), (int(s[2] / 1.5), int(s[3] / 1.5)), 0, 0, 360, 255, -1)
        else: cv2.fillPoly(m, [np.round(z(s)).astype(np.int32)], 255, cv2.LINE_AA)
    return cv2.resize(m, (1344, 756), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
# things that stand in front of the body in a photo; they are parts of their own, so the body behind them is filled in
FRONT = {("shas", "F"): [[(600, 130), (640, 72), (695, 72), (722, 130), (705, 200), (742, 465), (905, 555), (905, 622), (790, 598), (680, 552), (672, 470), (635, 200)], [(528, 328), (618, 328), (648, 410), (648, 498), (600, 498), (532, 448)]], ("shas", "B"): [[(254, 284), (330, 284), (345, 430), (305, 435), (254, 395)]]}
# pale roofs are paint too
ROOF = {("camry", "F"): [(715, 97), (770, 62), (900, 50), (1200, 50), (1400, 65), (1190, 92), (1130, 118), (930, 103)], ("camry", "B"): [(445, 122), (560, 80), (700, 62), (1000, 62), (1180, 78), (1000, 105), (905, 148), (870, 145), (650, 128)], ("elantra", "F"): [(618, 88), (560, 47), (680, 40), (900, 52), (1040, 72), (1080, 90), (870, 77)], ("elantra", "B"): [(925, 118), (760, 66), (900, 50), (1150, 62), (1325, 88), (1130, 88), (1000, 100)]}
def paint_mask(name, im, d, w):
    """Where the photo shows painted metal (not lamps, glass, grille, plates or wheels)"""
    lab = cv2.cvtColor(im.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]; o = V[name, w]["o"]
    if name in ("accord", "cruiser"): a, b = (cv2.GaussianBlur(q, (0, 0), 4) for q in (a, b))
    C = np.hypot(a, b); H = np.degrees(np.arctan2(b, a)); car = cv2.dilate(cv2.imread(f"{d}/mask_{w}.png", 0), np.ones((3, 3))) / 255.
    s = {"camry": st(5, 11, C) * ((H > -30) & (H < 60)), "elantra": st(5, 11, C) * ((H < -35) & (H > -115)), "accord": st(.8, 2, C) * ((H < -40) & (H > -170)) * st(2, 6, L) * car, "shas": st(5, 10, C) * ((H > 55) & (H < 110)) * st(22, 32, L), "cruiser": st(48, 62, L) * (C < 12) * area([CAR[w]], o)}[name]
    s = cv2.GaussianBlur(s.astype(np.float32), (0, 0), .6)
    if (name, w) in NOT: s = s * (1 - area(NOT[name, w], o))
    if (name, w) in ROOF: s = np.maximum(s, area([ROOF[name, w]], o))
    return np.clip(s, 0, 1)
def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def eye(p): R = cv2.Rodrigues(p[:3])[0]; return -R.T @ p[3:6]
def recolour(im, mask, hexa):
    """The same light and shade on another paint"""
    x = lin(im[..., ::-1] / 255.); new = lin(np.array([int(hexa[i:i + 2], 16) for i in (1, 3, 5)]) / 255.); Y = x @ (.2126, .7152, .0722); m = mask > .8; ref = np.median(Y[m]); old = np.median(x[m], 0); shine = np.clip(x.min(-1) - old.min() * 1.0, 0, 1); ny = new @ (.2126, .7152, .0722)
    g = np.clip(.95 - .22 * np.log10(max(ny, .02) / ref), .45, 1.1); g = min(g, .34) if ny > .5 and ref < .3 else g; r = np.clip(Y / ref, .03, 6) ** g; r = np.where(r > 1, 1 + (r - 1) * .12, r) * .86 if ny > .5 else np.where(r > 1, 1 + (r - 1) * .6, r); out = new * r[..., None]; gloss = .10 if ny < .03 else .0; out = out + gloss * (np.clip(Y / ref, 0, 3) ** 1.5)[..., None] * .12 + .35 * shine[..., None] * (ref < .35)
    k = mask[..., None]; return np.clip(srgb(np.clip(x * (1 - k) + out * k, 0, 1)) * 255, 0, 255)[..., ::-1]
def spread(im, mask):
    """Continues the car's edge colour outwards, so no white background ever lands on the car"""
    i = distance_transform_edt(mask == 0, return_distances=False, return_indices=True); return im[i[0], i[1]]
SHAS = [(40, 330), (50, 322), (415, 290), (440, 150), (480, 90), (540, 55), (980, 38), (1040, 55), (1230, 95), (1290, 140), (1370, 300), (1375, 292), (1420, 292), (1422, 385), (1395, 395), (1410, 420), (1465, 420), (1740, 540), (1760, 590), (1785, 610), (1785, 735), (1828, 770), (1828, 890), (1760, 935), (1755, 1050), (1700, 1125), (1600, 1135), (1520, 1080), (1480, 1000), (1380, 1005), (1240, 1020), (1190, 1060), (1100, 1050), (1035, 1065), (1000, 1190), (900, 1232), (830, 1210), (770, 1120), (745, 990), (712, 985), (712, 910), (690, 905), (480, 825), (385, 840), (360, 900), (320, 945), (250, 950), (190, 890), (165, 780), (135, 778), (140, 620), (50, 620), (45, 575), (60, 560), (45, 460)]
TYRES = [[(935, 1000), (960, 1070), (1010, 1115), (1100, 1140), (1170, 1125), (1225, 1060), (1250, 960), (1250, 800), (1150, 700), (1000, 900)], [(1560, 820), (1570, 870), (1600, 900), (1680, 915), (1740, 895), (1775, 800), (1790, 640), (1700, 560), (1600, 750)], [(130, 940), (170, 1020), (230, 1050), (340, 1055), (390, 1020), (425, 960), (300, 930)], [(1240, 800), (1240, 940), (1265, 940), (1272, 830)]]
ACCORD = [(60, 690), (45, 655), (70, 560), (75, 470), (130, 430), (290, 350), (465, 300), (450, 262), (470, 240), (515, 225), (530, 250), (640, 160), (720, 100), (840, 65), (1000, 45), (1330, 45), (1480, 62), (1600, 115), (1710, 200), (1800, 250), (1830, 330), (1838, 480), (1800, 590), (1795, 640), (1770, 715), (1720, 742), (1660, 735), (1600, 670), (1470, 710), (1245, 785), (1220, 850), (1180, 930), (1110, 953), (1030, 925), (970, 870), (870, 870), (700, 858), (395, 830), (350, 862), (240, 868), (180, 830), (150, 805), (50, 780)]
def cut(name, d, K, fit, info, im):
    """The car alone, without the studio, in every colour"""
    from fit import bend_at
    M = (area([dict(shas=SHAS, accord=ACCORD).get(name, CAR["F"])], K["o"]) > .5).astype(np.uint8) if name in ("shas", "cruiser", "accord") else (cv2.imread(f"{d}/mask_F.png", 0) > 0).astype(np.uint8); t = np.linspace(0, 2 * np.pi, 60)
    cx, cy, rx, ry, ax = K["rim"]; ty = np.zeros_like(M)
    for x in info[3:5]:
        for sd, wy in ((1, .97), (1, .72), (-1, .72), (-1, .97)): a = bend_at(fit, np.array([[x, info[1] * .97, info[5]]]))[0]; r = info[5]; c_ = project(fit["F_cam"], np.stack([a[0] + r * np.cos(t), np.full(60, sd * abs(a[1]) * wy / .97), a[2] + r * np.sin(t)], 1) * (1, K["side"], 1))[0]; cv2.fillPoly(ty, [np.round(c_).astype(np.int32)], 1)
    g = np.full(M.shape, cv2.GC_BGD, np.uint8); wide = cv2.dilate(M | ty, np.ones((9, 9), np.uint8)); g[wide > 0] = cv2.GC_PR_FGD; up = cv2.dilate(M, np.ones((45, 45), np.uint8)); rows = np.arange(M.shape[0])[:, None] < np.where(M)[0].mean(); g[(up > 0) & (wide == 0) & rows] = cv2.GC_PR_BGD; g[cv2.erode(M, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD; u8 = im.astype(np.uint8); cv2.grabCut(u8, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); m = ((g == 1) | (g == 3)).astype(np.uint8)
    if name in ("shas", "accord"): m = M
    else:
        lab_ = cv2.cvtColor(im.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); pale = ((lab_[..., 0] > (70 if name == "accord" else 80)) & (np.hypot(lab_[..., 1], lab_[..., 2]) < 4)).astype(np.uint8); n_, l_ = cv2.connectedComponents(pale); m = np.where(l_ == l_[5, 5], 0, m).astype(np.uint8) if name != "cruiser" else m
    if name == "cruiser": m = M | (area(TYRES, K["o"]) > .5).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); m = __import__('scipy.ndimage').ndimage.binary_fill_holes(m).astype(np.uint8); n, lab, st_, _ = cv2.connectedComponentsWithStats(m); m = (lab == 1 + np.argmax(st_[1:, 4])).astype(np.uint8) if n > 1 else m; A = cv2.GaussianBlur(cv2.resize(m * 255., None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), (0, 0), 1.6); A = np.clip((A - 110) * 2.2, 0, 255); y, x = np.where(m); y0, y1, x0, x1 = y.min() * 2 - 6, y.max() * 2 + 8, x.min() * 2 - 6, x.max() * 2 + 8
    pm = np.load(f"{d}/paint_F.npy"); pm = cv2.resize(pm, None, fx=2, fy=2)[max(y0, 0):y1, max(x0, 0):x1]; cv2.imwrite(f"{d}/cut_mask.png", (np.clip(pm, 0, 1) * 255).astype(np.uint8))
    for i in ["own"] + list(range(8)): z = cv2.imread(f"{d}/flat_F_{i}.png").astype(np.float32); z = np.where(cv2.erode(m, np.ones((3, 3), np.uint8))[..., None] > 0, z, spread(z, cv2.erode(m, np.ones((5, 5), np.uint8)))); z = cv2.resize(z, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC); z = np.clip(z * 1.6 - cv2.GaussianBlur(z, (0, 0), 1.6) * .6, 0, 255); cv2.imwrite(f"{d}/cut_{i}.png", np.dstack([z, A])[max(y0, 0):y1, max(x0, 0):x1].astype(np.uint8))
if __name__ == "__main__":
    name, out, cat = sys.argv[1:4]; d = f"{out}/{name}"; fit = np.load(d + "/fit.npz"); info = np.load(d + "/mesh.npz")["info"]; im = cv2.imread(f"{cat}/i-00{NUM[name]}.jpg").astype(np.float32)
    for w in "FB":
        K = V[name, w]; mask = cv2.imread(f"{d}/mask_{w}.png", 0); u = project(fit[w + "_cam"], fit["v"] * (1, K["side"], 1))[0]; pm = paint_mask(name, im, d, w); np.save(f"{d}/paint_{w}.npy", pm.astype(np.float32)); cv2.imwrite(f"{d}/paint_{w}.png", (pm * 255).astype(np.uint8)); inner = cv2.erode(mask, np.ones((5, 5), np.uint8)); allow = inner.copy()
        if name in ("shas", "cruiser"): g = cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_BGR2GRAY); allow = np.maximum(allow, cv2.erode(((g < (238 if name == "shas" else 205)) * 255).astype(np.uint8), np.ones((3, 3), np.uint8)))
        if name == "cruiser": allow = cv2.erode((area([CAR[w]], K["o"]) > .9).astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
        if (name, w) in FRONT: allow = np.where(area(FRONT[name, w], K["o"]) > .05, 0, allow).astype(np.uint8)
        # the wheels and their dark arches leave no trace on the paint around them
        from fit import bend_at
        for x in info[3:5]: t = np.linspace(0, 2 * np.pi, 48); a = bend_at(fit, np.array([[x, info[1] * .97, info[5]]]))[0]; k = (.415 if name in "camry elantra accord" else .52); c_ = project(fit[w + "_cam"], np.stack([a[0] + k * np.cos(t), np.full(48, a[1]), a[2] + k * np.sin(t)], 1) * (1, K["side"], 1))[0]; cv2.fillPoly(allow, [np.round(c_).astype(np.int32)], 0)
        big = lambda z: (lambda y: np.clip(y * 1.7 - cv2.GaussianBlur(y, (0, 0), 1.6) * .7, 0, 255))(cv2.resize(z.astype(np.float32), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC))
        for i, c in [("own", None)] + list(enumerate(PAL)): (lambda z: (cv2.imwrite(f"{d}/flat_{w}_{i}.png", z), cv2.imwrite(f"{d}/photo_{w}_{i}.png", big(spread(z, allow)))))(im if c is None else recolour(im, pm, c))
        if w == "F": cut(name, d, K, fit, info, im)
        # the wheel, turned to face us
        cx, cy, rx, ry, ax = K["rim"]; c = np.array([cx, cy]) / 3 + K["o"]; rx /= 3; ry /= 3; p = np.array([info[3 + ax], info[1], info[5]]) * (1, K["side"], 1); f = lambda q: project(fit[w + "_cam"], q[None])[0][0]; a = f(p + (.1, 0, 0)) - f(p - (.1, 0, 0)); b = f(p + (0, 0, .1)) - f(p - (0, 0, .1)); a[0] *= rx / np.hypot(a[0], b[0]); hx = a[0]; t = np.hypot(a[1], b[1]); a[1] *= ry / t; b = np.array([b[0] * 0, b[1] * ry / t]); b[1] = -np.sqrt(ry ** 2 - a[1] ** 2); a[0] = np.sign(a[0]) * rx
        N = 512; g = (np.arange(N) + .5) / N * 2 - 1; X, Z = np.meshgrid(g, -g); X = X * 1.03; Z = Z * 1.03; S = np.stack([map_coordinates(im[..., k], [c[1] + X * a[1] + Z * b[1], c[0] + X * a[0] + Z * b[0]], order=3) for k in range(3)], -1); cv2.imwrite(f"{d}/rim{ax}.png", np.clip(S, 0, 255))
    print(name, "photos ready")
