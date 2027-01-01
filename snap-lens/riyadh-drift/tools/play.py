"""python play.py texdir carsdir outdir shot[,shot] : pictures of the play, built only from what the phone gets: the light cars and flat pictures, no lamps and no shadows worked out while drawing.
The road runs to +Y. 17 m of asphalt on each side, pavement 2.5, parking 7.5, pavement 2.5, shops. Camera: 7.3 m behind, 3.3 m up, 19 degrees down, 55 degrees wide."""
import sys, os, math, random, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector as V, Matrix
from kit import reset, rgb, render, link
TEX, CARS, OUT = [os.path.abspath(a) for a in sys.argv[1:4]]; SHOTS = sys.argv[4].split(",")
COLS = dict(white="#F3F3F0", black="#0B0C0E", silver="#9EA4AA", grey="#3E4348", beige="#CDB685", red="#8A0F1B", blue="#1B2F8F", green="#1E4A34", night="#22384B")
CUR = {}
def mat(name, tex=None, col=None, alpha=False, tint=None, k=1.0):
    """An unlit picture, as on the phone"""
    key = (name, tex, col, str(tint), k)
    if key in CUR: return CUR[key]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links.new; N.remove(N["Principled BSDF"]); e = N.new("ShaderNodeEmission"); o = next(n for n in N if n.type == "OUTPUT_MATERIAL"); e.inputs[1].default_value = k
    if tex:
        i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(tex if "/" in tex else f"{TEX}/{tex}.png", check_existing=True); i.image.alpha_mode = "CHANNEL_PACKED" if alpha else i.image.alpha_mode; c = i.outputs[0]
        if tint: q = N.new("ShaderNodeMix"); q.data_type = "RGBA"; q.blend_type = "MULTIPLY"; q.inputs[0].default_value = 1; L(c, q.inputs[6]); q.inputs[7].default_value = (*tint, 1); c = q.outputs[2]
        L(c, e.inputs[0])
    else: e.inputs[0].default_value = rgb(col)
    if alpha:
        tr = N.new("ShaderNodeBsdfTransparent"); x = N.new("ShaderNodeMixShader"); a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY"; a.inputs[1].default_value = 1 if alpha is True else alpha; L(i.outputs[1], a.inputs[0]); L(a.outputs[0], x.inputs[0]); L(tr.outputs[0], x.inputs[1]); L(e.outputs[0], x.inputs[2]); L(x.outputs[0], o.inputs[0])
    else: L(e.outputs[0], o.inputs[0])
    CUR[key] = m; return m
def quad(p, m, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
    q = bpy.data.meshes.new("q"); q.from_pydata([tuple(a) for a in p], [], [(0, 1, 2, 3)]); u = q.uv_layers.new(name="u"); [setattr(u.data[i], "uv", c) for i, c in enumerate(uv)]; q.materials.append(m); return link(bpy.data.objects.new("q", q))
def floor(x0, x1, y0, y1, z, m, tile=None): w = tile or 1; return quad([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], m, ((x0 / w, y0 / w), (x1 / w, y0 / w), (x1 / w, y1 / w), (x0 / w, y1 / w)) if tile else ((0, 0), (1, 0), (1, 1), (0, 1)))
def decal(x, y, w, h, turn, m, uv=(0, 0, 1, 1), z=.012):
    c, s = math.cos(turn), math.sin(turn); f = lambda a, b: (x + a * c - b * s, y + a * s + b * c, z); return quad([f(-w / 2, -h / 2), f(w / 2, -h / 2), f(w / 2, h / 2), f(-w / 2, h / 2)], m, ((uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])))
def card(at, w, h, face, m, uv=(0, 0, 1, 1), flip=False, z0=0):
    """A standing picture that looks at a point"""
    d = V((face[0] - at[0], face[1] - at[1], 0)).normalized(); s = V((-d.y, d.x, 0)) * w / 2; a = V((at[0], at[1], z0)); u0, u1 = (uv[2], uv[0]) if flip else (uv[0], uv[2]); return quad([a - s, a + s, a + s + V((0, 0, h)), a - s + V((0, 0, h))], m, ((u0, uv[1]), (u1, uv[1]), (u1, uv[3]), (u0, uv[3])))
