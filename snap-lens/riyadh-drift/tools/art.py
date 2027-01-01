"""python art.py texdir : fine buildings, palm, tree and towers, rendered flat from the front. They become the pictures on the light shapes of the game.
shop0..3 (24 x 10 m, 1024 x 427), office0..2 (24 x 24 m, 1024 x 1024), palm, tree, kingdom, faisaliah, skyline: see-through"""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import *
import cars, city
from city import *
O = os.path.abspath(sys.argv[1]); only = sys.argv[2].split(",") if len(sys.argv) > 2 else None
def stage(w, h, px, sun=(48, 205), power=3.4, fill=.85, samples=20):
    reset(512, samples); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = px, round(px * h / w), 100; s.cycles.max_bounces = 5; city.HAZE["night"] = False; city.HAZE["far"] = 1e9
    world("#4F8FD6", "#BBD7EC", "#DCCDB4", fill, sun, power, "#FFEFD6", 1.2); c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h); c.clip_end = 9000; o = link(bpy.data.objects.new("c", c)); o.location = (0, -400, h / 2); o.rotation_euler = (math.pi / 2, 0, 0); s.camera = o; s.render.film_transparent = True
def box(m, x0, x1, y0, y1, z0, z1, b=0): return cars.box(m, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)), b)
def stone(n, col, dark=.82, scale=.6):
    """Plaster or stone with rain marks, never one flat colour"""
    m = material(n, col, .9); t = m.node_tree; c = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.6, 1, .22); q = t.nodes.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = scale; q.inputs["Detail"].default_value = 8; g = t.nodes.new("ShaderNodeNewGeometry"); t.links.new(g.outputs["Position"], mp.inputs[0]); t.links.new(mp.outputs[0], q.inputs[0]); a = rgb(col); f = t.nodes.new("ShaderNodeMapRange"); f.inputs[1].default_value, f.inputs[2].default_value = .32, .68; t.links.new(q.outputs[0], f.inputs[0]); t.links.new(mix(t, [v * dark for v in a[:3]] + [1], a, f.outputs[0]), t.nodes["Principled BSDF"].inputs["Base Color"]); return m
