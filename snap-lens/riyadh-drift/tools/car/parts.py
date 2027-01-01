"""Wheels, mirrors and the other loose parts"""
import bpy, math
from mathutils import Vector as V
from kit import material, link, active
def mats(col, metal): return dict(body=material("body", col, .34, coat=1, metal=metal), tyre=material("tyre", "#121214", .78), rim=material("rim", "#7C8086", .24, metal=1), gun=material("gun", "#4A4C50", .4, metal=.6), seat=material("seat", "#2B2826", .8), cream=material("cream", "#8B7C69", .8), dark=material("dark", "#0A0A0C", .6), barrel=material("barrel", "#2C2E32", .4, metal=.8), disc=material("disc", "#6E7278", .35, metal=1), black=material("blk", "#0B0C0E", .18, coat=1), matt=material("matt", "#17181B", .6), glass2=material("gl2", "#0B0F13", .04), glass=material("mir", "#AAB6C0", .02, metal=1), chrome=material("chrome", "#E6EAEE", .07, metal=1), steel=material("steel", "#C4C8CC", .35, metal=.7), white=material("wl", "#DDE2E6", .05, coat=1, emit=.12), amber=material("amb", "#F07A12", .1, coat=1, emit=.1), g1=material("g1", "#5E3B2A", .35), g2=material("g2", "#8A5A3C", .35), red=material("rd", "#B80A12", .08, coat=1, emit=.12), plate=material("plate", "#F4F4F0", .4), s1=material("s1", "#8E2A1E", .4, coat=1), s2=material("s2", "#D98A2B", .4, coat=1))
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
    elif style == "turbine10": n = 10; [spoke(M["rim"], c, side, 2 * math.pi * i / n + d * .055, R * .13, R * .955, .026, .024, hub, edge, skew=d * .03 + .10) for i in range(n) for d in (-1, 1)]
    elif style == "star":
        for i in range(5): a = 2 * math.pi * i / 5; spoke(M["rim"], c, side, a, R * .13, R * .955, .07, .05, hub, edge, skew=.28); spoke(M["matt"], c, side, a + .22, R * .2, R * .945, .05, .10, hub - .012, edge - .012, skew=.28)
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
    y -= .045; z -= .03
    for s in (1, -1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=(x, s * (y + .125 * k), z)); o = bpy.context.object
        for q in o.data.vertices: a = q.co; f = lambda t, p: math.copysign(abs(t) ** p, t); q.co = (f(a.x, .8) * (.085 if a.x > 0 else .035) * k, f(a.y, .75) * .125 * k, f(a.z, .75) * .078 * k)
        bpy.ops.object.shade_smooth(); o.rotation_euler = (0, 0, s * -.12); o.data.materials.append(M[cap]); soft(M["glass"], (x - .036 * k, s * (y + .125 * k), z), (.012, .20 * k, .115 * k), .005, (0, 0, s * -.12)); soft(M["black"], (x + .02, s * (y + .01), z - .065 * k), (.07, .13, .035), .012, (s * .35, 0, 0))
def inside(M, x=0, z=0, back=True, seat="seat"):
    """Seats, dashboard and steering wheel, seen through the glass"""
    s_ = M[seat]
    for s in (1, -1): soft(s_, (x + .02, s * .37, .50 + z), (.52, .50, .18), .06); soft(s_, (x - .27, s * .37, .80 + z), (.15, .47, .58), .06, (0, -.28, 0)); soft(s_, (x - .375, s * .37, 1.15 + z), (.09, .25, .16), .04, (0, -.15, 0))
    if back: soft(s_, (x - .90, 0, .50 + z), (.5, 1.3, .18), .06); soft(s_, (x - 1.17, 0, .78 + z), (.15, 1.25, .50), .06, (0, -.38, 0)); [soft(s_, (x - 1.28, s * .36, 1.06 + z), (.09, .25, .13), .035, (0, -.2, 0)) for s in (1, -1)]
    soft(M["matt"], (x + .78, 0, .84 + z), (.42, 1.42, .26), .08); bpy.ops.mesh.primitive_torus_add(major_radius=.175, minor_radius=.016, location=(x + .46, .37, .93 + z), rotation=(0, math.radians(-62), 0)); o = bpy.context.object; o.data.materials.append(M["black"]); bpy.ops.object.shade_smooth()
def fin(M, x, z): soft(M["body"], (x, 0, z - .012), (.13, .03, .05), .012, (0, .45, 0))
def camry(M, i):
    wheels(M, i, "turbine10"); mirrors(M, .72, .87, 1.02); inside(M); soft(M["body"], (-2.33, 0, 1.108), (.15, 1.06, .020), .009)
