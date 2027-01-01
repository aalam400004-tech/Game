"""Wheels, mirrors and the other loose parts"""
import bpy, math
from mathutils import Vector as V
from kit import material, link, active
def mats(col, metal): return dict(body=material("body", col, .34, coat=1, metal=metal), tyre=material("tyre", "#121214", .78), rim=material("rim", "#B9BEC5", .2, metal=1), dark=material("dark", "#0A0A0C", .6), barrel=material("barrel", "#2C2E32", .4, metal=.8), disc=material("disc", "#6E7278", .35, metal=1), black=material("blk", "#0B0C0E", .18, coat=1), matt=material("matt", "#17181B", .6), glass2=material("gl2", "#0B0F13", .04), glass=material("mir", "#AAB6C0", .02, metal=1), chrome=material("chrome", "#E6EAEE", .07, metal=1), steel=material("steel", "#C4C8CC", .35, metal=.7), white=material("wl", "#DDE2E6", .05, coat=1, emit=.12), amber=material("amb", "#F07A12", .1, coat=1, emit=.1), red=material("rd", "#B80A12", .08, coat=1, emit=.12), plate=material("plate", "#F4F4F0", .4), s1=material("s1", "#8E2A1E", .4, coat=1), s2=material("s2", "#D98A2B", .4, coat=1))
def smooth(o, angle=35): active(o); bpy.ops.object.shade_auto_smooth(angle=math.radians(angle)); return o
def lathe(mat, prof, at, side, n=96, hole=None):
    """prof: [(radius, out)] turned around the axle (Y); out grows away from the car"""
    v, f = [], []; m = len(prof)
    for i in range(n): a = 2 * math.pi * i / n; v += [(at[0] + r * math.cos(a), at[1] + side * o, at[2] + r * math.sin(a)) for r, o in prof]
    for i in range(n):
        for j in range(m - 1): a, b = i * m + j, (i + 1) % n * m + j; q = (a, b, b + 1, a + 1); f.append(q if side < 0 else q[::-1])
    me = bpy.data.meshes.new("l"); me.from_pydata(v, [], f); me.materials.append(mat); return smooth(link(bpy.data.objects.new("l", me)), 30)
def spoke(mat, at, side, a, r0, r1, w0, w1, z0, z1, thick=.022, skew=0):
    """A bar from the hub to the edge; w: width, z: how far out it lies"""
    v = []; n = 8
    for i in range(n + 1):
        t = i / n; r = r0 + (r1 - r0) * t; w = (w0 + (w1 - w0) * t) / 2; o = z0 + (z1 - z0) * t + .012 * math.sin(math.pi * t); b = a + skew * t; c, s = math.cos(b), math.sin(b)
        for dw, do in ((-w, -thick), (-w, -.004), (-w * .7, 0), (w * .7, 0), (w, -.004), (w, -thick)): v.append((at[0] + r * c - dw * s, at[1] + side * (o + do), at[2] + r * s + dw * c))
    f = [(i * 6 + j, i * 6 + (j + 1) % 6, i * 6 + 6 + (j + 1) % 6, i * 6 + 6 + j) for i in range(n) for j in range(6)]; m = bpy.data.meshes.new("s"); m.from_pydata(v, [], f); m.materials.append(mat); m.validate(); o = link(bpy.data.objects.new("s", m)); active(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode="OBJECT"); return smooth(o, 40)
def wheel(M, x, y, r, w, style, side, rim=.68):
    """y: outer face of the tyre"""
    c = (x, side * (y - w / 2), r); h = w / 2; R = r * rim
    lathe(M["tyre"], [(R * .97, -h * .8), (r * .9, -h), (r * .975, -h * .93), (r, -h * .7), (r, -h * .28), (r * .985, -h * .26), (r * .985, -h * .2), (r, -h * .18), (r, h * .18), (r * .985, h * .2), (r * .985, h * .26), (r, h * .28), (r, h * .7), (r * .975, h * .9), (r * .93, h * .99), (r * .86, h * 1.0), (r * .80, h * .97), (R * 1.02, h * .86), (R * .98, h * .8)], c, side)
    if style == "steel":
        lathe(M["rim"], [(R, h * .86), (R * .97, h * .84), (R * .94, h * .5), (R * .88, h * .36), (R * .80, h * .40), (R * .62, h * .62), (R * .52, h * .66), (R * .40, h * .52), (R * .34, h * .5), (R * .32, h * .5)], c, side); lathe(M["dark"], [(R * .33, h * .45), (R * .31, h * .8), (R * .24, h * .95), (.001, h * .98)], c, side)
        for i in range(16): a = i * math.pi / 8; bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.016, location=(c[0] + R * .72 * math.cos(a), c[1] + side * h * .525, c[2] + R * .72 * math.sin(a))); o = bpy.context.object; o.scale = (1, .45, 1); o.data.materials.append(M["dark"])
        return
    lathe(M["rim"], [(R * 1.0, h * .84), (R * 1.0, h * .9), (R * .965, h * .9), (R * .94, h * .82), (R * .93, h * .6)], c, side); lathe(M["barrel"], [(R * .93, h * .62), (R * .9, -h * .3), (R * .5, -h * .35), (.001, -h * .35)], c, side); lathe(M["disc"], [(R * .66, -h * .1), (R * .66, h * .02), (R * .3, h * .02), (.001, h * .02)], c, side)
    hub, edge = h * .62, h * .84
    if style == "ten": n = 5; [spoke(M["rim"], c, side, 2 * math.pi * i / n + d * .17, R * .12, R * .955, .042, .030, hub, edge, skew=d * .10) for i in range(n) for d in (-1, 1)]
    elif style == "five": n = 5; [spoke(M["rim"], c, side, 2 * math.pi * i / n + d * .09, R * .12, R * .955, .050, .038, hub, edge, skew=d * .19) for i in range(n) for d in (-1, 1)]
    elif style == "turbine": n = 8; [spoke(M["rim"], c, side, 2 * math.pi * i / n, R * .12, R * .955, .046, .062, hub, edge, skew=.22) for i in range(n)]
    else: n = 6; [spoke(M["rim"], c, side, 2 * math.pi * i / n + d * .10, R * .14, R * .955, .050, .046, hub, edge, skew=d * .14) for i in range(n) for d in (-1, 1)]
    lathe(M["rim"], [(R * .24, h * .45), (R * .22, hub + .006), (R * .15, hub + .012)], c, side); lathe(M["matt"], [(R * .15, hub + .008), (R * .13, hub + .014), (.001, hub + .016)], c, side)