def picture(n, path, glow=.25, box_=None):
    m = bpy.data.materials.get(n)
    if m: return m
    m = material(n, "#FFFFFF", .5); i = m.node_tree.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(path); b = m.node_tree.nodes["Principled BSDF"]; m.node_tree.links.new(i.outputs[0], b.inputs["Base Color"]); m.node_tree.links.new(i.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = glow; return m
def plane(m, x0, x1, y, z0, z1, uv=(0, 0, 1, 1)):
    q = bpy.data.meshes.new("p"); q.from_pydata([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [], [(0, 1, 2, 3)]); u = q.uv_layers.new(name="u"); [setattr(u.data[i], "uv", c) for i, c in enumerate(((uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])))]; q.materials.append(m); return link(bpy.data.objects.new("p", q))
def shop(i):
    R = random.Random(40 + i); W, H = 24, 10; stage(W, H, 1024); wall = stone("wall", ("#E2CDA6", "#D8B88C", "#EADFCB", "#CFA980")[i]); trim = stone("trim", ("#B98B5E", "#F0E2C6", "#A98563", "#EAD7B5")[i]); dark = material("glass", "#16222C", .06, metal=.3); inside = material("in", "#2A221B", .9); frame = material("frame", ("#3A3D42", "#5A4636", "#2B2E33", "#6C6F73")[i], .4, metal=.4); ac = material("ac", "#E6E4DE", .6); acd = material("acd", "#55585B", .7); S = picture("signs", O + "/shopsigns.png", .18)
    box(wall, -12, 12, 1.2, 6, 0, 4.2); box(wall, -12, 12, 0, 6, 4.1, 9.5); box(trim, -12.1, 12.1, -.28, 6, 9.35, 9.85, .05); box(trim, -12.1, 12.1, -.12, 6, 5.05, 5.28, .03)
    for k in range(5): x = -12 + 6 * k; box(wall, x - .38, x + .38, -.10, 2, 0, 9.4); box(trim, x - .46, x + .46, -.18, 1, 0, .55, .03)
    for k in range(4):
        x0, x1 = -12 + 6 * k + .38, -6 + 6 * k - .38; n = (i * 4 + k); u, v = n % 4 / 4, 1 - (n // 4 + 1) / 4; kind = R.random()
        box(trim, x0 - .05, x1 + .05, -.34, .2, 4.02, 5.02, .03); plane(S, x0, x1, -.36, 4.07, 4.97, (u, v, u + .25, v + .25))
        if kind < .18: # a shutter that is down
            sh = material("sh", R.choice(("#9C9F9F", "#8C6F57")), .5, metal=.3); [box(sh, x0, x1, .35 + .04 * (q % 2), .6, .05 + q * .16, .05 + q * .16 + .15) for q in range(25)]
        else:
            box(inside, x0, x1, 3.2, 3.3, 0, 4); box(material("floor", "#8D8273", .5), x0, x1, .4, 3.2, 0, .06); tone = R.choice((("#D9B36C", "#B3512E", "#F0E2C0"), ("#4E8FB8", "#E7EEF0", "#C7452E"), ("#5C9A55", "#E2C45B", "#F2F0E4"), ("#8C5D8F", "#E8C7A0", "#D8D8E0")))
            for s in range(4):
                z = .5 + s * .78; box(material("shelf", "#B59F82", .7), x0 + .2, x1 - .2, 2.2, 2.9, z, z + .05); x = x0 + .25
                while x < x1 - .4: w = R.uniform(.12, .42); box(material("item", R.choice(tone), .5, emit=.35), x, x + w, 2.3, 2.7, z + .05, z + R.uniform(.25, .6)); x += w + R.uniform(.02, .1)
            l = bpy.data.lights.new("a", "AREA"); l.size = 4; l.energy = 260; l.color = (1, .88, .7); a = link(bpy.data.objects.new("a", l)); a.location = ((x0 + x1) / 2, 1.5, 3.9); g = bpy.data.materials.new("pane"); g.use_nodes = True; t = g.node_tree; mx = t.nodes.new("ShaderNodeMixShader"); tr = t.nodes.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.72, .80, .82, 1); gl = t.nodes.new("ShaderNodeEmission"); gr = t.nodes.new("ShaderNodeTexNoise"); gr.inputs["Scale"].default_value = .5; ge = t.nodes.new("ShaderNodeNewGeometry"); t.links.new(ge.outputs["Position"], gr.inputs[0]); cr = t.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].position = .46; cr.color_ramp.elements[0].color = (.05, .07, .09, 1); cr.color_ramp.elements[1].position = .6; cr.color_ramp.elements[1].color = (.34, .45, .55, 1); t.links.new(gr.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], gl.inputs[0]); mx.inputs[0].default_value = .16; t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(gl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], next(q for q in t.nodes if q.type == "OUTPUT_MATERIAL").inputs[0]); plane(g, x0, x1, .45, .1, 3.95)
            for q in range(5): x = x0 + (x1 - x0) * q / 4; box(frame, x - .05, x + .05, .36, .5, 0, 4)
            box(frame, x0, x1, .36, .5, 2.85, 2.95); box(frame, x0, x1, .34, .5, 0, .22); [box(material("grip", "#D8DADC", .2, metal=1), (x0 + x1) / 2 + s * .12 - .02, (x0 + x1) / 2 + s * .12 + .02, .28, .32, .9, 1.7) for s in (-1, 1)]
            if R.random() < .5:
                aw = R.choice((("#B3261E", "#F3EEE2"), ("#1F6B4A", "#F3EEE2"), ("#C98A2E", "#FFF4DC"))); m1, m2 = material("a1", aw[0], .8), material("a2", aw[1], .8); n_ = 11
                for q in range(n_): a = x0 + (x1 - x0) * q / n_; b = a + (x1 - x0) / n_; me = bpy.data.meshes.new("aw"); me.from_pydata([(a, -.05, 3.98), (b, -.05, 3.98), (b, -1.25, 3.42), (a, -1.25, 3.42), (b, -1.25, 3.22), (a, -1.25, 3.22)], [], [(0, 3, 2, 1), (3, 5, 4, 2)]); me.materials.append((m1, m2)[q % 2]); link(bpy.data.objects.new("aw", me))
        # upstairs
        wide = R.choice((1.5, 1.9, 2.3)); c = (x0 + x1) / 2
        for cx in ((c - 1.3, c + 1.3) if wide < 2 else (c,)):
            hw = wide / 2 if wide < 2 else 2.0; box(trim, cx - hw - .16, cx + hw + .16, -.14, .2, 5.85, 6.02, .02); box(trim, cx - hw - .16, cx + hw + .16, -.14, .2, 8.15, 8.32, .02); [box(trim, cx + s * (hw + .08) - .08, cx + s * (hw + .08) + .08, -.1, .2, 5.9, 8.3) for s in (-1, 1)]; box(dark, cx - hw, cx + hw, -.005, .05, 6.02, 8.15); box(material("cur", R.choice(("#8F8877", "#6F7B82", "#9A7F62")), .9), cx - hw, cx - hw * .3, -.012, 0, 6.02, 8.15); n_ = 4 if wide > 2 else 2; [box(frame, cx - hw + 2 * hw * q / n_ - .04, cx - hw + 2 * hw * q / n_ + .04, -.07, .02, 6.02, 8.15) for q in range(n_ + 1)]; box(frame, cx - hw, cx + hw, -.07, .02, 7.35, 7.43)
            if R.random() < .6: a = cx + R.uniform(-.5, .5); box(ac, a - .46, a + .46, -.55, 0, 5.36, 5.84, .03); bpy.ops.mesh.primitive_cylinder_add(radius=.19, depth=.02, location=(a - .14, -.56, 5.6), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(acd)
    for _ in range(5): x = R.uniform(-11, 11); box(ac if R.random() < .5 else material("tank", "#C9CDD0", .5), x - .5, x + .5, 2, 3, 9.8, 9.95 + R.uniform(0, .05))
    render(f"{O}/shop{i}.png")
def office(i):
    R = random.Random(70 + i); stage(24, 24, 1024, samples=16); wall = stone("wall", ("#DCC6A0", "#E9E2D6", "#C9AE88")[i]); sl = stone("slab", ("#F0E4CB", "#C9CED2", "#EFE3CC")[i]); frame = material("frame", "#4A535B", .4, metal=.4); tones = [material("g", c, .12, emit=.28) for c in (("#6F9DBB", "#7FAAC4", "#5A86A5", "#90B7CB", "#4B7594"), ("#5D93B8", "#77A9C6", "#4A7FA4", "#9CC3D5", "#3E6D90"), ("#4E6F80", "#62859A", "#3F5E70", "#7C9CAB", "#35505F"))[i]]
    box(wall, -12, 12, 0, 8, 0, 23.4); box(sl, -12.1, 12.1, -.4, 8, 23.2, 23.9, .05); fl = 6; fh = 23.2 / fl
    for f in range(fl):
        z0 = f * fh; box(sl, -12, 12, -.38, .1, z0 - .18, z0 + .22, .03)
        if i == 0: cols = [(-11.4 + q * 3.8 + .35, -11.4 + (q + 1) * 3.8 - .35) for q in range(6)]
        elif i == 1: cols = [(-11.6 + q * 1.933, -11.6 + (q + 1) * 1.933 - .06) for q in range(12)]
        else: cols = [(-11.2 + q * 2.8 + .5, -11.2 + (q + 1) * 2.8 - .5) for q in range(8)]
        for a, b in cols:
            lo = z0 + (.95 if i == 2 and f else .24); hi_ = z0 + fh - (.6 if i == 2 else .22); n_ = 2 if b - a > 2 else 1
            for q in range(n_): x = a + (b - a) * q / n_; y = -.02; box(R.choice(tones), x + .03, x + (b - a) / n_ - .03, y - .02, y + .02, lo, hi_); box(frame, x - .03, x + .03, -.14, .05, lo, hi_)
            if i == 2: pass
            else: box(frame, a, b, -.1, .05, z0 + fh * .68, z0 + fh * .68 + .06)
            if i == 0: box(sl, b + .05, b + .65, -.34, .1, z0, z0 + fh, .02)
            if i == 2: box(sl, a - .1, b + .1, -.16, .1, lo - .14, lo, .02); box(wall, a - .5, a, -.22, .1, z0, z0 + fh)
    box(sl, -4, 4, -1.5, .2, 3.3, 3.7, .05); [box(sl, s * 3.6 - .2, s * 3.6 + .2, -1.3, -.9, 0, 3.4, .04) for s in (-1, 1)]; render(f"{O}/office{i}.png")
def leafy(n, blobs, spots, sizes, cols, seed):
    R = random.Random(seed); ms = [material("lf", c, .7) for c in cols]; V_, F, M = [], [], []
    for _ in range(n):
        c, r = R.choice(blobs); d = V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); p = V(c) + d * r * R.uniform(.72, 1.05); a = V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); b = a.cross(d).normalized(); s = R.uniform(*sizes); k = len(V_); V_ += [p - a * s, p + b * s * .45, p + a * s, p - b * s * .45]; F.append((k, k + 1, k + 2, k + 3)); M.append(R.randrange(len(ms)))
    me = bpy.data.meshes.new("lv"); me.from_pydata(V_, [], F); [me.materials.append(m) for m in ms]; me.polygons.foreach_set("material_index", M); link(bpy.data.objects.new("lv", me))
