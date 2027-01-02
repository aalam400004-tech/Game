"""python game_cars.py outdir [names] : the cars as the phone gets them, light and reflections painted in.
car.glb: body (about 8000 triangles) and wheel. Front +X in metres, up +Y in the file, origin on the ground between the wheels.
raw.npz -> shine.py makes the pictures. body.png 1024: everything lit, the paint left white. mask.png 1024: how much of that pixel is paint. gloss.png 512: reflections, to be added on top. wheel.png 256. car.json: hubs, radius.
What you see = body x (paint colour where the mask is white) + gloss"""
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np
from mathutils import Vector as V, Matrix
from kit import *
import cars
out = os.path.abspath(sys.argv[1]); names = sys.argv[2].split(",") if len(sys.argv) > 2 else list(cars.COLOR); BIG = 1024
def joined(objs, name):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.parent = None; return o
def unwrap(lo):
    """Islands that face the player (the tail) get more of the picture"""
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=.002); bpy.ops.object.mode_set(mode="OBJECT"); bm = bmesh.new(); bm.from_mesh(lo.data); u = bm.loops.layers.uv.active; seen = set()
    for f in bm.faces:
        if f.index in seen: continue
        isle, stack = [], [f]; seen.add(f.index)
        while stack:
            a = stack.pop(); isle.append(a)
            for l in a.loops:
                for m in l.link_loops if False else [x for x in l.edge.link_loops if x.face.index not in seen]:
                    p = {(round(q[u].uv.x, 5), round(q[u].uv.y, 5)) for q in (l, l.link_loop_next)}; r = {(round(q[u].uv.x, 5), round(q[u].uv.y, 5)) for q in (m, m.link_loop_next)}
                    if p == r: seen.add(m.face.index); stack.append(m.face)
        A = sum(a.calc_area() for a in isle) + 1e-9; nx = sum(a.normal.x * a.calc_area() for a in isle) / A; nz = sum(a.normal.z * a.calc_area() for a in isle) / A; k = 1.9 if nx < -.45 else .45 if nz < -.5 else .75 if nx > .5 else 1
        for a in isle:
            for l in a.loops: l[u].uv *= k
    bm.to_mesh(lo.data); bm.free(); active(lo); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(margin=.004, rotate=True); bpy.ops.object.mode_set(mode="OBJECT")
