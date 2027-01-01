"""Riyadh made from numbers, in metres: towers, houses, palms, road, smoke and tyre marks. North is +Y."""
import bpy, math, random
from mathutils import Vector as V
from kit import rgb, material, link, active
import cars
HAZE = dict(col="#F6C99A", far=2600, night=False)
def mix(t, a, b, f, kind="RGBA"):
    n = t.nodes.new("ShaderNodeMix"); n.data_type = kind; i = {"RGBA": (0, 6, 7, 2)}[kind]
    for k, v in zip(i[:3], (f, a, b)):
        if hasattr(v, "links"): t.links.new(v, n.inputs[k])
        else: n.inputs[k].default_value = v
    return n.outputs[i[3]]
def calc(t, op, *a):
    n = t.nodes.new("ShaderNodeMath"); n.operation = op
    for i, v in enumerate(a):
        if hasattr(v, "links"): t.links.new(v, n.inputs[i])
        else: n.inputs[i].default_value = v
    return n.outputs[0]
def haze(m):
    """Things far away take the colour of the sky"""
    t = m.node_tree; out = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL"); s = out.inputs[0].links[0].from_socket; c = t.nodes.new("ShaderNodeCameraData"); e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = rgb(HAZE["col"]); x = t.nodes.new("ShaderNodeMixShader")
    f = calc(t, "SUBTRACT", 1, calc(t, "EXPONENT", calc(t, "DIVIDE", c.outputs["View Distance"], -HAZE["far"]))); t.links.new(f, x.inputs[0]); t.links.new(s, x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], out.inputs[0]); return m
def facade(name, wall, glass, dz=4, dx=3, frame=.22, rough=.18, metal=.5, on=.35, glow="#FFD48A", power=2.2):
    """Windows by UV in metres; at night some of them are lit"""
    m = material(name, wall, rough, metal=metal); t = m.node_tree; b = t.nodes["Principled BSDF"]; u = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(t.nodes.new("ShaderNodeUVMap").outputs[0], u.inputs[0]); x = calc(t, "DIVIDE", u.outputs[0], dx); z = calc(t, "DIVIDE", u.outputs[1], dz)
    win = calc(t, "MULTIPLY", calc(t, "GREATER_THAN", calc(t, "FRACT", x), frame * .7), calc(t, "GREATER_THAN", calc(t, "FRACT", z), frame)); co = t.nodes.new("ShaderNodeCombineXYZ"); t.links.new(calc(t, "FLOOR", x), co.inputs[0]); t.links.new(calc(t, "FLOOR", z), co.inputs[1]); r = t.nodes.new("ShaderNodeTexWhiteNoise"); r.noise_dimensions = "2D"; t.links.new(co.outputs[0], r.inputs["Vector"])
    g = mix(t, rgb(glass), [c * .72 for c in rgb(glass)[:3]] + [1], r.outputs["Value"]); t.links.new(mix(t, rgb(wall), g, win), b.inputs["Base Color"])
    if HAZE["night"]: b.inputs["Emission Color"].default_value = rgb(glow); t.links.new(calc(t, "MULTIPLY", calc(t, "MULTIPLY", win, calc(t, "LESS_THAN", r.outputs["Value"], on)), power), b.inputs["Emission Strength"])
    return haze(m)
def rings(name, rs, mat, top=True, flat=True):
    """A tower through rings [(z, [(x, y)..])], with UVs in metres"""
    v, f, uv, n = [], [], [], len(rs[0][1])
    for z, r in rs: v += [(x, y, z if not callable(z) else z(x, y)) for x, y in r]
    for j in range(len(rs) - 1):
        d = 0
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n; q = (a, b, b + n, a + n); w = math.dist(v[a][:2], v[b][:2]); f.append(q); uv += [(d, v[a][2]), (d + w, v[b][2]), (d + w, v[b + n][2]), (d, v[a + n][2])]; d += w
    if top: k = (len(rs) - 1) * n; f.append(tuple(range(k, k + n))); uv += [(.02, .02)] * n
    m = bpy.data.meshes.new(name); m.from_pydata(v, [], f); l = m.uv_layers.new(name="UVMap")
    for i, c in enumerate(uv): l.data[i].uv = c
    m.materials.append(mat); o = link(bpy.data.objects.new(name, m))
    if not flat: active(o); bpy.ops.object.shade_smooth()
    return o
