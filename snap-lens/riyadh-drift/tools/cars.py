"""Puts a carved car (car/cars3.py) into Blender: skin, drawings on the skin, wheels and mirrors. No badges, no names."""
import bpy, math, os, subprocess, sys
import numpy as np
from mathutils import Vector as V
from kit import rgb, material, link, active
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.environ.get("CARS", "/tmp/car")
from car.parts import *
COLOR = dict(elantra=("#1B2F8F", .55), accord=("#22384B", .6), camry=("#8A0F1B", .5), shas=("#CDB685", 0), cruiser=("#F1F1ED", 0))
# the colours a player can choose: name, colour, how metallic
PALETTE = [("أبيض", "#F3F3F0", 0), ("أسود", "#0B0C0E", .2), ("فضي", "#9EA4AA", .8), ("رصاصي", "#3E4348", .6), ("بيج", "#CDB685", 0), ("أحمر", "#8A0F1B", .5), ("أزرق", "#1B2F8F", .55), ("أخضر", "#1E4A34", .5)]
def paint(name, col, metal, d):
    """One material: paint below, our four drawings above it"""
    m = bpy.data.materials.new("paint_" + name); m.use_nodes = True; t = m.node_tree; N = t.nodes; b = N["Principled BSDF"]; link_ = t.links.new
    def math_(op, a, c=None, clamp=False):
        n = N.new("ShaderNodeMath"); n.operation = op; n.use_clamp = clamp
        for i, q in enumerate((a, c)):
            if q is None: continue
            if hasattr(q, "links"): link_(q, n.inputs[i])
            else: n.inputs[i].default_value = q
        return n.outputs[0]
    def mix(f, a, c, kind="RGBA"):
        n = N.new("ShaderNodeMix"); n.data_type = kind; i = (0, 6, 7, 2) if kind == "RGBA" else (0, 2, 3, 0)
        for k, q in zip(i, (f, a, c)):
            if hasattr(q, "links"): link_(q, n.inputs[k])
            else: n.inputs[k].default_value = q
        return n.outputs[i[3]]
    def attr(a): n = N.new("ShaderNodeAttribute"); n.attribute_name = a; return n
    def ramp(v, a, c): return math_("DIVIDE", math_("SUBTRACT", v, a), c - a, True)
    nv = N.new("ShaderNodeSeparateXYZ"); link_(attr("nn").outputs["Vector"], nv.inputs[0]); nx, ny, nz = nv.outputs; px = attr("px").outputs["Fac"]; pz = attr("pz").outputs["Fac"]; any_ = math_("ABSOLUTE", ny)
    col_, rough, met, glow, high, clear, see = rgb(col), .24 if metal else .32, metal, 0.0, .5, 1.0, 0.0
    I = np.load(f"{d}/mesh.npz")["info"]; L = float(I[6]); BK = float(I[8])
    PC = N.new("ShaderNodeRGB"); PC.label = "paint"; PC.outputs[0].default_value = rgb(col); PM = N.new("ShaderNodeValue"); PM.label = "metal"; PM.outputs[0].default_value = metal; col_, met = PC.outputs[0], PM.outputs[0]
    masks = dict(top=math_("MULTIPLY", ramp(nz, .30, .34), 1.0), side=math_("MULTIPLY", ramp(any_, .45, .5), 1.0), front=math_("MULTIPLY", ramp(px, L - .70, L - .68), ramp(nz, .80, .76)), back=math_("MULTIPLY", ramp(px, BK + .53, BK + .51), ramp(nz, .80, .76)))
    for part in ("top", "side", "front", "back"):
        uv = N.new("ShaderNodeUVMap"); uv.uv_map = part; im = {}
        for q in "cmhg": i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f"{d}/{part}_{q}.png"); i.extension = "CLIP"; i.image.colorspace_settings.name = "sRGB" if q == "c" else "Non-Color"; i.interpolation = "Cubic"; link_(uv.outputs[0], i.inputs[0]); im[q] = i
        a = math_("MULTIPLY", im["c"].outputs["Alpha"], masks[part]); s = N.new("ShaderNodeSeparateColor"); link_(im["m"].outputs["Color"], s.inputs[0]); col_ = mix(a, col_, im["c"].outputs["Color"]); rough = mix(a, rough, s.outputs[0], "FLOAT"); met = mix(a, met, s.outputs[1], "FLOAT"); glow = mix(a, glow, s.outputs[2], "FLOAT"); high = mix(a, high, im["h"].outputs["Color"], "FLOAT"); clear = mix(a, clear, 0.0, "FLOAT"); see = mix(a, see, im["g"].outputs["Color"], "FLOAT")
    w = attr("well").outputs["Fac"]; col_ = mix(w, col_, rgb("#08080A")); rough = mix(w, rough, .9, "FLOAT"); met = mix(w, met, 0.0, "FLOAT"); link_(col_, b.inputs["Base Color"]); link_(rough, b.inputs["Roughness"]); link_(met, b.inputs["Metallic"]); b.inputs["Coat Weight"].default_value = 1; b.inputs["Coat Roughness"].default_value = .03; link_(mix(w, clear, 0.0, "FLOAT"), b.inputs["Coat Weight"]); link_(col_, b.inputs["Emission Color"]); link_(math_("MULTIPLY", glow, 6.0), b.inputs["Emission Strength"])
    B = N.new("ShaderNodeBump"); B.inputs["Distance"].default_value = .006; B.inputs["Strength"].default_value = .8; link_(high, B.inputs["Height"]); link_(B.outputs[0], b.inputs["Normal"])
    # windows: you see the seats through them, and the sky on them; the inside of the shell is dark cloth
    T = N.new("ShaderNodeBsdfTransparent"); T.inputs[0].default_value = (.50, .54, .55, 1); G = N.new("ShaderNodeBsdfGlossy"); G.inputs["Roughness"].default_value = .02; G.inputs["Color"].default_value = (1, 1, 1, 1); F = N.new("ShaderNodeFresnel"); F.inputs[0].default_value = 1.6; I_ = N.new("ShaderNodeBsdfDiffuse"); I_.inputs[0].default_value = rgb("#4A4642"); geo = N.new("ShaderNodeNewGeometry")
    def blend(f, x, y): q = N.new("ShaderNodeMixShader"); link_(f, q.inputs[0]); link_(x.outputs[0], q.inputs[1]); link_(y.outputs[0], q.inputs[2]); return q
    outside = blend(see, b, blend(math_("MULTIPLY", F.outputs[0], math_("SUBTRACT", 1.0, geo.outputs["Backfacing"])), T, G)); inside = blend(see, I_, T); link_(blend(geo.outputs["Backfacing"], outside, inside).outputs[0], N["Material Output"].inputs[0]); return m
