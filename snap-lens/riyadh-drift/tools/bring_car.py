"""python3 tools/bring_car.py <name> <file.glb|fbx|obj|blend> [--turn 0|90|180|270] [--paint WORD] [--glass WORD] [--wheel WORD] [--length METRES] [--triangles 8000] [--out DIR]
A car made by somebody else -> assets/cars2/<name>/ as the game wants it: car.glb (body and one wheel), body, mask, gloss and wheel pictures, car.json. Needs: pip install bpy scipy.
It finds the parts by the names of the materials and objects: paint (gets the eight colours of the game), glass (made dark), wheel (four of them); the rest keeps its own look.
Size, place and direction are put right here; --turn is for a car that comes out backwards; --edgy is for a car of boxes and pipes (the Shas): it keeps every small edge. --steel 0.15 darkens the materials with steel in their name. Look at menu.png afterwards. Then run take_assets.py, pack_models.cjs and list_assets.py as the README says."""
import argparse, json, math, os, re, sys
import bpy, bmesh, numpy as np
from mathutils import Matrix, Vector
from PIL import Image
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LENGTH = dict(elantra=4.72, accord=4.97, camry=4.92, shas=5.22, cruiser=4.98)  # the real cars, bumper to bumper
q = argparse.ArgumentParser(); q.add_argument("name", choices=list(LENGTH)); q.add_argument("file"); q.add_argument("--turn", type=int, default=0); q.add_argument("--paint", default="paint|carpaint|body|بدي"); q.add_argument("--glass", default="glass|window|windshield|windscreen|زجاج"); q.add_argument("--wheel", default="wheel|tyre|tire|(?<![a-z])rim|كفر"); q.add_argument("--length", type=float); q.add_argument("--triangles", type=int, default=8000); q.add_argument("--out"); q.add_argument("--steel", type=float); q.add_argument("--edgy", action="store_true")
A = q.parse_args(); OUT = A.out or f"{H}/assets/cars2/{A.name}"; os.makedirs(OUT, exist_ok=True); has = lambda words, *names: any(re.search(words, n or "", re.I) for n in names)
die = lambda text: sys.exit("STOP: " + text)

# ---- read the file
bpy.ops.wm.read_factory_settings(use_empty=True); end = os.path.splitext(A.file)[1].lower(); path = os.path.abspath(A.file)
if end in (".glb", ".gltf"): bpy.ops.import_scene.gltf(filepath=path)
elif end == ".fbx": bpy.ops.import_scene.fbx(filepath=path)
elif end == ".obj": bpy.ops.wm.obj_import(filepath=path)
elif end == ".blend": bpy.ops.wm.open_mainfile(filepath=path, use_scripts=False)
else: die("give a .glb, .fbx, .obj or .blend file")
S = bpy.context.scene; S.render.engine = "CYCLES"; S.cycles.device = "CPU"; bpy.context.view_layer.update()
up = lambda o: [o.name] + (up(o.parent) if o.parent else [])
def only(*objs): bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
def joined(objs, name):
    only(*objs); bpy.ops.object.join() if len(objs) > 1 else None; o = bpy.context.object; o.name = name; return o
graph = bpy.context.evaluated_depsgraph_get(); parts = []  # one object for each material of each mesh, in its place, without modifiers
for o in [o for o in S.objects if o.type == "MESH" and not o.hide_render]:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(graph)); me.transform(o.matrix_world); me.flip_normals() if o.matrix_world.determinant() < 0 else None
    p = bpy.data.objects.new(o.name, me); p["names"] = " / ".join(up(o) + [o.data.name]); parts.append(p)
for o in list(S.objects): bpy.data.objects.remove(o)
for p in parts: S.collection.objects.link(p)
if not parts: die("there is no mesh in this file")
for p in list(parts):
    if len(p.data.materials) > 1: only(p); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.separate(type="MATERIAL"); bpy.ops.object.mode_set(mode="OBJECT"); parts += [o for o in bpy.context.selected_objects if o not in parts]