rect = lambda x, y, w, d: [(x - w / 2, y - d / 2), (x + w / 2, y - d / 2), (x + w / 2, y + d / 2), (x - w / 2, y + d / 2)]
def block(x, y, w, d, h, mat, slope=0): return rings("b", [(0, rect(x, y, w, d)), ((lambda X, Y: h + slope * (X - x) / w), rect(x, y, w, d))], mat)
def place(o, x, y, turn=0): o.location = (x, y, 0); o.rotation_euler[2] = math.radians(turn); return o
def kingdom(x, y, turn=0):
    """302 m: two curved faces that lean together, the big opening above and the bridge on top"""
    M = facade("kt", "#DCE9F0", "#5E93B8", 4, 2.4, .2, .12, .55, on=.3, glow="#CFE8FF", power=1.3); E = bpy.data.objects.new("kingdom", None); link(E); H = 300; Z0 = 196; N, U = 90, 12
    wide = lambda z: 37 + 5 * math.sin(math.pi * min(1, z / H * 1.05)) - 9 * (z / H) ** 3; deep = lambda z: 19 - 9 * (z / H) ** 1.6; hole = lambda z: 0 if z <= Z0 else (wide(z) - 7.5) * ((z - Z0) / (H - Z0)) ** .42
    Y = lambda X, z: deep(z) * (1 - (X / (wide(z) + 1.2)) ** 2) + .4
    zs = sorted([H * j / N for j in range(N + 1)] + [Z0 + .5, Z0 + 1.5, Z0 + 3])
    for s in (1, -1):
        v, f, uv = [], [], []; C = U * 2 + 2
        for z in zs:
            h, w = hole(z), wide(z); fr = [(s * (h + (w - h) * k / U)) for k in range(U + 1)]; r = [(X, -Y(X, z)) for X in fr] + [(X, Y(X, z)) for X in reversed(fr)]; v += [(a, b, z) for a, b in r]
        for j in range(len(zs) - 1):
            for i in range(C):
                a, b = j * C + i, j * C + (i + 1) % C
                if i == C - 1 and zs[j + 1] <= Z0: continue
                f.append((a, b, b + C, a + C)); uv += [(v[q][0] + 100, v[q][2]) if i not in (U, C - 1) else (v[q][1] + 50, v[q][2]) for q in (a, b, b + C, a + C)]
        f.append(tuple((len(zs) - 1) * C + i for i in range(C))); uv += [(.02, .02)] * C
        m = bpy.data.meshes.new("k"); m.from_pydata(v, [], f); l = m.uv_layers.new(name="UVMap")
        for i, c in enumerate(uv): l.data[i].uv = c
        m.materials.append(M); o = link(bpy.data.objects.new("k", m)); cars.smooth(o, 40); o.parent = E
    W = haze(material("bridge", "#F2F7FA", .3, metal=.3, emit=(1.6 if HAZE["night"] else 0))); b = cars.box(W, (0, 0, H + 1.5), (wide(H) * 2, 13, 5), .6); b.parent = E
    P = facade("pod", "#D9C7A8", "#8C9AA2", 6, 5, .35, .5, 0, on=.7)
    for w, d, h, dx in ((150, 46, 20, 0), (70, 70, 14, -70), (70, 70, 14, 70)): block(dx, 0, w, d, h, P).parent = E
    return place(E, x, y, turn)
def poly(n, r, turn=0, sx=1, sy=1): return [(math.cos(2 * math.pi * i / n + turn) * r * sx, math.sin(2 * math.pi * i / n + turn) * r * sy) for i in range(n)]
def pif(x, y):
    """385 m: the cut crystal of KAFD"""
    M = facade("pif", "#C9DDEA", "#3F7099", 4, 3, .14, .1, .6, on=.42, glow="#9FD4FF", power=1.3)
    
    if HAZE["night"]:
        E = material("led", "#8FD0FF", emit=5); R = [(0, poly(8, 27.3, .2)), (70, poly(8, 34.3, .5)), (190, poly(8, 33.3, .85)), (300, poly(8, 27.3, 1.15)), (372, poly(8, 15.3, 1.4))]
        for i in range(0, 8, 2): cars.tube(E, [(x + r[i][0], y + r[i][1], z) for z, r in R], .55)
    return place(rings("pif", [(0, poly(8, 27, .2)), (70, poly(8, 34, .5)), (190, poly(8, 33, .85)), (300, poly(8, 27, 1.15)), ((lambda X, Y: 372 + X * .9), poly(8, 15, 1.4))], M), x, y)