def wheels(M, info, style, w=.225, y=None, rim=.68):
    for x in info[3:5]: [wheel(M, x, y or info[1] - .012, info[5], w, style, s, rim) for s in (1, -1)]
def soft(mat, loc, size, bevel=.02, rot=(0, 0, 0), seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(mat)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg
    bpy.ops.object.shade_smooth(); return o
def tube(mat, pts, r):
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 4; c.use_fill_caps = True; s = c.splines.new("POLY"); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = link(bpy.data.objects.new("t", c)); o.data.materials.append(mat); return o
def box(mat, loc, size, bevel=.02, rot=(0, 0, 0)): return soft(mat, loc, size, bevel, rot, 3)
def mirrors(M, x, y, z, k=1, cap="body"):
    y -= .035; z -= .012
    for s in (1, -1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=(x, s * (y + .125 * k), z)); o = bpy.context.object
        for q in o.data.vertices: a = q.co; f = lambda t, p: math.copysign(abs(t) ** p, t); q.co = (f(a.x, .8) * (.085 if a.x > 0 else .035) * k, f(a.y, .75) * .125 * k, f(a.z, .75) * .078 * k)
        bpy.ops.object.shade_smooth(); o.rotation_euler = (0, 0, s * -.12); o.data.materials.append(M[cap]); soft(M["glass"], (x - .036 * k, s * (y + .125 * k), z), (.012, .20 * k, .115 * k), .005, (0, 0, s * -.12)); soft(M["black"], (x + .02, s * (y + .01), z - .065 * k), (.07, .13, .035), .012, (s * .35, 0, 0))
def camry(M, i): wheels(M, i, "ten"); mirrors(M, .72, .87, 1.02)
def elantra(M, i): wheels(M, i, "turbine"); mirrors(M, .78, .86, .995)
def accord(M, i): wheels(M, i, "five", .23); mirrors(M, .76, .88, 1.02)
def cruiser(M, i):
    wheels(M, i, "six", .27, i[1] + .012, .66); mirrors(M, .86, .92, 1.27, 1.25, "chrome")
    for s in (1, -1): soft(M["matt"], (.12, s * .93, .40), (1.95, .17, .05), .018); soft(M["steel"], (.12, s * 1.005, .40), (1.90, .02, .035), .008); tube(M["black"], [(.25, s * .66, 1.89), (.12, s * .655, 1.945), (-.2, s * .65, 1.965), (-1.5, s * .64, 1.965), (-1.85, s * .64, 1.94), (-1.98, s * .64, 1.87)], .019); [soft(M["black"], (x, s * .648, 1.925), (.14, .04, .07), .015) for x in (.05, -.85, -1.8)]
    soft(M["body"], (-2.27, 0, 1.868), (.22, 1.20, .035), .016, (0, math.radians(8), 0))
def shas(M, i):
    wheels(M, i, "steel", .24, .955, .58)
    # the bed: pressed sides, rolled top edge, tail gate
    x0, x1 = -.50, -2.56; L = x0 - x1; c = (x0 + x1) / 2; y = .875; z0, z1 = .78, 1.235
    for s in (1, -1):
        soft(M["body"], (c, s * y, (z0 + z1) / 2), (L, .045, z1 - z0), .012); soft(M["body"], (c, s * (y + .012), z1), (L + .02, .085, .045), .018); soft(M["body"], (c, s * (y + .010), z0), (L, .06, .05), .012)
        [soft(M["body"], (x0 - .12 - j * L / 7.4, s * (y + .022), (z0 + z1) / 2), (.07, .035, z1 - z0 - .09), .014) for j in range(8)]; soft(M["s1"], (c, s * (y + .0235), .885), (L - .02, .004, .04), 0); soft(M["s2"], (c, s * (y + .0235), .8365), (L - .02, .004, .023), 0)
        # mudguards
        pts = [(i[4] + math.cos(a) * .50, .40 + math.sin(a) * .47) for a in [math.pi * j / 12 for j in range(13)]]; [soft(M["matt"], ((a[0] + b[0]) / 2, s * .83, (a[1] + b[1]) / 2), (math.dist(a, b) + .02, .25, .022), .004, (0, -math.atan2(b[1] - a[1], b[0] - a[0]), 0)) for a, b in zip(pts, pts[1:])]
        soft(M["matt"], (i[4] - .55, s * .83, .36), (.02, .25, .30), .004); soft(M["red"], (-2.60, s * .80, .66), (.05, .16, .12), .012); soft(M["amber"], (-2.60, s * .665, .66), (.05, .09, .12), .012); soft(M["white"], (-2.60, s * .575, .66), (.05, .07, .12), .012)
        # front lamps: round, in a square frame, with the amber corner
        soft(M["steel"], (2.455, s * .575, .925), (.03, .235, .245), .02); lathe_x(M["chrome"], (2.465, s * .575, .925), [(.108, 0), (.108, .018), (.096, .022), (.090, .008)]); lathe_x(M["white"], (2.465, s * .575, .925), [(.092, .006), (.07, .018), (.04, .025), (.001, .027)]); tube(M["black"], [(.95, s * .84, 1.30), (.96, s * .99, 1.34)], .012); soft(M["black"], (.95, s * 1.02, 1.37), (.06, .17, .24), .025); soft(M["glass"], (.918, s * 1.02, 1.37), (.006, .145, .21), .002)
    for x in (x0 + .01, x1): soft(M["body"], (x, 0, (z0 + z1) / 2), (.045, 2 * y, z1 - z0), .012); soft(M["body"], (x, 0, z1), (.07, 2 * y, .04), .016)
    soft(M["body"], (x1 - .018, 0, 1.0), (.03, 1.45, .26), .012); [soft(M["black"], (x1 - .03, s * .80, 1.19), (.04, .06, .05), .008) for s in (1, -1)]; soft(M["matt"], (c, 0, z0 - .01), (L, 2 * y - .02, .05), .005); [soft(M["matt"], (-.5, s * .42, .60), (4.0, .08, .14), .01) for s in (1, -1)]
    soft(M["glass2"], (-.438, 0, 1.53), (.012, 1.10, .40), .004); [tube(M["black"], [(-.56, s * .80, 1.24), (-.56, s * .72, 1.93)], .024) for s in (1, -1)]; tube(M["black"], [(-.56, -.72, 1.93), (-.56, .72, 1.93)], .024); tube(M["black"], [(-.56, -.76, 1.58), (-.56, .76, 1.58)], .016)
    # steel bumpers, snorkel, plates
    soft(M["steel"], (2.565, 0, .635), (.13, 1.70, .19), .03); [soft(M["steel"], (2.47, s * .88, .635), (.24, .12, .19), .035, (0, 0, s * -.5)) for s in (1, -1)]; [soft(M["black"], (2.632, s * .38, .635), (.006, .22, .08), .002) for s in (1, -1)]; soft(M["steel"], (-2.66, 0, .52), (.09, 1.5, .11), .02); soft(M["plate"], (2.634, 0, .645), (.008, .48, .12), .003); soft(M["plate"], (-2.60, 0, .90), (.01, .48, .12), .003)
    tube(M["black"], [(2.0, -.80, 1.10), (1.45, -.84, 1.13), (1.22, -.865, 1.20), (1.10, -.86, 1.32), (.80, -.775, 1.80), (.74, -.755, 1.98)], .038); lathe_z(M["black"], (.74, -.755, 1.97), [(.045, 0), (.085, .03), (.085, .07), (.055, .13), (.001, .135)])
def lathe_x(mat, at, prof, n=48):
    v, f = [], []; m = len(prof)
    for i in range(n): a = 2 * math.pi * i / n; v += [(at[0] + o, at[1] + r * math.cos(a), at[2] + r * math.sin(a)) for r, o in prof]
    f = [(i * m + j, (i + 1) % n * m + j, (i + 1) % n * m + j + 1, i * m + j + 1) for i in range(n) for j in range(m - 1)]; q = bpy.data.meshes.new("x"); q.from_pydata(v, [], f); q.materials.append(mat); return smooth(link(bpy.data.objects.new("x", q)), 35)
def lathe_z(mat, at, prof, n=32):
    o = lathe_x(mat, (0, 0, 0), prof, n); o.rotation_euler = (0, -math.pi / 2, 0); o.location = at; return o
EXTRA = dict(camry=camry, elantra=elantra, accord=accord, cruiser=cruiser, shas=shas)