def strip(pts, w, z, m, fade=0):
    """The tyre mark: one ribbon, its picture repeats every 2 m"""
    v, f, uv, L = [], [], [], 0; n = len(pts)
    for i, p in enumerate(pts):
        a, b = V(pts[max(0, i - 1)]), V(pts[min(n - 1, i + 1)]); d = (b - a).normalized(); L += (V(p) - V(pts[i - 1])).length if i else 0; v += [(p[0] - d.y * w / 2, p[1] + d.x * w / 2, z), (p[0] + d.y * w / 2, p[1] - d.x * w / 2, z)]; uv += [(0, L / 2), (1, L / 2)]
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]; q = bpy.data.meshes.new("s"); q.from_pydata(v, [], f); u = q.uv_layers.new(name="u"); [setattr(u.data[l.index], "uv", uv[l.vertex_index]) for l in q.loops]; q.materials.append(m); return link(bpy.data.objects.new("s", q))
LIB = {}
def load(name):
    if name in LIB: return LIB[name]
    had = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{CARS}/{name}/car.glb"); new = [o for o in bpy.data.objects if o not in had and o.type == "MESH"]; r = {}
    for o in new: o.data.transform(o.matrix_world); r["wheel" if o.name.startswith("wheel") else "body"] = o.data
    for o in [o for o in bpy.data.objects if o not in had]: bpy.data.objects.remove(o)
    LIB[name] = (r, json.load(open(f"{CARS}/{name}/car.json"))); return LIB[name]
def paint(name, col):
    key = ("car", name, col)
    if key in CUR: return CUR[key]
    m = bpy.data.materials.new("car"); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links.new; N.remove(N["Principled BSDF"]); d = f"{CARS}/{name}"; im = {}
    for f in ("body", "mask", "gloss"): i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f"{d}/{f}.png", check_existing=True); i.image.colorspace_settings.name = "Non-Color" if f == "mask" else "sRGB"; im[f] = i.outputs[0]
    def mix(how, f, a, b):
        q = N.new("ShaderNodeMix"); q.data_type = "RGBA"; q.blend_type = how
        for j, z in zip((0, 6, 7), (f, a, b)): L(z, q.inputs[j]) if hasattr(z, "links") else setattr(q.inputs[j], "default_value", z)
        return q.outputs[2]
    c = mix("MULTIPLY", im["mask"], im["body"], rgb(col)); c = mix("ADD", 1.0, c, im["gloss"]); e = N.new("ShaderNodeEmission"); L(c, e.inputs[0]); L(e.outputs[0], next(n for n in N if n.type == "OUTPUT_MATERIAL").inputs[0]); CUR[key] = m; return m
def car(name, x, y, head, col, steer=0):
    """head: degrees, 90 looks down the road"""
    me, f = load(name); M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(head), 4, "Z"); b = me["body"].copy(); b.materials.clear(); b.materials.append(paint(name, col)); o = link(bpy.data.objects.new("c", b)); o.matrix_world = M; w = me["wheel"].copy(); w.materials.clear(); w.materials.append(mat("wheel" + name, f"{CARS}/{name}/wheel.png"))
    for n, h in f["hubs"].items(): o = link(bpy.data.objects.new("w", w)); o.matrix_world = M @ Matrix.Translation(h) @ Matrix.Rotation(math.radians((0 if "left" in n else 180) + (steer if "front" in n else 0)), 4, "Z")
    L_, W_ = f["size"][0] + 1.5, 3.5; c = math.radians(head); decal(x - .0, y, L_, W_, c, mat("shadow", "shadow", alpha=.92), z=.02); return f
