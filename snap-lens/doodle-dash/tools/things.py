"""Renders what stands in the way, the crossed pencils and the page's pen: python things.py outdir [samples]   (needs bpy)"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import *
out = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 48
def mesh(kind, mat, **k):
    getattr(bpy.ops.mesh, "primitive_" + kind + "_add")(**k); o = bpy.context.object; o.data.materials.append(mat); return o
def soft(o, w, seg=4): b = o.modifiers.new("b", "BEVEL"); b.width = w; b.segments = seg; active(o); bpy.ops.object.shade_smooth(); return o
def start(size=512): reset(size, N); w = bpy.context.scene.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (1, .96, .92, 1); w.inputs[1].default_value = .7
def pencil(col, x=0, z=0, h=2.1, r=.3, turn=0, lean=0, end=False):
    """Stands on z, its point up"""
    body = material("b" + col, col, .25, coat=.8); wood = material("wood", "#F2C48D", .6); lead = material("lead" + col, col, .3, coat=.5); parts = []
    parts.append(soft(mesh("cylinder", body, vertices=6, radius=r, depth=h * .68, location=(0, 0, h * .34)), .03, 3)); c = mesh("cone", wood, vertices=40, radius1=r * .93, radius2=r * .3, depth=h * .24, location=(0, 0, h * .8)); active(c); bpy.ops.object.shade_smooth(); parts.append(c)
    c = mesh("cone", lead, vertices=40, radius1=r * .31, radius2=r * .05, depth=h * .09, location=(0, 0, h * .965)); active(c); bpy.ops.object.shade_smooth(); parts.append(c)
    if end: parts += [soft(mesh("cylinder", material("m", "#D8DCE6", .2, metal=.8), vertices=40, radius=r * 1.02, depth=.22, location=(0, 0, -.08)), .03), soft(mesh("cylinder", material("g", "#FF7FA5", .5), vertices=40, radius=r * .95, depth=.3, location=(0, 0, -.33)), .09)]
    e = link(bpy.data.objects.new("e", None))
    for p in parts: p.parent = e
    e.rotation_euler = (math.radians(lean), math.radians(turn), math.radians(18)); e.location = (x, 0, z); return e
start(); pencil("#FF4B3E", -.26, 0, 2.2, .3, -3); pencil("#FFC22E", .28, 0, 1.75, .27, 5); camera(1.05, 2.7, .12); render(os.path.join(out, "pencil.png"))
start(); o = soft(mesh("cube", material("pk", "#FF8FB0", .55), size=1, location=(0, 0, .55)), .12, 6); o.scale = (2.3, .9, 1.05); bpy.ops.object.transform_apply(location=False, scale=True)
s = soft(mesh("cube", material("bl", "#2F7BFF", .3, coat=.6), size=1, location=(.38, 0, .55)), .06, 5); s.scale = (1.5, .96, 1.11); active(s); bpy.ops.object.transform_apply(location=False, scale=True)
for z in (.36, .74): q = mesh("cube", material("wh", "#FFFFFF", .4), size=1, location=(.38, -.475, z)); q.scale = (1.44, .03, .08)
camera(.62, 2.75, .25); render(os.path.join(out, "eraser.png"))
start(); steel = material("st", "#E6EAF2", .16, metal=.9)
for x, c, h in ((-.72, "#FFC22E", 1.25), (.02, "#FF4B3E", 1.55), (.74, "#1FC46A", 1.15)):
    m = material("p" + c, c, .2, coat=.9); soft(mesh("cylinder", m, vertices=48, radius=.36, depth=.16, location=(x, 0, .08)), .06); soft(mesh("cylinder", m, vertices=48, radius=.2, depth=.36, location=(x, 0, .3)), .05); soft(mesh("cylinder", m, vertices=48, radius=.28, depth=.1, location=(x, 0, .5)), .04); c2 = mesh("cone", steel, vertices=40, radius1=.1, radius2=.008, depth=h - .5, location=(x, 0, .5 + (h - .5) / 2)); active(c2); bpy.ops.object.shade_smooth()
camera(.78, 2.5, .16); render(os.path.join(out, "pins.png"))
start(); a = pencil("#FF3D8B", -.75, .25, 2.3, .24, 40, end=True); b = pencil("#1FA2FF", .75, .25, 2.3, .24, -40, end=True); b.location.y = .5; camera(1.02, 2.9, .05); render(os.path.join(out, "versus.png"))