def elantra(M, i): wheels(M, i, "star"); mirrors(M, .78, .86, .995); inside(M, z=-.02); fin(M, -1.02, 1.345)
def accord(M, i): wheels(M, i, "five", .23); mirrors(M, .76, .88, 1.02); inside(M); fin(M, -1.12, 1.375)
def cruiser(M, i):
    wheels(M, i, "turbine10", .27, i[1] + .012, .66); mirrors(M, .86, .92, 1.27, 1.25, "chrome"); inside(M, .02, .30, seat="cream"); soft(M["cream"], (-1.75, 0, 1.28), (.14, 1.2, .5), .05, (0, -.2, 0))
    for s in (1, -1): soft(M["matt"], (.12, s * .93, .40), (1.95, .17, .05), .018); soft(M["steel"], (.12, s * 1.005, .40), (1.90, .02, .035), .008); tube(M["steel"], [(.25, s * .66, 1.89), (.12, s * .655, 1.935), (-.2, s * .65, 1.952), (-1.5, s * .64, 1.952), (-1.85, s * .64, 1.93), (-1.98, s * .64, 1.87)], .018)
    soft(M["body"], (-2.27, 0, 1.868), (.22, 1.20, .035), .016, (0, math.radians(8), 0))
def decal(mat, pts, y, s):
    m = bpy.data.meshes.new("d"); v = [(x, s * y, z) for x, z in pts]; m.from_pydata(v, [], [tuple(range(len(v)))[::-s]]); m.materials.append(mat); return link(bpy.data.objects.new("d", m))