def blob():
    """Soft shadow pictures, made once"""
    import numpy as np; from PIL import Image
    def boxblur(a, r):
        for _ in range(3):
            for ax in (0, 1): k = np.cumsum(np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)]), ax); a = (np.take(k, range(2 * r + 1, k.shape[ax]), ax) - np.take(k, range(0, k.shape[ax] - 2 * r - 1), ax)) / (2 * r + 1)
        return a
    a = np.zeros((256, 512)); a[62:194, 62:450] = 1; s = boxblur(a, 13) * .62 + boxblur(a * 0 + np.pad(np.ones((96, 340)), ((80, 80), (86, 86))), 7) * .38; Image.fromarray(np.dstack([np.full((256, 512), c) for c in (10, 9, 9)] + [s * 235]).astype(np.uint8)).save(TEX + "/shadow.png")
def street(seed=1, y0=-60, y1=420, cross=None, side="shops"):
    R = random.Random(seed); road = mat("road", "road"); floor(-60, 60, -300, 1600, 0, road, 10); white = mat("line", "road", tint=(4.4, 4.3, 4.0)); yel = mat("yel", "road", tint=(4.9, 3.1, .55)); pave = mat("pave", "pavement"); curb_ = mat("curb", "curb"); sand = mat("sand", "sand"); quad([(-900, 440, .001), (900, 440, .001), (900, 1600, .001), (-900, 1600, .001)], mat("far", "sand", tint=(.9, .95, 1)), ((0, 0), (60, 0), (60, 40), (0, 40)))
    gap = lambda y: cross and cross[0] - 17 < y < cross[0] + 17
    for s in (-.22, .22):
        for a, b in ((y0, cross[0] - 19), (cross[0] + 19, y1)) if cross else ((y0, y1),): floor(s - .075, s + .075, a, b, .008, yel, 10)
    for x in (-12.75, -8.5, -4.25, 4.25, 8.5, 12.75):
        y = y0
        while y < y1:
            if not gap(y) and not gap(y + 3): floor(x - .075, x + .075, y, y + 3, .008, white, 10)
            y += 9
    for s in (-1, 1):
        for a, b in ((y0, cross[0] - 19), (cross[0] + 19, y1)) if cross else ((y0, y1),):
            floor(s * 16.55 - .07, s * 16.55 + .07, a, b, .008, white, 10); x0, x1 = sorted((s * 17, s * 19.5)); floor(x0, x1, a, b, .17, pave, 2.5); quad([(s * 17, a, 0), (s * 17, b, 0), (s * 17, b, .17), (s * 17, a, .17)], curb_, ((a / 2, 0), (b / 2, 0), (b / 2, 1), (a / 2, 1))); quad([(s * 17, a, .172), (s * 17, b, .172), (s * 17.18, b, .172), (s * 17.18, a, .172)], curb_, ((a / 2, .8), (b / 2, .8), (b / 2, 1), (a / 2, 1)))
            x0, x1 = sorted((s * 27, s * 29.5)); floor(x0, x1, a, b, .17, pave, 2.5); quad([(s * 27, a, 0), (s * 27, b, 0), (s * 27, b, .17), (s * 27, a, .17)], curb_, ((a / 2, 0), (b / 2, 0), (b / 2, 1), (a / 2, 1)))
            y = a + 2
            while y < b - 2: floor(*sorted((s * 21.8, s * 26.9)), y, y + .11, .008, white, 10); y += 2.8
            y = a; i = R.randrange(4)
            while y < b - 1:
                e = min(y + 24, b); far_ = y > 200; k = ("shop", i % 4, 10) if i % 5 != 3 else ("office", i % 3, 24); z = k[2]; u = (e - y) / 24; tx = mat(k[0] + str(k[1]), f"{k[0]}{k[1]}"); w = s * 29.5; quad([(w, y, .17), (w, e, .17), (w, e, z), (w, y, z)] if s < 0 else [(w, e, .17), (w, y, .17), (w, y, z), (w, e, z)], tx, ((0, 0), (u, 0), (u, 1), (0, 1))); floor(*sorted((w, s * 46)), y, e, z, sand, 10)
                for q in (y, e): quad([(w, q, .17), (s * 46, q, .17), (s * 46, q, z), (w, q, z)], mat("side", "sand", tint=(.80, .74, .68)), ((0, 0), (2, 0), (2, z / 8), (0, z / 8)))
                if k[0] == "office": quad([(w, y, .17), (s * 46, y, .17), (s * 46, y, z), (w, y, z)], tx, ((0, 0), (.7, 0), (.7, 1), (0, 1)))
                y += 24; i += 1
    return R
