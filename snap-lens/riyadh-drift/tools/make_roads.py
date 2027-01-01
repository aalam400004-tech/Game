"""python make_roads.py data/streets.json Assets/Scripts/Roads.ts [picture.png]: the main streets of Riyadh as a light net for the game.
The lines are the real ones times SCALE; the two sides of a street and its service road become one street. Metres from Kingdom Tower, x east, y north.
Source: OpenStreetMap contributors (ODbL), Overture Maps."""
import sys, json, math, random, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as N
from skimage.morphology import skeletonize, remove_small_holes
from skimage.measure import approximate_polygon
SCALE = .2; AREA = (-1180, -560, 520, 1440); RES = 2; HALF = {3: 19, 2: 11}   # half widths of the streets
ALSO = ("الأمير محمد بن عبد العزيز", "العروبة")                                     # smaller ones that the map names
S = [(3 if s["w"] == 3 else 2, s["n"], [(x * SCALE, y * SCALE) for x, y in s["p"]]) for s in json.load(open(sys.argv[1])) if s["w"] >= 2 or any(a in s["n"] for a in ALSO)]
def cross(n1, n2):
    A = [p for _, n, q in S if n1 in n for p in q]; B = [p for _, n, q in S if n2 in n for p in q]; return min((math.dist(a, b), a) for a in A for b in B)[1]
ARENAS = [(-860, 1180), (-164, 36), cross("طريق الملك فهد", "طريق الملك عبدالله"), cross("طريق التخصصي", "طريق الأمير محمد بن عبد العزيز")]; SIDE = 140
TOWERS = [[0, 0, 36, 98], [-667, 1141, 90, 152], [213, -469, 26, 26]]   # where each stands and the room it needs; moved off the streets below
x0, y0, x1, y1 = AREA; W, H = (x1 - x0) // RES, (y1 - y0) // RES; px = lambda p: ((p[0] - x0) / RES, (y1 - p[1]) / RES); back = lambda r, c: (x0 + (c + .5) * RES, y1 - (r + .5) * RES)
def paint(lines, half):
    i = Image.new("L", (W, H)); d = ImageDraw.Draw(i); r = half / RES
    for l in lines:
        q = [px(p) for p in l]; d.line(q, fill=1, width=round(2 * r))
        for x, y in q: d.ellipse((x - r, y - r, x + r, y + r), fill=1)
    return np.array(i) > 0