parts = [p for p in parts if len(p.data.polygons)]; mat = lambda p: p.data.materials[0].name if p.data.materials and p.data.materials[0] else ""
points = lambda objs: np.concatenate([np.array([v.co for v in o.data.vertices]) for o in objs]); print("PARTS", *sorted({(p["names"], mat(p), len(p.data.polygons)) for p in parts}), sep="\n  ")

# ---- put it in place: front to +x, up +z, metres, on the ground
move = lambda M: [p.data.transform(M) for p in parts]; P = points(parts); size = np.ptp(P, 0)
if size[1] > size[0]: move(Matrix.Rotation(math.radians(-90), 4, "Z"))
if A.turn: move(Matrix.Rotation(math.radians(A.turn), 4, "Z"))
P = points(parts); k = (A.length or LENGTH[A.name]) / np.ptp(P[:, 0]); lo, hi = P.min(0), P.max(0); move(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))

# ---- the wheels: everything with such a name that sits low, sorted to the four corners
# (a steering wheel or a spare one has the same word in its name: it is not near a corner on the ground)
loose = []
for p in [p for p in parts if has(A.wheel, p["names"], mat(p))]:
    only(p); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.mesh.separate(type="LOOSE"); bpy.ops.object.mode_set(mode="OBJECT"); new = list(bpy.context.selected_objects); loose += new; parts = [o for o in parts if o not in new] + new
if not loose: die("no wheels found. Names here: " + ", ".join(sorted({mat(p) for p in parts})) + ". Say which with --wheel")
box = lambda p: (lambda a: (a.min(0), a.max(0)))(points([p])); mid = lambda p: sum(box(p)) / 2; half = np.ptp(points(parts)[:, 1]) / 2; corner = {}
tyres = [p for p in loose if box(p)[0][2] < .08 and abs(mid(p)[1]) > .5 * half and np.ptp(points([p])[:, 2]) > .4]
for p in tyres: c = mid(p); key = ("front" if c[0] > 0 else "back") + ("_left" if c[1] > 0 else "_right"); corner.setdefault(key, []).append(p)
if len(corner) != 4: die(f"found wheels only at {sorted(corner)}: the four wheels must be separate from each other and touch the ground")
hubs, radius, wide, own = {}, 0, 0, {}
for key, ps in corner.items(): a = points(ps); c = (a.min(0) + a.max(0)) / 2; r = np.ptp(a[:, 2]) / 2; hubs[key] = c; radius += r / 4; wide = max(wide, np.ptp(a[:, 1])); own[key] = [p for p in loose if np.hypot(*(points([p]) - c)[:, [0, 2]].T).max() < r * 1.06 and abs(mid(p)[1] - c[1]) < np.ptp(a[:, 1])]
shift = Matrix.Translation((-sum(h[0] for h in hubs.values()) / 4, 0, 0)); move(shift); hubs = {n: np.array(shift @ Vector(h)) for n, h in hubs.items()}; rolling = [p for ps in own.values() for p in ps]; rest = [p for p in parts if p not in rolling]