def kafd(x, y, k=1):
    """The group around the PIF tower, in the places the map gives (metres from PIF)"""
    A = facade("ka", "#E3E6E4", "#5B7F93", 4, 3, .22, .18, .4, on=.2, glow="#FFE2B0", power=.9); B = facade("kb", "#D2BE9E", "#6F8792", 4, 4, .3, .3, .2, on=.2, glow="#FFD48A", power=.9); C = facade("kc", "#AFC4CE", "#33566E", 4, 2.5, .16, .12, .6, on=.2, glow="#CFE8FF", power=.9); pif(x, y)
    def t(dx, dy, w, h, mat, turn=0, slope=40, top=.8): place(rings("t", [(0, poly(4, w * .72, math.pi / 4)), (h * .55, poly(4, w * .78, math.pi / 4 + .12)), ((lambda X, Y: h - slope / 2 + slope * (X + w / 2) / w), poly(4, w * .72 * top, math.pi / 4 + .2))], mat), x + dx, y + dy, turn)
    t(-84, -81, 46, 304, C, 20, 46, .7); t(-12, -134, 42, 264, A, -10, 30, .85); t(77, -124, 44, 231, B, 30, 26, .9); t(112, -30, 44, 200, A, 8, 40, .8); t(-154, -48, 40, 135, B, 12, 20, 1)
    t(-37, 153, 40, 105, A, 25, 14); t(-68, 484, 40, 126, B); t(5, 489, 42, 160, C, 10); t(-55, 728, 44, 182, A, 20); t(-125, -215, 44, 102, A, 8, 18); t(-137, -292, 42, 98, B, 15, 14); t(-126, -337, 46, 145, C, 5, 30)
def faisaliah(x, y):
    """267 m: a thin pyramid with the golden ball"""
    M = facade("fa", "#D6DCE0", "#71828D", 4, 3, .3, .25, .4); E = link(bpy.data.objects.new("f", None)); B = haze(material("fb", "#C8CED2", .35, metal=.4)); R = lambda z: 23 * (1 - z / 262)
    for a, b in ((0, 60), (66, 126), (132, 176)): rings("f", [(a, rect(0, 0, R(a) * 2, R(a) * 2)), (b, rect(0, 0, R(b) * 2, R(b) * 2))], M).parent = E
    for s in ((1, 1), (-1, 1), (1, -1), (-1, -1)): cars.tube(B, [(s[0] * 24, s[1] * 24, 0), (s[0] * .4, s[1] * .4, 262)], 1.5).parent = E
    bpy.ops.mesh.primitive_uv_sphere_add(radius=10.5, location=(0, 0, 190)); g = bpy.context.object; bpy.ops.object.shade_smooth(); g.data.materials.append(haze(material("gold", "#F2A93B", .2, metal=.7, emit=(1.5 if HAZE["night"] else .15)))); g.parent = E; return place(E, x, y)
def houses(cells, seed=1, lo=10, hi=34):
    """Sand coloured buildings on [(x, y, w, d)]"""
    R = random.Random(seed); M = [facade(f"h{i}", w, g, 3.6, 3.4, .45, .7, 0, on=.25, power=.8) for i, (w, g) in enumerate((("#E9D6B4", "#6C7B85"), ("#DCC19A", "#5D6C76"), ("#F2E7D3", "#7A8C96"), ("#CDB290", "#54626B"), ("#E3DAD0", "#5A7C92")))]
    for x, y, w, d in cells: h = R.uniform(lo, hi); block(x, y, w, d, h, R.choice(M)); block(x + w * .1, y, w * .4, d * .4, h + 3, M[0])
def palm_mesh():
    """One palm, used again and again"""
    T = haze(material("trunk", "#8A6238", .9)); L = haze(material("leaf", "#4F7A34", .6)); objs = [cars.tube(T, [(0, 0, 0), (.15, 0, 3), (.1, 0, 6.6)], .2)]; v, f = [], []
    active(objs[0]); bpy.ops.object.convert(target="MESH"); objs = [bpy.context.object]
    for k in range(22):
        a = k * 2.4; up = 1.0 - .085 * k; n = 9; base = len(v)
        for i in range(n + 1):
            t = i / n; r = 3.1 * t; z = 6.6 + up * r - 1.5 * t * t * 1.5; w = .42 * math.sin(math.pi * min(1, .12 + t * .9)) + .02
            for s in (-1, 0, 1): v.append((.1 + math.cos(a) * r - math.sin(a) * w * s, math.sin(a) * r + math.cos(a) * w * s, z - abs(s) * .18))
        for i in range(n):
            for s in (0, 1): q = base + i * 3 + s; f.append((q, q + 1, q + 4, q + 3))
    m = bpy.data.meshes.new("leaf"); m.from_pydata(v, [], f); m.materials.append(L); objs.append(link(bpy.data.objects.new("leaf", m))); bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.object; o.location = (0, 0, -60); return o.data
