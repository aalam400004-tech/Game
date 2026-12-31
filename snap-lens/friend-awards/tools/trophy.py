"""Renders the gold cup: python trophy.py out.png [size] [samples]   (needs bpy)"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import *
out = sys.argv[1]; reset(int(sys.argv[2]) if len(sys.argv) > 2 else 640, int(sys.argv[3]) if len(sys.argv) > 3 else 64)
gold = material("gold", "#FFB91F", .2, metal=.85, coat=.5); deep = material("deep", "#F0960A", .28, metal=.8); wood = material("wood", "#7A1F3D", .3, coat=.8)
def lathe(profile, mat, n=96):
    v = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for r, z in profile for k in range(n)]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(profile) - 1) for k in range(n)]
    m = bpy.data.meshes.new("l"); m.from_pydata(v, [], f); o = link(bpy.data.objects.new("l", m)); active(o); bpy.ops.object.shade_smooth(); s = o.modifiers.new("b", "SUBSURF"); s.levels = s.render_levels = 2; o.data.materials.append(mat); return o
lathe([(0, 0), (.8, 0), (.84, .04), (.84, .34), (.8, .38), (0, .38)], wood)
lathe([(.0, .37), (.62, .37), (.64, .42), (.56, .48), (.26, .56), (.15, .7), (.14, .78), (.22, .82), (.22, .88), (.14, .92), (.2, 1.0), (.5, 1.14), (.72, 1.42), (.82, 1.8), (.85, 2.16), (.93, 2.2), (.93, 2.27), (.86, 2.29), (.79, 2.24), (.74, 1.8), (.6, 1.4), (.0, 1.2)], gold)
for s in (-1, 1): tube([(s * .78, 0, 2.02), (s * 1.12, 0, 2.1), (s * 1.3, 0, 1.82), (s * 1.12, 0, 1.46), (s * .62, 0, 1.3)], [.07, .085, .09, .085, .07], deep)
w = bpy.context.scene.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (1, .86, .62, 1); w.inputs[1].default_value = .9
camera(1.15, 2.95, .17); render(out)