# ---- the materials: paint is white here, the game colours it; glass is dark and not see-through
paints = {m for p in rest for m in p.data.materials if m and has(A.paint, m.name) and not has(A.glass + "|light|lamp|under|plastic|trim", m.name)}
if not paints: die("no paint found. Names here: " + ", ".join(sorted({mat(p) for p in rest})) + ". Say which with --paint")
def shader(m):
    m.use_nodes = True; t = m.node_tree; b = next((n for n in t.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not b: b = t.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = m.diffuse_color
    out = next((n for n in t.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None) or t.nodes.new("ShaderNodeOutputMaterial"); return t, b, out
def fix(b, t, name, value): [t.links.remove(l) for l in list(b.inputs[name].links)]; b.inputs[name].default_value = value
plain = bpy.data.materials.new("plain"); kinds = {}
for p in parts:
    if not p.data.materials: p.data.materials.append(plain)
    for i, m in enumerate(p.data.materials):
        if m is None: p.data.materials[i] = m = plain
        if m in kinds: continue
        t, b, _ = shader(m); clear = not b.inputs["Alpha"].links and b.inputs["Alpha"].default_value < .9 or b.inputs["Transmission Weight"].default_value > .3; light = has("light|lamp|لمب", m.name)
        kinds[m] = "paint" if m in paints else "light" if light else "glass" if has(A.glass, m.name) or clear else "other"
        for x in ("Metallic", "Transmission Weight", "Coat Weight", "Sheen Weight", "Subsurface Weight"): fix(b, t, x, 0)
        fix(b, t, "Alpha", 1)
        if kinds[m] == "paint": fix(b, t, "Base Color", (.72, .72, .70, 1)); fix(b, t, "Roughness", .25)
        if A.steel and has("steel", m.name): fix(b, t, "Base Color", (A.steel,) * 3 + (1,))
        if has("plate|لوح", m.name): fix(b, t, "Roughness", 1)
        if kinds[m] == "glass": fix(b, t, "Base Color", (.018, .021, .025, 1)); fix(b, t, "Roughness", .05)
print("MATERIALS", *sorted((k, m.name) for m, k in kinds.items()), sep="\n  ")

# ---- light of an open day, and a road that gives a little back
w = bpy.data.worlds.new("day"); S.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.80, .90, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.0
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 2.2; sun.data.angle = .3; sun.rotation_euler = Vector((.55, -.2, -.85)).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(sun)
bpy.ops.mesh.primitive_plane_add(size=16); road = bpy.context.object; g = bpy.data.materials.new("road"); road.data.materials.append(g); fix(shader(g)[1], g.node_tree, "Base Color", (.09, .09, .09, 1))

DIRS = [Vector((math.sqrt(1 - z * z) * math.cos(k * 2.39996), math.sqrt(1 - z * z) * math.sin(k * 2.39996), z)) for k, z in ((k, .97 - 1.12 * (k + .5) / 34) for k in range(34))]
def openness(bm):
    """From how many of 34 places round the car a face can be seen: its front, its back"""
    from mathutils.bvhtree import BVHTree
    bm.normal_update(); tree = BVHTree.FromBMesh(bm); out = []
    for f in bm.faces:
        c, n, r = f.calc_center_median(), f.normal, [0, 0]
        for d in DIRS:
            w = n.dot(d)
            if abs(w) > .12 and tree.ray_cast(c + d * .0025, d)[0] is None: r[w < 0] += 1
        out.append(r)
    return out
def shell(o, least):
    """Only what can be seen from outside stays, and it looks outwards: no seats, no insides of gaps (they are in the picture)"""
    bm = bmesh.new(); bm.from_mesh(o.data); see = openness(bm); spot = lambda f: tuple((f.calc_center_median() * 500).to_tuple(0)); good = {spot(f) for f, r in zip(bm.faces, see) if r[0] >= least}; gone, turned = [], []
    for f, (a, b) in zip(bm.faces, see):
        if a < least: (turned if b >= least and spot(f) not in good else gone).append(f)
    print("SHELL", o.name, len(bm.faces), "hidden", len(gone), "turned", len(turned)); bmesh.ops.reverse_faces(bm, faces=turned); bmesh.ops.delete(bm, geom=gone, context="FACES"); bm.to_mesh(o.data); bm.free()
def skin(o, g=.008, r=.011):
    """One closed skin over all the panels, lamps and strips (8 mm grid): hundreds of loose pieces would come out as dashed lines and crumbs in the picture"""
    from scipy import ndimage as nd; from skimage.measure import marching_cubes
    me = o.data; me.calc_loop_triangles(); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", V); V = V.reshape(-1, 3); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", T); T = V[T.reshape(-1, 3)]
    lo = V.min(0) - 8 * g; shape = np.ceil((V.max(0) + 8 * g - lo) / g).astype(int); full = np.zeros(shape, bool); side = np.linalg.norm(T - np.roll(T, 1, 1), axis=2).max(1); steps = np.ceil(side / (g * .7)).astype(int).clip(1)
    for n in np.unique(steps):
        t = T[steps == n]; a, b = np.array([(x, y) for x in range(n + 1) for y in range(n + 1 - x)]).T / n
        for part in np.array_split(t, max(1, len(t) * len(a) // 3000000)): q_ = part[:, None, 0] * (1 - a - b)[None, :, None] + part[:, None, 1] * a[None, :, None] + part[:, None, 2] * b[None, :, None]; full[tuple(((q_.reshape(-1, 3) - lo) / g).round().astype(int).T)] = True
    far = nd.distance_transform_edt(~full).astype(np.float32) * g; out = nd.label(far > r)[0]; far[(out != out[0, 0, 0]) & (far > r)] = 0
    far = nd.gaussian_filter(far.clip(0, r * 2), .8); v, f, *_ = marching_cubes(far, r, spacing=(g,) * 3);
    new = bpy.data.meshes.new("skin"); new.from_pydata((v + lo).tolist(), [], f.tolist()); new.update()
    if sum(p.normal.z * p.area for p in new.polygons if p.center.z > 1.2) < 0: new.flip_normals()
    o.data = new; print("SKIN", len(f))
def thin(o, count):
    n = sum(len(f.vertices) - 2 for f in o.data.polygons)
    if n > count: only(o); d = o.modifiers.new("d", "DECIMATE"); d.ratio = count / n; bpy.ops.object.modifier_apply(modifier="d")
def looks(low, high, r=.07):
    """The reflections follow the direction of the heavy car's panels, not that of the few triangles: those would show dents"""
    from scipy.spatial import cKDTree
    M = high.data; n = len(M.polygons); c, d, a = np.empty(n * 3), np.empty(n * 3), np.empty(n); M.polygons.foreach_get("center", c); M.polygons.foreach_get("normal", d); M.polygons.foreach_get("area", a); c, d = c.reshape(-1, 3), d.reshape(-1, 3); ok = a > 1e-9; c, d, a = c[ok], d[ok], a[ok]; tree = cKDTree(c)
    L = low.data; around = [[] for _ in L.vertices]; way, size = [np.array(f.normal) for f in L.polygons], [f.area for f in L.polygons]; of = np.zeros(len(L.loops), int); at, me = [], []
    for f in L.polygons: [around[L.loops[l].vertex_index].append((f.index, l)) for l in f.loop_indices]
    for v, fs in enumerate(around):  # a corner between a door and a step belongs to both, with one direction for each
        groups = []
        for f, l in sorted(fs, key=lambda q: -size[q[0]]):
            g = next((g for g in groups if g[0] @ way[f] > .8 * np.linalg.norm(g[0])), None)
            if g is None and groups and not A.edgy and size[f] < .06 * size[max(fs, key=lambda q: size[q[0]])[0]]: of[l] = groups[0][1]; continue  # a splinter between large faces
            if g is None: g = [np.zeros(3), len(at) + len(groups)]; groups.append(g)
            g[0] = g[0] + way[f] * (size[f] + 1e-9); of[l] = g[1]
        for g in groups: at.append(L.vertices[v].co[:]); me.append(g[0] / (np.linalg.norm(g[0]) + 1e-12))
    out = []
    for p_, m_, near in zip(np.array(at), me, tree.query_ball_point(np.array(at), r)):
        w = d[near] @ m_; soft = a[near] * np.exp(-((c[near] - p_) ** 2).sum(1) / (r * .5) ** 2)
        if not A.edgy and (soft * (np.abs(w) > .8)).sum() < .12 * soft.sum(): q_ = (d[near] * (np.sign(w) * soft * (np.abs(w) > .15))[:, None]).sum(0); m_ = q_ / (np.linalg.norm(q_) + 1e-9); w = d[near] @ m_  # the real car has nothing that looks this way here: a splinter
        g = a[near] * (np.abs(w) > .8) * np.exp(-((c[near] - p_) ** 2).sum(1) / (r * .5) ** 2); s = (d[near] * (np.sign(w) * g)[:, None]).sum(0); out.append(s / np.linalg.norm(s) if g.sum() > 1e-7 else m_)
    out = np.array(out); e = np.unique(np.sort(np.array([(of[x], of[y]) for f in L.polygons for x, y in zip(f.loop_indices, [*f.loop_indices][1:] + [f.loop_indices[0]])]), 1), axis=0)
    for _ in range(8):  # one panel, one even bend
        w = ((out[e[:, 0]] * out[e[:, 1]]).sum(1) - .6).clip(0)[:, None]; s = out * .3; np.add.at(s, e[:, 0], out[e[:, 1]] * w); np.add.at(s, e[:, 1], out[e[:, 0]] * w); out = s / np.linalg.norm(s, axis=1, keepdims=True)
    L.normals_split_custom_set(out[of].tolist())
def light_mesh(high, count, name, tail):
    """Fewer triangles and one flat picture; what the player sees most (the tail) gets more of it"""
    o = high.copy(); o.data = high.data.copy(); o.name = name; S.collection.objects.link(o); only(o); o.data.materials.clear(); [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0015)
    if tail: bm.free(); skin(o); thin(o, 60000); bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.6 and f.calc_center_median().z < .45], context="FACES")
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); n = len(o.data.polygons)
    if tail:
        from mathutils.bvhtree import BVHTree
        shell(o, 3); thin(o, count); tree = BVHTree.FromObject(high, bpy.context.evaluated_depsgraph_get()); back = []
        for v in o.data.vertices:  # the skin lies 11 mm outside: back onto the car, so that edges stay edges; not down into a gap
            a = v.co - v.normal * .0105; b = tree.find_nearest(v.co, .03)[0]; back.append(b if b is not None and (a - b).length < .008 else a)
        for v, c in zip(o.data.vertices, back): v.co = c
    else: thin(o, count)
    if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth(); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.002); bpy.ops.object.mode_set(mode="OBJECT")
    if tail:
        u = o.data.uv_layers.active.data
        for f in o.data.polygons: f.select = f.normal.x < -.5
        from bpy_extras.mesh_utils import mesh_linked_uv_islands
        bm = bmesh.new(); bm.from_mesh(o.data); view = [max(q) for q in openness(bm)]; bm.free()
        for isle in mesh_linked_uv_islands(o.data):
            fs = [o.data.polygons[i] for i in isle]; area = sum(f.area for f in fs) + 1e-9; nx, ny, nz = (sum(f.normal[c] * f.area for f in fs) / area for c in (0, 1, 2)); s = .35 if sum(view[f.index] * f.area for f in fs) / area < 4 else 1.7 if nx < -.45 else 2 if A.edgy and abs(ny) > .6 and area > .2 else .5 if nz < -.5 else 1
            for f in fs:
                for l in f.loop_indices: u[l].uv = u[l].uv * s
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(margin=.004, rotate=True); bpy.ops.object.mode_set(mode="OBJECT")
    return o