def skin(name, d):
    q = np.load(f"{d}/mesh.npz"); v, f, n = q["v"], q["f"], q["n"]; m = bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set("co", v.ravel()); m.loops.add(f.size); m.loops.foreach_set("vertex_index", f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set("loop_start", np.arange(0, f.size, 3)); m.update(calc_edges=True); m.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
    for part in ("front", "back", "side", "top"): m.uv_layers.new(name=part).data.foreach_set("uv", q[part][f.ravel()].ravel())
    for a, w in (("well", q["well"]), ("px", v[:, 0]), ("pz", v[:, 2])): m.attributes.new(a, "FLOAT", "POINT").data.foreach_set("value", w)
    m.attributes.new("nn", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", n.ravel()); m.normals_split_custom_set_from_vertices(n.tolist()); return link(bpy.data.objects.new(name, m)), q["info"]
def knobs(m, col, metal):
    t = m.node_tree; b = t.nodes["Principled BSDF"]; a = t.nodes.new("ShaderNodeRGB"); a.label = "paint"; a.outputs[0].default_value = rgb(col); q = t.nodes.new("ShaderNodeValue"); q.label = "metal"; q.outputs[0].default_value = metal; t.links.new(a.outputs[0], b.inputs["Base Color"]); t.links.new(q.outputs[0], b.inputs["Metallic"])
# ---- the catalogue cars: our carved shape, bent onto the two photos, wearing the photos themselves
def rot(r): a = float(np.linalg.norm(r)); return np.array(__import__("mathutils").Matrix.Rotation(a, 3, V(r / a)))
def eye(p): return -rot(p[:3]).T @ p[3:6]
def shot(p, q): c = q @ rot(p[:3]).T + p[3:6]; u = c[:, :2] / c[:, 2:] * p[6] * 1000 + p[7:9]; return np.stack([u[:, 0] / 1344, 1 - u[:, 1] / 756], 1)
def bend(fit, q, fine=1):
    """The smooth bend found by car/fit.py. fine=0 keeps only its broad part: the photo's proportions without small waves"""
    half = lambda a: np.stack([a[:, 0], np.abs(a[:, 1]), a[:, 2]], 1); soft = lambda a: np.clip(np.abs(a[:, 1]) / .35, 0, 1); q = q * fit["scale3"]; P = half(fit["at"]); out = np.zeros_like(q)
    for c in range(0, len(q), 20000): z = q[c:c + 20000]; d = ((half(z)[:, None] - P[None]) ** 2).sum(-1); out[c:c + 20000] = ((.10 ** 2 * np.exp(-d / 2 / .9 ** 2) + fine * .035 ** 2 * np.exp(-d / 2 / .32 ** 2)) @ fit["pull"]) * np.stack([np.ones(len(z)), soft(z) * np.where(z[:, 1] < 0, -1, 1), np.ones(len(z))], 1)
    return q + out
GLOW = float(os.environ.get("GLOW", ".22")) # the photo's own light stays a little in any weather
SEAM = dict(camry=.95, elantra=.95, accord=.95, cruiser=1.05, shas=.95)
def wear(name, d, key, o, tree, fit, base=None, glass=False):
    """Lays the two photos on one object. What neither photo shows gets the plain colour"""
    me = o.data; n = len(me.vertices); v = np.zeros(n * 3, np.float32); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3).astype(float); nn = np.zeros(n * 3, np.float32); me.vertices.foreach_get("normal", nn); nn = nn.reshape(-1, 3).astype(float); score = {}
    vi = np.zeros(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", vi)
    e = np.zeros(len(me.edges) * 2, np.int32); me.edges.foreach_get("vertices", e); e = e.reshape(-1, 2); raw = nn.copy()
    for _ in range(14 if n > 20000 else 0): # the small bars and holes count as one calm surface
        z = nn.copy(); np.add.at(z, e[:, 0], nn[e[:, 1]]); np.add.at(z, e[:, 1], nn[e[:, 0]]); nn = z / (np.linalg.norm(z, axis=1, keepdims=True) + 1e-9)
    for w in "FB":
        side = float(fit[w + "_side"]); k = np.stack([np.ones(n), np.where(v[:, 1] * side < 0, -1., 1.), np.ones(n)], 1); q, m = v * k, nn * k; c = eye(fit[w + "_cam"]); t = c - q; t /= np.linalg.norm(t, axis=1, keepdims=True); cos = (t * m).sum(1); see = np.zeros(n)
        for i in np.where(cos > .06)[0]: see[i] = tree.ray_cast(V(q[i] + m[i] * .012 + t[i] * .15), V(t[i]))[0] is None
        score[w] = see * np.clip((cos - .06) / .25, 0, 1) * (cos + .05); me.uv_layers.new(name="ph" + w).data.foreach_set("uv", shot(fit[w + "_cam"], q)[vi].astype(np.float32).ravel())
    x = np.clip((v[:, 0] - SEAM[name]) / .30 + .5, 0, 1); a, b = score["F"] * (.25 + x * 2), score["B"] * (.25 + (1 - x) * 2); wf = a ** 3 / (a ** 3 + b ** 3 + 1e-9); ok = np.clip((score["F"] + score["B"]) * 12, 0, 1)
    for _ in range(5 if n > 20000 else 0):
        for z in (wf, ok): s = z.copy(); c = np.ones(n); np.add.at(s, e[:, 0], z[e[:, 1]]); np.add.at(s, e[:, 1], z[e[:, 0]]); np.add.at(c, e.ravel(), 1); z[:] = s / c
    for a_, z in (("wf", wf), ("ok", ok)): me.attributes.new(a_, "FLOAT", "POINT").data.foreach_set("value", z.astype(np.float32))
def image(path):
    im = bpy.data.images.load(path, check_existing=True); return im
def suit(name, d, key, base, metal, glass):
    """The material: photo from the front, photo from the back, plain colour where neither looks"""
    m = bpy.data.materials.new("suit_" + name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links.new; b = N["Principled BSDF"]
    def attr(a): q = N.new("ShaderNodeAttribute"); q.attribute_name = a; return q.outputs["Fac"]
    def mix(f, a, c):
        q = N.new("ShaderNodeMix"); q.data_type = "RGBA"
        for i, z in zip((0, 6, 7), (f, a, c)):
            if hasattr(z, "links"): L(z, q.inputs[i])
            else: q.inputs[i].default_value = z
        return q.outputs[2]
    def math_(op, a, c, clamp=True):
        q = N.new("ShaderNodeMath"); q.operation = op; q.use_clamp = clamp
        for i, z in enumerate((a, c)):
            if hasattr(z, "links"): L(z, q.inputs[i])
            else: q.inputs[i].default_value = z
        return q.outputs[0]
    ph = {}
    for w in "FB": u = N.new("ShaderNodeUVMap"); u.uv_map = "ph" + w; i = N.new("ShaderNodeTexImage"); i.image = image(f"{d}/photo_{w}_{key}.png"); i.interpolation = "Cubic"; i.extension = "EXTEND"; L(u.outputs[0], i.inputs[0]); ph[w] = i.outputs[0]
    pic = mix(attr("wf"), ph["B"], ph["F"]); c = mix(attr("ok"), rgb(base) if isinstance(base, str) else base, pic)
    if glass: c = mix(attr("well"), c, rgb("#08080A"))
    L(c, b.inputs["Base Color"]); L(c, b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = GLOW; b.inputs["Roughness"].default_value = .42; b.inputs["Metallic"].default_value = 0; b.inputs["Coat Weight"].default_value = .30; b.inputs["Coat Roughness"].default_value = .06
    if not glass: b.inputs["Coat Weight"].default_value = .2; return m
    # windows: where the photo looks through the glass, so do we
    see = None
    for part in ("top", "side", "front", "back"):
        u = N.new("ShaderNodeUVMap"); u.uv_map = part; i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f"{d}/{part}_g.png", check_existing=True); i.image.colorspace_settings.name = "Non-Color"; i.extension = "CLIP"; L(u.outputs[0], i.inputs[0]); s = N.new("ShaderNodeSeparateXYZ"); nn = N.new("ShaderNodeAttribute"); nn.attribute_name = "nn"; L(nn.outputs["Vector"], s.inputs[0]); k = {"top": s.outputs[2], "side": math_("ABSOLUTE", s.outputs[1], 0), "front": s.outputs[0], "back": math_("MULTIPLY", s.outputs[0], -1, False)}[part]; z = math_("MULTIPLY", i.outputs[0], math_("MULTIPLY", math_("SUBTRACT", k, .25 if part == "top" else .4), 12)); see = z if see is None else math_("MAXIMUM", see, z)
    # a light tint, and the sky on the glass
    see = math_("MULTIPLY", see, attr("ok")); c = mix(see, c, mix(.45, c, rgb("#0A0D10"))); L(c, b.inputs["Base Color"]); L(c, b.inputs["Emission Color"]); q = N.new("ShaderNodeMapRange"); L(see, q.inputs[0]); q.inputs[3].default_value = .42; q.inputs[4].default_value = .05; L(q.outputs[0], b.inputs["Roughness"]); return m
def rim(d, x, y, r, k, side, ax, w):
    """The wheel's face from the photo, on a shallow dish"""
    v, f, uv = [], [], []; R = r * k; prof = [(0, -.012), (.25, -.012), (.6, -.020), (.9, -.012), (1.0, 0)]; n = 72
    for i in range(n):
        for p, o in prof: a = 2 * math.pi * i / n; v.append((x + R * p * math.cos(a), side * (y + o + .002), r + R * p * math.sin(a))); uv.append((.5 + .5 / 1.03 * p * math.cos(a), .5 + .5 / 1.03 * p * math.sin(a)))
    for i in range(n):
        for j in range(len(prof) - 1): q = (i * 5 + j, (i + 1) % n * 5 + j, (i + 1) % n * 5 + j + 1, i * 5 + j + 1); f.append(q if side < 0 else q[::-1])
    me = bpy.data.meshes.new("rim"); me.from_pydata(v, [], f); U = me.uv_layers.new(name="u"); [setattr(U.data[l.index], "uv", uv[l.vertex_index]) for l in me.loops]; key = f"rimphoto{ax}_{os.path.basename(d)}"; m = bpy.data.materials.get(key)
    if not m: m = material(key, "#888888", .35, coat=.3, metal=.25); i = m.node_tree.nodes.new("ShaderNodeTexImage"); i.image = image(f"{d}/rim{ax}.png"); m.node_tree.links.new(i.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    me.materials.append(m); o = link(bpy.data.objects.new("rim", me)); [setattr(p, "use_smooth", True) for p in me.polygons]; return o
def verts(o): m = o.matrix_world; return [m @ q.co for q in o.data.vertices]
def copy(name, key="own", straight=False):
    """One catalogue car. key: "own" or the number of a colour in PALETTE"""
    import bmesh; from mathutils.bvhtree import BVHTree; d = f"{CACHE}/{name}"; fit = dict(np.load(d + "/fit.npz")); had = set(bpy.data.objects); col = COLOR[name][0] if key == "own" else PALETTE[int(key)][1]; metal = 0
    o, info = skin(name, d); M = mats(col, metal); EXTRA[name](M, info); bpy.context.view_layer.update(); new = [q for q in set(bpy.data.objects) - had if q is not o]
    for q in new:
        if q.type == "CURVE": active(q); bpy.ops.object.convert(target="MESH")
    mat = lambda q: q.data.materials[0] if q.type == "MESH" and q.data.materials else None; x0, x1, r = info[3], info[4], info[5]; seat = {M["seat"], M["cream"]}; gone, tyres, loose = [], [], []
    for q in new:
        if q.type != "MESH": continue
        c = sum(verts(q), V()) / len(q.data.vertices); span = max(q.dimensions); wheel_ = abs(c.y) > .5 and min(abs(c.x - x0), abs(c.x - x1)) < .30 and c.z < r + .22 and span < r * 2.1 and abs(c.y) > .6 and not (name == "shas" and mat(q) in (M["body"], M["matt"]) )
        if wheel_ and mat(q) is M["tyre"]: tyres.append(q)
        elif wheel_ and mat(q) in (M["rim"], M["gun"], M["barrel"], M["disc"], M["matt"], M["dark"], M["black"]): gone.append(q)
        elif mat(q) in seat or (name != "shas" and abs(c.y) < .6 and info[3] > c.x > info[4] and c.z < 1.3): gone.append(q)
        elif name == "shas" and abs(c.y) < .6 and c.x > -.45 and c.x < 1.4 and .7 < c.z < 1.5: gone.append(q)
        else: loose.append(q)
    W = np.array([(x, s * info[1] * .97, r) for x in (x0, x1) for s in (1, -1)]); W = bend(fit, W, 0 if straight else 1); back0 = []; k = .68 if name not in ("shas", "cruiser") else .56 if name == "shas" else .66; keep = []
    for q in tyres:
        m = q.matrix_world.copy(); q.parent = None; q.matrix_world = m; c = sum(verts(q), V()) / len(q.data.vertices); i = (0 if abs(c.x - x0) < .4 else 2) + (0 if c.y > 0 else 1); keep.append(q); tar = W[i]; q.location += V((tar[0] - (x0 if i < 2 else x1), 0, 0)); q.scale = (q.scale[0], q.scale[1], q.scale[2])
        bpy.context.view_layer.update(); far = max(abs(p.y) for p in verts(q)); body_y = np.abs(W[i][1]); q.location.y += (1 if c.y > 0 else -1) * (body_y - .004 - far); K = __import__("json"); rim(d, float(tar[0]), float(body_y - .012), float(r), k, 1 if c.y > 0 else -1, 0 if i < 2 else 1, None)
    for q in gone: bpy.data.objects.remove(q)
    me = o.data; co = fit["v"]; me.vertices.foreach_set("co", co.astype(np.float32).ravel()); me.update(); me.normals_split_custom_set_from_vertices([(0, 0, 0)] * len(co)); me.update(); nv = np.array([tuple(p.vector) for p in me.vertex_normals]); mid = np.abs(co[:, 1]) < .004; nv[mid, 1] = 0; nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-9; me.normals_split_custom_set_from_vertices(nv.tolist())
    # loose parts follow the bend; flat ones get more corners first
    spare = [q for q in loose if name == "shas" and any(p.name.startswith("spare") for p in [q.parent] if p)]; dress = []
    for q in loose:
        m = q.matrix_world.copy(); q.parent = None; q.matrix_world = m
        if q in spare:
            q.location = V(bend(fit, np.array([list(q.location)]), 0 if straight else 1)[0])
            continue
        active(q)
        for mod in list(q.modifiers): bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); cen = sum((p.co for p in q.data.vertices), V()) / len(q.data.vertices); mirror_ = mat(q) in (M["glass"],) or (name != "shas" and abs(cen.y) > .8 and .5 < cen.x < 1.3 and cen.z > .8)
        if mirror_: s = bend(fit, np.array([list(cen)]), 0 if straight else 1)[0] - np.array(cen); q.data.transform(__import__("mathutils").Matrix.Translation(V(s))); continue
        bm = bmesh.new(); bm.from_mesh(q.data)
        for _ in range(7):
            e = [e for e in bm.edges if e.calc_length() > .06]
            if not e or len(bm.verts) > 30000: break
            bmesh.ops.subdivide_edges(bm, edges=e, cuts=1, use_grid_fill=True)
        bm.to_mesh(q.data); bm.free(); a = np.array([p.co for p in q.data.vertices]); back0.append((q, a)); q.data.vertices.foreach_set("co", bend(fit, a).astype(np.float32).ravel()); q.data.update(); dress.append(q)
    bpy.context.view_layer.update(); P, F_ = [], []
    for q in [o] + loose: b = len(P); P += verts(q); F_ += [[b + i for i in p.vertices] for p in q.data.polygons]
    tree = BVHTree.FromPolygons(P, F_); wear(name, d, key, o, tree, fit); o.data.materials.clear(); o.data.materials.append(suit(name, d, key, col, metal, True))
    for q in dress:
        if mat(q) is M["body"] or (name == "shas" and mat(q) in (M["gun"], M["red"], M["amber"], M["white"], M["plate"], M["glass2"], M["steel"])): wear(name, d, key, q, tree, fit); base = tuple(mat(q).node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value); q.data.materials[0] = suit(name, d, key, base, 0, False)
    if straight: # the photos found their places on the bent shape; the car itself keeps its clean carved lines
        z = np.load(f"{d}/mesh.npz"); me.normals_split_custom_set_from_vertices([(0, 0, 0)] * len(co)); nv0 = np.zeros(len(co) * 3, np.float32); me.vertices.foreach_set("co", z["v"].astype(np.float32).ravel()); me.update(); nv0 = np.array([tuple(p.vector) for p in me.vertex_normals]); me.vertices.foreach_set("co", bend(fit, z["v"].astype(float), 0).astype(np.float32).ravel()); me.update(); nv = np.array([tuple(p.vector) for p in me.vertex_normals]) - nv0 + z["n"]; nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-9; me.normals_split_custom_set_from_vertices(nv.tolist())
        for q, a in back0: q.data.vertices.foreach_set("co", bend(fit, a, 0).astype(np.float32).ravel()); q.data.update()
    E = link(bpy.data.objects.new(name + "_car", None))
    for q in set(bpy.data.objects) - had - {E}:
        if q.parent is None: q.parent = E
    return E
def build(name, color=None, metal=None):
    """One car under one empty, so it can be moved. color: None (its own) or one of PALETTE"""
    f = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]); return copy(name, "own" if color is None else int(np.argmin([np.abs(f(c) - f(color)).sum() for _, c, _ in PALETTE])))

def real(name, col="#DADAD6", metal=0):
    """The car of the game: clean carved lines and one clean coat of paint. Gaps, handles, lamps, window frames, grille, plate and black trim come from the owner's catalogue photos (car/clean.py)"""
    d = f"{CACHE}/{name}"; E = copy(name, "own", True); o = max((q for q in bpy.data.objects if q.type == "MESH"), key=lambda q: len(q.data.vertices)); parts = [q for q in bpy.data.objects if q.type == "MESH" and q.data.materials and q.data.materials[0] and q.data.materials[0].name.startswith("suit_")]
    for q in parts:
        m = bpy.data.materials.new("real_" + name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links.new; b = N["Principled BSDF"]
        def attr(a, c="Fac"): k = N.new("ShaderNodeAttribute"); k.attribute_name = a; return k.outputs[c]
        def mix(f, a, c, kind="RGBA", how="MIX"):
            k = N.new("ShaderNodeMix"); k.data_type = kind; k.blend_type = how; i = (0, 6, 7, 2) if kind == "RGBA" else (0, 2, 3, 0)
            for j, z in zip(i, (f, a, c)): L(z, k.inputs[j]) if hasattr(z, "links") else setattr(k.inputs[j], "default_value", z)
            return k.outputs[i[3]]
        def op(o_, a, c, clamp=True):
            k = N.new("ShaderNodeMath"); k.operation = o_; k.use_clamp = clamp
            for j, z in enumerate((a, c)): L(z, k.inputs[j]) if hasattr(z, "links") else setattr(k.inputs[j], "default_value", z)
            return k.outputs[0]
        def pic(path, uv, data=False, ext="EXTEND"): u = N.new("ShaderNodeUVMap"); u.uv_map = uv; k = N.new("ShaderNodeTexImage"); k.image = image(path); k.extension = ext; k.interpolation = "Cubic"; k.image.colorspace_settings.name = "Non-Color" if data else "sRGB"; L(u.outputs[0], k.inputs[0]); return k.outputs[0]
        def step(x, a, c): return op("DIVIDE", op("SUBTRACT", x, a), c - a) if c > a else op("DIVIDE", op("SUBTRACT", a, x), a - c)
        duo = lambda f, data: mix(wf, pic(f"{d}/{f}_B{'_own' if f == 'photo' else ''}.png", "phB", data), pic(f"{d}/{f}_F{'_own' if f == 'photo' else ''}.png", "phF", data)); wf = step(attr("wf"), .3, .7); seen = step(attr("ok"), .3, .8)
        tr = N.new("ShaderNodeSeparateColor"); L(duo("trim", True), tr.inputs[0]); other, pane = op("MULTIPLY", step(tr.outputs[0], .35, .65), seen), op("MULTIPLY", tr.outputs[1], seen)
        pc = N.new("ShaderNodeRGB"); pc.label = "paint"; pc.outputs[0].default_value = rgb(col); fine = op("MULTIPLY", duo("line", True), 2.0, False); fine = mix(seen, 1.0, fine, "FLOAT")
        if q is o:
            s = N.new("ShaderNodeSeparateXYZ"); L(attr("nn", "Vector"), s.inputs[0]); up = step(s.outputs[2], .40, .50); ny = op("ABSOLUTE", s.outputs[1], 0); pz, px = attr("pz"), attr("px"); z0, hi, far = BACK[name]; info = np.load(d + "/mesh.npz")["info"]; side = step(ny, .45, .50); up = op("MULTIPLY", up, op("SUBTRACT", 1.0, side))
            # lamps and bumpers wrap round the corners: there the photo speaks, on the doors our drawing does
            ends = op("MAXIMUM", step(px, info[4] - far, info[4] - far - .06), step(px, info[3] + .42, info[3] + .48)); ends = op("MULTIPLY", ends, op("SUBTRACT", 1.0, op("MULTIPLY", side, step(pz, .50, .44)))) if name != "shas" else ends; ends = op("MULTIPLY", ends, op("SUBTRACT", 1.0, op("MULTIPLY", side, step(pz, BELT[name] - .02, BELT[name] + .02)))); drawn = op("MULTIPLY", side, op("SUBTRACT", 1.0, ends)); nx = s.outputs[0]
            low = op("MULTIPLY", step(nx, -.25, -.35), step(pz, z0 + .01, z0 - .01)); flat = op("MULTIPLY", up, step(pz, .70, .76)); keep = op("MULTIPLY", op("SUBTRACT", 1.0, flat), op("MULTIPLY", op("SUBTRACT", 1.0, drawn), op("SUBTRACT", 1.0, low))); keep = op("MULTIPLY", keep, op("SUBTRACT", 1.0, op("MULTIPLY", step(nx, -.2, -.3), step(pz, hi - .01, hi + .01))))
            clean = name != "shas" # every edge comes from our own drawings; a photo laid on a round body always bends a little
            if clean: drawn = side; notup = step(s.outputs[2], .80, .74); tail_ = op("MULTIPLY", step(px, float(info[8]) + .55, float(info[8]) + .53), notup); head_ = op("MULTIPLY", step(px, float(info[6]) - .70, float(info[6]) - .68), notup); flat = op("MULTIPLY", up, step(pz, .62, .68)); keep = 0.0
            other = op("MULTIPLY", other, keep); fine = 1.0 if clean else mix(keep, 1.0, fine, "FLOAT"); glass, ink, inked, gap = 0.0, None, 0.0, 0.0
            for part, k in ((("side", drawn), ("back", tail_), ("front", head_), ("top", flat)) if clean else (("side", drawn), ("back", op("MAXIMUM", low, op("MULTIPLY", step(nx, -.2, -.3), step(pz, hi - .01, hi + .01)))), ("top", flat if name != "shas" else 0.0))):
                if not hasattr(k, "links"): continue
                cn = N.new("ShaderNodeTexImage"); cn.image = image(f"{d}/{part}_c.png"); cn.extension = "CLIP"; cn.interpolation = "Cubic"; u = N.new("ShaderNodeUVMap"); u.uv_map = part; L(u.outputs[0], cn.inputs[0]); A = op("MULTIPLY", cn.outputs[1], k); ink = cn.outputs[0] if ink is None else mix(step(A, .3, .7), ink, cn.outputs[0]); inked = op("MAXIMUM", inked, A); glass = op("MAXIMUM", glass, op("MULTIPLY", pic(f"{d}/{part}_g.png", part, True, "CLIP"), k))
            well = attr("well")
        else: glass = well = 0.0; ink = None
        if q is not o and name != "shas": other, fine = 0.0, 1.0
        # for the phone pictures: the catalogue photo itself, how well it sees this spot, and where it shows paint
        e1, e2 = N.new("ShaderNodeEmission"), N.new("ShaderNodeEmission"); e1.name, e2.name = "ps_ph", "ps_phw"; L(duo("photo", False), e1.inputs[0]); cw = N.new("ShaderNodeCombineColor"); gn = N.new("ShaderNodeNewGeometry"); sz = N.new("ShaderNodeSeparateXYZ"); L(gn.outputs["Normal"], sz.inputs[0]); trust = op("MULTIPLY", seen, op("SUBTRACT", 1.0, step(sz.outputs[2], .84, .93)))
        trust = op("MULTIPLY", trust, op("SUBTRACT", 1.0, attr("well"))) if q is o else trust; L(trust, cw.inputs[0]); L(op("SUBTRACT", 1.0, tr.outputs[0]), cw.inputs[1]); L(tr.outputs[1], cw.inputs[2]); L(cw.outputs[0], e2.inputs[0])
        f3 = N.new("ShaderNodeCombineColor"); [L(fine, f3.inputs[j]) if hasattr(fine, "links") else setattr(f3.inputs[j], "default_value", fine) for j in range(3)]; c = mix(1.0, pc.outputs[0], f3.outputs[0], how="MULTIPLY"); c = mix(other, c, duo("photo", False)); c = mix(inked, c, ink) if ink is not None else c; c = mix(glass, c, rgb("#06080B")); c = mix(well, c, rgb("#050506")); L(c, b.inputs["Base Color"])
        r = mix(other, .28, .30, "FLOAT"); r = mix(glass, r, .04, "FLOAT"); r = mix(well, r, .9, "FLOAT"); L(r, b.inputs["Roughness"]); coat = mix(other, 1.0, .5, "FLOAT"); coat = mix(well, coat, 0.0, "FLOAT"); L(coat, b.inputs["Coat Weight"]); b.inputs["Coat Roughness"].default_value = .03; b.inputs["Metallic"].default_value = 0; q.data.materials[0] = m
    plate(name, E); return E
BELT = dict(camry=.97, elantra=.94, accord=.95, shas=1.12, cruiser=1.10)
BACK = dict(camry=(0, 2, .62), elantra=(0, 2, .58), accord=(0, 2, .62), shas=(0, 9, 9), cruiser=(.84, 1.12, .55)) # where the rear photo is used: from, to (height), and how far round the corner (from the rear axle)
PLATE = dict(camry=(.715, 0), elantra=(.55, 0), accord=(.74, 0), shas=(.56, -.60), cruiser=(.90, 0))
def plate(name, E):
    """A made-up plate, flat on the tail"""
    o = max((q for q in bpy.data.objects if q.type == "MESH"), key=lambda q: len(q.data.vertices)); z, y = PLATE[name]; x = -9; bpy.context.view_layer.update()
    hits = [o.ray_cast(V((-6, y + a, z + b)), V((1, 0, 0))) for a in (-.24, 0, .24) for b in (-.05, .05)]; up = min([h[1].x for h in hits[1::2] if h[0]] + [0]); dn = min([h[1].x for h in hits[0::2] if h[0]] + [0]); m = bpy.data.meshes.new("plate"); w, h = .26, .055
    if name == "shas": up = dn = -2.715
    m.from_pydata([(dn - .012, y + w, z - h), (dn - .012, y - w, z - h), (up - .012, y - w, z + h), (up - .012, y + w, z + h)], [], [(0, 1, 2, 3)]); u = m.uv_layers.new(name="u"); [setattr(u.data[i], "uv", c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; k = material("plate_ksa", "#FFFFFF", .4); i = k.node_tree.nodes.new("ShaderNodeTexImage"); i.image = image(os.path.join(HERE, "../data/plate.png")); uq = k.node_tree.nodes.new("ShaderNodeUVMap"); uq.uv_map = "u"; k.node_tree.links.new(uq.outputs[0], i.inputs[0]); k.node_tree.links.new(i.outputs[0], k.node_tree.nodes["Principled BSDF"].inputs["Base Color"]); m.materials.append(k); p = link(bpy.data.objects.new("plate", m)); p.parent = E; return p