def many(mesh, spots, seed=2, size=1):
    R = random.Random(seed)
    for x, y in spots: o = link(bpy.data.objects.new("i", mesh)); o.location = (x, y, 0); o.rotation_euler[2] = R.uniform(0, 6.28); o.scale = (size * R.uniform(.9, 1.15),) * 3
def flat(pts, w, z, mat):
    """A flat strip on the ground along pts; w may change along it"""
    v, f = [], []; n = len(pts)
    for i, p in enumerate(pts): a, b = V(pts[max(0, i - 1)]), V(pts[min(n - 1, i + 1)]); d = (b - a).normalized(); k = (w(i / (n - 1)) if callable(w) else w) / 2; v += [(p[0] - d.y * k, p[1] + d.x * k, z), (p[0] + d.y * k, p[1] - d.x * k, z)]
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]; m = bpy.data.meshes.new("s"); m.from_pydata(v, [], f); m.materials.append(mat); return link(bpy.data.objects.new("s", m))
def slab(x, y, w, d, z, mat): m = bpy.data.meshes.new("g"); m.from_pydata([(a, b, z) for a, b in rect(x, y, w, d)], [], [(0, 1, 2, 3)]); m.materials.append(mat); return link(bpy.data.objects.new("g", m))
def asphalt(name="asphalt", col="#4A4A4E"):
    m = material(name, col, .85); t = m.node_tree; n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .35; n.inputs["Detail"].default_value = 9; p = t.nodes.new("ShaderNodeTexCoord"); t.links.new(p.outputs["Object"], n.inputs["Vector"]); a = rgb(col); t.links.new(mix(t, [c * .75 for c in a[:3]] + [1], [c * 1.3 for c in a[:3]] + [1], n.outputs[0]), t.nodes["Principled BSDF"].inputs["Base Color"]); return haze(m)
def smoke(puffs, col="#FFFFFF", glow=.12):
    """Round cartoon puffs with soft edges: [(x, y, z, r, how thick)]"""
    for i, (x, y, z, r, k) in enumerate(puffs):
        m = bpy.data.materials.new("puff"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = rgb(col); b.inputs["Roughness"].default_value = 1; b.inputs["Emission Color"].default_value = rgb(col); b.inputs["Emission Strength"].default_value = glow; w = t.nodes.new("ShaderNodeLayerWeight"); w.inputs[0].default_value = .5; n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1.1
        a = calc(t, "MULTIPLY", calc(t, "POWER", calc(t, "SUBTRACT", 1, w.outputs["Facing"]), 1.6), calc(t, "MULTIPLY", k * 1.7, n.outputs[0])); t.links.new(a, b.inputs["Alpha"]); bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=(x, y, z)); o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.visible_shadow = False
def world(top, mid, low, strength=1.0, sun=(50, 200), power=3.5, col="#FFE2B8", soft=1.5, fill=None):
    s = bpy.context.scene; w = bpy.data.worlds.new("sky"); s.world = w; w.use_nodes = True; t = w.node_tree; g = t.nodes.new("ShaderNodeTexCoord"); u = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Generated"], u.inputs[0]); r = t.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position = 0; e[0].color = rgb(low); e[1].position = .75; e[1].color = rgb(top); q = e.new(.24); q.color = rgb(mid); t.links.new(u.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], t.nodes["Background"].inputs[0]); t.nodes["Background"].inputs[1].default_value = strength
    l = bpy.data.lights.new("sun", "SUN"); l.energy = power; l.angle = math.radians(soft); l.color = rgb(col)[:3]; o = link(bpy.data.objects.new("sun", l)); a, e = math.radians(sun[1]), math.radians(sun[0]); d = V((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))); o.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
def lamp(x, y, z, k, col="#FFC98A", r=.5): l = bpy.data.lights.new("p", "POINT"); l.energy = k; l.color = rgb(col)[:3]; l.shadow_soft_size = r; o = link(bpy.data.objects.new("p", l)); o.location = (x, y, z); return o
