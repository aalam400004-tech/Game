"""python export_city.py outdir: the light city. city.glb (pieces by name, real metres, each standing on its own origin, front -Y) and two pictures with the same layout: city_day.png, city_night.png"""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import subprocess, json
out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
# tile: x0, y0, x1, y1 in the 1024 picture (from the top left)
T = dict(kingdom=(0, 0, 256, 640), pif=(256, 0, 416, 640), ka=(416, 0, 576, 480), kb=(576, 0, 736, 480), kc=(736, 0, 896, 480), fa=(896, 0, 1024, 480), pod=(416, 480, 1024, 560), **{f"h{i}": (i * 170, 640, i * 170 + 168, 896) for i in range(6)}, trunk=(0, 904, 60, 964), leaf=(64, 904, 124, 964), roof=(128, 904, 188, 964), sand=(192, 904, 252, 964), bridge=(256, 904, 316, 964), gold=(320, 904, 380, 964), beam=(384, 904, 444, 964), pole=(448, 904, 508, 964), bulb=(512, 904, 572, 964))
DRAW = r'''
import sys, json, random
from PIL import Image, ImageDraw, ImageFilter
T = json.loads(sys.argv[1]); out = sys.argv[2]
LOOK = dict(kingdom=("#DCE9F0", "#5E93B8", 24, 75, .32, "#CFE8FF"), pif=("#C9DDEA", "#3F7099", 9, 80, .42, "#9FD4FF"), ka=("#E3E6E4", "#5B7F93", 9, 48, .2, "#FFE2B0"), kb=("#D2BE9E", "#6F8792", 8, 46, .2, "#FFD48A"), kc=("#AFC4CE", "#33566E", 10, 56, .2, "#CFE8FF"), fa=("#D6DCE0", "#71828D", 8, 44, .3, "#FFD48A"), pod=("#D9C7A8", "#8C9AA2", 40, 4, .7, "#FFD48A"))
for i, (w, g) in enumerate((("#E9D6B4", "#6C7B85"), ("#DCC19A", "#5D6C76"), ("#F2E7D3", "#7A8C96"), ("#CDB290", "#54626B"), ("#E3DAD0", "#5A7C92"), ("#D8B58A", "#4F5F69"))): LOOK[f"h{i}"] = (w, g, 6, (5, 7, 9, 6, 11, 8)[i], .28, "#FFD48A")
FLAT = dict(trunk="#8A6238", leaf="#4F7A34", roof="#9AA4AA", sand="#CDB48C", bridge="#F2F7FA", gold="#F2A93B", beam="#C8CED2", pole="#8E949A", bulb="#FFF1D0")
c = lambda h, k=1, b=0: tuple(min(255, int(int(h[i:i + 2], 16) * k + b * (1, 1.15, 1.7)[(i - 1) // 2])) for i in (1, 3, 5))
for night in (0, 1):
    S = 2; im = Image.new("RGB", (1024 * S, 1024 * S), c("#9AA4AA", .22 if night else 1, 14 if night else 0)); d = ImageDraw.Draw(im); R = random.Random(5)
    for n, (x0, y0, x1, y1) in T.items():
        x0, y0, x1, y1 = (v * S for v in (x0, y0, x1, y1))
        if n in FLAT: lit = n in ("bulb", "gold", "bridge"); d.rectangle((x0, y0, x1, y1), fill=c(FLAT[n], 1 if lit or not night else .26, 0 if lit or not night else 12)); continue
        wall, glass, nx, ny, on, glow = LOOK[n]; d.rectangle((x0, y0, x1, y1), fill=c(wall, .2, 16) if night else c(wall)); W, H = (x1 - x0) / nx, (y1 - y0) / ny
        for j in range(ny):
            for i in range(nx):
                v = R.random(); a = (x0 + W * (i + .14), y0 + H * (j + .2), x0 + W * (i + .88), y0 + H * (j + .86)); d.rectangle(a, fill=(c(glow, .75 + .25 * R.random()) if v < on * .7 else c(glass, .22, 12)) if night else c(glass, .8 + .35 * v))
    im.resize((1024, 1024), Image.LANCZOS).quantize(128, dither=Image.Dither.NONE).save(f"{out}/city_{'night' if night else 'day'}.png", optimize=True)
'''
subprocess.run(["python3", "-c", DRAW, json.dumps(T), out], check=True, env={k: v for k, v in os.environ.items() if not k.startswith("PYTHON")})
import bpy
from kit import *
import cars, city
from city import *
reset(512, 1); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
MAT = bpy.data.materials.new("city"); MAT.use_nodes = True; TEX = MAT.node_tree.nodes.new("ShaderNodeTexImage"); TEX.image = bpy.data.images.load(out + "/city_day.png"); MAT.node_tree.links.new(TEX.outputs[0], MAT.node_tree.nodes["Principled BSDF"].inputs["Base Color"]); MAT.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .8
def at(tile, u, v): x0, y0, x1, y1 = T[tile]; u, v = min(1, max(0, u)), min(1, max(0, v)); return ((x0 + 2 + u * (x1 - x0 - 4)) / 1024, 1 - (y1 - 2 - v * (y1 - y0 - 4)) / 1024)
def dress(o, tile, H, roof="roof", wide=None):
    """Puts a whole wall picture on every wall"""
    me = o.data; U = me.uv_layers[0].data if me.uv_layers else me.uv_layers.new(name="u").data
    for p in me.polygons:
        q = [U[l].uv.copy() for l in p.loop_indices]; z = [(o.matrix_world @ me.vertices[me.loops[l].vertex_index].co).z for l in p.loop_indices]
        if abs(p.normal.z) > .75 and tile != "flat": [setattr(U[l], "uv", at(roof, .5, .5)) for l in p.loop_indices]; continue
        a, b = min(t.x for t in q), max(t.x for t in q)
        for l, t, h in zip(p.loop_indices, q, z): U[l].uv = at(tile, (t.x - 55) / 90 if wide else (t.x - a) / (b - a + 1e-6), h / H)
