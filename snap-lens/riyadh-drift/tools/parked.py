"""python parked.py texdir carsdir outdir : the five cars again for the kerb and the traffic, one light mesh each (350 triangles with wheels) and one picture for all.
parked.glb: meshes named elantra, camry, accord, shas, cruiser; front +X, origin on the ground in the middle. parked.png 1024: paint, windows and light already in it"""
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(sys.argv[3]); sys.argv = [sys.argv[0], *sys.argv[1:3], "/tmp", ""]; sys.path.insert(0, HERE)
import bpy, bmesh, numpy as np; from mathutils import Vector as V, Matrix; from kit import *; import play
WEAR = dict(camry="white", elantra="silver", accord="grey", shas="beige", cruiser="black"); SIDES = 8; import numpy as np
play.CUR.clear(); play.LIB.clear(); reset(512, 4); im = bpy.data.images.new("parked", 1024, 1024, float_buffer=False); im.colorspace_settings.name = "sRGB"; lows = []
B = bpy.data.materials.new("parked"); B.use_nodes = True; T = B.node_tree.nodes.new("ShaderNodeTexImage"); T.image = im; B.node_tree.nodes.active = T
for i, (n, c) in enumerate(WEAR.items()):
    had = set(bpy.data.objects); f = play.car(n, 0, 0, 0, play.COLS[c]); new = [o for o in bpy.data.objects if o not in had]
    for o in new:
        if o.data.materials and o.data.materials[0].name.startswith("shadow"): bpy.data.objects.remove(o)
    new = [o for o in bpy.data.objects if o not in had]; hi = new[0]; body = next(o for o in new if o.data.materials[0].name.startswith("car"))
    # a ring of 11 points at 12 places along the car, found by touching the big one from the side and from above
    from mathutils.bvhtree import BVHTree
    b_ = body.data; M_ = body.matrix_world; P = [M_ @ v.co for v in b_.vertices]; tree = BVHTree.FromPolygons(P, [tuple(p.vertices) for p in b_.polygons]); x0, x1 = min(p.x for p in P), max(p.x for p in P); zb = .24 if n not in ("shas", "cruiser") else .42; half = lambda x, z: next((h.y for h in [tree.ray_cast(V((x, 3, z)), V((0, -1, 0)))[0]] if h and h.y > .3), None); high = lambda x, y: next((h.z for h in [tree.ray_cast(V((x, y, 4)), V((0, 0, -1)))[0]] if h and h.z > zb + .1), None)
    xs = np.linspace(x0 + .05, x1 - .05, 160); W_ = np.median([half(x, .75) or 0 for x in xs[30:130]]); prof = np.array([[high(x, y * W_) or zb + .3 for y in (.02, .62)] for x in xs]); keep = [0, 159]
    while len(keep) < 12: # the places where straight lines miss the outline most
        keep.sort(); e = np.abs(prof - np.stack([np.interp(xs, xs[keep], prof[keep, j]) for j in (0, 1)], 1)).sum(1); keep.append(int(e.argmax()) if e.max() > .03 else int(keep[int(np.argmax(np.diff(keep)))] + np.diff(keep).max() // 2))
    v, F = [], []; K = 11
    for x in sorted(xs[keep]):
        mid = next((q for q in (half(x, z) for z in (.75, .65, .85, .95, .55)) if q), W_ * .9); mid = max(mid, W_ * .80); low = mid * .97; t = [high(x, y * mid) or zb + .35 for y in (.93, .66, .02)]; belt = max(t[0], zb + .3); ring = [(low, zb), (mid, (zb + belt) / 2 + .05), (mid * .93, belt), (mid * .66, t[1]), (0, t[2])]; ring = ring[:4] + [(ring[3][0] * .5, (t[1] + 2 * t[2]) / 3)] + [(0, t[2])]; v += [(x, y, z) for y, z in ring] + [(x, -y, z) for y, z in ring[:-1][::-1]]
    F = [(i * K + j, i * K + j + 1, (i + 1) * K + j + 1, (i + 1) * K + j) for i in range(11) for j in range(K - 1)]; F += [tuple(range(K)), tuple(range(11 * K, 12 * K))[::-1]]; m = bpy.data.meshes.new("lo"); m.from_pydata(v, [], F); lo = link(bpy.data.objects.new("lo", m)); active(lo); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode="OBJECT")
    if sum(p.normal.z * p.area for p in lo.data.polygons) < 0: lo.data.flip_normals()
    r, w = f["radius"], f["tyre_width"]; v, F = [], []
    for h in f["hubs"].values():
        s = 1 if h[1] > 0 else -1; b = len(v)
        for y in (s * ((half(h[0] + r * 1.5, .6) or W_) + .012 - abs(h[1])), -s * w * .4): v += [(h[0] + r * 1.03 * math.cos(2 * math.pi * (k + .5) / SIDES), h[1] + y, r + r * 1.03 * math.sin(2 * math.pi * (k + .5) / SIDES)) for k in range(SIDES)]
        q = [b + k for k in range(SIDES)]; F.append(q[::-1] if s > 0 else q); F += [(b + k, b + (k + 1) % SIDES, b + SIDES + (k + 1) % SIDES, b + SIDES + k) if s > 0 else (b + k, b + SIDES + k, b + SIDES + (k + 1) % SIDES, b + (k + 1) % SIDES) for k in range(SIDES)]
    m = bpy.data.meshes.new("w"); m.from_pydata(v, [], F); wo = link(bpy.data.objects.new("w", m)); bpy.ops.object.select_all(action="DESELECT"); wo.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo; bpy.ops.object.join(); active(lo); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.01); bpy.ops.object.mode_set(mode="OBJECT"); [setattr(p, "use_smooth", True) for p in lo.data.polygons]
    for u in lo.data.uv_layers[0].data: u.uv = ((i % 2 + .005 + u.uv.x * .99) / 2, (i // 2 + .005 + u.uv.y * .99) / 3)
    lo.data.materials.append(B); bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in new]; lo.select_set(True); bpy.context.view_layer.objects.active = lo; k = bpy.context.scene.render.bake; k.use_selected_to_active = True; k.cage_extrusion = .14; k.max_ray_distance = .5; k.margin = 6; k.use_clear = i == 0; bpy.context.scene.cycles.samples = 4; bpy.context.scene.cycles.max_bounces = 0; bpy.ops.object.bake(type="EMIT")
    [bpy.data.objects.remove(o) for o in new]; lo.name = n; lo.data.name = n; lows.append(lo); print("PARKED", n, len(lo.data.polygons), flush=True)
os.makedirs(OUT, exist_ok=True); im.filepath_raw = OUT + "/parked.png"; im.file_format = "PNG"; im.save(); bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in lows]; bpy.ops.export_scene.gltf(filepath=OUT + "/parked.glb", export_format="GLB", use_selection=True, export_yup=True, export_materials="PLACEHOLDER", export_image_format="NONE")
m = bpy.data.materials.new("look"); m.use_nodes = True; t = m.node_tree; i_ = t.nodes.new("ShaderNodeTexImage"); i_.image = im; e = t.nodes.new("ShaderNodeEmission"); t.links.new(i_.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs[0])
for j, o in enumerate(lows): o.data.materials[0] = m; o.location = (0, 3.2 * (j - 2), 0); o.rotation_euler = (0, 0, 2.2)
c = bpy.data.cameras.new("c"); c.angle = .55; co = link(bpy.data.objects.new("c", c)); co.location = (26, 0, 7); co.rotation_euler = (V((0, 0, .6)) - co.location).to_track_quat("-Z", "Y").to_euler(); s = bpy.context.scene; s.camera = co; s.render.resolution_x, s.render.resolution_y = 1400, 520; s.cycles.samples = 16; s.render.film_transparent = False; render("/tmp/v2/parked.png")