def sky(s):
    """A bright open day, a little more light from behind the player"""
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; t = w.node_tree; c = t.nodes.new("ShaderNodeTexCoord"); z = t.nodes.new("ShaderNodeSeparateXYZ"); r = t.nodes.new("ShaderNodeValToRGB"); t.links.new(c.outputs["Generated"], z.inputs[0]); m = t.nodes.new("ShaderNodeMapRange"); m.inputs[1].default_value = -1; t.links.new(z.outputs[2], m.inputs[0]); t.links.new(m.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position = .48; e[0].color = (.16, .14, .12, 1); e[1].position = 1; e[1].color = (.55, .72, 1, 1); q = e.new(.52); q.color = (1, .95, .88, 1); t.links.new(r.outputs[0], t.nodes["Background"].inputs[0]); t.nodes["Background"].inputs[1].default_value = .62
    for a, e_ in ((180, 1.5), (90, .5), (-90, .5)): l = bpy.data.lights.new("sun", "SUN"); l.energy = e_; l.angle = .35; o = link(bpy.data.objects.new("sun", l)); o.rotation_euler = V((-math.cos(math.radians(a)) * .75, -math.sin(math.radians(a)) * .75, -1)).to_track_quat("-Z", "Y").to_euler()
def passes(m, kind):
    """Facts about the surface as colours: where it faces, where it is, how much it shines"""
    t = m.node_tree; N, L = t.nodes, t.links.new; e = N.get("ps_" + kind)
    if e: return e
    e = N.new("ShaderNodeEmission"); e.name = "ps_" + kind; g = N.new("ShaderNodeNewGeometry")
    if kind == "ro": b = N.get("Principled BSDF"); R = b.inputs["Roughness"]; L(R.links[0].from_socket, e.inputs[0]) if R.links else setattr(e.inputs[0], "default_value", (R.default_value,) * 3 + (1,))
    elif kind[:2] == "ph": e.inputs[0].default_value = (0, 0, 0, 1)
    else: v = N.new("ShaderNodeVectorMath"); v.operation = "MULTIPLY_ADD"; v.inputs[1].default_value = (.5,) * 3 if kind == "nrm" else (.1,) * 3; v.inputs[2].default_value = (.5,) * 3; L(g.outputs["Normal" if kind == "nrm" else "Position"], v.inputs[0]); L(v.outputs[0], e.inputs[0])
    return e
def emit(m, kind):
    t = m.node_tree; b = t.nodes.get("Principled BSDF"); o = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL")
    if not b: return
    if kind == "lit": b.inputs["Coat Weight"].default_value = 0; [t.links.remove(l) for l in list(b.inputs["Coat Weight"].links)]; b.inputs["Metallic"].default_value = 0; [t.links.remove(l) for l in list(b.inputs["Metallic"].links)]; t.links.new(b.outputs[0], o.inputs[0])
    elif kind in ("nrm", "pos", "ro", "ph", "phw"): t.links.new(passes(m, kind).outputs[0], o.inputs[0])
    else: # the mask: how much the colour changes when the paint turns from white to black
        e = t.nodes.get("mk") or t.nodes.new("ShaderNodeEmission"); e.name = "mk"; s = b.inputs["Base Color"]; paint = next((n for n in t.nodes if n.label == "paint"), None); [t.links.remove(l) for l in list(e.inputs[0].links)]
        if paint: t.links.new(s.links[0].from_socket, e.inputs[0]); paint.outputs[0].default_value = (1, 1, 1, 1) if kind == "m1" else (0, 0, 0, 1)
        else: e.inputs[0].default_value = ((1, 1, 1, 1) if kind == "m1" else (0, 0, 0, 1)) if m.name.startswith("body") else (0, 0, 0, 1)
        t.links.new(e.outputs[0], o.inputs[0])
def save(a, path, size):
    k = a.shape[0] // size; a = a.reshape(size, k, size, k, 4).mean((1, 3)); a[..., 3] = 1; im = bpy.data.images.new("x", size, size, alpha=False); im.pixels.foreach_set(a.astype(np.float32).ravel()); im.filepath_raw = path; im.file_format = "PNG"; im.save()
if __name__ == "__main__":
    for n in names:
        reset(512, 1); d = f"{cars.CACHE}/{n}"; o = f"{out}/{n}"; os.makedirs(o, exist_ok=True); cars.real(n, "#DADAD6"); [bpy.data.objects.remove(l) for l in list(bpy.data.objects) if l.type in ("LIGHT", "CAMERA")]; bpy.context.view_layer.update(); info = np.load(d + "/mesh.npz")["info"]
        all_ = [q for q in bpy.data.objects if q.type == "MESH"]; mid_ = lambda q: sum((q.matrix_world @ p.co for p in q.data.vertices), V()) / len(q.data.vertices); tread = [q for q in all_ if q.data.materials and q.data.materials[0].name.startswith(("tyre", "rimphoto")) and not (n == "shas" and abs(mid_(q).y) < .5)]; rest = [q for q in all_ if q not in tread]
        for q in all_:
            m = q.matrix_world.copy(); q.parent = None; q.matrix_world = m
            for m in q.data.materials:
                if m and m.name.startswith("body"): m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = rgb("#DADAD6")
            if q in rest and q.data.users > 1: q.data = q.data.copy()
        hubs = sorted([[*mid_(q)] for q in tread if q.data.materials[0].name.startswith("tyre")], key=lambda h: (-h[0], -h[1])); wide = max(q.dimensions.y for q in tread if q.data.materials[0].name.startswith("tyre")); r = float(info[5])
        for q in tread: q.hide_render = False
        hi = joined(rest, "high"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); mats = {m for m in hi.data.materials if m}; lo = hi.copy(); lo.data = hi.data.copy(); link(lo); lo.name = "body"; active(lo); [lo.data.uv_layers.remove(u) for u in list(lo.data.uv_layers)]; lo.data.materials.clear()
        bm = bmesh.new(); bm.from_mesh(lo.data); bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.5 and f.calc_center_median().z < (.8 if n in ("shas", "cruiser") else .5)], context="FACES"); bm.to_mesh(lo.data); bm.free(); w = lo.modifiers.new("w", "WELD"); w.merge_threshold = .003; bpy.ops.object.modifier_apply(modifier="w"); k = lo.modifiers.new("d", "DECIMATE"); k.ratio = 8000 / sum(len(p.vertices) - 2 for p in lo.data.polygons); bpy.ops.object.modifier_apply(modifier="d"); lo.data.normals_split_custom_set([(0, 0, 0)] * len(lo.data.loops)) if lo.data.has_custom_normals else None; bpy.ops.object.shade_smooth(); unwrap(lo)
        s = bpy.context.scene; sky(s); bpy.ops.mesh.primitive_plane_add(size=14); road = bpy.context.object; road.data.materials.append(material("road", "#4A4640", .9)); s.render.bake.use_selected_to_active = True; s.render.bake.cage_extrusion = .03; s.render.bake.max_ray_distance = .08; s.render.bake.margin = 10; B = bpy.data.materials.new("bake"); B.use_nodes = True; lo.data.materials.append(B); T = B.node_tree.nodes.new("ShaderNodeTexImage"); B.node_tree.nodes.active = T; pics = {}; lo.hide_render = False
        for kind in ("nrm", "pos", "ro", "ph", "phw", "lit", "m1", "m0"):
            [emit(m, kind) for m in mats]; z = 2048 if kind in ("lit", "m1", "m0", "ph", "phw") else 1024; im = bpy.data.images.new(kind, z, z, float_buffer=True); im.colorspace_settings.name = "Non-Color" if kind != "lit" else "Linear Rec.709"; T.image = im; s.cycles.samples = 24 if kind == "lit" else 2; bpy.ops.object.select_all(action="DESELECT"); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
            if kind == "lit": s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = s.render.bake.use_pass_color = True; bpy.ops.object.bake(type="DIFFUSE")
            else: bpy.ops.object.bake(type="EMIT")
            a = np.zeros(z * z * 4, np.float32); im.pixels.foreach_get(a); pics[kind] = a.reshape(z, z, 4)
        np.savez_compressed(f"{o}/raw.npz", **{k: v[..., :4 if k == "lit" else 3].astype(np.float16) for k, v in pics.items()})
        N_ = 20; shift = (hubs[0][0] + hubs[2][0]) / 2; lo.data.transform(Matrix.Translation(V((-shift, 0, 0))))
        im = bpy.data.images.load(f"{d}/rim0.png"); im.scale(240, 240); a = np.zeros(240 * 240 * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(240, 240, 4); W = np.zeros((256, 256, 4)); W[..., :3] = (.085, .085, .09); W[..., 3] = 1; yy, xx = np.mgrid[0:240, 0:240]; inside = np.hypot(xx - 119.5, yy - 119.5) < 118; W[8:248, 8:248][inside] = (a[inside] * 1.12).clip(0, 1); save(W, f"{o}/wheel.png", 256)
        k = .68 if n not in ("shas", "cruiser") else .56 if n == "shas" else .66; v, f, uv = [], [], []; N_ = 24; prof = [(0, .40), (k * .9, .36), (k, .47), (.94, .5), (1, .36), (1, -.36), (.9, -.5), (.45, -.5)]; dark = (.01, .01)
        at = lambda i, j: (r * prof[j][0] * math.cos(2 * math.pi * i / N_), wide * prof[j][1], r * prof[j][0] * math.sin(2 * math.pi * i / N_)); u_ = lambda i, j: (.5 + prof[j][0] / k * .46 * math.cos(2 * math.pi * i / N_), .5 + prof[j][0] / k * .46 * math.sin(2 * math.pi * i / N_)) if j <= 2 else dark
        for i in range(N_):
            for j in range(len(prof) - 1): q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)] if j else [(i, 0), (i + 1, 1), (i, 1)]; b = len(v); v += [at(*p) for p in q]; f.append(tuple(range(b, b + len(q)))); uv += [u_(*p) if j < 2 else dark for p in q]
        me = bpy.data.meshes.new("wheel"); me.from_pydata(v, [], f); U = me.uv_layers.new(name="u"); [setattr(U.data[i], "uv", c) for i, c in enumerate(uv)]; wh = link(bpy.data.objects.new("wheel", me)); active(wh); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode="OBJECT"); [setattr(p, "use_smooth", True) for p in me.polygons]; lo.hide_render = False
        bpy.ops.object.select_all(action="DESELECT"); lo.select_set(True); wh.select_set(True); bpy.ops.export_scene.gltf(filepath=f"{o}/car.glb", export_format="GLB", use_selection=True, export_yup=True, export_materials="PLACEHOLDER", export_image_format="NONE")
        tri = {q.name: sum(len(p.vertices) - 2 for p in q.data.polygons) for q in (lo, wh)}; json.dump(dict(hubs={a: [round(h[0] - shift, 3), round(h[1], 3), round(r, 3)] for a, h in zip(("front_left", "front_right", "back_left", "back_right"), hubs)}, radius=round(r, 3), tyre_width=round(wide, 3), size=[round(float(z), 2) for z in lo.dimensions], triangles=tri, catalogue_colour=cars.COLOR[n][0], up="z here; in car.glb y is up, so a hub [x, y, z] is [x, z, -y]"), open(f"{o}/car.json", "w"), indent=1); print("CAR", n, tri, flush=True)