def shas(M, i):
    wheels(M, i, "steel", .25, .965, .56); inside(M, .18, .28, False); had = set(bpy.data.objects); wheel(M, 0, .28, .36, .22, "steel", 1, .58); sp = set(bpy.data.objects) - had
    e = link(bpy.data.objects.new("spare", None)); e.location = (0, .17, .36); bpy.context.view_layer.update()
    for o in sp: o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
    e.location = (-.76, .30, 1.19); e.rotation_euler = (0, 0, math.radians(90))
    x0, x1 = -.50, -2.56; L = x0 - x1; c = (x0 + x1) / 2; y = .88; z0, z1 = .76, 1.20
    for s in (1, -1):
        soft(M["body"], (c, s * y, (z0 + z1) / 2), (L, .045, z1 - z0), .012); soft(M["body"], (c, s * (y + .035), z1), (L + .04, .13, .035), .016); soft(M["body"], (c, s * (y + .012), 1.03), (L - .06, .045, .02), .009); [soft(M["body"], (x0 - .10 - j * L / 7.4, s * (y + .045), z1 - .035), (.03, .06, .06), .01) for j in range(8)]
        for col, p in (("g1", [(-.5, .775), (-.95, .775), (-1.05, .86), (-1.45, .86), (-1.45, .83), (-1.10, .83), (-1.0, .745), (-.5, .745)]), ("g2", [(-.5, .725), (-.9, .725), (-.9, .705), (-.5, .705)]), ("g1", [(-1.75, .93), (-2.45, .93), (-2.45, .90), (-1.80, .90)]), ("g2", [(-1.85, .88), (-2.45, .88), (-2.45, .82), (-2.1, .82)])): decal(M[col], [(a, b + .07) for a, b in p], y + .0235, s)
        # wheel arch in the body colour, mudflap, rear lamps
        pts = [(i[4] + math.cos(a) * .52, .40 + math.sin(a) * .47) for a in [math.pi * (-.04 + 1.08 * j / 14) for j in range(15)]]; [soft(M["body"], ((a[0] + b[0]) / 2, s * .85, (a[1] + b[1]) / 2), (math.dist(a, b) + .03, .22, .03), .008, (0, -math.atan2(b[1] - a[1], b[0] - a[0]), 0)) for a, b in zip(pts, pts[1:])]
        soft(M["body"], (i[4] + .76, s * .87, .66), (.42, .05, .20), .01); soft(M["body"], (i[4] - .80, s * .87, .68), (.56, .05, .16), .01)
        soft(M["matt"], (i[4] - .56, s * .83, .36), (.02, .25, .32), .004); soft(M["red"], (-2.585, s * .70, .80), (.05, .17, .11), .012); soft(M["amber"], (-2.585, s * .565, .80), (.05, .09, .11), .012); soft(M["white"], (-2.585, s * .485, .80), (.05, .06, .11), .012)
        tube(M["black"], [(.95, s * .84, 1.30), (.96, s * .99, 1.34)], .012); soft(M["black"], (.95, s * 1.02, 1.37), (.07, .17, .25), .025); soft(M["glass"], (.913, s * 1.02, 1.37), (.006, .145, .215), .002)
        tube(M["steel"], [(1.05, s * .88, .47), (-.95, s * .88, .47)], .035); [tube(M["matt"], [(q, s * .88, .47), (q, s * .6, .55)], .02) for q in (.9, -.2, -.85)]
        # the headboard in the body colour
        tube(M["body"], [(-.58, s * .80, 1.20), (-.58, s * .78, 1.80), (-.58, s * .72, 1.92), (-.58, s * .60, 1.965), (-.58, 0, 1.97)], .03); [tube(M["body"], [(-.58, s * q, 1.20), (-.58, s * q, 1.96)], .018) for q in (.18, .48)]; tube(M["body"], [(-.58, s * .80, 1.45), (-.98, s * .87, 1.21)], .024)
        soft(M["gun"], (2.40, s * .90, .665), (.34, .11, .24), .04, (0, 0, s * -.28)); lathe_x(M["chrome"], (2.632, s * .66, .675), [(.066, 0), (.062, .014), (.052, .006)]); lathe_x(M["white"], (2.630, s * .66, .675), [(.054, .008), (.001, .016)])
    for x in (x0 + .01, x1): soft(M["body"], (x, 0, (z0 + z1) / 2), (.045, 2 * y, z1 - z0), .012); soft(M["body"], (x, 0, z1), (.07, 2 * y + .1, .035), .016)
    soft(M["body"], (x1 - .02, 0, 1.03), (.035, 1.55, .20), .014); soft(M["matt"], (c, 0, z0 + .02), (L, 2 * y - .02, .05), .005); [soft(M["body"], (c, q * .22, z0 + .05), (L - .1, .10, .02), .006) for q in range(-3, 4)]; [soft(M["matt"], (-.5, s * .42, .60), (4.0, .08, .14), .01) for s in (1, -1)]
    soft(M["glass2"], (-.438, 0, 1.55), (.012, 1.22, .42), .004)
    # dark steel bumper with two lamps, scoop on the bonnet, snorkel, tow bar
    soft(M["gun"], (2.55, 0, .665), (.16, 1.70, .24), .04); soft(M["matt"], (2.628, 0, .675), (.012, .86, .13), .005); [soft(M["black"], (2.634, 0, .63 + q * .03), (.008, .84, .008), .002) for q in range(4)]; soft(M["gun"], (2.52, 0, .785), (.13, 1.62, .012), .004); soft(M["plate"], (2.64, 0, .67), (.008, .46, .12), .003)
    soft(M["body"], (1.90, 0, 1.172), (.42, .62, .05), .025, (0, math.radians(5), 0)); soft(M["dark"], (2.106, 0, 1.158), (.02, .50, .028), .006)
    tube(M["steel"], [(-2.66, -.86, .60), (-2.66, .86, .60)], .05); [lathe_x(M["matt"], (-2.66, 0, 0), [(.001, 0), (.001, .001)]) for _ in ()]; soft(M["matt"], (-2.66, 0, .52), (.08, .30, .12), .02); soft(M["plate"], (-2.70, -.50, .56), (.01, .46, .12), .003)
    tube(M["black"], [(1.62, -.865, 1.10), (1.32, -.875, 1.14), (1.18, -.88, 1.22), (1.08, -.865, 1.34), (.80, -.79, 1.80), (.74, -.77, 1.96)], .046); soft(M["black"], (1.50, -.885, 1.11), (.52, .05, .13), .025); lathe_z(M["black"], (.74, -.77, 1.95), [(.055, 0), (.095, .03), (.095, .08), (.05, .15), (.001, .155)])
def lathe_x(mat, at, prof, n=48):
    v, f = [], []; m = len(prof)
    for i in range(n): a = 2 * math.pi * i / n; v += [(at[0] + o, at[1] + r * math.cos(a), at[2] + r * math.sin(a)) for r, o in prof]
    f = [(i * m + j, (i + 1) % n * m + j, (i + 1) % n * m + j + 1, i * m + j + 1) for i in range(n) for j in range(m - 1)]; q = bpy.data.meshes.new("x"); q.from_pydata(v, [], f); q.materials.append(mat); return smooth(link(bpy.data.objects.new("x", q)), 35)
def lathe_z(mat, at, prof, n=32):
    o = lathe_x(mat, (0, 0, 0), prof, n); o.rotation_euler = (0, -math.pi / 2, 0); o.location = at; return o
EXTRA = dict(camry=camry, elantra=elantra, accord=accord, cruiser=cruiser, shas=shas)
