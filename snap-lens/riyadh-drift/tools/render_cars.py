"""python render_cars.py outdir [samples] [names]: every car from the front corner and from the back corner"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import *
import cars
out = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 24; names = sys.argv[3].split(",") if len(sys.argv) > 3 else list(cars.CARS)
def look(turn, up=12, dist=11.5, at=(0, 0, .72), lens=70):
    s = bpy.context.scene; c = bpy.data.cameras.new("c"); c.lens = lens; o = bpy.data.objects.new("c", c); s.collection.objects.link(o); s.camera = o; a, e = math.radians(turn), math.radians(up); at = V(at); o.location = at + V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * dist; o.rotation_euler = (at - o.location).to_track_quat("-Z", "Y").to_euler()
for n in names:
    reset(900, N); s = bpy.context.scene; s.render.resolution_y = 520
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
    w = s.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.78, .84, .95, 1); w.inputs[1].default_value = .42
    def lamp(loc, sx, sy, k, col=(1, 1, 1)): l = bpy.data.lights.new("a", "AREA"); l.shape = "RECTANGLE"; l.size = sx; l.size_y = sy; l.energy = k; l.color = col; o = link(bpy.data.objects.new("a", l)); o.location = loc; o.rotation_euler = (V((0, 0, .5)) - V(loc)).to_track_quat("-Z", "Y").to_euler()
    lamp((0, 0, 6), 7, 2.2, 210); lamp((7, 6, 3.5), 4, 2, 150, (1, .95, .88)); lamp((-7, 6, 3), 4, 2, 150, (.9, .95, 1)); lamp((0, 8, 1.6), 9, .8, 90)
    bpy.ops.mesh.primitive_plane_add(size=40); g = bpy.context.object; g.is_shadow_catcher = True
    cars.build(n)
    for side, a in (("front", 38), ("back", 142)): look(a); render(os.path.join(out, f"{n}_{side}.png"))
