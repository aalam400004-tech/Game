"""python look.py dir kind out.png view,.. [carname] : pictures from the eye. view = yaw:pitch[:x:y:z] in degrees (yaw to the left, pitch down)"""
import sys, bpy, math, numpy as np; from mathutils import Matrix, Vector
D, K, O, V = sys.argv[1:5]; car = sys.argv[5] if len(sys.argv) > 5 else None; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = "CYCLES"; S.cycles.samples = 8; S.cycles.max_bounces = 0; S.cycles.transparent_max_bounces = 8; S.view_settings.view_transform = "Standard"; S.render.resolution_x, S.render.resolution_y = 540, 960
def glow(M, img=None, col=None):
    M.use_nodes = True; N, L = M.node_tree.nodes, M.node_tree.links; N.clear(); o = N.new("ShaderNodeOutputMaterial"); e = N.new("ShaderNodeEmission"); g = N.new("ShaderNodeNewGeometry"); t = N.new("ShaderNodeBsdfTransparent"); m = N.new("ShaderNodeMixShader"); L.new(g.outputs["Backfacing"], m.inputs[0]); L.new(e.outputs[0], m.inputs[1]); L.new(t.outputs[0], m.inputs[2]); L.new(m.outputs[0], o.inputs[0])
    if img: i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(img); L.new(i.outputs[0], e.inputs[0])
    else: e.inputs[0].default_value = (*col, 1)
bpy.ops.import_scene.gltf(filepath=f"{D}/cockpit_{K}.glb"); ob = [o for o in S.objects if o.type == "MESH"]; M = bpy.data.materials.new("m"); glow(M, f"{D}/cockpit_{K}.jpg"); tri = 0
for o in ob: o.data.materials.clear(); o.data.materials.append(M); o.data.calc_loop_triangles(); tri += len(o.data.loop_triangles); print(o.name, len(o.data.loop_triangles), len(o.data.vertices), [round(c, 3) for c in o.matrix_world.translation]); o.hide_render = ("jeep" in o.name) if car == "shas" else ("pickup" in o.name)
print("triangles", tri); W = S.world = bpy.data.worlds.new("w"); W.use_nodes = True; W.node_tree.nodes["Background"].inputs[0].default_value = (.35, .58, .9, 1)
bpy.ops.mesh.primitive_plane_add(size=3000, location=(0, 0, -1.62 if K == "truck" else -1.2)); g = bpy.data.materials.new("g"); glow(g, None, (.13, .13, .135)); bpy.context.object.data.materials.append(g)
c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); S.collection.objects.link(c); S.camera = c; c.data.sensor_fit = "VERTICAL"; c.data.sensor_height = 24; c.data.clip_start = .02; c.data.lens = 12 / math.tan(1.4934 / 2)
for i, v in enumerate(V.split(",")):
    q = [float(z) for z in v.split(":")]; y, p = math.radians(q[0]), math.radians(q[1]); d = Vector((math.cos(y) * math.cos(p), math.sin(y) * math.cos(p), -math.sin(p))); c.matrix_world = Matrix.Translation(q[2:5] or (0, 0, 0)) @ d.to_track_quat("-Z", "Y").to_matrix().to_4x4(); S.render.filepath = f"/tmp/lk{i}.png"; bpy.ops.render.render(write_still=True)
from PIL import Image
n = len(V.split(",")); s = Image.new("RGB", (n * 545, 960)); [s.paste(Image.open(f"/tmp/lk{i}.png").convert("RGB"), (i * 545, 0)) for i in range(n)]; s.save(O)
