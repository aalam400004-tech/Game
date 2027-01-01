"""Five cars built from numbers, in metres, front towards +X, no badges and no names. Used by render_cars.py and render_city.py (needs bpy)."""
import bpy, bmesh, math
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from kit import material, link, active

def curve(keys, x):
    """Smooth value between [(x, a, b, ..)] that never swings past its keys"""
    if x <= keys[0][0]: return keys[0][1:]
    if x >= keys[-1][0]: return keys[-1][1:]
    i = max(k for k in range(len(keys) - 1) if keys[k][0] <= x); a, b = keys[i], keys[i + 1]; h = b[0] - a[0]; t = (x - a[0]) / h; out = []
    def slope(j, c):
        if j in (0, len(keys) - 1): k = (0, 1) if j == 0 else (j - 1, j); return (keys[k[1]][c] - keys[k[0]][c]) / (keys[k[1]][0] - keys[k[0]][0])
        p, q = [(keys[m + 1][c] - keys[m][c]) / (keys[m + 1][0] - keys[m][0]) for m in (j - 1, j)]; return 0 if p * q <= 0 else 2 * p * q / (p + q)
    for c in range(1, len(a)):
        m0, m1 = slope(i, c) * h, slope(i + 1, c) * h; out.append((2 * t ** 3 - 3 * t * t + 1) * a[c] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * b[c] + (t ** 3 - t * t) * m1)
    return out
def loft(name, x0, x1, ring, mat, n=110):
    v, f, m = [], [], None
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; half = ring(x); r = half + [(-y, z) for y, z in half[-2:0:-1]]; m = len(r); v += [(x, y, z) for y, z in r]
    for i in range(n):
        for k in range(m): a, b = i * m + k, i * m + (k + 1) % m; f.append((a, b, b + m, a + m))
    f += [tuple(range(m))[::-1], tuple(range(n * m, n * m + m))]
    q = bpy.data.meshes.new(name); q.from_pydata(v, [], f); o = link(bpy.data.objects.new(name, q)); o.data.materials.append(mat)
    bm = bmesh.new(); bm.from_mesh(q); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(q); bm.free(); return o
def smooth(o, angle=32): active(o); bpy.ops.object.shade_auto_smooth(angle=math.radians(angle)); return o
def box(mat, loc, size, bevel=.02, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(mat)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3
    bpy.ops.object.shade_smooth(); return o
def tube(mat, pts, r):
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 3; s = c.splines.new("POLY"); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = link(bpy.data.objects.new("t", c)); o.data.materials.append(mat); return o
def cyl(mat, loc, r, d, axis="Y", bevel=0, n=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=d, location=loc, rotation={"Y": (math.pi / 2, 0, 0), "X": (0, math.pi / 2, 0), "Z": (0, 0, 0)}[axis]); o = bpy.context.object; o.data.materials.append(mat)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3; b.angle_limit = .9; b.limit_method = "ANGLE"
    return smooth(o)

class Shell:
    """Things lie on the body: a flat outline seen from one side is laid onto the skin"""
    def __init__(s, objs):
        d = bpy.context.evaluated_depsgraph_get(); v, f = [], []
        for o in objs: e = o.evaluated_get(d); m = e.to_mesh(); n = len(v); v += [o.matrix_world @ q.co for q in m.vertices]; f += [[i + n for i in p.vertices] for p in m.polygons]
        s.t = BVHTree.FromPolygons(v, f)
    def lay(s, poly, side, mat, lift=.005, size=.045):
        """side: left/right (x, z), front/back (y, z), top (x, y)"""
        at, way = {"left": (lambda a, b: V((a, 3, b)), V((0, -1, 0))), "right": (lambda a, b: V((a, -3, b)), V((0, 1, 0))), "front": (lambda a, b: V((6, a, b)), V((-1, 0, 0))), "back": (lambda a, b: V((-6, a, b)), V((1, 0, 0))), "top": (lambda a, b: V((a, b, 5)), V((0, 0, -1)))}[side]
        bm = bmesh.new(); bm.faces.new([bm.verts.new((a, b, 0)) for a, b in poly]); bmesh.ops.triangulate(bm, faces=bm.faces)
        for _ in range(9):
            e = [q for q in bm.edges if q.calc_length() > size]
            if not e: break
            bmesh.ops.subdivide_edges(bm, edges=e, cuts=1); bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 3])
        dead = []
        for q in bm.verts:
            p, n, _, _ = s.t.ray_cast(at(q.co.x, q.co.y), way)
            if p is None: dead.append(q)
            else: q.co = p + (n if n.dot(way) < 0 else -n) * lift
        bmesh.ops.delete(bm, geom=dead, context="VERTS"); m = bpy.data.meshes.new("p"); bm.to_mesh(m); bm.free(); o = link(bpy.data.objects.new("p", m)); o.data.materials.append(mat)
        for q in m.polygons: q.use_smooth = True
        return o
    def both(s, poly, mat, **k): return [s.lay(poly, w, mat, **k) for w in ("left", "right")]
    def pair(s, poly, side, mat, **k): return [s.lay(poly, side, mat, **k), s.lay([(-a, b) for a, b in poly], side, mat, **k)]
    def line(s, pts, mat, w=.007, side=None):
        """A thin dark gap along pts"""
        out = []
        for a, b in zip(pts, pts[1:]):
            d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; nx, ny = -(b[1] - a[1]) / d * w, (b[0] - a[0]) / d * w; q = [(a[0] - nx, a[1] - ny), (b[0] - nx, b[1] - ny), (b[0] + nx, b[1] + ny), (a[0] + nx, a[1] + ny)]
            out += s.both(q, mat, lift=.0035) if side is None else [s.lay(q, side, mat, lift=.0035)]
        return out