def bake(high, low, size, kinds_):
    """Pictures of the heavy car, taken onto the light one"""
    T = bpy.data.materials.new("bake"); t = shader(T)[0]; low.data.materials.append(T); n = t.nodes.new("ShaderNodeTexImage"); t.nodes.active = n; r = S.render.bake; r.use_selected_to_active = True; r.cage_extrusion = .025; r.max_ray_distance = .07; r.margin = 8; pics = {}; mats = [m for m in high.data.materials if m]; low.hide_render = True
    for kind in kinds_:
        im = bpy.data.images.new(kind, size, size, float_buffer=True); im.colorspace_settings.name = "Linear Rec.709" if kind == "lit" else "Non-Color"; n.image = im
        for m in mats:
            t, b, out = shader(m); e = t.nodes.get("fact") or t.nodes.new("ShaderNodeEmission"); e.name = "fact"; [t.links.remove(l) for l in list(e.inputs[0].links)]
            if kind == "lit": t.links.new(b.outputs[0], out.inputs[0]); continue
            if kind == "mask": e.inputs[0].default_value = ((1,) * 3 if m in paints else (0,) * 3) + (1,)
            elif kind == "rough": s = b.inputs["Roughness"]; e.inputs[0].default_value = (s.default_value,) * 3 + (1,); t.links.new(s.links[0].from_socket, e.inputs[0]) if s.links else None
            else: x = t.nodes.get("face") or t.nodes.new("ShaderNodeVectorMath"); x.name = "face"; x.operation = "MULTIPLY_ADD"; x.inputs[1].default_value = x.inputs[2].default_value = (.5,) * 3; t.links.new(t.nodes.new("ShaderNodeNewGeometry").outputs["Normal"], x.inputs[0]); t.links.new(x.outputs[0], e.inputs[0])
            t.links.new(e.outputs[0], out.inputs[0])
        S.cycles.samples = (24 if size > 1000 else 48) if kind == "lit" else 3; low.hide_render = False; only(low, high); bpy.context.view_layer.objects.active = low
        if kind == "lit": r.use_pass_direct = r.use_pass_indirect = r.use_pass_color = True
        bpy.ops.object.bake(type="DIFFUSE" if kind == "lit" else "EMIT"); a = np.zeros(size * size * 4, np.float32); im.pixels.foreach_get(a); pics[kind] = a.reshape(size, size, 4)[::-1, :, :3]
    return pics