def plain(o, tile):
    me = o.data; U = (me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="u")).data
    for l in U: l.uv = at(tile, .5, .5)
def prism(a, b, r, tile, n=4):
    a, b = V(a), V(b); d = (b - a).normalized(); x = d.orthogonal().normalized(); y = d.cross(x); v = [p + (x * math.cos(2 * math.pi * i / n) + y * math.sin(2 * math.pi * i / n)) * r for p in (a, b) for i in range(n)]; m = bpy.data.meshes.new("p"); m.from_pydata(v, [], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); o = link(bpy.data.objects.new("p", m)); plain(o, tile); return o
def finish(objs, name):
    for o in objs: m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m; o.data.materials.clear(); o.data.materials.append(MAT); [setattr(u, "name", "u") for u in o.data.uv_layers[:1]]
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
    for o in objs:
        for m in list(o.modifiers): o.modifiers.remove(m)
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); old = bpy.data.objects.get(name)
    if old and old != o: old.name = 'x'
    o.name = name; o.data.name = name; return o
def fresh(f): had = set(bpy.data.objects); f(); bpy.context.view_layer.update(); return [o for o in bpy.data.objects if o not in had and o.type == "MESH"]
done = []
K = fresh(lambda: kingdom(0, 0, 0, 12, 3)); bridge = [o for o in K if o.location.z > 200]; [bpy.data.objects.remove(o) for o in bridge]; K = [o for o in K if o not in bridge]
for o in K: dress(o, "pod" if o.name.startswith("b") else "kingdom", 20 if o.name.startswith("b") else 303, "sand" if o.name.startswith("b") else "bridge", None if o.name.startswith("b") else 1)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 301.5)); b = bpy.context.object; b.scale = (67, 13, 5); bpy.context.view_layer.update(); plain(b, "bridge"); done.append(finish(K + [b], "kingdom"))
A = fresh(lambda: kafd(0, 0)); tiles = ["pif", "kc", "ka", "kb", "ka", "kb", "ka", "kb", "kc", "ka", "ka", "kb", "kc"]
A = sorted([o for o in A], key=lambda o: 0 if o.name.startswith("pif") else 1 + int((o.name.split(".") + ["0"])[1])); near_ = []
for o, t in zip(A, tiles):
    if o.location.y > 400: bpy.data.objects.remove(o); continue # the far end of the district is never seen
    dress(o, t, max((o.matrix_world @ v.co).z for v in o.data.vertices)); near_.append(o)