def wheel(M, x, y, r, w, style, side):
    """side 1: left, -1: right"""
    t = cyl(M["tyre"], (x, y, r), r, w, bevel=.045); out = y + side * w * .5; cyl(M["dark"], (x, out - side * .02, r), r * .74, .05)
    if style == "steel": cyl(M["rim"], (x, out - side * .005, r), r * .62, .05, bevel=.02); cyl(M["dark"], (x, out + side * .012, r), r * .2, .05); [cyl(M["dark"], (x + math.cos(a) * r * .42, out + side * .015, r + math.sin(a) * r * .42), r * .075, .02, n=16) for a in [i * math.pi / 4 for i in range(8)]]
    else:
        bpy.ops.mesh.primitive_torus_add(major_radius=r * .7, minor_radius=r * .045, major_segments=64, location=(x, out, r), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(M["rim"]); bpy.ops.object.shade_smooth(); n = {"five": 5, "ten": 10, "six": 6}[style]; wide = {"five": .17, "ten": .085, "six": .2}[style]
        for i in range(n): a = 2 * math.pi * i / n + .3; box(M["rim"], (x + math.cos(a) * r * .38, out - side * .008, r + math.sin(a) * r * .38), (r * .68, .03, r * wide), .008, (0, -a, 0))
        cyl(M["rim"], (x, out, r), r * .15, .045, bevel=.01)

def paints(col, dark=False):
    return dict(body=material("body", col, .28, coat=1, metal=.25 if dark else .05), glass=material("glass", "#0A0E14", .3, coat=.12), black=material("black", "#15171B", .45), dark=material("darker", "#07080A", .7), tyre=material("tyre", "#17181B", .8), rim=material("rim", "#C9CED6", .22, metal=.9), chrome=material("chrome", "#E9EDF2", .12, metal=1), lamp=material("lamp", "#F4F8FF", .1, coat=1, emit=1.1), red=material("red", "#E0101C", .15, coat=1, emit=.9), deep=material("deep", "#5A070C", .12, coat=1), plate=material("plate", "#F7F7F4", .4), gap=material("gap", "#08090B", .8), amber=material("amber", "#FF8A12", .2, emit=.5))

def ring(w, zb, zs, zt, box=0.0):
    """Half of a cut through the lower body, from the middle below to the middle above. box 0: round, 1: like a box"""
    k = box; h = zs - zb
    return [(0, zb), (.5 * w, zb), (.86 * w, zb), (.94 * w, zb + .04), (.975 * w, zb + .14), (.99 * w, zb + .4 * h), (w, zb + .68 * h), ((.985 + .012 * k) * w, zb + .9 * h), ((.955 + .035 * k) * w, zs), ((.88 + .07 * k) * w, zs + (.55 + .3 * k) * (zt - zs)), ((.7 + .1 * k) * w, zt - .012 * (1 - k)), (.35 * w, zt), (0, zt + .004)]
def car(spec, M):
    """Body and roof from the numbers of spec; gives the shell to lay things on"""
    s = spec; L = s["len"] / 2; B = s.get("box", 0)
    lower = loft("lower", -L, L, lambda x: ring(*curve(s["low"], x), B), M["body"]); parts = [lower]
    if "top" in s:
        def roof(x):
            wb, wr, z0, zr = curve(s["top"], x); h = zr - z0; r = .5 + .5 * B
            return [(0, z0 - .12), (wb, z0 - .12), (wb, z0), (wb + (wr - wb) * .5, z0 + h * .5), (wb + (wr - wb) * .88, z0 + h * .84), (wr - .012, z0 + h * .93), (wr - .05, z0 + h * (.975 + .015 * B)), (wr * .6, z0 + h * (.995 + .005 * B)), (0, zr + .004)]
        parts.append(loft("roof", s["top"][0][0], s["top"][-1][0], roof, M["body"]))
    W = s["wheel"]; xs = (s["axle"] + s["base"] / 2, s["axle"] - s["base"] / 2); half = s["track"]
    for x in xs:
        for sd in (1, -1):
            c = cyl(M["dark"], (x, sd * (half + .1), W[0] * 1.0), W[0] + s.get("arch", .055), .62); c.hide_render = True; m = lower.modifiers.new("w", "BOOLEAN"); m.object = c; m.solver = "EXACT"
            wheel(M, x, sd * (half - W[1] / 2), W[0], W[1], s["rim"], sd)
    box(M["dark"], (0, 0, s["low"][0][2] + .18), (s["len"] * .8, half * 1.45, .16), 0)
    for p in parts: smooth(p, 28)
    bpy.context.view_layer.update(); return Shell(parts)
def plates(M, xf, xb, zf, zb, text="2030"):
    for x, z, d in ((xf, zf, 1), (xb, zb, -1)): box(M["plate"], (x, 0, z), (.02, .5, .13), .008)
def mirror(M, x, y, z, big=1):
    for s in (1, -1): box(M["body"], (x, s * (y + .09), z), (.12 * big, .2, .13 * big), .045); box(M["black"], (x + .03, s * y, z - .05), (.07, .14, .04), .01)

# ---------------- three saloons ----------------
def sedan(M, k):
    """k: numbers that make the difference"""
    L = k["len"] / 2; w = k["wide"] / 2; H = k["high"]; n = k["nose"]; d = k["deck"]
    low = [(-L, w * .8, .36, .74, d - .09), (-L + .07, w * .9, .3, .8, d - .02), (-L + .3, w * .965, .24, d - .09, d), (-L + .75, w * .995, .2, d - .08, d + .012), (-.6, w, .19, .9, .98), (.5, w, .19, .87, .96), (L - 1.25, w * .995, .19, n + .0, n + .1), (L - .62, w * .97, .2, n - .07, n + .03), (L - .25, w * .9, .22, n - .13, n - .05), (L - .08, w * .8, .25, n - .2, n - .12), (L, w * .68, .3, n - .27, n - .2)]
    g = k["glass"]  # x of: rear end, rear roof edge, middle, front roof edge, windscreen foot
    top = [(g[0], w * .8, w * .78, d + .0, d + .005), (g[0] + .3 * (g[1] - g[0]), w * .865, w * .77, .93, d + .005 + (H - .05 - d) * .42), (g[1], w * .895, w * .66, .9, H - .035), (g[2], w * .905, w * .655, .89, H), (g[3], w * .9, w * .66, .88, H - .045), (g[3] + .5 * (g[4] - g[3]), w * .885, w * .73, .9, .5 * (H + n) + .11), (g[4], w * .84, w * .82, n + .09, n + .095)]
    S = car(dict(len=k["len"], low=low, top=top, base=k["base"], axle=k["axle"], track=w * .985, wheel=(.335, .225), rim=k["rim"]), M)
    # windows: one dark band with thin pillars
    a, b, c, e, f = g; belt = .945; edge = lambda x, up=.018: curve(low, x)[3] + up; run = lambda x0, x1, up: [(x0 + (x1 - x0) * i / 24, edge(x0 + (x1 - x0) * i / 24, up)) for i in range(25)]; r0, r1 = a + .5, f - .3
    S.both(run(r0, r1, .02) + [(e + .03, H - .115), (c, H - .075), (b + .12, H - .1), (b - .12, H - .17)], M["glass"])
    mid = (b + e) / 2 + .02; S.line([(mid, edge(mid, .02)), (mid - .05, H - .08)], M["body"], .03); S.line([(b - .02, edge(b, .03)), (b - .1, H - .12)], M["black"], .012)
    S.both(run(r0 - .03, r1 + .04, .004) + run(r0 - .03, r1 + .04, .024)[::-1], M["chrome"], lift=.008)
    ws = w * .8; S.lay([(f - .07, -ws * .98), (f - .07, ws * .98), (e + .05, ws * .8), (e + .05, -ws * .8)], "top", M["glass"]); S.lay([(a + .12, -ws * .9), (a + .12, ws * .9), (b - .03, ws * .76), (b - .03, -ws * .76)], "top", M["glass"])
    # doors, handles, sills
    for x in (f - .33, mid): S.line([(x - .03, .9), (x + .0, .6), (x - .04, .3)], M["gap"])
    S.line([(a + .62, .92), (a + .52, .72), (a + .78, .42), (a + .83, .3)], M["gap"]); S.line([(f - .37, .3), (a + .83, .3)], M["gap"])
    for x in (mid + .18, a + .78): S.both([(x, .8), (x + .2, .795), (x + .2, .825), (x, .83)], M["chrome"], lift=.016)
    S.both([(-L + 1.3, .2), (L - 1.35, .2), (L - 1.35, .255), (-L + 1.3, .255)], M["black"])
    S.line([(f - .05, w * .78), (L - .2, w * .62)], M["gap"], side="top"); S.line([(f - .05, -w * .78), (L - .2, -w * .62)], M["gap"], side="top"); S.line([(-L + .03, -w * .7), (-L + .5, -w * .8)], M["gap"], side="top"); S.line([(-L + .03, w * .7), (-L + .5, w * .8)], M["gap"], side="top")
    mirror(M, f - .42, w * .96, .99); return S, L, w
def elantra(M):
    S, L, w = sedan(M, dict(len=4.71, wide=1.825, high=1.42, nose=.83, deck=1.06, base=2.72, axle=.06, glass=(-1.95, -.95, -.2, .42, 1.3), rim="five"))
    # creases that meet in a point on the doors
    S.both([(-1.25, .86), (.15, .6), (1.2, .44), (1.2, .455), (.15, .625), (-1.2, .885)], M["black"], lift=.002); S.both([(-.9, .36), (.9, .5), (.9, .512), (-.9, .385)], M["black"], lift=.002)
    S.lay([(-w * .74, .28), (w * .74, .28), (w * .82, .52), (w * .5, .62), (-w * .5, .62), (-w * .82, .52)], "front", M["black"]); [S.lay([(-w * .76 + i * .01, .33 + i * .055), (w * .76 - i * .01, .33 + i * .055), (w * .76 - i * .01, .345 + i * .055), (-w * .76 + i * .01, .345 + i * .055)], "front", M["chrome"], lift=.012) for i in range(5)]
    S.pair([(w * .36, .66), (w * .9, .7), (w * .93, .62), (w * .5, .6)], "front", M["lamp"], lift=.01); S.lay([(-w * .8, .675), (w * .8, .675), (w * .8, .69), (-w * .8, .69)], "front", M["lamp"], lift=.014)
    # tail: one line from side to side with an upright at each end
    S.lay([(-w * .95, .865), (w * .95, .865), (w * .95, .9), (-w * .95, .9)], "back", M["red"], lift=.014); S.pair([(w * .74, .7), (w * .79, .7), (w * .93, .87), (w * .84, .87)], "back", M["red"], lift=.015); S.pair([(w * .5, .74), (w * .76, .72), (w * .86, .865), (w * .56, .865)], "back", M["deep"])
    S.lay([(-w * .72, .36), (w * .72, .36), (w * .62, .54), (-w * .62, .54)], "back", M["black"]); S.both([(-L + .06, .88), (-L + .34, .9), (-L + .3, .93), (-L + .1, .925)], M["red"], lift=.01); plates(M, L + .0, -L - .012, .43, .62)
def accord(M):
    S, L, w = sedan(M, dict(len=4.97, wide=1.862, high=1.45, nose=.88, deck=1.07, base=2.83, axle=.06, glass=(-2.18, -1.05, -.2, .42, 1.3), rim="ten"))
    S.both([(-L + .3, .78), (L - .9, .74), (L - .9, .748), (-L + .3, .795)], M["black"], lift=.002)
    S.lay([(-w * .6, .36), (w * .6, .36), (w * .68, .6), (w * .58, .7), (-w * .58, .7), (-w * .68, .6)], "front", M["black"]); [S.lay([(-w * .6, .41 + i * .06), (w * .6, .41 + i * .06), (w * .6, .417 + i * .06), (-w * .6, .417 + i * .06)], "front", M["gap"], lift=.01) for i in range(5)]
    S.pair([(w * .56, .7), (w * .95, .72), (w * .96, .655), (w * .62, .645)], "front", M["black"], lift=.008); S.pair([(w * .58, .7), (w * .95, .72), (w * .95, .7), (w * .6, .68)], "front", M["lamp"], lift=.014)
    S.lay([(-w * .97, .845), (w * .97, .845), (w * .97, .915), (-w * .97, .915)], "back", M["deep"], lift=.009); S.lay([(-w * .97, .885), (w * .97, .885), (w * .97, .905), (-w * .97, .905)], "back", M["red"], lift=.015); S.both([(-L + .05, .855), (-L + .28, .87), (-L + .28, .925), (-L + .08, .92)], M["red"], lift=.01)
    S.lay([(-w * .8, .32), (w * .8, .32), (w * .76, .46), (-w * .76, .46)], "back", M["black"]); [cyl(M["chrome"], (-L + .05, s * w * .6, .37), .055, .12, "X", .01) for s in (1, -1)]; plates(M, L + .0, -L - .012, .46, .68)
def camry(M):
    S, L, w = sedan(M, dict(len=4.915, wide=1.84, high=1.445, nose=.86, deck=1.1, base=2.825, axle=.07, glass=(-2.0, -.95, -.15, .42, 1.28), rim="five"))
    S.both([(-1.9, .9), (-.5, .74), (-.5, .752), (-1.85, .925)], M["black"], lift=.002); S.both([(-.9, .4), (1.1, .46), (1.1, .472), (-.9, .425)], M["black"], lift=.002)
    S.lay([(-w * .8, .27), (w * .8, .27), (w * .84, .44), (w * .6, .56), (-w * .6, .56), (-w * .84, .44)], "front", M["black"]); [S.lay([(-w * .76, .31 + i * .05), (w * .76, .31 + i * .05), (w * .76, .318 + i * .05), (-w * .76, .318 + i * .05)], "front", M["chrome"], lift=.011) for i in range(5)]
    S.lay([(-w * .55, .655), (w * .55, .655), (w * .5, .69), (-w * .5, .69)], "front", M["black"])
    # the C of the front lamps
    S.pair([(w * .46, .7), (w * .93, .735), (w * .96, .58), (w * .7, .555), (w * .55, .62)], "front", M["black"], lift=.007); S.pair([(w * .46, .7), (w * .93, .735), (w * .93, .712), (w * .5, .68)], "front", M["lamp"], lift=.014); S.pair([(w * .88, .73), (w * .94, .735), (w * .96, .58), (w * .9, .575)], "front", M["lamp"], lift=.015); S.pair([(w * .7, .575), (w * .95, .6), (w * .96, .58), (w * .7, .555)], "front", M["lamp"], lift=.014)
    # the C of the tail lamps, the middle stays dark
    S.pair([(w * .42, .96), (w * .94, .945), (w * .97, .79), (w * .6, .79), (w * .52, .88)], "back", M["deep"], lift=.008); S.pair([(w * .42, .96), (w * .94, .945), (w * .94, .915), (w * .47, .925)], "back", M["red"], lift=.015); S.pair([(w * .86, .94), (w * .94, .945), (w * .97, .79), (w * .89, .79)], "back", M["red"], lift=.016); S.pair([(w * .6, .815), (w * .96, .815), (w * .97, .79), (w * .6, .79)], "back", M["red"], lift=.015)
    S.lay([(-w * .44, .945), (w * .44, .945), (w * .47, .92), (-w * .47, .92)], "back", M["black"]); S.both([(-L + .06, .82), (-L + .3, .9), (-L + .34, .95), (-L + .1, .945)], M["red"], lift=.01)
    S.lay([(-w * .8, .32), (w * .8, .32), (w * .7, .5), (-w * .7, .5)], "back", M["black"]); [box(M["chrome"], (-L + .05, s * w * .62, .39), (.1, .17, .07), .02) for s in (1, -1)]; plates(M, L + .0, -L - .012, .4, .68)

# ---------------- two off-roaders ----------------
def flare(M, x, y, r, mat="body", wide=.07):
    for s in (1, -1): tube(M[mat], [(x + math.cos(a) * r, s * y, .0 + M["r"] + math.sin(a) * r) for a in [math.pi * (-.06 + i * 1.12 / 24) for i in range(25)]], wide / 2)
def cruiser(M):
    """The big one with seven seats"""
    L, w, H = 2.49, .985, 1.94; M["r"] = .405
    low = [(-L, w * .93, .5, 1.1, 1.14), (-L + .08, w * .97, .44, 1.13, 1.17), (-L + .5, w, .42, 1.16, 1.2), (.6, w, .42, 1.16, 1.22), (L - 1.15, w, .42, 1.14, 1.24), (L - .5, w * .99, .44, 1.1, 1.22), (L - .12, w * .95, .46, 1.02, 1.15), (L, w * .88, .5, .94, 1.06)]
    top = [(-L + .06, w * .92, w * .86, 1.15, 1.2), (-L + .14, w * .93, w * .82, 1.15, 1.55), (-L + .3, w * .935, w * .79, 1.15, H - .05), (-.6, w * .94, w * .79, 1.15, H), (.35, w * .94, w * .79, 1.15, H - .04), (.75, w * .93, w * .82, 1.16, 1.62), (1.12, w * .9, w * .88, 1.18, 1.235)]
    S = car(dict(len=2 * L, low=low, top=top, base=2.85, axle=.1, track=w * .99, wheel=(.405, .28), rim="six", box=.85, arch=.07), M)
    S.both([(-L + .28, 1.22), (.98, 1.22), (.42, 1.79), (-.6, 1.83), (-L + .42, 1.79)], M["glass"]); [S.line([(x, 1.2), (x - .03, 1.84)], M["body"] if i != 1 else M["black"], .035) for i, x in enumerate((-.0, -.95, -1.62))]
    S.lay([(1.02, -w * .84), (1.02, w * .84), (.44, w * .72), (.44, -w * .72)], "top", M["glass"]); S.lay([(-w * .76, 1.3), (w * .76, 1.3), (w * .68, 1.78), (-w * .68, 1.78)], "back", M["glass"])
    for x in (.92, .0, -.95): S.line([(x, 1.18), (x, .5)], M["gap"])
    S.line([(.92, .5), (-.95, .5)], M["gap"]); [S.both([(x, 1.06), (x + .22, 1.06), (x + .22, 1.1), (x, 1.1)], M["chrome"], lift=.02) for x in (.06, -.89)]
    S.both([(-.9, .42), (1.05, .42), (1.05, .5), (-.9, .5)], M["black"]); S.both([(-L + .2, .82), (L - .3, .8), (L - .3, .812), (-L + .2, .832)], M["black"], lift=.002)
    for x in (.1 + 1.425, .1 - 1.425): flare(M, x, w * .985, .485)
    # face: a tall grille with bars, lamps high up at its sides
    S.lay([(-w * .62, .68), (w * .62, .68), (w * .66, 1.08), (-w * .66, 1.08)], "front", M["black"], lift=.01); [box(M["chrome"], (L + .005 - .012 * i, 0, .74 + i * .095), (.05, w * 1.22, .035), .012) for i in range(4)]
    S.pair([(w * .67, .9), (w * .96, .9), (w * .96, 1.05), (w * .68, 1.07)], "front", M["black"], lift=.008); S.pair([(w * .69, 1.0), (w * .95, .99), (w * .95, 1.04), (w * .69, 1.06)], "front", M["lamp"], lift=.016); S.pair([(w * .69, .91), (w * .8, .91), (w * .8, .97), (w * .69, .97)], "front", M["lamp"], lift=.016)
    S.lay([(-w * .8, .5), (w * .8, .5), (w * .7, .63), (-w * .7, .63)], "front", M["black"], lift=.01)
    S.pair([(w * .66, .98), (w * .95, .98), (w * .95, 1.13), (w * .66, 1.13)], "back", M["deep"], lift=.01); S.pair([(w * .68, 1.07), (w * .95, 1.07), (w * .95, 1.12), (w * .68, 1.12)], "back", M["red"], lift=.018); S.pair([(w * .88, .98), (w * .95, .98), (w * .95, 1.12), (w * .88, 1.12)], "back", M["red"], lift=.02); S.lay([(-w * .6, 1.02), (w * .6, 1.02), (w * .6, 1.07), (-w * .6, 1.07)], "back", M["chrome"], lift=.02); S.lay([(-w * .85, .5), (w * .85, .5), (w * .85, .66), (-w * .85, .66)], "back", M["black"]); S.both([(-L + .1, 1.0), (-L + .3, 1.0), (-L + .3, 1.13), (-L + .1, 1.13)], M["red"], lift=.01)
    [tube(M["black"], [(-L + .5, s * .68, H + .03), (-L + .6, s * .68, H + .07), (.1, s * .68, H + .07), (.25, s * .68, H + .0)], .022) for s in (1, -1)]; box(M["body"], (-L + .2, 0, H - .03), (.28, 1.35, .05), .02)
    mirror(M, .88, w * .96, 1.27, 1.35); plates(M, L + .01, -L - .012, .57, .86)
def shas(M):
    """The pickup with one cabin, a flat face and a load bed"""
    L, w, H = 2.6, .8, 1.92; M["r"] = .415
    low = [(.0, w * .99, .55, 1.16, 1.2), (.2, w, .52, 1.16, 1.2), (1.1, w * .985, .52, 1.15, 1.23), (1.35, w * .93, .55, 1.14, 1.23), (L - .22, w * .87, .58, 1.13, 1.2), (L - .1, w * .86, .6, 1.1, 1.17), (L - .06, w * .855, .6, 1.08, 1.14)]
    s = dict(len=2 * L, low=low, box=1); lower = loft("lower", .0, L - .06, lambda x: ring(*curve(low, x), 1), M["body"])
    top = [(.02, w * .95, w * .84, 1.16, H - .04), (.1, w * .95, w * .83, 1.16, H), (.78, w * .95, w * .83, 1.16, H), (.9, w * .945, w * .84, 1.16, H - .05), (1.1, w * .94, w * .88, 1.17, 1.55), (1.24, w * .93, w * .91, 1.18, 1.225)]
    def roof(x): wb, wr, z0, zr = curve(top, x); h = zr - z0; return [(0, z0 - .1), (wb, z0 - .1), (wb, z0), (wb + (wr - wb) * .5, z0 + h * .5), (wr + .004, z0 + h * .9), (wr - .02, z0 + h * .965), (wr - .07, zr), (0, zr + .01)]
    up = loft("roof", .02, 1.24, roof, M["body"]); smooth(lower, 28); smooth(up, 28); xf, xb = 1.62, -1.56
    c = [cyl(M["dark"], (xf, sd * (w + .05), .43), .5, .5) for sd in (1, -1)]
    for q in c: q.hide_render = True; m = lower.modifiers.new("w", "BOOLEAN"); m.object = q; m.solver = "EXACT"
    bpy.context.view_layer.update(); S = Shell([lower, up])
    # front wings stand out from the narrow bonnet
    for sd in (1, -1):
        pts = [(xf + math.cos(a) * .52, .42 + math.sin(a) * .53) for a in [math.pi * i / 18 for i in range(19)]]; v = [(x, sd * y, z) for x, z in pts for y in (w * .8, w * 1.09)]; v2 = [(x + (x - xf) * .2, sd * y, z + .06) for x, z in pts for y in (w * .8, w * 1.07)]
        n = len(v); f = [(i, i + 1, i + 3, i + 2) for i in range(0, n - 2, 2)] + [(n + i, n + i + 2, n + i + 3, n + i + 1) for i in range(0, n - 2, 2)] + [(i + 1, n + i + 1, n + i + 3, i + 3) for i in range(0, n - 2, 2)]
        q = bpy.data.meshes.new("wing"); q.from_pydata(v + v2, [], f); o = link(bpy.data.objects.new("wing", q)); o.data.materials.append(M["body"]); smooth(o, 40)
    for x in (xf, xb):
        for sd in (1, -1): wheel(M, x, sd * (w * 1.08 - .13), .415, .26, "steel", sd)
    S.both([(.2, 1.24), (1.12, 1.24), (.88, 1.8), (.2, 1.82)], M["glass"]); S.line([(.93, 1.24), (.8, 1.8)], M["black"], .012); S.lay([(-w * .8, 1.27), (w * .8, 1.27), (w * .76, 1.82), (-w * .76, 1.82)], "front", M["glass"]); S.lay([(-w * .62, 1.3), (w * .62, 1.3), (w * .62, 1.76), (-w * .62, 1.76)], "back", M["glass"])
    S.line([(1.08, 1.18), (1.05, .6), (.16, .6), (.14, 1.84)], M["gap"]); S.both([(.24, 1.06), (.42, 1.06), (.42, 1.1), (.24, 1.1)], M["black"], lift=.02)
    # two stripes along the side
    S.both([(.02, .92), (2.2, .92), (2.2, .97), (.02, .97)], M["stripe1"], lift=.006); S.both([(.02, .85), (2.2, .85), (2.2, .885), (.02, .885)], M["stripe2"], lift=.006)
    # bed
    for sd in (1, -1): box(M["body"], (-1.32, sd * w * 1.02, 1.0), (2.5, .06, .5), .015); [box(M["body"], (-.3 - i * .4, sd * (w * 1.02 + .035), 1.0), (.05, .03, .46), .01) for i in range(6)]; box(M["stripe1"], (-1.32, sd * (w * 1.02 + .032), .945), (2.5, .008, .05), 0); box(M["stripe2"], (-1.32, sd * (w * 1.02 + .032), .868), (2.5, .008, .035), 0)
    box(M["body"], (-.08, 0, 1.0), (.06, w * 2.04, .5), .015); box(M["body"], (-2.56, 0, 1.0), (.06, w * 2.04, .5), .015); box(M["black"], (-1.32, 0, .76), (2.45, w * 1.98, .05), 0); box(M["dark"], (-.6, 0, .62), (3.9, .7, .14), 0)
    for sd in (1, -1): box(M["body"], (xb, sd * w * 1.07, .9), (1.12, .1, .05), .015); box(M["red"], (-2.6, sd * w * .9, .68), (.05, .2, .13), .01); box(M["amber"], (-2.605, sd * w * .7, .68), (.05, .08, .13), .01)
    [tube(M["black"], [(-.14, s2 * w * .96, 1.24), (-.14, s2 * w * .88, 1.9)], .028) for s2 in (1, -1)]; tube(M["black"], [(-.14, -w * .88, 1.9), (-.14, w * .88, 1.9)], .028); tube(M["black"], [(-.14, -w * .9, 1.58), (-.14, w * .9, 1.58)], .02)
    # face: flat, lamps beside a small grille, steel bumper
    box(M["black"], (L - .05, 0, .93), (.05, w * 1.02, .26), .02); [box(M["chrome"], (L - .025, 0, .85 + i * .055), (.03, w * .98, .016), .004) for i in range(4)]
    for sd in (1, -1): box(M["body"], (L - .07, sd * w * .7, .93), (.08, .3, .28), .03); cyl(M["chrome"], (L - .03, sd * w * .68, .94), .105, .04, "X", .01); cyl(M["lamp"], (L - .015, sd * w * .68, .94), .088, .04, "X", .012); box(M["amber"], (L - .12, sd * w * 1.0, 1.0), (.14, .1, .09), .02)
    box(M["chrome"], (L + .05, 0, .62), (.14, w * 2.1, .2), .03); box(M["chrome"], (-L - .06, 0, .56), (.1, w * 1.9, .12), .03)
    tube(M["black"], [(1.75, -w * .93, 1.16), (1.35, -w * .97, 1.2), (1.22, -w * .98, 1.3), (.93, -w * .9, 1.9), (.93, -w * .9, 2.02)], .04); box(M["black"], (.98, -w * .9, 2.06), (.16, .11, .12), .03)
    mirror(M, 1.12, w * .98, 1.34, 1.3); plates(M, L + .125, -L - .005, .62, .88)
CARS = dict(elantra=(elantra, "#E6E9ED", False), accord=(accord, "#0D0F13", True), camry=(camry, "#8E99A6", True), shas=(shas, "#E9DEC4", False), cruiser=(cruiser, "#EDEDEA", False))
def build(name, color=None):
    """One car under one empty, so it can be moved"""
    have = set(bpy.data.objects); f, col, dark = CARS[name]; M = paints(color or col, dark); M["stripe1"] = material("s1", "#8E2A1E", .4); M["stripe2"] = material("s2", "#D98A2B", .4); f(M); e = link(bpy.data.objects.new(name, None))
    for o in set(bpy.data.objects) - have - {e}:
        if o.parent is None: o.parent = e
    return e
