"""Renders the balloon and the golden year: python render3d.py year.npy outdir [samples]   (needs bpy; year.npy comes from puff.py)"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import *
import numpy as np
high, out = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 48
def world(col, k): w = bpy.context.scene.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (*col, 1); w.inputs[1].default_value = k
# ---- the balloon: 2.3 wide, its middle at z 1.2
reset(640, N); skin = material("skin", "#E8265E", .12, coat=1, sss=.15); world((1, .9, .95), .6)
b = ball((0, 0, 1.2), 1, mat=skin, seg=96)
for v in b.data.vertices:
    z = v.co.z; k = 1 + .10 * step(-.2, .8, z) - .10 * step(0, -1, z)
    v.co.x *= k; v.co.y *= k; v.co.z = z * (1.08 if z < 0 else 1.02)
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=.13, radius2=.045, depth=.15, location=(0, 0, .09)); k = bpy.context.object; bpy.ops.object.shade_smooth(); k.data.materials.append(skin)
camera(1.13, 2.62, .05); render(os.path.join(out, "balloon.png"))
# ---- 2027 in gold foil
reset(1000, N); s = bpy.context.scene; s.render.resolution_y = 420
gold = material("gold", "#FFAE12", .2, metal=.9, coat=.5); world((1, .84, .55), .75)
h = np.load(high); hh, ww = h.shape; k = 2.5 / ww; idx = -np.ones(h.shape, int); ok = h >= 0; idx[ok] = np.arange(ok.sum()); ys, xs = np.where(ok)
verts = [((x - ww / 2) * k, -h[y, x] * k, 1 - (y - hh / 2) * k) for y, x in zip(ys, xs)]
faces = [(idx[y, x], idx[y + 1, x], idx[y + 1, x + 1], idx[y, x + 1]) for y in range(hh - 1) for x in range(ww - 1) if ok[y, x] and ok[y + 1, x] and ok[y, x + 1] and ok[y + 1, x + 1]]
m = bpy.data.meshes.new("y"); m.from_pydata(verts, [], [tuple(int(i) for i in f) for f in faces]); o = link(bpy.data.objects.new("y", m)); active(o); bpy.ops.object.shade_smooth(); o.data.materials.append(gold)
def card(loc, at, sx, sz, col, k):  # a coloured light that shows in the gold
    l = bpy.data.lights.new("c", "AREA"); l.shape = "RECTANGLE"; l.size = sx; l.size_y = sz; l.energy = k; l.color = col; q = link(bpy.data.objects.new("c", l)); q.location = loc; q.rotation_euler = (V(at) - V(loc)).to_track_quat("-Z", "Y").to_euler()
card((0, -3, 3.4), (0, 0, 1), 5, .5, (1, .97, .85), 110); card((0, -2.6, -1.6), (0, 0, 1), 5, .8, (1, .3, .05), 60)
camera(1, 2.62, 0); render(os.path.join(out, "year.png"))
