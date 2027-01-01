"""Puts a carved car (car/cars3.py) into Blender: skin, drawings on the skin, wheels and mirrors. No badges, no names."""
import bpy, math, os, subprocess, sys
import numpy as np
from mathutils import Vector as V
from kit import rgb, material, link, active
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = os.environ.get("CARS", "/tmp/car")
from car.parts import *
COLOR = dict(elantra=("#1B2F8F", .55), accord=("#22384B", .6), camry=("#8A0F1B", .5), shas=("#CDB685", 0), cruiser=("#F1F1ED", 0))
# the colours a player can choose: name, colour, how metallic
PALETTE = [("أبيض", "#F3F3F0", 0), ("أسود", "#0B0C0E", .2), ("فضي", "#9EA4AA", .8), ("رصاصي", "#3E4348", .6), ("بيج", "#CDB685", 0), ("أحمر", "#8A0F1B", .5), ("أزرق", "#1B2F8F", .55), ("أخضر", "#1E4A34", .5)]
def paint(name, col, metal, d):
    """One material: paint below, our four drawings above it"""
    m = bpy.data.materials.new("paint_" + name); m.use_nodes = True; t = m.node_tree; N = t.nodes; b = N["Principled BSDF"]; link_ = t.links.new
    def math_(op, a, c=None, clamp=False):
        n = N.new("ShaderNodeMath"); n.operation = op; n.use_clamp = clamp
        for i, q in enumerate((a, c)):
            if q is None: continue
            if hasattr(q, "links"): link_(q, n.inputs[i])
            else: n.inputs[i].default_value = q
        return n.outputs[0]
    def mix(f, a, c, kind="RGBA"):
        n = N.new("ShaderNodeMix"); n.data_type = kind; i = (0, 6, 7, 2) if kind == "RGBA" else (0, 2, 3, 0)
        for k, q in zip(i, (f, a, c)):
            if hasattr(q, "links"): link_(q, n.inputs[k])
            else: n.inputs[k].default_value = q
        return n.outputs[i[3]]
    def attr(a): n = N.new("ShaderNodeAttribute"); n.attribute_name = a; return n
    def ramp(v, a, c): return math_("DIVIDE", math_("SUBTRACT", v, a), c - a, True)
    nv = N.new("ShaderNodeSeparateXYZ"); link_(attr("nn").outputs["Vector"], nv.inputs[0]); nx, ny, nz = nv.outputs; px = attr("px").outputs["Fac"]; pz = attr("pz").outputs["Fac"]; any_ = math_("ABSOLUTE", ny)
    col_, rough, met, glow, high, clear, see = rgb(col), .24 if metal else .32, metal, 0.0, .5, 1.0, 0.0
    I = np.load(f"{d}/mesh.npz")["info"]; L = float(I[6]); BK = float(I[8])
    PC = N.new("ShaderNodeRGB"); PC.label = "paint"; PC.outputs[0].default_value = rgb(col); PM = N.new("ShaderNodeValue"); PM.label = "metal"; PM.outputs[0].default_value = metal; col_, met = PC.outputs[0], PM.outputs[0]
    masks = dict(top=math_("MULTIPLY", ramp(nz, .30, .34), 1.0), side=math_("MULTIPLY", ramp(any_, .45, .5), 1.0), front=math_("MULTIPLY", ramp(px, L - .70, L - .68), ramp(nz, .80, .76)), back=math_("MULTIPLY", ramp(px, BK + .53, BK + .51), ramp(nz, .80, .76)))
    for part in ("top", "side", "front", "back"):
        uv = N.new("ShaderNodeUVMap"); uv.uv_map = part; im = {}
        for q in "cmhg": i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f"{d}/{part}_{q}.png"); i.extension = "CLIP"; i.image.colorspace_settings.name = "sRGB" if q == "c" else "Non-Color"; i.interpolation = "Cubic"; link_(uv.outputs[0], i.inputs[0]); im[q] = i
        a = math_("MULTIPLY", im["c"].outputs["Alpha"], masks[part]); s = N.new("ShaderNodeSeparateColor"); link_(im["m"].outputs["Color"], s.inputs[0]); col_ = mix(a, col_, im["c"].outputs["Color"]); rough = mix(a, rough, s.outputs[0], "FLOAT"); met = mix(a, met, s.outputs[1], "FLOAT"); glow = mix(a, glow, s.outputs[2], "FLOAT"); high = mix(a, high, im["h"].outputs["Color"], "FLOAT"); clear = mix(a, clear, 0.0, "FLOAT"); see = mix(a, see, im["g"].outputs["Color"], "FLOAT")
    w = attr("well").outputs["Fac"]; col_ = mix(w, col_, rgb("#08080A")); rough = mix(w, rough, .9, "FLOAT"); met = mix(w, met, 0.0, "FLOAT"); link_(col_, b.inputs["Base Color"]); link_(rough, b.inputs["Roughness"]); link_(met, b.inputs["Metallic"]); b.inputs["Coat Weight"].default_value = 1; b.inputs["Coat Roughness"].default_value = .03; link_(mix(w, clear, 0.0, "FLOAT"), b.inputs["Coat Weight"]); link_(col_, b.inputs["Emission Color"]); link_(math_("MULTIPLY", glow, 6.0), b.inputs["Emission Strength"])
    B = N.new("ShaderNodeBump"); B.inputs["Distance"].default_value = .006; B.inputs["Strength"].default_value = .8; link_(high, B.inputs["Height"]); link_(B.outputs[0], b.inputs["Normal"])
    # windows: you see the seats through them, and the sky on them; the inside of the shell is dark cloth
    T = N.new("ShaderNodeBsdfTransparent"); T.inputs[0].default_value = (.50, .54, .55, 1); G = N.new("ShaderNodeBsdfGlossy"); G.inputs["Roughness"].default_value = .02; G.inputs["Color"].default_value = (1, 1, 1, 1); F = N.new("ShaderNodeFresnel"); F.inputs[0].default_value = 1.6; I_ = N.new("ShaderNodeBsdfDiffuse"); I_.inputs[0].default_value = rgb("#4A4642"); geo = N.new("ShaderNodeNewGeometry")
    def blend(f, x, y): q = N.new("ShaderNodeMixShader"); link_(f, q.inputs[0]); link_(x.outputs[0], q.inputs[1]); link_(y.outputs[0], q.inputs[2]); return q
    outside = blend(see, b, blend(math_("MULTIPLY", F.outputs[0], math_("SUBTRACT", 1.0, geo.outputs["Backfacing"])), T, G)); inside = blend(see, I_, T); link_(blend(geo.outputs["Backfacing"], outside, inside).outputs[0], N["Material Output"].inputs[0]); return m