done.append(finish(near_, "kafd"))
F = fresh(lambda: faisaliah(0, 0)); body = [o for o in F if o.data.uv_layers and o.data.uv_layers[0].name == "UVMap" and len(o.data.polygons) < 12]; [bpy.data.objects.remove(o) for o in F if o not in body]; [dress(o, "fa", 262) for o in body]
[bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == "CURVE"]; beams = [prism((a * 24, b * 24, 0), (a * .4, b * .4, 262), 1.6, "beam") for a in (1, -1) for b in (1, -1)]; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=10.5, location=(0, 0, 190)); g = bpy.context.object; bpy.context.view_layer.update(); plain(g, "gold"); done.append(finish(body + beams + [g], "faisaliah"))
# a palm of 8 folded leaves
v, f = [], []
for k in range(9):
    a = k * 2 * math.pi / 9 + (k % 2) * .2; up = .75 if k % 2 else .25; n = 3; base = len(v)
    for i in range(n + 1): t = i / n; r = 3.1 * t; z = 6.6 + up * r - 2.1 * t * t; w = (.10, .50, .42, .03)[i]; v += [(math.cos(a) * r - math.sin(a) * w * s, math.sin(a) * r + math.cos(a) * w * s, z - abs(s) * .16) for s in (-1, 0, 1)]
    f += [(base + i * 3 + s, base + i * 3 + s + 1, base + i * 3 + s + 4, base + i * 3 + s + 3) for i in range(n) for s in (0, 1)]
m = bpy.data.meshes.new("leaf"); m.from_pydata(v, [], f); L = link(bpy.data.objects.new("leaf", m)); plain(L, "leaf"); done.append(finish([L, prism((0, 0, 0), (.1, 0, 6.7), .22, "trunk", 5)], "palm"))
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -2, 9.9)); q = bpy.context.object; q.scale = (.35, .9, .12); bpy.context.view_layer.update(); plain(q, "bulb"); done.append(finish([prism((0, 0, 0), (0, 0, 9.6), .11, "pole", 4), prism((0, 0, 9.55), (0, -2.2, 10.0), .07, "pole", 3), q], "lamp"))
for i, (w, d, h) in enumerate(((24, 20, 14), (20, 22, 21), (26, 20, 28), (22, 24, 17), (24, 22, 36), (28, 20, 24))): o = block(0, 0, w, d, h, MAT); bpy.context.view_layer.update(); dress(o, f"h{i}", h, "sand"); t = block(w * .1, 0, w * .4, d * .4, h + 3, MAT); bpy.context.view_layer.update(); dress(t, "pod", 60, "sand"); done.append(finish([o, t], f"house{i + 1}"))
[bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o not in done]
import bmesh
facts = {}
for o in done:
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.triangulate(b, faces=b.faces); bmesh.ops.recalc_face_normals(b, faces=b.faces) if o.name != "palm" else None; b.to_mesh(o.data); b.free(); facts[o.name] = dict(triangles=len(o.data.polygons), size=[round(a, 1) for a in o.dimensions])
MAT.use_backface_culling = False; bpy.ops.object.select_all(action="SELECT"); bpy.ops.export_scene.gltf(filepath=out + "/city.glb", export_format="GLB", use_selection=True, export_yup=True, export_image_format="NONE"); json.dump(dict(parts=facts, tiles={k: [a + 2, b + 2, c - a - 4, d - b - 4] for k, (a, b, c, d) in T.items()}, note="tiles are x, y, width, height in pixels of the 1024 picture, from its top left. h0 to h5: whole walls, 6 windows wide (h0 24 m x 14 m and so on, see house1 to house6); pod: a low wide wall; roof, sand, trunk, leaf: one plain colour. Parts are real metres on their own origin, y up, front +Z"), open(out + "/city.json", "w"), indent=1); print("CITY", facts, sum(a["triangles"] for a in facts.values()))
if os.environ.get("LOOK"):
    s = bpy.context.scene; s.cycles.samples = 10; s.render.resolution_x, s.render.resolution_y = 1100, 600; s.render.film_transparent = False; city.HAZE["night"] = False; world("#2F7FD0", "#A9D3EE", "#E6EFEF", .9, (50, 215), 3, "#FFF3DC"); slab(0, 0, 6000, 6000, -.05, material("sand", "#E2C594", .95)); c = bpy.data.cameras.new("c"); c.clip_end = 9000; co = link(bpy.data.objects.new("c", c)); s.camera = co
    for k, lens, eye, to, where in (("far", 30, (0, -700, 20), (0, 0, 150), dict(kingdom=(-330, 0), kafd=(0, 0), faisaliah=(330, 0))), ("near", 30, (0, -62, 5), (0, 0, 11), dict(palm=(-4, -35), lamp=(4, -35), house1=(-75, 0), house2=(-45, 0), house3=(-15, 0), house4=(15, 0), house5=(45, 0), house6=(77, 0)))):
        for o in done: o.location = (*where.get(o.name, (0, 5000)), 0)
        c.lens = lens if k == "far" else 20; co.location = eye; co.rotation_euler = (V(to) - V(eye)).to_track_quat("-Z", "Y").to_euler(); render(f"{os.environ['LOOK']}/city_{k}.png")