big = paint([l for w, _, l in S if w == 3], 17); net = big | paint([l for w, _, l in S if w == 2], 12)
net = remove_small_holes(N.binary_closing(np.pad(net, 12, mode="edge"), iterations=5)[12:-12, 12:-12], max_size=900); sk = skeletonize(net)
K = np.ones((3, 3)); pts = {tuple(p) for p in np.argwhere(sk)}; near = lambda p: [(p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (p[0] + a, p[1] + b) in pts]
knots = {p for p in pts if len(near(p)) != 2}; lab, n = N.label(np.array([[False]]) if not knots else np.isin(np.arange(W * H), [r * W + c for r, c in knots]).reshape(H, W), K)
mid = {k + 1: tuple(m) for k, m in enumerate(N.center_of_mass(lab > 0, lab, range(1, n + 1)))}; E = []; seen = set()
for k in knots:
    for q in near(k):
        if q in knots or (k, q) in seen: continue
        way = [k, q]
        while way[-1] not in knots:
            nx = [a for a in near(way[-1]) if a != way[-2] and a not in way[-3:]]; ends = [a for a in nx if a in knots]; 
            if not nx: break
            way.append(ends[0] if ends else nx[0])
        seen.add((way[-1], way[-2])); E.append([lab[way[0]], lab[way[-1]] if way[-1] in knots else 0, way])
length = lambda w: sum(math.dist(a, b) for a, b in zip(w, w[1:])) * RES
for _ in range(3): # short dead ends are not streets
    deg = {}
    for a, b, _w in E: deg[a] = deg.get(a, 0) + 1; deg[b] = deg.get(b, 0) + 1
    edge = lambda p: p[0] < 4 or p[1] < 4 or p[0] > H - 5 or p[1] > W - 5
    E = [e for e in E if not ((deg[e[0]] == 1 and not edge(e[2][0]) or deg[e[1]] == 1 and not edge(e[2][-1])) and length(e[2]) < 90) and not (e[0] == e[1] and length(e[2]) < 120)]
dist = N.distance_transform_edt(~skeletonize(big)) * RES; R = []
for a, b, w in E:
    w = [mid.get(a, w[0])] + w[1:-1] + [mid.get(b, w[-1])]; q = np.array(w, float); s = N.gaussian_filter1d(q, 5, axis=0, mode="nearest"); u = np.minimum(np.arange(len(q)), np.arange(len(q))[::-1]); m = np.clip(u / 10, 0, 1)[:, None]; q = q * (1 - m) + s * m
    main = np.median([dist[int(min(H - 1, r)), int(min(W - 1, c))] for r, c in w]) < 12; q = approximate_polygon(q, .8); R.append((3 if main else 2, [tuple(round(v) for v in back(r, c)) for r, c in q]))
R = [r for r in R if len(r[1]) > 1 and sum(math.dist(a, b) for a, b in zip(r[1], r[1][1:])) > 8]
# ---- what stands beside the streets ----
road = np.zeros((H, W), bool)
for w, l in R: road |= paint([l], HALF[w])
solid = road.copy(); im = Image.fromarray(solid.astype(np.uint8)); d = ImageDraw.Draw(im)
def box(x, y, w, h, turn, f=1):
    c, s = math.cos(turn), math.sin(turn); d.polygon([px((x + a * w / 2 * c - b * h / 2 * s, y + a * w / 2 * s + b * h / 2 * c)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], fill=f)
for x, y in ARENAS: box(x, y, SIDE + 24, SIDE + 24, 0)
def busy(x, y, w, h): return any(road[int(Y), int(X)] for a in np.linspace(-.5, .5, 9) for b in np.linspace(-.5, .5, 9) for X, Y in [px((x + a * w, y + b * h))] if 0 <= X < W and 0 <= Y < H) or any(abs(x - a) < (SIDE + w) / 2 + 8 and abs(y - b) < (SIDE + h) / 2 + 8 for a, b in ARENAS)
for t in TOWERS: # the nearest free place
    t[:2] = min(((t[0] + a, t[1] + b) for a in range(-240, 241, 4) for b in range(-240, 241, 4) if not busy(t[0] + a, t[1] + b, t[2], t[3])), key=lambda p: math.dist(p, t[:2])); box(*t, 0)
G = random.Random(7); B = []; P = []
def free(x, y, w, h, t):
    a = np.array(im); i2 = Image.new("L", (W, H)); 
    c, s = math.cos(t), math.sin(t)
    for u in np.linspace(-.5, .5, 6):
        for v in np.linspace(-.5, .5, 6):
            X, Y = px((x + u * w * c - v * h * s, y + u * w * s + v * h * c))
            if not (0 <= X < W and 0 <= Y < H) or im.getpixel((int(X), int(Y))): return False
    return True
def along(l, step, at=0):
    s = -at
    for a, b in zip(l, l[1:]):
        L = math.dist(a, b); t = math.atan2(b[1] - a[1], b[0] - a[0])
        while s < L: 
            if s >= 0: yield a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L, t
            s += step
        s -= L
for w, l in sorted(R, key=lambda r: -r[0]):
    for side in (1, -1):
        for x, y, t in along(l, 6):
            a, b = G.uniform(18, 36), G.uniform(16, 24); o = HALF[w] + 8 + b / 2; X, Y = x - math.sin(t) * o * side, y + math.cos(t) * o * side
            if free(X, Y, a + 2, b + 1, t): box(X, Y, a + 5, b + 2, t); B.append((round(X), round(Y), round(math.degrees(t)) % 180, round(a), round(b), round(G.choice((G.uniform(9, 20), G.uniform(14, 30), G.uniform(28, 52) if w == 3 else 12))), G.randrange(6)))
def onroad(x, y): X, Y = px((x, y)); return 0 <= X < W and 0 <= Y < H and road[int(Y), int(X)]
ends = [p for _, l in R for p in (l[0], l[-1])]; inside = lambda x, y, m=0: any(abs(x - a) < SIDE / 2 + m and abs(y - b) < SIDE / 2 + m for a, b in ARENAS)
for w, l in R:
    for x, y, t in along(l, 14, 7):
        if inside(x, y, 6): continue
        if w == 3 and min(math.dist((x, y), e) for e in ends) > 45: P.append((round(x), round(y)))
    for side in (1, -1):
        for x, y, t in along(l, 22, 10):
            X, Y = x - math.sin(t) * (HALF[w] + 4) * side, y + math.cos(t) * (HALF[w] + 4) * side
            if not onroad(X, Y) and not inside(X, Y, 8): P.append((round(X), round(Y)))
for a, b in ARENAS: # palms around the places for drifting
    for k in range(-3, 4):
        for X, Y in ((a + k * 20, b - 76), (a + 76, b + k * 20), (a - k * 20, b + 76), (a - 76, b - k * 20)):
            if not onroad(X, Y): P.append((round(X), round(Y)))
flat = lambda l: [v for p in l for v in p]
open(sys.argv[2], "w").write("// Made by tools/make_roads.py from data/streets.json. Metres from Kingdom Tower, x east, y north.\n// The lines of the streets: © OpenStreetMap contributors (ODbL), Overture Maps\nexport const AREA = " + json.dumps(list(AREA)) + ", ARENAS = " + json.dumps([[round(a), round(b)] for a, b in ARENAS]) + f", ARENA = {SIDE}, TOWERS = " + json.dumps([t[:2] for t in TOWERS]) + ";\n/** Half of the width of a main street (with the palms in its middle) and of the others */\nexport const HALF: { [w: number]: number } = { 3: 19, 2: 11 };\n/** [3 main or 2, x, y, x, y, ...] */\nexport const ROADS: number[][] = " + json.dumps([[w] + flat(l) for w, l in R], separators=(",", ":")) + ";\n/** x, y, turn in degrees, width, depth, height, look */\nexport const HOUSES: number[][] = " + json.dumps(B, separators=(",", ":")) + ";\nexport const PALMS: number[][] = " + json.dumps(P, separators=(",", ":")) + ";\n")
print(TOWERS, len(R), "streets", round(sum(sum(math.dist(a, b) for a, b in zip(l, l[1:])) for _, l in R)), "m", sum(len(l) for _, l in R), "points", len(B), "houses", len(P), "palms", ARENAS)
if len(sys.argv) > 3:
    i = Image.new("RGB", (W, H), "#F0DAB2"); d = ImageDraw.Draw(i)
    for x, y, t, w, h, z, k in B: box(x, y, w, h, math.radians(t), "#B39A72")
    for w, l in sorted(R): d.line([px(p) for p in l], fill="#FFB43A" if w == 3 else "#fff", width=HALF[w])
    for x, y in ARENAS: box(x, y, SIDE, SIDE, 0, "#555")
    for t in TOWERS: box(*t, 0, "#37c")
    for x, y in P: X, Y = px((x, y)); d.ellipse((X - 1, Y - 1, X + 1, Y + 1), fill="#2a7a2a")
    i.save(sys.argv[3])