def palm():
    """A date palm: 70 fronds with their own leaflets, old cut stalks on the trunk, dates"""
    R = random.Random(5); stage(6.4, 9.6, 768, (58, 200), 3.6, 1.0); V_, F, M = [], [], []; top = V((0, 0, 6.5)); ms = [material("p", c, .6) for c in ("#5C7F36", "#4C6E2C", "#6F8F42", "#3E5C26", "#8C8A4A")]
    for k in range(112):
        az = k * 2.39996; e = math.radians(82 - 112 * (k / 111) ** .9); L = R.uniform(2.5, 3.1); tone = 4 if k > 102 else R.randrange(4); pts = []
        for i in range(25): t = i / 24; r = L * (t * math.cos(e) + .10 * t); z = L * t * math.sin(e) - 1.15 * t * t * (1 - .35 * math.sin(e)); pts.append(top + V((math.cos(az) * r, math.sin(az) * r, z)))
        for i in range(2, 24):
            d = (pts[i + 1] - pts[i - 1]).normalized(); side = d.cross(V((0, 0, 1))).normalized(); up = side.cross(d); ln = .52 * math.sin(math.pi * (.16 + .80 * i / 24)) ** .7
            for s in (-1, 1): tip = pts[i] + (side * s * .80 + d * .62 + up * .18 - V((0, 0, .16))) * ln; w = d * .042; b = len(V_); V_ += [pts[i] - w, pts[i] + w, tip]; F.append((b, b + 1, b + 2)); M.append(tone)
            b = len(V_); q = side * .022; V_ += [pts[i - 1] - q, pts[i - 1] + q, pts[i] + q, pts[i] - q]; F.append((b, b + 1, b + 2, b + 3)); M.append(4)
    me = bpy.data.meshes.new("fr"); me.from_pydata(V_, [], F); [me.materials.append(m) for m in ms]; me.polygons.foreach_set("material_index", M); link(bpy.data.objects.new("fr", me)); t1, t2 = stone("t1", "#8C6A48", .6, 3), material("t2", "#6E5138", .9); cars.tube(t1, [(0, 0, 0), (.03, 0, 3), (0, 0, 6.5)], .17)
    for r in range(38):
        for a in range(7): an = a * .8976 + r * .45; z = .15 + r * .165; o = box(t2 if (a + r) % 2 else t1, -.055, .055, -.03, .05, 0, .17, .01); o.location = (math.cos(an) * .185, math.sin(an) * .185, z); o.rotation_euler = (math.radians(-16), 0, an - math.pi / 2)
    for a in range(5): leafy(90, [((math.cos(a * 1.26) * .5, math.sin(a * 1.26) * .5, 5.75), .17)], None, (.03, .05), ("#B5651D", "#8E4A14"), a)
    render(f"{O}/palm.png")
