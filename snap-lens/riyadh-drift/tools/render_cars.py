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
    """A bright sky with a dark ground line, one big soft light above: what makes car paint look like paint"""
    s = bpy.context.scene; w = bpy.data.worlds.new("sky"); s.world = w; w.use_nodes = True; t = w.node_tree; g = t.nodes.new("ShaderNodeTexCoord"); u = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Generated"], u.inputs[0]); r = t.nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
    for p, c in ((0, "#4A4540"), (.47, "#5E564E"), (.497, "#D9CFC2"), (.53, "#EDE8E0"), (.60, "#9DB6CF"), (1, "#4F86C4")):
        q = e[0] if p == 0 else e[1] if p == 1 else e.new(p); q.color = rgb(c)
    a = t.nodes.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = .5; a.inputs[2].default_value = .5; t.links.new(u.outputs[2], a.inputs[0]); t.links.new(a.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], t.nodes["Background"].inputs[0]); t.nodes["Background"].inputs[1].default_value = .8
    for y, x, k in ((0, 0, 200),): a = bpy.data.lights.new("strip", "AREA"); a.shape = "RECTANGLE"; a.size = 7; a.size_y = .9; a.energy = k; q = link(bpy.data.objects.new("strip", a)); q.location = (x, y, 5.2 if y == 0 else 3.4); q.rotation_euler = (V((0, 0, .6)) - q.location).to_track_quat("-Z", "Y").to_euler() if y else (0, 0, 0); q.visible_camera = False
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 2.6; l.angle = .05; l.color = (1, .94, .85); o = link(bpy.data.objects.new("sun", l)); o.rotation_euler = (math.radians(38), math.radians(12), math.radians(20))
if __name__ == "__main__":
    for n in names:
        reset(1200, N); s = bpy.context.scene; s.render.resolution_y = 700; s.render.resolution_percentage = PC; s.render.film_transparent = False; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .35
        for o in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(o)
        studio(); bpy.ops.mesh.primitive_plane_add(size=300); g = bpy.context.object; m = material("ground", "#77736E", .8); t = m.node_tree; z = t.nodes.new("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 60; z.inputs["Detail"].default_value = 8; c = t.nodes.new("ShaderNodeValToRGB"); c.color_ramp.elements[0].color = rgb("#3E3C3A"); c.color_ramp.elements[1].color = rgb("#625F5B"); t.links.new(z.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"]); HAZE.update(col='#D9CFC2', far=60); haze(m); g.data.materials.append(m)
        cars.build(n)
        for side, a in (("front", 35), ("back", 145)) + ((("side", 90),) if "side" in sys.argv else ()): look(a); render(os.path.join(out, f"{n}_{side}.png"))
