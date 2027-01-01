"""python export_cars.py outdir [names] [triangles]: light cars for Lens Studio. Every car has the same file names, so one can be swapped for another:
car.glb (body and one wheel around its own hub), body.png (512, light and glass painted in, the paint left white), mask.png (white = paint, tint it), car.json (the four hubs, the radius, the catalogue colour).
Metres, front +X; the origin lies on the ground between the wheels. In the GLB up is +Y and left is -Z."""
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from kit import *
import cars
out = os.path.abspath(sys.argv[1]); names = sys.argv[2].split(",") if len(sys.argv) > 2 else list(cars.COLOR); SIZE = 512; FACES = int(sys.argv[3]) if len(sys.argv) > 3 else 0; facts = {}
def joined(objs, name):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.parent = None; return o
def shine(m, kind, d):
    """Turns a material into plain light, so that baking copies the picture. kind: own, white or mask"""
    t = m.node_tree; b = next((n for n in t.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not b: return
    e = t.nodes.get("bake") or t.nodes.new("ShaderNodeEmission"); e.name = "bake"; s = b.inputs["Base Color"]; suit = m.name.startswith("suit_")
    for n in t.nodes:
        if n.type == "TEX_IMAGE" and "photo_" in n.image.filepath or n.type == "TEX_IMAGE" and "paintmask" in n.image.filepath:
            w = n.get("w") or n.image.filepath.split("photo_")[1][0]; n["w"] = w; n.image = bpy.data.images.load(f"{d}/photo_{w}_own.png" if kind == "own" else f"{d}/photo_{w}_0.png" if kind == "white" else f"{d}/paintmask_{w}.png", check_existing=True); n.image.colorspace_settings.name = "Non-Color" if kind == "mask" else "sRGB"
    isbody = m.name.startswith("body"); plain = m.get("plain", None)
    for k in t.nodes:
        if k.type == "MIX" and k.get("base") is not None:
            base = list(k["base"]); painted = k["painted"]; k.inputs[6].default_value = base if kind == "own" or not painted and kind == "white" else rgb("#DADAD6") if kind == "white" else ([1, 1, 1, 1] if painted else [0, 0, 0, 1])
        if k.type == "MIX" and k.get("keep") is not None: k.inputs[k["keep"]].default_value = k["old"] if kind != "mask" else [0, 0, 0, 1]
    for l in list(e.inputs[0].links): t.links.remove(l)
    if kind != "own" and isbody: e.inputs[0].default_value = rgb("#DADAD6") if kind == "white" else (1, 1, 1, 1)
    elif kind == "mask" and not suit: e.inputs[0].default_value = (0, 0, 0, 1)
    elif s.links: t.links.new(s.links[0].from_socket, e.inputs[0])
    else: e.inputs[0].default_value = s.default_value
    t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
def mark(m, body_col):
    """Remembers which inputs are plain colours, before baking changes them"""
    t = m.node_tree; b = next((n for n in t.nodes if n.type == "BSDF_PRINCIPLED"), None)
    for k in t.nodes:
        if k.type != "MIX" or k.data_type != "RGBA" or not m.name.startswith("suit_"): continue
        f = k.inputs[0].links; a = f[0].from_node if f else None
        if a and a.type == "ATTRIBUTE" and a.attribute_name == "ok": k["base"] = list(k.inputs[6].default_value); k["painted"] = bool(np.abs(np.array(k["base"])[:3] - np.array(body_col)[:3]).max() < .02)
        elif not k.inputs[7].links: k["keep"] = 7; k["old"] = list(k.inputs[7].default_value)
for n in names:
    reset(512, 1); d = f"{cars.CACHE}/{n}"; o = f"{out}/{n}"; os.makedirs(o, exist_ok=True); import subprocess
    subprocess.run(["python3", "-c", f"import numpy as np,cv2,sys\nfor w in 'FB':\n m=np.load('{d}/paint_'+w+'.npy');m=cv2.resize(m,None,fx=2,fy=2);cv2.imwrite('{d}/paintmask_'+w+'.png',(m*255).astype(np.uint8))"], check=True, env={k: v for k, v in os.environ.items() if not k.startswith("PYTHON")})
    E = cars.build(n); bpy.context.view_layer.update(); all_ = [q for q in bpy.data.objects if q.type == "MESH"]; tread = [q for q in all_ if q.data.materials and q.data.materials[0].name.startswith(("tyre", "rimphoto")) and not (n == "shas" and abs(sum((q.matrix_world @ p.co).y for p in q.data.vertices) / len(q.data.vertices)) < .5)]; rest = [q for q in all_ if q not in tread]
    for q in all_: m = q.matrix_world.copy(); q.parent = None; q.matrix_world = m
    body_col = rgb(cars.COLOR[n][0]); mats = {m for q in all_ for m in q.data.materials}; [mark(m, body_col) for m in mats]
    hi = joined(rest, "high"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    lo = hi.copy(); lo.data = hi.data.copy(); link(lo); lo.name = "body"; active(lo); [lo.data.uv_layers.remove(u) for u in list(lo.data.uv_layers)]; lo.data.materials.clear()
    import bmesh; bm = bmesh.new(); bm.from_mesh(lo.data); bm.normal_update(); low = .55 if n not in ("shas", "cruiser") else .80 # nobody sees the underside
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.6 and f.calc_center_median().z < low and abs(f.calc_center_median().y) < .80], context="FACES"); bm.to_mesh(lo.data); bm.free()
    w = lo.modifiers.new("w", "WELD"); w.merge_threshold = .004; bpy.ops.object.modifier_apply(modifier="w"); k = lo.modifiers.new("d", "DECIMATE"); k.ratio = min(1, (FACES or dict(shas=4500, cruiser=3500).get(n, 2500)) / sum(len(p.vertices) - 2 for p in lo.data.polygons)); bpy.ops.object.modifier_apply(modifier="d"); lo.data.normals_split_custom_set([(0, 0, 0)] * len(lo.data.loops)) if lo.data.has_custom_normals else None; bpy.ops.object.shade_auto_smooth(angle=math.radians(50)) if False else bpy.ops.object.shade_smooth()
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.004); bpy.ops.object.mode_set(mode="OBJECT"); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = 4; s.render.bake.use_selected_to_active = True; s.render.bake.cage_extrusion = .035; s.render.bake.max_ray_distance = .09; s.render.bake.margin = 14; pics = {}
    B = bpy.data.materials.new("bake"); B.use_nodes = True; lo.data.materials.append(B); T = B.node_tree.nodes.new("ShaderNodeTexImage"); B.node_tree.nodes.active = T
    for kind in ("own", "white", "mask"):
        [shine(m, kind, d) for m in mats]; im = bpy.data.images.new(kind, SIZE * 2, SIZE * 2); im.colorspace_settings.name = "Non-Color" if kind == "mask" else "sRGB"; T.image = im; bpy.ops.object.select_all(action="DESELECT"); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo; bpy.ops.object.bake(type="EMIT"); a = np.zeros(SIZE * SIZE * 16, np.float32); im.pixels.foreach_get(a); pics[kind] = a.reshape(SIZE, 2, SIZE, 2, 4).mean((1, 3))
    def save(a, path): im = bpy.data.images.new("x", SIZE, SIZE, alpha=False); a = a.copy(); a[..., 3] = 1; im.pixels.foreach_set(a.astype(np.float32).ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save()
    save(pics["white"], f"{o}/body.png"); save(pics["mask"], f"{o}/mask.png"); save(pics["own"], f"{d}/baked_own.png")
    def mat_(name, path): m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; i = m.node_tree.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(path); m.node_tree.links.new(i.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .4; return m
    lo.data.materials.clear(); lo.data.materials.append(mat_("body", f"{o}/body.png"))
    # one wheel around its own hub; its picture is the corner-free rim on a dark square, so tyre and rim share it
    info = np.load(d + "/mesh.npz")["info"]; r = float(info[5]); mid_ = lambda q: sum((q.matrix_world @ p.co for p in q.data.vertices), V()) / len(q.data.vertices); hubs = []
    for q in tread:
        if q.data.materials[0].name.startswith("tyre"): c = mid_(q); hubs.append([c.x, c.y, r])
    hubs.sort(key=lambda h: (-h[0], -h[1])); shift = (hubs[0][0] + hubs[2][0]) / 2; lo.data.transform(__import__("mathutils").Matrix.Translation(V((-shift, 0, 0)))); ty = [q for q in tread if q.data.materials[0].name.startswith("tyre")]; wide = max(q.dimensions.y for q in ty); k = .68 if n not in ("shas", "cruiser") else .56 if n == "shas" else .66
    im = bpy.data.images.load(f"{d}/rim0.png"); im.scale(240, 240); a = np.zeros(240 * 240 * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(240, 240, 4); W = np.zeros((256, 256, 4), np.float32); W[..., :3] = (.010, .010, .011); W[..., 3] = 1; yy, xx = np.mgrid[0:240, 0:240]; inside = np.hypot(xx - 119.5, yy - 119.5) < 118; W[8:248, 8:248][inside] = a[inside]; w_im = bpy.data.images.new("w", 256, 256, alpha=False); w_im.pixels.foreach_set(W.ravel()); w_im.filepath_raw = f"{o}/wheel.png"; w_im.file_format = "PNG"; w_im.save()
    v, f, uv = [], [], []; N = 20; prof = [(0, .44), (k * .9, .40), (k, .47), (.93, .5), (1, .36), (1, -.36), (.9, -.5), (.45, -.5)]; dark = (.01, .01)
    def at(i, j): a_ = 2 * math.pi * i / N; return (r * prof[j][0] * math.cos(a_), wide * prof[j][1], r * prof[j][0] * math.sin(a_))
    def u_(i, j): a_ = 2 * math.pi * i / N; e = prof[j][0] / k * .5 * 236 / 256; return (.5 + e * math.cos(a_), .5 + e * math.sin(a_)) if j <= 2 else dark
    for i in range(N):
        for j in range(len(prof) - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)] if j else [(i, 0), (i + 1, 1), (i, 1)]; b = len(v); v += [at(*p) for p in q]; f.append(tuple(range(b, b + len(q)))); uv += [u_(*p) if j < 2 else dark for p in q]
    me = bpy.data.meshes.new("wheel"); me.from_pydata(v, [], f); U = me.uv_layers.new(name="u"); [setattr(U.data[i], "uv", c) for i, c in enumerate(uv)]; wh = link(bpy.data.objects.new("wheel", me)); active(wh); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode="OBJECT"); me.materials.append(mat_("wheel", f"{o}/wheel.png")); [setattr(p, "use_smooth", False) for p in me.polygons]
    # true size between the cars
    K = dict(camry=(1.113, .91, 1.113), elantra=(.925, 1.06, 1.02), accord=(.917, 1.04, 1.0), shas=(.92, 1.166, .987), cruiser=(.926, .906, 1.034))[n]; M4 = __import__("mathutils").Matrix; kr = (K[0] + K[2]) / 2
    lo.data.transform(M4.Diagonal((*K, 1))); wh.data.transform(M4.Scale(kr, 4)); hubs = [[h[0] * K[0], h[1] * K[1], r * kr] for h in hubs]; shift *= K[0]; r *= kr; wide *= kr; bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT"); lo.select_set(True); wh.select_set(True); bpy.ops.export_scene.gltf(filepath=f"{o}/car.glb", export_format="GLB", use_selection=True, export_yup=True, export_materials="EXPORT", export_image_format="NONE")
    tri = {q.name: sum(len(p.vertices) - 2 for p in q.data.polygons) for q in (lo, wh)}; names_ = ("front_left", "front_right", "back_left", "back_right"); facts = dict(hubs={a: [round(h[0] - shift, 3), round(h[1], 3), round(h[2], 3)] for a, h in zip(names_, hubs)}, radius=round(r, 3), tyre_width=round(wide, 3), size=[round(float(z), 2) for z in lo.dimensions], triangles=tri, catalogue_colour=cars.COLOR[n][0], up="z here; in car.glb y is up, so a hub [x, y, z] is [x, z, -y]"); json.dump(facts, open(f"{o}/car.json", "w"), indent=1); print("CAR", n, facts)
    if os.environ.get("LOOK"):
        # a picture of the light car in the catalogue's own colour
        for q in list(bpy.data.objects):
            if q not in (lo, wh): q.hide_render = True
        lo.data.materials[0].node_tree.nodes["Image Texture"].image = bpy.data.images.load(f"{d}/baked_own.png")
        for h in hubs: c = wh.copy(); link(c); c.location = (h[0] - shift, h[1], h[2]); c.rotation_euler[2] = 0 if h[1] > 0 else math.pi
        wh.hide_render = True; sys.argv = ["x", "/tmp"]; import render_cars as rc; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 700, 420, 100; s.cycles.samples = 12; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - High Contrast"; s.view_settings.exposure = .45; [bpy.data.objects.remove(l) for l in list(bpy.data.objects) if l.type == "LIGHT"]; rc.studio(); rc.floor()
        for side, a_ in (("F", 40), ("B", 145), ("R", 205)): rc.look(a_, 14, 15, (0, 0, .7), 82); render(f"{os.environ['LOOK']}/{n}_{side}.png")