def tree():
    stage(5, 5, 640, (58, 200), 3.6, 1.0); cars.tube(stone("bark", "#6B5540", .6, 3), [(0, 0, 0), (.05, 0, 1.2), (0, 0, 2.4)], .10); R = random.Random(8); B = [((R.uniform(-1.25, 1.25), R.uniform(-1, 1), R.uniform(2.1, 3.7)), R.uniform(.55, .95)) for _ in range(16)]; leafy(26000, B, None, (.05, .10), ("#4F7A30", "#3E6526", "#669040", "#2F4F1E"), 3); render(f"{O}/tree.png")
def towers():
    for n, w, h, f in (("kingdom", 160, 320, lambda: kingdom(0, 0, 0)), ("faisaliah", 140, 280, lambda: faisaliah(0, 0))): stage(w, h, 512, (40, 215), 3.0, 1.0, 24); f(); render(f"{O}/{n}.png")
def line():
    """Far Riyadh in the haze, 2400 m wide"""
    R = random.Random(12); stage(2400, 420, 2048, (40, 215), 2.6, 1.0, 16); city.HAZE["far"] = 1500; city.HAZE["col"] = "#C9D6DC"; bpy.context.scene.camera.location.y = -900; houses([(-1200 + k * 27 + R.uniform(-6, 6), 200 + R.uniform(0, 300), R.uniform(20, 36), 25) for k in range(90)], 3, 14, 52); houses([(R.uniform(-1200, 1200), 700, R.uniform(24, 34), 25) for _ in range(34)], 5, 50, 130); kafd(-760, 900); kingdom(330, 820, 0, 40, 6); faisaliah(560, 800); render(f"{O}/skyline.png")
for n, f in dict(palm=palm, tree=tree, towers=towers, line=line, **{f"shop{i}": (lambda i=i: shop(i)) for i in range(4)}, **{f"office{i}": (lambda i=i: office(i)) for i in range(3)}).items():
    if only is None or n in only: f(); print("ART", n, flush=True)
