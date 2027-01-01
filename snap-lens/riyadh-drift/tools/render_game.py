"""python render_game.py outdir scene [samples] [scale%]: pictures of the game without the buttons. scenes: kingdom kafd street start"""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import *
import cars, city
from city import *
out, scene = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 24; PC = int(sys.argv[4]) if len(sys.argv) > 4 else 50
def start(**haze_):
    reset(900, N); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1080, 1920, PC; s.render.film_transparent = False; s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 40; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .45
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
    city.HAZE.update(haze_)
def cam(at, to, lens=24, up=.215):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.lens = lens; c.sensor_fit = "HORIZONTAL"; c.sensor_width = 24; c.clip_end = 9000; c.shift_y = -up; o = link(bpy.data.objects.new("c", c)); s.camera = o; o.location = at; o.rotation_euler = (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler()
def car(name, x, y, head, color=None): e = cars.build(name, color, 0 if color in ("#F4F4F2", "#F2F2F0", "#F3F3F0") else None); e.location = (x, y, 0); e.rotation_euler[2] = math.radians(head); return e
def drift(name, head, R=17, color=None, back=1.38, wide=.8, sweep=1.7, side=1, puffs=34, glow=.10, col="#FFFFFF"):
    """The car slides along a circle (side 1: to the left); two black marks and the smoke follow the back wheels"""
    car(name, 0, 0, head, color); T = haze(material("marks", "#0E0E10", .9)); h = math.radians(head); cx = -side * R
    for s in (1, -1):
        wx = -back * math.cos(h) - s * wide * math.sin(h); wy = -back * math.sin(h) + s * wide * math.cos(h); r = math.hypot(wx - cx, wy); a0 = math.atan2(wy, (wx - cx) * side)
        flat([(cx + side * r * math.cos(a0 - t * sweep / 60), r * math.sin(a0 - t * sweep / 60)) for t in range(61)], lambda u: .25 * (1 - .4 * u), .012 + .001 * s, T)
    G = random.Random(4); wx = -back * math.cos(h); wy = -back * math.sin(h); P = []
    for i in range(puffs): u = (i / puffs) ** .8; out_ = side * (.9 + 4.2 * u) * G.uniform(.5, 1.2); P.append((wx + out_ * 1.15 + G.uniform(-.4, .4), wy - .5 - 1.6 * u * G.uniform(.2, 1), .22 + 1.25 * u * G.uniform(.2, 1), .28 + .85 * u * G.uniform(.7, 1.2), .56 - .36 * u))
    smoke(P, col, glow)
def rings_on_ground(spots):
    T = haze(material("old", "#1B1B1E", .95))
    for x, y, r, a, b in spots:
        for d in (0, 1.5): flat([(x + (r + d) * math.cos(a + (b - a) * i / 70), y + (r + d) * math.sin(a + (b - a) * i / 70)) for i in range(71)], .2, .006, T)
def curb(x, y, w, d, top="#D8C39C"):
    """A raised island with a striped black and yellow edge"""
    A, B = haze(material("cy", "#F2C12E", .6)), haze(material("cb", "#1E1E20", .6)); slab(x, y, w, d, .24, haze(material("isl", top, .9)))
    for (ax, ay, bx, by) in ((x - w / 2, y - d / 2, x + w / 2, y - d / 2), (x - w / 2, y + d / 2, x + w / 2, y + d / 2), (x - w / 2, y - d / 2, x - w / 2, y + d / 2), (x + w / 2, y - d / 2, x + w / 2, y + d / 2)):
        L = math.dist((ax, ay), (bx, by)); n = max(1, min(80, round(L / 1.5)))
        for i in range(n): u = (i + .5) / n; cars.box((A, B)[i % 2], (ax + (bx - ax) * u, ay + (by - ay) * u, .13), ((L / n, .25, .26) if ay == by else (.25, L / n, .26)), .02)
def lights(xy, h=10, night=False, arm=2):
    P = haze(material("pole", "#8E949A", .4, metal=.6)); E = material("bulb", "#FFE0A8", emit=(14 if night else .6))
    for x, y, s in xy:
        cars.tube(P, [(x, y, 0), (x, y, h), (x + s * arm, y, h + .5)], .09); cars.box(E, (x + s * arm, y, h + .42), (.9, .35, .12), .03)
        if night: lamp(x + s * arm, y, h - .3, 2600)
def bays(x0, x1, y, d=5, step=2.7, z=.008):
    W = haze(material("white", "#F4F1E8", .7)); n = int((x1 - x0) / step)
    for i in range(n + 1): slab(x0 + i * step, y, .12, d, z, W)
    slab((x0 + x1) / 2, y + d / 2, x1 - x0, .12, z, W)
def skyline(seed, x0=-330, x1=330, y0=150, rows=4, skip=lambda x, y: False, lo=12, hi=42):
    G = random.Random(seed); C = []
    for j in range(rows):
        x = x0 - j * 60
        while x < x1 + j * 60:
            w = G.uniform(22, 44); y = y0 + j * 75 + G.uniform(-8, 8)
            if not skip(x + w / 2, y): C.append((x + w / 2, y, w, G.uniform(22, 36)))
            x += w + G.uniform(5, 18)
    houses(C, seed, lo, hi)
def jitter(n, seed, x0, x1, y0, y1): G = random.Random(seed); return [(G.uniform(x0, x1), G.uniform(y0, y1)) for _ in range(n)]
def kingdom_scene():
    start(col="#F3BE8E", far=4200, night=False); world("#4E86C6", "#F2C9A2", "#FFB877", .75, (22, 235), 4.2, "#FFC68A")
    slab(0, 0, 6000, 6000, -.05, haze(material("sand", "#DDBB86", .95))); slab(0, 20, 130, 130, 0, asphalt())
    for y in (34, 50): bays(-58, -14, y); bays(14, 58, y)
    W = haze(material("white2", "#F4F1E8", .7)); [flat([(r * math.cos(i * math.pi / 40), 14 + r * math.sin(i * math.pi / 40)) for i in range(81)], .22, .007, W) for r in (11.5,)]
    curb(0, 88, 130, 5); curb(-34, 42, 40, 2); curb(34, 42, 40, 2); M = palm_mesh(); many(M, [(x, 88) for x in range(-60, 61, 10)] + [(x, 42) for x in range(-50, -15, 11)] + [(x, 42) for x in range(18, 54, 11)]); slab(0, 104, 1500, 24, .01, asphalt("road", "#3F4044")); [slab(x, 104, 5, .2, .02, W) for x in range(-200, 200, 12)]
    G = random.Random(3); [car(n, x, y, h, c) for n, x, y, h, c in (("accord", 20.7, 34, 90, "#F2F2F0"), ("cruiser", 28.8, 34, -90, None), ("shas", -25, 34, 90, None), ("elantra", -40, 50, 90, "#7B1E22"), ("camry", 42, 50, 90, "#F4F4F2"), ("accord", -20, 101, 0, None), ("cruiser", 16, 107, 180, "#C9B58F"))]
    lights([(-12, 62, -1), (12, 62, 1), (-50, 70, 1), (50, 70, -1)]); skyline(5, skip=lambda x, y: abs(x - 50) < 120 and y < 420, y0=140, lo=10, hi=34); kingdom(66, 560, 14)
    rings_on_ground([(-9, 15, 5, .2, 6), (10, 20, 6.5, 1, 7), (-4, 29, 4, 0, 5)]); drift("elantra", 90 + 42); cam((.8, -7.6, 3.1), (0, 10, 3.3), 19)
def kafd_scene():
    start(col="#1B2A4E", far=3200, night=True); world("#0A1230", "#1E2F60", "#5C5796", .95, (38, 200), .35, "#9DB8FF", 3)
    slab(0, 0, 6000, 6000, -.05, haze(material("sand", "#6E6250", .95))); slab(0, 20, 150, 150, 0, asphalt("asp", "#43454C")); W = haze(material("white2", "#F4F1E8", .7)); [flat([(r * math.cos(i * math.pi / 40), 16 + r * math.sin(i * math.pi / 40)) for i in range(81)], .25, .007, W) for r in (14, 27)]
    curb(0, 96, 150, 6, "#9C8F7A"); many(palm_mesh(), [(x, 96) for x in range(-70, 71, 9)] + [(s * 40, y) for s in (-1, 1) for y in range(20, 80, 12)]); [curb(s * 40, 48, 3, 70, "#9C8F7A") for s in (-1, 1)]
    lights([(s * 38, y, -s) for s in (-1, 1) for y in (10, 34, 58)] + [(s * 16, 92, 0) for s in (-1, 1)], 10, True); lamp(-3, -6, 7, 1500, "#FFE3BC", 1.5); lamp(7, 3, 6, 900, "#8FB6FF", 1.5); kafd(20, 760); skyline(8, y0=150, rows=3, skip=lambda x, y: -230 < x < 230, lo=14, hi=40)
    [car(n, x, y, h, c) for n, x, y, h, c in (("cruiser", -33, 30, 60, None), ("shas", 33, 44, 120, None), ("accord", 33.5, 26, 100, "#F2F2F0"))]
    rings_on_ground([(8, 22, 6, .2, 6), (-9, 17, 5, 1, 7)]); drift("camry", 90 - 42, side=-1, glow=.1, col="#C9D6F2"); cam((-.8, -7.6, 3.0), (0, 10, 3.9), 19)
def street_scene():
    start(col="#CFE2F0", far=2600, night=False); world("#2F7FD0", "#A9D3EE", "#E6EFEF", .85, (58, 215), 4.0, "#FFF3DC")
    slab(0, 0, 6000, 6000, -.05, haze(material("sand", "#E2C594", .95))); slab(0, 300, 44, 800, 0, asphalt("road", "#4B4C51")); W = haze(material("white2", "#F7F5EE", .7)); Y = haze(material("yl", "#F2B92E", .7))
    for s in (-1, 1):
        [slab(s * x, 300, .2, 800, .01, c) for x, c in ((2.2, Y), (18, W))]; [slab(s * x, y, .18, 4, .01, W) for x in (6.2, 10.1, 14) for y in range(-10, 420, 12)]; slab(s * 26, 300, 8, 800, .02, haze(material("walk", "#D9CDB8", .9)))
    curb(0, 210, 2.6, 400); M = palm_mesh(); many(M, [(0, y) for y in range(14, 400, 13)], size=.95); many(M, [(s * 26, y) for s in (-1, 1) for y in range(4, 300, 17)]); lights([(s * 21, y, -s) for s in (-1, 1) for y in range(18, 260, 34)])
    G = random.Random(9); C = []
    for s in (-1, 1):
        y = -10
        while y < 620: d = G.uniform(20, 38); C.append((s * (30 + 14), y + d / 2, 26, d)); y += d + G.uniform(3, 9)
    houses(C, 9, 12, 44); kingdom(62, 620, -12); faisaliah(-34, 600)
    S = haze(material("sign", "#1E5FA8", .5, emit=.12)); P = haze(material("pole2", "#9AA0A6", .4, metal=.6)); cars.tube(P, [(-20, 62, 0), (-20, 62, 9.6), (-1.5, 62, 9.6)], .18); cars.tube(P, [(20, 62, 0), (20, 62, 9.6), (1.5, 62, 9.6)], .18)
    F = bpy.data.fonts.load(FONT) if (FONT := os.environ.get("SIGN_FONT")) else None
    for x, w, t in ((-8.5, 11, "signL"), (8.5, 11, "signR")): cars.box(W, (x, 61.7, 8.7), (w + .3, .1, 3.5), .05); cars.box(S, (x, 61.62, 8.7), (w, .1, 3.2), .05)
    [car(n, x, y, h, c) for n, x, y, h, c in (("accord", 8, 26, 90, "#F4F4F2"), ("camry", 16, 40, 90, "#7B1E22"), ("shas", 12, 58, 90, None), ("elantra", -8, 34, -90, None), ("cruiser", -12, 22, -90, "#1A1C20"), ("accord", -16, 50, -90, None))]
    drift("cruiser", 90 + 34, R=26, back=1.42, wide=.85, sweep=1.0); [setattr(o, "location", o.location) for o in []]; cam((.8, -8.4, 3.5), (0.2, 10, 3.2), 19)
def start_scene():
    start(col="#F3BE8E", far=4200, night=False); world("#3F6FB4", "#F0B98E", "#FF9F63", .85, (24, 205), 4.2, "#FFC68A"); slab(0, 0, 6000, 6000, -.05, haze(material("sand", "#DDBB86", .95))); slab(0, 10, 120, 110, 0, asphalt()); curb(0, 52, 120, 5); many(palm_mesh(), [(x, 52) for x in range(-56, 57, 9)])
    kingdom(-385, 1100, 8); faisaliah(400, 1150); skyline(5, y0=230, rows=3, skip=lambda x, y: False, lo=10, hi=26); rings_on_ground([(0, 0, 4.6, 0, 6.28), (0, 0, 7.4, .4, 5)]); car(os.environ.get("CAR", "elantra"), 0, 0, -58, (os.environ.get("COLOR") or None)); cam((0, -7.6, 2.1), (0, 10, 2.3), 24, .33)
dict(kingdom=kingdom_scene, kafd=kafd_scene, street=street_scene, start=start_scene)[scene](); render(os.path.join(out, scene + ".png"))