def skin(name, d):
    q = np.load(f"{d}/mesh.npz"); v, f, n = q["v"], q["f"], q["n"]; m = bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set("co", v.ravel()); m.loops.add(f.size); m.loops.foreach_set("vertex_index", f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set("loop_start", np.arange(0, f.size, 3)); m.update(calc_edges=True); m.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
    for part in ("front", "back", "side", "top"): m.uv_layers.new(name=part).data.foreach_set("uv", q[part][f.ravel()].ravel())
    for a, w in (("well", q["well"]), ("px", v[:, 0]), ("pz", v[:, 2])): m.attributes.new(a, "FLOAT", "POINT").data.foreach_set("value", w)
    m.attributes.new("nn", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", n.ravel()); m.normals_split_custom_set_from_vertices(n.tolist()); return link(bpy.data.objects.new(name, m)), q["info"]
def knobs(m, col, metal):
    t = m.node_tree; b = t.nodes["Principled BSDF"]; a = t.nodes.new("ShaderNodeRGB"); a.label = "paint"; a.outputs[0].default_value = rgb(col); q = t.nodes.new("ShaderNodeValue"); q.label = "metal"; q.outputs[0].default_value = metal; t.links.new(a.outputs[0], b.inputs["Base Color"]); t.links.new(q.outputs[0], b.inputs["Metallic"])
def build(name, color=None, metal=None):
    """One car under one empty, so it can be moved"""
    d = f"{CACHE}/{name}"
    if not os.path.exists(d + "/mesh.npz"): subprocess.run(["python3", HERE + "/car/cars3.py", name, CACHE], check=True, env={k: v for k, v in os.environ.items() if not k.startswith("PYTHON")})
    have = set(bpy.data.objects); col, own = COLOR[name]; metal = own if metal is None else metal; o, info = skin(name, d); o.data.materials.append(paint(name, color or col, metal, d)); M = mats(color or col, metal); knobs(M["body"], color or col, metal); EXTRA[name](M, info); E = link(bpy.data.objects.new(name + "_car", None))
    for q in set(bpy.data.objects) - have - {E}:
        if q.parent is None: q.parent = E
    return E