def palms(R, ys, eye, sx=(18.3,), both=True):
    P = mat("palm", "palm", alpha=True); Sh = mat("palmshade", "palmshade", alpha=.42)
    for y in ys:
        for s in (-1, 1):
            for x in sx: k = R.uniform(.92, 1.2); a = (s * x, y + R.uniform(-.8, .8)); card(a, 6.4 * k, 9.6 * k, eye, P, flip=R.random() < .5, z0=.1); decal(a[0] + 2.9, a[1] + 4.1, 6.0, 9.0, math.radians(-38), Sh, z=.19 if 0 else .022)
def poles(ys):
    from cars import tube, box
    m = mat("pole", col="#7F868C"); b = mat("bulb", col="#E9EBEA")
    for y in ys:
        for s in (-1, 1): x = s * 17.7; tube(m, [(x, y, 0), (x, y, 9.6), (x - s * .5, y, 10.3), (x - s * 2.6, y, 10.7)], .085); box(b, (x - s * 2.7, y, 10.68), (1.0, .34, .12), .03)
def signal(y, s=1):
    from cars import tube, box
    m = mat("pole", col="#5B6168"); k = mat("sbox", col="#15171A"); x = s * 17.9; tube(m, [(x, y, 0), (x, y, 7.1)], .14); tube(m, [(x, y, 6.5), (x - s * 12, y, 7.0)], .09)
    for i, d in enumerate((4, 7.7, 11.4)):
        box(k, (x - s * d, y - .1, 6.75), (.46, .3, 1.35), .06)
        for j, c in enumerate(("#2A0B0B", "#33260A", "#3DF08A")): bpy.ops.mesh.primitive_circle_add(radius=.16, fill_type="NGON", location=(x - s * d, y - .27, 7.18 - j * .43), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(mat("l" + c, col=c))
def sign(s, y, i, w=5.6, z=5.9):
    """A blue board on an arm over the right or left lanes"""
    from cars import tube, box
    u, v = i % 2 / 2, 1 - (i // 2 + 1) / 3; m = mat("pole", col="#7F868C"); x = s * 13.4; tube(m, [(s * 17.9, y + .15, 0), (s * 17.9, y + .15, z + w / 2)], .16); [tube(m, [(s * 17.9, y + .15, z + d), (x - s * w * .4, y + .15, z + d)], .07) for d in (.5, w / 2 - .5)]; quad([(x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y, z + w / 2), (x - w / 2, y, z + w / 2)], mat("signs", "signs"), ((u, v), (u + .5, v), (u + .5, v + 1 / 3), (u, v + 1 / 3)))
def far(eye, sky="sky_day", turn=.9, tw=((-10, 800, "kingdom", 160, .78), (215, 1000, "faisaliah", 140, .80)), haze=.22):
    """The sky goes round the player; the far city stands before it, the towers in front"""
    r = 1500; n = 48; v, f, uv = [], [], []
    for i in range(n + 1): a = 2 * math.pi * i / n; v += [(eye[0] + r * math.cos(a), eye[1] + r * math.sin(a), -2), (eye[0] + r * math.cos(a), eye[1] + r * math.sin(a), r * math.tan(math.radians(62)))]
    K = 24; V2, F2, U2 = [], [], []
    for j in range(K + 1):
        e = math.radians(62) * j / K
        for i in range(n + 1): a = 2 * math.pi * i / n; V2.append((eye[0] + r * math.cos(a), eye[1] + r * math.sin(a), eye[2] + r * math.tan(e))); U2.append((i / n + turn, j / K))
    F2 = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(K) for i in range(n)]; m = bpy.data.meshes.new("sky"); m.from_pydata(V2, [], F2); u = m.uv_layers.new(name="u"); [setattr(u.data[l.index], "uv", U2[l.vertex_index]) for l in m.loops]; m.materials.append(mat("sky", sky)); link(bpy.data.objects.new("sky", m)); H = 1300; S = mat("line_", "skyline", alpha=.92)
    for q in (-1, 0, 1): quad([(q * H - H / 2 + 120, 1250, -4), (q * H + H / 2 + 120, 1250, -4), (q * H + H / 2 + 120, 1250, H * .175), (q * H - H / 2 + 120, 1250, H * .175)], S)
    for x, y, t, w, k in tw: card((x, y), w * k, w * 2 * k, eye, mat(t, t, alpha=1 - haze * .5))
def smoke(puffs, eye, seed=3):
    """Cards that look at the player, the thin ones last"""
    R = random.Random(seed); cam = V(eye)
    for i, (x, y, z, r, a) in enumerate(puffs):
        c = V((x, y, z)); d = (cam - c).normalized(); s = V((-d.y, d.x, 0)).normalized(); u = s.cross(d) * -1; t = R.uniform(-.5, .5); s, u = s * math.cos(t) + u * math.sin(t), u * math.cos(t) - s * math.sin(t); q = R.randrange(4); a0, b0 = q % 2 / 2, q // 2 / 2; quad([c - s * r - u * r, c + s * r - u * r, c + s * r + u * r, c - s * r + u * r], mat(f"puff{round(a, 1)}", "smoke", alpha=round(a * .72, 2)), ((a0, b0), (a0 + .5, b0), (a0 + .5, b0 + .5), (a0, b0 + .5)))
def scars(R, n=44, y1=150, near=()):
    C = mat("cracks", "cracks", alpha=.95); O_ = mat("old", "skid", alpha=.30)
    for i, (x, y, q, k, t) in enumerate(near): a, b = q % 2 / 2, .5 - q // 2 / 2; decal(x, y, k, k, t, C, (a, b, a + .5, b + .5), .0115 + i * .0001)
    for i in range(7): x0, y_, c = R.uniform(-13, 13), R.uniform(-4, 70), R.uniform(-.03, .03); [strip([(x0 + d + c * t * t / 9, y_ + t) for t in range(0, 26)], .24, .0045, O_) for d in (0, 1.55)]
    for i in range(n): q = (0, 1, 2, 3, 0, 1)[i % 6]; a, b = q % 2 / 2, .5 - q // 2 / 2; k = R.uniform(4.5, 8); decal(R.uniform(-15, 15), -2 + (y1 + 2) * (i / n) ** 1.5 + R.uniform(-1, 2), k, k, R.uniform(0, 6.28) if q < 3 else R.choice((0, math.pi / 2)), C, (a, b, a + .5, b + .5), .005 + i * .0001)
def begin(samples=24):
    CUR.clear(); LIB.clear(); reset(512, samples); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1080, 1920, 100; s.render.film_transparent = False; s.cycles.max_bounces = 0; s.cycles.transparent_max_bounces = 64; s.cycles.use_denoising = False; s.cycles.samples = samples; s.view_settings.view_transform = "Standard"
def camera(x, y, head=90, back=7.3, up=3.3, down=19, wide=55):
    a = math.radians(head); e = V((x - math.cos(a) * back, y - math.sin(a) * back, up)); c = bpy.data.cameras.new("c"); c.sensor_fit = "HORIZONTAL"; c.angle = math.radians(wide); c.clip_end = 6000; o = link(bpy.data.objects.new("c", c)); o.location = e; d = V((math.cos(a) * math.cos(math.radians(down)), math.sin(a) * math.cos(math.radians(down)), -math.sin(math.radians(down)))); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.camera = o; return e
def parked(R, y0, y1, skip=lambda s, y: False):
    kinds = [("camry", "white"), ("elantra", "silver"), ("accord", "grey"), ("cruiser", "white"), ("shas", "beige"), ("camry", "black"), ("elantra", "white"), ("cruiser", "black")]; y = y0 + 2 + 1.4
    while y < y1:
        for s in (-1, 1):
            if R.random() < .62 and not skip(s, y): k = R.choice([q for q in kinds if os.path.exists(f"{CARS}/{q[0]}/car.glb")]); car(k[0], s * 24.2, y, 0 if s > 0 else 180, COLS[k[1]])
        y += 2.8
def marks(car_xy, head, f, path, w=.27, alpha=1.0):
    """path(t): where the middle of the rear axle was, and the way the car pointed then"""
    m = mat(f"skid{alpha}", "skid", alpha=alpha); y = abs(f["hubs"]["back_left"][1]); x = f["hubs"]["back_left"][0]
    for s in (1, -1): strip([(px + math.cos(h) * x - math.sin(h) * y * s, py + math.sin(h) * x + math.cos(h) * y * s) for px, py, h in path], w, .014 + s * .001, m)
def shot_start(c="camry", col="red"):
    eye = camera(6.4, 0); R = street(3, cross=(90, 0)); far(eye); scars(R, near=((9.6, 2.2, 0, 6, .2), (3.4, 6.5, 1, 7, 1.2), (4.6, -2.4, 2, 3.6, .5), (10.5, 11, 2, 6, 0))); palms(R, range(4, 66, 12), eye); palms(R, range(118, 330, 14), eye); poles((10, 46, 126, 170, 214, 260)); signal(109, 1); signal(109, -1); sign(1, 62, 0); parked(R, 4, 66); parked(R, 112, 180); car(c, 6.4, 0, 90, COLS[col])
def shot_drift(c="elantra", col="blue"):
    head = 90 + 38; eye = camera(3.0, 30, 90 + 9); R = street(5, y0=-60, cross=(150, 0)); far(eye, turn=.55); scars(R, near=((7.6, 33, 0, 7, .4), (-2, 38, 1, 7, 1.9), (6.4, 25.4, 2, 4.2, .5), (1.0, 47, 3, 7, 0))); palms(R, range(40, 128, 12), eye); palms(R, range(176, 330, 14), eye); poles((48, 84, 120, 190, 240)); signal(169, 1); signal(169, -1); sign(-1, 84, 1); sign(1, 128, 4); parked(R, 32, 126); parked(R, 172, 230)
    f = car(c, 3.0, 30, head, COLS[col], -30); P = [(3.0 + 4.6 * math.sin(t * 1.5) * t ** 1.2, 30 - 24 * t, math.radians(head - 34 * t)) for t in [i / 60 for i in range(61)]]; marks(None, head, f, P); tail(eye, 3.0, 30, head, f, (1.05, -.42))
def shot_spin(c="accord", col="night"):
    head = 90 - 62; eye = camera(-2, 88, 90 - 24); R = street(8, cross=(92, 0)); cross_road(R, 92); far(eye, turn=.2, tw=((350, 760, "kingdom", 160, .78), (470, 860, "faisaliah", 140, .80))); scars(R, 44, 200, near=((3.6, 92, 1, 7, 2.2), (2.6, 83.4, 2, 4.6, .4), (-7.5, 95, 0, 8, 1.1))); palms(R, range(118, 330, 13), eye); poles((126, 166, 210, 260)); signal(111, 1); signal(111, -1); parked(R, 112, 190); sign(1, 148, 2)
    f = car(c, -2, 88, head, COLS[col], 32); cx, cy, r = -2 + 9 * math.cos(math.radians(head + 62 - 180)), 88 + 9 * math.sin(math.radians(head + 62 - 180)), 9; a0 = math.atan2(88 - cy, -2 - cx); P = [(cx + r * math.cos(a0 + t * 5.0), cy + r * math.sin(a0 + t * 5.0), math.radians(head) + t * 5.0) for t in [i / 120 for i in range(121)]]; marks(None, head, f, P); [marks(None, head, f, [(px + 2.6, py - 3.4, h) for px, py, h in P[i:i + 7 if i < 24 else 90]], alpha=a) for i, a in ((6, .2), (12, .45), (18, .7), (24, .95))]; tail(eye, -2, 88, head, f, (-.9, .35), 1.15)
def shot_show(c="camry", col="red"):
    """The same view as the catalogue's rear photo, to compare"""
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = 1180, 800; t = -38 if c == "camry" else 38; eye = camera(6.4, 20, 90, 8.6, 2.35, 11, 35); R = street(3, cross=(150, 0)); far(eye); scars(R); palms(R, range(40, 300, 12), eye); parked(R, 40, 140); car(c, 6.4, 20, 90 + t, COLS[col])
def shot_menu():
    """The street behind the start and result screens"""
    eye = camera(6.4, 0); R = street(3, cross=(90, 0)); far(eye); scars(R); palms(R, range(4, 66, 12), eye); palms(R, range(118, 330, 14), eye); poles((10, 46, 126, 170, 214, 260)); signal(109, 1); signal(109, -1); sign(1, 62, 0); parked(R, 4, 66)
def shot_look(c="camry", col="red", t=None):
    """A car alone, big, to judge it"""
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = 1000, 620; t = float(t) if t else (-38 if c == "camry" else 38); eye = camera(0, 0, 90, 7.2, 2.0, 11, 35); floor(-30, 30, -20, 60, 0, mat("road", "road"), 10); car(c, 0, 0, 90 + t, COLS[col])
def cross_road(R, y):
    W = mat("line", "road", tint=(4.4, 4.3, 4.0)); [floor(x, x + .5, y + s * 18 - 1.4, y + s * 18 + 1.4, .009, W, 10) for s in (-1, 1) for x in range(-16, 16, 1)]
    for s in (-1, 1): floor(s * 60 if s < 0 else 17, -17 if s < 0 else 60, y - 17, y + 17, .004, mat("road", "road"), 10)
def tail(eye, x, y, head, f, way, size=1.0, n=18, seed=4):
    """Smoke from both rear tyres: thick and low at the tyre, wide and thin behind"""
    R = random.Random(seed); a = math.radians(head); P = []; hx, hy = f["hubs"]["back_left"][0], f["hubs"]["back_left"][1]
    for i in range(n):
        s = 1 if i % 2 else -1; t = (i / n) ** .85; bx, by = x + math.cos(a) * hx - math.sin(a) * hy * s, y + math.sin(a) * hx + math.cos(a) * hy * s; d = 3.9 * t * size; P.append((bx + way[0] * d + R.gauss(0, .16 + .75 * t), by + way[1] * d + R.gauss(0, .12 + .6 * t), .20 + .95 * t * R.uniform(.3, 1), (.30 + .85 * t) * size, max(.1, .5 - .42 * t)))
    smoke(sorted(P, key=lambda p: -(V(p[:3]) - V(eye)).length), eye, seed)
if __name__ == "__main__":
    blob()
    from PIL import Image; import numpy as np; p = Image.open(TEX + "/palm.png").convert("RGBA").resize((256, 384)); a = np.array(p); a[..., :3] = 12; Image.fromarray(a).save(TEX + "/palmshade.png")
    for n in SHOTS: n, *k = n.split(":"); begin(); globals()["shot_" + n](*k); render(f"{OUT}/{'_'.join([n, *k])}.png"); print("SHOT", n, k, flush=True)
