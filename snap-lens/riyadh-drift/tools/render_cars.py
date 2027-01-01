"""python render_cars.py outdir [samples] [names] [scale%]: every car from the front corner and from the back corner, on a street in daylight"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import *
from city import haze, HAZE
import cars
out = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 24; names = sys.argv[3].split(",") if len(sys.argv) > 3 else list(cars.COLOR); PC = int(sys.argv[4]) if len(sys.argv) > 4 else 100
def look(turn, up=9, dist=8.9, at=(0, 0, .68), lens=62):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.lens = lens; o = link(bpy.data.objects.new("c", c)); s.camera = o; a, e = math.radians(turn), math.radians(up); at = V(at); o.location = at + V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * dist; o.rotation_euler = (at - o.location).to_track_quat("-Z", "Y").to_euler()
def studio():
    """A white photo studio"""
    s = bpy.context.scene; w = bpy.data.worlds.new("sky"); s.world = w; w.use_nodes = True; t = w.node_tree; g = t.nodes.new("ShaderNodeTexCoord"); u = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Generated"], u.inputs[0]); r = t.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
    for p, c in ((0, "#A8A8A8"), (.50, "#F1F1F1"), (.56, "#C9CCCF"), (.62, "#55595E"), (.70, "#4A4E54"), (.78, "#FFFFFF"), (1, "#FFFFFF")):
        q = e[0] if p == 0 else e[1] if p == 1 else e.new(p); q.color = rgb(c)
    a = t.nodes.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = .5; a.inputs[2].default_value = .5; t.links.new(u.outputs[2], a.inputs[0]); t.links.new(a.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], t.nodes["Background"].inputs[0]); t.nodes["Background"].inputs[1].default_value = 1.0
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 1.6; l.angle = .5; o = link(bpy.data.objects.new("sun", l)); o.rotation_euler = (math.radians(28), math.radians(14), 0)
def floor():
    bpy.ops.mesh.primitive_plane_add(size=300); g = bpy.context.object; HAZE.update(col="#F1F1F1", far=18); g.data.materials.append(haze(material("ground", "#E4E4E4", .55)))
def scene(n_samples, w, h, pc):
    reset(w, n_samples); s = bpy.context.scene; s.render.resolution_y = h; s.render.resolution_percentage = pc; s.render.film_transparent = False; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - High Contrast"; s.view_settings.exposure = .45
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
    studio(); floor()
if __name__ == "__main__":
    import numpy as np
    from mathutils import Matrix
    for n in names:
        scene(N, 1344, 756, PC); E = cars.build(n); d = np.load(f"{cars.CACHE}/{n}/fit.npz"); s = bpy.context.scene; L = -2.3
        for w in "FB":
            # the very place of the catalogue's camera
            p = d[w + "_cam"]; c = bpy.data.cameras.new("c"); o = link(bpy.data.objects.new("c", c)); s.camera = o; c.sensor_width = 36; c.lens = p[6] * 1000 / 1344 * 36; c.shift_x = -(p[7] - 672) / 1344; c.shift_y = (p[8] - 378) / 1344; R = cars.rot(p[:3]); o.matrix_world = Matrix.Translation(V(cars.eye(p))) @ Matrix((R.T * (1, -1, -1)).tolist()).to_4x4(); render(os.path.join(out, f"{n}_{w}.png"))
        k = 1.15 if n in ("shas", "cruiser") else 1; at = (0, 0, .8 if k > 1 else .6)
        for side, a in (("rear", 172), ("quarter", 205), ("left", 90)): look(a, 12, 15 * k, at, 88); render(os.path.join(out, f"{n}_{side}.png"))