enc = lambda x: np.where(x < .0031308, x * 12.92, 1.055 * np.clip(x, 1e-6, None) ** (1 / 2.4) - .055).clip(0, 1); pic = lambda a: Image.fromarray((a * 255).round().clip(0, 255).astype(np.uint8))

# ---- the body
[shell(p, 1) for p in rest if len(p.data.polygons) < 400]  # a plate with a second skin inside comes out black
left = own["front_left"]; [o.hide_set(False) for o in rolling]; high = joined(rest, "high"); low = light_mesh(high, A.triangles, "body", True); z = bake(high, low, 2048, ("lit", "mask", "normal", "rough")); small = lambda a: a.reshape(1024, 2, 1024, 2, 3).mean((1, 3)); lit, mask, N, R = (small(z[k]) for k in ("lit", "mask", "normal", "rough"))
m = mask[..., :1]; white = np.percentile(lit[m[..., 0] > .95].mean(-1), 92) if (m > .95).any() else 1; lit = (lit / white).clip(0, 1.05); N = N * 2 - 1; N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6; n_ = N[..., 2]
sky = np.stack([np.interp(n_, (-1, 0, .08, .16, .4, 1), c) for c in ((0, .015, .20, .16, .08, .06), (0, .014, .20, .175, .11, .09), (0, .013, .19, .19, .155, .145))], -1); d = np.array((-.5, .2, .84)); sky += .25 * (N @ (d / np.linalg.norm(d))).clip(0, 1)[..., None] ** 60; gloss = sky * np.interp(R[..., :1], (.05, .3, .6), (1, .8, 0)) * (.4 + .6 * m)
pic(enc(lit)).save(OUT + "/body.jpg", quality=95); pic(m[..., 0]).save(OUT + "/mask.png", optimize=True); Image.fromarray(np.where((R[..., 0] < .42) & (np.abs(lit).sum(-1) > 0), 255, 0).astype(np.uint8)).save(OUT + "/shiny.png", optimize=True); pic(enc(gloss)).resize((512, 512), Image.Resampling.LANCZOS).save(OUT + "/gloss.jpg", quality=92)
# ---- the photo of the start screen: the heavy car itself from the front corner, cut out, with its paint marked, and where its wheels stand (for the shadow)
only(high); mats = [m for o in [high, *rolling] for m in o.data.materials if m]; low.hide_render = True; cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); S.collection.objects.link(cam); S.camera = cam; cam.data.lens = 88; w.node_tree.nodes["Background"].inputs[1].default_value = .55; sun.data.energy = 1.2
for m in mats: t, b, o = shader(m); t.links.new(b.outputs[0], o.inputs[0]); fix(b, t, "Coat Weight", 1 if kinds[m] == "paint" else 0); fix(b, t, "Coat Roughness", .03)
for n in ("Key", "Side"): l = bpy.data.objects.new(n, bpy.data.lights.new(n, "AREA")); l.data.shape = "RECTANGLE"; l.data.size, l.data.size_y = (6, 1.2); l.data.energy = 260; l.location = (2, 4.5, 4.2) if n == "Side" else (6.5, -2.5, 3.2); l.rotation_euler = (Vector((0, 0, .7)) - l.location).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(l)
a = math.radians(-33); cam.location = Vector((math.cos(a) * 14, math.sin(a) * 14, 1.9)); cam.rotation_euler = (Vector((0, 0, .72)) - cam.location).to_track_quat("-Z", "Y").to_euler(); S.render.film_transparent = True; S.render.resolution_x, S.render.resolution_y = 1400, 900; S.render.resolution_percentage = 100; S.view_settings.view_transform = "Standard"; S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGBA"; road.visible_camera = False; S.cycles.samples = 48
def shoot(f): S.render.filepath = f; bpy.ops.render.render(write_still=True); return Image.open(f).convert("RGBA")
photo = shoot(OUT + "/menu.png"); L = S.render; from bpy_extras.object_utils import world_to_camera_view as see
for m in mats: t, b, o = shader(m); e = t.nodes.get("fact") or t.nodes.new("ShaderNodeEmission"); e.name = "fact"; [t.links.remove(l) for l in list(e.inputs[0].links)]; e.inputs[0].default_value = ((1,) * 3 if m in paints else (0,) * 3) + (1,); t.links.new(e.outputs[0], o.inputs[0])
S.cycles.samples = 16; marked = shoot(OUT + "/menu_mask.png"); cut = photo.getchannel("A").point(lambda v: 255 * (v > 8)).getbbox(); W_, H_ = cut[2] - cut[0], cut[3] - cut[1]; bpy.context.view_layer.update()
ground = [[round(((v.x * 1400) - cut[0]) / W_, 3), round(((1 - v.y) * 900 - cut[1]) / H_, 3)] for v in (see(S, cam, Vector((h[0] + math.copysign(.35, h[0]), h[1] + math.copysign(.12, h[1]), 0))) for h in (hubs[k] for k in ("back_right", "front_right", "front_left", "back_left")))]
photo.crop(cut).resize((700, round(700 * H_ / W_)), Image.Resampling.LANCZOS).save(OUT + "/menu.png", optimize=True); black = Image.new("RGBA", marked.size, "black"); black.alpha_composite(marked); black.convert("L").crop(cut).resize((700, round(700 * H_ / W_)), Image.Resampling.LANCZOS).save(OUT + "/menu_mask.png", optimize=True)
# ---- one wheel, its face to the left (+y)
only(high); high.hide_render = True; h = hubs["front_left"]; hw = joined(left, "high wheel"); hw.data.transform(Matrix.Translation(-Vector(h))); road.hide_render = True; lw = light_mesh(hw, 900, "wheel", False); zw = bake(hw, lw, 512, ("lit",))["lit"]; pic(enc((zw / max(np.percentile(zw, 99), .45 * white) * .8).clip(0, 1) ** 1.25)).resize((256, 256), Image.Resampling.LANCZOS).save(OUT + "/wheel.jpg", quality=93)
looks(low, high); only(low, lw); bpy.ops.export_scene.gltf(filepath=OUT + "/car.glb", export_format="GLB", use_selection=True, export_yup=True, export_materials="PLACEHOLDER", export_image_format="NONE")
tri = {"body": len(low.data.polygons), "wheel": len(lw.data.polygons)}; json.dump(dict(hubs={n: [round(float(c[0]), 3), round(float(c[1]), 3), round(float(radius), 3)] for n, c in hubs.items()}, radius=round(float(radius), 3), tyre_width=round(float(wide), 3), size=[round(float(v), 2) for v in low.dimensions], triangles=tri, ground=ground, up="z here; in car.glb y is up, so a hub [x, y, z] is [x, z, -y]"), open(OUT + "/car.json", "w"), indent=1); print("CAR", A.name, tri, "paint covers", round(float((mask > .5).mean()), 2), "of the picture")
