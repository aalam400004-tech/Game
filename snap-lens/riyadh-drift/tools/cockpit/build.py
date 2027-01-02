"""python build.py sedan|truck outdir : the inside of a car as light meshes, baked light in one picture.
Metres, x forward, y left, z up, zero = the driver's eye. In here y is counted from the middle of the car; the driver sits EYE to the left and everything is moved by that at the end."""
import sys, os, math, numpy as np, bpy, bmesh
from mathutils import Matrix, Vector
H = os.path.dirname(os.path.abspath(__file__)); KIND, OUT = sys.argv[1], sys.argv[2]; T = KIND == "truck"; os.makedirs(OUT, exist_ok=True)
EYE = .39 if T else .37
# colour, roughness
MAT = dict(soft=((.040, .040, .044), .6), pad=((.085, .083, .085), .6), trim=((.27, .28, .30), .3), gloss=((.010, .010, .012), .15), dark=((.006, .006, .007), .6), leather=((.13, .125, .125), .55), leather2=((.075, .073, .075), .55), roof=((.52, .51, .49), .9), floor=((.022, .022, .024), .95), rim=((.035, .034, .036), .5), stitch=((.50, .50, .50), .7), mirror=((.50, .56, .62), .2), wood=((.12, .12, .13), .35), dial=None, screen=None)
if T: MAT.update(pad=((.46, .35, .235), .6), leather=((.50, .385, .26), .55), leather2=((.40, .30, .195), .55), wood=((.11, .042, .016), .3), stitch=((.30, .22, .14), .7), roof=((.60, .56, .49), .9), floor=((.085, .065, .045), .95))
parts = []
def add(v, f, mat, grp="front", w=1., src=None, closed=True, at=None):
    parts.append(dict(v=np.asarray(v, float), f=[tuple(q) for q in f], mat=mat, grp=grp, w=w, src=src, closed=closed, at=at))
def grid(rows, mat, grp="front", w=1., at=(0, 0, 0)):
    """rows of points -> an open sheet seen from `at`; mat may be a list, one for each strip between two columns"""
    G = np.asarray(rows, float); n, m = G.shape[:2]
    def sheet(a, b, mt): add(G[:, a:b + 1].reshape(-1, 3), [(i * (b - a + 1) + j, (i + 1) * (b - a + 1) + j, (i + 1) * (b - a + 1) + j + 1, i * (b - a + 1) + j + 1) for i in range(n - 1) for j in range(b - a)], mt, grp, w, closed=False, at=at)
    if isinstance(mat, str): return sheet(0, m - 1, mat)
    a = 0
    for j in range(1, m):
        if j == m - 1 or mat[j] != mat[a]: sheet(a, j, mat[a]); a = j
def rot(ry=0, rz=0, rx=0): return np.array(Matrix.Rotation(rz, 3, "Z") @ Matrix.Rotation(ry, 3, "Y") @ Matrix.Rotation(rx, 3, "X"))
def box(c, s, mat, r=.01, seg=1, R=None, grp="front", w=1., warp=None, drop=()):
    if max(s) < .06 and mat != "rim": r = 0
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
    for q in b.verts: q.co = Vector([q.co[i] * s[i] for i in range(3)])
    if r: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(r, min(s) * .49), segments=seg, affect="EDGES", profile=.5, clamp_overlap=True)
    b.verts.index_update(); v = np.array([q.co[:] for q in b.verts]); f = [tuple(q.index for q in p.verts) for p in b.faces if not any(p.normal[abs(d) - 1] * np.sign(d) > .99 for d in drop)]; b.free()
    if warp: v = np.array([warp(*q) for q in v])
    add(v @ (np.eye(3) if R is None else R).T + np.array(c), f, mat, grp, w)
def tube(path, r, mat, n=4, grp="front", w=1., loop=False):
    P = np.asarray(path, float); m = len(P); v = []
    for i in range(m):
        d = P[(i + 1) % m] - P[i - 1] if loop else P[min(i + 1, m - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, (1, 0, 0) if loop else (0, 0, 1) if abs(d[2]) < .9 else (0, 1, 0)); a /= np.linalg.norm(a); b = np.cross(d, a)
        k = r(i / m) if callable(r) else r; v += [P[i] + k * (a * math.cos(t) + b * math.sin(t)) for t in np.arange(n) * 2 * math.pi / n]
    add(v, [(i * n + j, i * n + (j + 1) % n, ((i + 1) % m) * n + (j + 1) % n, ((i + 1) % m) * n + j) for i in range(m if loop else m - 1) for j in range(n)], mat, grp, w)
def disc(c, r, mat, R=None, n=16, grp="front", w=1., h=.004, r2=None):
    """a flat knob facing local -x"""
    R = np.eye(3) if R is None else R; a = np.arange(n) * 2 * math.pi / n; r2 = r if r2 is None else r2; v = np.array([(0, r * math.cos(t), r * math.sin(t)) for t in a] + [(-h, r2 * math.cos(t), r2 * math.sin(t)) for t in a] + [(-h, 0, 0)])
    add(v @ R.T + np.array(c), [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)], mat, grp, w)
def pic(c, wide, high, mat, R, grp="front", w=4.):
    v = np.array([(0, wide / 2, -high / 2), (0, -wide / 2, -high / 2), (0, -wide / 2, high / 2), (0, wide / 2, high / 2)]); add(v @ R.T + np.array(c), [(0, 1, 2, 3)], mat, grp, w, src=[(0, 0), (1, 0), (1, 1), (0, 1)], closed=False, at=(0, EYE, 0))
lerp = lambda a, b, t: np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
both = (1, -1)
# ---- measures of the two cabins
if T: SILL, SX, BASE, HEAD, TOPY, ROOF, RAIL, SIDE, FX, BP = -.30, .84, (1.15, -.20), (.34, .235), .70, .255, .195, .93, .96, -.34
else: SILL, SX, BASE, HEAD, TOPY, ROOF, RAIL, SIDE, FX, BP = -.165, .76, (1.22, -.155), (.33, .185), .57, .205, .135, .95, .95, -.27
WX, WZ, WR = (.49, -.335, .185) if T else (.49, -.315, .178); TILT = math.radians(27 if T else 23)
# ---- dashboard: one profile swept from door to door
ys = np.array([-1, -.9, -.72, -.5, -.3, -.17, 0, .17, .3, .4, .5, .6, .72, .9, 1]) * SX
if T: prof = [(0, 0, "soft"), (.55, -.005, "soft"), (.44, -.015, "soft"), (.415, -.04, "soft"), (.405, -.10, "wood"), (.40, -.175, "trim"), (.395, -.185, "pad"), (.35, -.225, "pad"), (.345, -.33, "pad"), (.40, -.47, "soft"), (.60, -.56, "soft")]
else: prof = [(0, 0, "soft"), (.55, -.01, "soft"), (.43, -.02, "soft"), (.395, -.045, "soft"), (.39, -.085, "trim"), (.395, -.092, "dark"), (.43, -.097, "dark"), (.43, -.147, "dark"), (.392, -.152, "trim"), (.385, -.160, "pad"), (.33, -.205, "pad"), (.325, -.30, "soft"), (.40, -.47, "soft"), (.60, -.56, "soft")]
X0 = .28
def dash(y):
    e = abs(y) / SX; b = BASE[0] - .25 * e ** 2; out = []
    for i, (x, z, _) in enumerate(prof):
        px = b if i == 0 else X0 + x + .035 * e ** 2; out.append((px, y, BASE[1] + z + .012 * (1 - e ** 2) - (.02 if i == 0 else 0)))
    return out
grid([dash(y) for y in ys], [p[2] for p in prof[:-1]], w=2.)
face = lambda y, x, z: (X0 + x + .035 * (abs(y) / SX) ** 2, y, BASE[1] + z + .012 * (1 - (y / SX) ** 2))
tube([face(y, .402, -.034) for y in ys[1:-1:2]], .0016, "stitch", 3, w=1.5)
if not T: # the air vent is one long band with slats
    for z in (-.110, -.122, -.134): tube([np.add(face(y, .400, z), 0) for y in ys[1:-1:3]], .0028, "soft", 3, w=1.5)
    for y in (-.60, -.42, -.24, -.06, .12, .60): box(face(y, .398, -.122), (.012, .007, .046), "trim", .002, w=2)
else:
    for y in (-.70, -.13, .13, .70): # four vents
        box(face(y, .398, -.095), (.03, .135, .078), "trim", .014, w=2, drop=(1,)); box(face(y, .383, -.095), (.006, .118, .062), "dark", .010, w=2, drop=(1,))
        for z in (-.113, -.095, -.077): box(face(y, .380, z), (.008, .112, .0045), "soft", 0, w=2, drop=(1,))
        box(face(y, .376, -.095), (.008, .010, .030), "trim", .002, w=2, drop=(1,))
    tube([face(-.60, .375, -.235), face(-.57, .33, -.235), face(-.35, .32, -.235), face(-.32, .36, -.235)], .014, "soft", 6, w=1.5)
# glove box edge
yy = (-.66, -.24); tube([face(yy[0], .346, -.222), face(yy[0], .338, -.315), face(yy[1], .338, -.315), face(yy[1], .346, -.222)], .0022, "dark", 3, w=1.5)
# cluster
Rt = rot(ry=math.radians(-14)); cy = EYE
if T:
    add([(.60, cy + .20, -.20), (.60, cy - .20, -.20), (.60, cy - .20, -.38), (.60, cy + .20, -.38)], [(0, 1, 2, 3)], "gloss", w=2, closed=False, at=(0, cy, 0))
    hood = [[(x, cy + .215 * math.cos(a) * (1 if abs(math.cos(a)) < .9 else 1), z0 + h * math.sin(a) ** .6) for a in np.linspace(0.001, math.pi - .001, 11)] for x, z0, h in ((.90, -.24, .035), (.66, -.25, .095), (.575, -.25, .095), (.575, -.25, .083), (.62, -.25, .078))]
    grid(hood[:3], "soft", w=2, at=(.7, cy, -1e3)); parts[-1]["at"] = ("out", (.7, cy, -.30)); grid(hood[2:], "soft", w=2, at=(.5, cy, -.35))
    pic((.598, cy, -.255), .36, .135, "dial", rot(ry=math.radians(-10)))
else:
    box((.655, cy, -.235), (.03, .335, .135), "gloss", .012, 2, Rt, w=2); pic((.6385, cy, -.231), .315, .115, "dial", Rt)
    box((.70, cy, -.172), (.17, .36, .018), "soft", .008, 2, rot(ry=math.radians(-4)), w=2)
# centre screen
Rs = rot(ry=math.radians(-10), rz=math.radians(-7)); sw, sh, sz = (.27, .165, -.215) if T else (.285, .158, -.205); sx = .60 if T else .625
box((sx + .012, .0, sz), (.022, sw + .018, sh + .018), "gloss", .008, 2, Rs, w=2); pic(np.array((sx + .012, 0, sz)) + Rs @ np.array((-.0118, 0, 0)), sw, sh, "screen", Rs)
# climate panel, console, selector, arm rest
cz = -.52 if not T else -.55
add([(.63, .125, -.36), (.63, -.125, -.36), (.50, -.125, cz), (.50, .125, cz)], [(0, 1, 2, 3)], "gloss", w=2, closed=False, at=(0, 0, 0))
Rk = rot(ry=-math.atan2(.13, abs(cz + .36)) if 0 else math.radians(-38))
for y in (-.085, .085): disc((.572, y, -.415), .021, "trim", Rk, 14, w=2, h=.018, r2=.018)
for y in (-.045, -.015, .015, .045): box((.575, y, -.415), (.008, .024, .014), "pad", .002, 1, Rk, w=2)
con = [(.50, cz), (.30, cz - .01), (.12, cz - .015), (-.02, cz + .01)]
grid([[(x, -.125, -.95), (x, -.122, z - .01), (x, -.105, z + .004), (x, .105, z + .004), (x, .122, z - .01), (x, .125, -.95)] for x, z in con], ["soft", "wood", "gloss", "wood", "soft"], w=1.5, at=("out", (.2, 0, -.9)))
box((-.17, 0, cz + .03), (.34, .225, .085), "leather", .02, 2, w=1.3); box((-.17, 0, -.76), (.34, .22, .42), "soft", .01)
tube([(.335, .035, cz), (.325, .035, cz + .07)], .009, "trim", 6, w=2); box((.318, .035, cz + .098), (.055, .045, .062), "rim", .016, 2, rot(ry=math.radians(-12)), w=2)
add([(.395, .085, cz + .0005), (.395, -.015, cz + .0005), (.25, -.015, cz - .0095), (.25, .085, cz - .0095)], [(0, 1, 2, 3)], "pad", w=1.5, closed=False, at=(0, 0, 0)); parts[-1]["v"][:, 2] += .006
for x in (.19, .10): disc((x, 0, cz - .0085), .043, "trim", rot(ry=math.radians(90)), 12, w=1.5, h=.003, r2=.041); disc((x, 0, cz - .0052), .034, "dark", rot(ry=math.radians(90)), 12, w=1.5, h=.0005)
for i in range(3): box((.445, -.06 + .06 * i, cz + .008), (.022, .04, .008), "pad", .002, w=2)
# ---- doors: the same profile along the side; the arm rest grows out of it
dp = [(.045, -.012, "pad"), (.0, 0, "soft"), (-.022, -.012, "soft"), (-.03, -.085, "wood"), (-.034, -.135, "trim"), (-.036, -.143, "leather"), (-.045, -.235, "leather"), (-.13, -.262, "pad"), (-.145, -.285, "pad"), (-.125, -.325, "pad"), (-.05, -.37, "soft"), (-.05, -.78, "soft")]
def door(xs, s, grp, ends, w=1.4):
    rows = []
    for x in xs:
        k = min(1, max(0, (ends[0] - x) / .22)) * min(1, max(0, (x - ends[1]) / .1)) ; rows.append([(x, s * (SX + (d if d > -.06 else -.05 + (d + .05) * k)), SILL + z) for d, z, _ in dp])
    grid(rows, [p[2] for p in dp[:-1]], grp, w, at=(0, 0, 0))
for s in both:
    door([FX, .74, .62, .50, .34, .12, -.08, -.17, BP], s, "front", (.72, BP)); y = s * (SX - .145)
    box((.33, s * (SX - .105), SILL - .256), (.17, .050, .008), "gloss", .003, w=2)
    for i in range(3): box((.28 + .05 * i, s * (SX - .105), SILL - .249), (.030, .018, .009), "pad", .003, w=2)
    box((.47, s * (SX - .043), SILL - .175), (.13, .012, .045), "dark", .006, w=1.5); box((.475, s * (SX - .053), SILL - .170), (.095, .012, .018), "trim", .005, w=2)
    disc((.66, s * (SX - .052), SILL - .52), .080, "pad", rot(rz=math.radians(90 * s)), 14, w=1.2, h=.004, r2=.076); disc((.66, s * (SX - .054), SILL - .52), .070, "dark", rot(rz=math.radians(90 * s)), 14, w=1.2, h=.001)
    tube([(x, s * (SX - .034), SILL - .141) for x in (.9, .5, 0, BP)], .003, "trim", 4, w=1.5)
    # sail behind the outer mirror
    add([(FX, s * (SX + .01), SILL), (.74, s * (SX + .005), SILL), (.76, s * lerp(SX, TOPY, .3), SILL + .10)], [(0, 1, 2)], "soft", closed=False, at=(0, 0, 0))
    # A pillar
    a0, a1 = np.array((FX, s * (SX - .01), SILL + .0)), np.array((HEAD[0] - .02, s * (TOPY - .02), RAIL + .04)); A = []
    for t in np.linspace(0, 1, 7):
        p = lerp(a0, a1, t) + np.array((0, 0, .035 * math.sin(math.pi * t))); A.append([p + (.075, -s * .022, .03), p + (.035, -s * .05, .012), p + (-.012, -s * .035, -.005), p + (-.045, s * .012, -.012)])
    grid(A, "roof", w=1.2, at=(0, 0, 0))
    # roof rail and sun visor and grab handle
    def rail(x0, x1, n, grp): grid([[(x, s * (TOPY + .055), RAIL - .012), (x, s * (TOPY + .02), RAIL - .012), (x, s * (TOPY - .01), RAIL + .012), (x, s * (TOPY - .06), ROOF - .028)] for x in np.linspace(x0, x1, n)], "roof", grp, .8, at=(0, 0, 0))
    rail(HEAD[0] + .01, BP - .07, 5, "front")
    box((HEAD[0] - .10, s * .34, ROOF - .030), (.155, .36, .016), "roof", .006, 1, rot(ry=math.radians(4)), w=1.2)
    if s < 0: tube([(.20, s * (TOPY - .03), RAIL + .01), (.18, s * (TOPY - .06), RAIL - .025), (.02, s * (TOPY - .06), RAIL - .025), (0, s * (TOPY - .03), RAIL + .01)], .009, "roof", 5, w=1)
    # B pillar
    grid([[(x0 + dx, s * y, z) for dx in (0, -.03, -.075, -.105)] for x0, y, z in ((BP, SX + .0, SILL - .02), (BP - .01, lerp(SX, TOPY, .5) - .005, (SILL + RAIL) / 2), (BP - .02, TOPY + .005, RAIL + .0))], "roof", w=1, at=(0, 0, 0)); parts[-1]["v"][:, 1] -= s * .0
    box((BP - .05, s * (TOPY + .045), RAIL - .09), (.03, .02, .07), "soft", .005)
    tube([(BP - .05, s * (TOPY + .035), RAIL - .09), (BP - .05, s * (SX - .035), SILL - .05)], .012, "soft", 4, w=1)
    grid([[(x, s * (SX - .035), SILL - .02), (x, s * (SX - .05), SILL - .78)] for x in (BP + .005, BP - .11)], "soft", at=(0, 0, 0))
    # outer mirror
    my, mz, mx = SX + (.20 if not T else .21), SILL + (.055 if not T else .11), .80; Rm = rot(rz=math.radians(-s * 20)); hi = .125 if not T else .19
    box((mx + .05, s * my, mz), (.10, .21 if not T else .20, hi + .02), "gloss", .03, 1, Rm, w=1.2); add(np.array([(0, q * .092, z * hi / 2) for q, z in ((1, -.75), (.75, -1), (-.75, -1), (-1, -.75), (-1, .75), (-.75, 1), (.75, 1), (1, .75))]) @ Rm.T + np.array((mx - .004, s * my, mz)), [tuple(range(8))], "mirror", w=1.5, closed=False, at=(0, 0, 0))
    box((mx + .04, s * (SX + .07), mz - .05), (.05, .12, .03), "gloss", .008)
# ---- roof and middle mirror
def roof(x0, x1, n, grp, xf=None): grid([[((xf(y) if xf and i == 0 else x), y, ROOF - .028 * (abs(y) / (TOPY - .06)) ** 2 - (.018 if xf and i == 0 else 0)) for y in np.linspace(-1, 1, 9) * (TOPY - .06)] for i, x in enumerate(np.linspace(x0, x1, n))], "roof", grp, .7, at=(0, 0, 0))
roof(HEAD[0] + .07, BP - .07, 5, "front", lambda y: HEAD[0] + .07 - .07 * (y / TOPY) ** 2)
box((HEAD[0] - .06, 0, ROOF - .012), (.17, .13, .028), "roof", .010, 1, w=1.5); [box((HEAD[0] - .07, y, ROOF - .027), (.06, .035, .006), "trim", .002, w=1.5) for y in (-.03, .03)]
mc = np.array((HEAD[0] + .085, 0, ROOF - .105)); Rm = rot(ry=math.radians(6), rz=math.radians(24)); box(mc + Rm @ np.array((.014, 0, 0)), (.030, .245, .070), "gloss", .012, 1, Rm, w=2); add(np.array([(-.0016, q * .114, z * .027) for q, z in ((1, -.5), (.92, -1), (-.92, -1), (-1, -.5), (-1, .5), (-.92, 1), (.92, 1), (1, .5))]) @ Rm.T + mc, [tuple(range(8))], "mirror", w=2, closed=False, at=(0, EYE, 0)); tube([mc + (.02, 0, .03), (HEAD[0] + .09, 0, ROOF - .015)], .009, "gloss", 5)
# ---- floor, foot wall
grid([[(x, y, z) for y in np.linspace(-SX + .05, SX - .05, 5)] for x, z in ((1.0, -.62), (.95, -.85), (.75, -.98), (.3, -1.0), (BP - .11, -1.0))], "floor", w=.6, at=(0, 0, 0))
for y, h in ((EYE - .10, .13), (EYE + .02, .07)): box((.80, y, -.80), (.02, .055 if h > .1 else .09, h), "trim" if h > .1 else "rim", .006, 1, rot(ry=math.radians(-35)), w=1)
# ---- seats
def seat(x, y, grp, head=True, W=.50, w=1.):
    box((x + .29, y, -.70), (.52, W, .16), "leather", .05, 2, rot(ry=math.radians(-6)), grp, w, lambda a, b, c: (a, b, c + (.030 * (abs(b) / (W / 2)) ** 3 if c > 0 else 0)))
    for q in both: box((x + .29, y + q * (W / 2 - .03), -.655), (.46, .075, .10), "leather2", .03, 1, rot(ry=math.radians(-6)), grp, w)
    R = rot(ry=math.radians(-14)); hh = .60 if head else .36; box((x + (0 if head else .03), y, -.38 if head else -.50), (.13, W - .02, hh), "leather", .05, 2 if head else 1, R, grp, w, lambda a, b, c: (a + .03 * (abs(b) / (W / 2)) ** 2, b * (1 - .22 * max(0, c / (hh / 2)) ** 2), c))
    for q in both if head else (): box((x + .035, y + q * (W / 2 - .045), -.42), (.13, .075, .42), "leather2", .03, 1, R, grp, w, lambda a, b, c: (a, b - q * .07 * max(0, c / .21) ** 2, c))
    for z in (-.50, -.38, -.26) if head else (): p = np.array((x, y, -.38)) + R @ np.array((.0665, 0, z + .38)); tube([p + (0, -.15, 0), p + (0, .15, 0)], .0022, "leather2", 3, grp, w)
    if head: box((x - .095, y, .02 if not T else .03), (.09, .25, .17), "leather", .04, 2, rot(ry=math.radians(-6)), grp, w); [tube([(x - .09, y + q * .05, -.06), (x - .075, y + q * .05, -.12)], .006, "trim", 4, grp) for q in both]
seat(-.24 if not T else -.20, -EYE, "front", w=1.1); seat(-.24 if not T else -.20, EYE, "front", head=False, w=.8)
def bench(x, grp, top=-.10):
    box((x + .25, 0, -.70), (.52, 1.34, .18), "leather", .05, 1, rot(ry=math.radians(-5)), grp, .8); R = rot(ry=math.radians(-20)); box((x, 0, -.41), (.14, 1.34, .62), "leather", .05, 2, R, grp, .8)
    for y in (-.24, .24): p = np.array((x, y, -.41)) + R @ np.array((.071, 0, 0)); u = R @ np.array((0, 0, 1.)); tube([p - u * .27, p + u * .26], .003, "leather2", 3, grp)
    for y in (-.44, 0, .44): box((x - .13, y, top + .01), (.085, .24, .13), "leather", .035, 1, rot(ry=math.radians(-10)), grp, .8)
def behind_floor(x, grp): grid([[(a, y, -1.0) for y in np.linspace(-SX + .05, SX - .05, 4)] for a in (BP - .11, x)], "floor", grp, .4, at=(0, 0, 0))
# ---- what is behind
if not T:
    roof(BP - .07, -1.16, 5, "rear"); bench(-1.05, "rear"); behind_floor(-.9, "rear")
    for s in both:
        door([BP - .105, -.44, -.6, -.95, -1.1], s, "rear", (-.35, -1.15), 1.); rail(BP - .07, -1.10, 4, "rear"); box((-.66, s * (SX - .043), SILL - .175), (.12, .012, .045), "dark", .006, grp="rear"); tube([(x, s * (SX - .034), SILL - .141) for x in (-.4, -.7, -1.08)], .003, "trim", 4, "rear")
        rail_ = [(-1.02, .0), (-1.20, .0)]
        grid([[lerp(a, b, t) for t in np.linspace(0, 1, 4)] for a, b in (((-1.06, s * SX, SILL - .01), (-1.02, s * (TOPY + .045), RAIL - .012)), ((-1.20, s * (SX - .01), SILL + .03), (-1.12, s * (TOPY + .01), RAIL + .012)), ((-1.45, s * (SX - .05), SILL + .075), (-1.17, s * (TOPY - .03), ROOF - .03)), ((-1.66, s * (SX - .14), SILL + .11), (-1.19, s * (TOPY - .09), ROOF - .025)))], "roof", "rear", .8, at=(0, 0, 0))
        grid([[(-1.08, s * (SX - .005), SILL), (-1.08, s * (SX - .05), -.95)], [(-1.35, s * (SX - .04), SILL + .05), (-1.35, s * (SX - .08), -.95)]], "soft", "rear", .6, at=(0, 0, 0))
    grid([[(-1.13, y, -.135) for y in np.linspace(-.70, .70, 5)], [(-1.40, y, -.115) for y in np.linspace(-.70, .70, 5)], [(-1.69 + .06 * (y / .62) ** 2, y, -.055) for y in np.linspace(-.64, .64, 5)]], "soft", "rear", .8, at=(0, 0, 0)); box((-1.60, 0, -.045), (.05, .26, .025), "soft", .006, grp="rear")
    grid([[(-1.13, y, ROOF - .002 - .028 * (y / .51) ** 2) for y in np.linspace(-.51, .51, 9)], [(-1.20, y, ROOF - .03 - .025 * (y / .51) ** 2) for y in np.linspace(-.51, .51, 9)]], "roof", "rear", .8, at=(0, 0, 0))
else:
    G = "rear_jeep"; E = -2.30; roof(BP - .07, E + .12, 6, G); bench(-1.05, G, -.02); behind_floor(E + .05, G)
    for s in both:
        door([BP - .105, -.45, -.6, -.95, -1.12], s, G, (-.4, -1.17), .9); rail(BP - .07, E + .12, 6, G); box((-.72, s * (SX - .043), SILL - .175), (.12, .012, .045), "dark", .006, grp=G)
        for x, wd in ((-1.10, .12), (-2.02, .22)): grid([[(x - dx, s * y, z) for dx in (0, wd * .3, wd * .7, wd)] for y, z in ((SX, SILL - .01), (lerp(SX, TOPY, .5), (SILL + RAIL) / 2), (TOPY + .01, RAIL))], "roof", G, .8, at=(0, 0, 0))
        grid([[(x, s * (SX - .005), SILL), (x, s * (SX - .06), SILL - .03), (x, s * (SX - .07), -.99)] for x in (-1.10, -1.7, E + .02)], "pad", G, .6, at=(0, 0, 0)); grid([[(E + .06, s * SX, SILL), (E + .01, s * .66, SILL)], [(E + .12, s * TOPY, RAIL + .01), (E + .09, s * .60, RAIL + .01)]], "roof", G, .8, at=(0, 0, 0))
    yy = np.linspace(-SX, SX, 5); grid([[(E + .01, y, -.99) for y in yy], [(E + .02, y, SILL + .10) for y in yy]], "pad", G, .6, at=(0, 0, 0)); yy = np.linspace(-TOPY, TOPY, 7); grid([[(E + .10, y, RAIL - .03) for y in yy], [(E + .13, y, ROOF - .035 * (y / TOPY) ** 2) for y in yy]], "roof", G, .8, at=(0, 0, 0))
    G = "rear_pickup"; X = BP - .115; roof(BP - .07, X - .005, 2, G); yy = np.linspace(-SX + .01, SX - .01, 7); lo, hi, wl, wh = -.185, .165, .68, .60
    grid([[(X, y, -1.0) for y in yy], [(X, y, SILL - .0) for y in yy], [(X - .01, y * .97, lo) for y in yy]], ["leather2"] * 6, G, .8, at=(0, 0, 0))
    yt = np.linspace(-TOPY - .02, TOPY + .02, 7); grid([[(X - .01, y, hi) for y in yt], [(X, y, ROOF - .03 * (y / TOPY) ** 2) for y in yt]], "roof", G, .9, at=(0, 0, 0))
    for s in both:
        rail(BP - .065, X - .014, 2, G); grid([[(X - .01, s * SX * .97, lo), (X - .01, s * wl, lo)], [(X - .01, s * (TOPY + .03), hi), (X - .01, s * wh, hi)]], "roof", G, .9, at=(0, 0, 0)); tube([(X + .004, s * wl, lo), (X + .004, s * wh, hi)], .009, "dark", 4, G)
        # the upper part of the two seat backs stands against the wall, with pleats and a low head rest
        y0 = s * .375; box((X + .035, y0, -.50), (.07, .60, .50), "leather", .03, 2, None, G, 1.1); box((X + .055, y0, -.205), (.07, .27, .115), "leather", .03, 2, None, G, 1.1)
        for dy in (-.20, .20): box((X + .068, y0 + dy, -.50), (.05, .10, .44), "leather2", .02, 1, None, G, 1.1)
        for dy in (-.07, 0, .07): tube([(X + .0705, y0 + dy, -.72), (X + .0705, y0 + dy, -.28)], .0025, "leather2", 3, G, 1.1)
        for dy in (-.05, .05): tube([(X + .05, y0 + dy, -.28), (X + .05, y0 + dy, -.24)], .006, "trim", 4, G)
    for z, y in ((lo, wl), (hi, wh)): tube([(X + .004, -y, z), (X + .004, y, z)], .009, "dark", 4, G)
# ---- steering wheel, built at zero, x = the axis, then tilted
Wp = len(parts); n = 28; flat = lambda a: WR * (1 if math.sin(a) > -.80 or T else .80 / -math.sin(a))
ring = [(0, flat(a) * math.cos(a), flat(a) * math.sin(a)) for a in np.arange(n) * 2 * math.pi / n]; tube(ring, .0155, "rim", 6, "wheel", 2.4, loop=True)
box((.028, 0, -.004), (.055, .165, .125 if not T else .145), "rim", .028, 2, None, "wheel", 2.4, lambda a, b, c: (a, b * (1 + .18 * c / .07), c))
for s in both:
    box((.014, s * .125, .002), (.016, .105, .046), "rim", .006, 1, rot(rx=s * math.radians(-4)), "wheel", 2.4); box((.004, s * .117, .002), (.006, .058, .034), "gloss", .003, 1, None, "wheel", 2.4); tube([(.005, s * .088, .028), (.005, s * .150, .022), (.005, s * .158, -.014), (.005, s * .090, -.030)], .0032, "trim", 4, "wheel", 2.4)
    for dy, dz in ((.100, .008), (.100, -.008), (.132, 0)): box((-.0005, s * dy, dz), (.005, .016, .009), "pad" if not T else "trim", .002, 1, None, "wheel", 2.4)
    if not T: box((.014, s * .040, -.108), (.014, .022, .085), "trim", .005, 1, rot(rx=s * math.radians(14)), "wheel", 2.4)
    box((.045, s * .165 * (1), .055), (.008, .05, .07), "trim", .004, 1, None, "wheel", 1.5) if 0 else None
if T: box((.014, 0, -.118), (.014, .060, .095), "gloss", .005, 1, None, "wheel", 2.4)
disc((.0002, 0, .0), .021, "trim", None, 18, "wheel", 2.4, .003, .019); disc((-.0028, 0, 0), .0165, "gloss", None, 18, "wheel", 2.4, .0005)
RW = rot(ry=TILT); OW = np.array((WX, EYE, WZ))
for p in parts[Wp:]: p["v"] = p["v"] @ RW.T + OW
tube([OW + RW @ np.array((.05, 0, 0)), OW + RW @ np.array((.30, 0, 0))], .034, "soft", 8, w=1)
for s in both: q = OW + RW @ np.array((.075, 0, 0)); tube([q + (0, s * .03, 0), q + (0, s * .10, .008), q + (-.012, s * .165, .016)], lambda t: .009 - .002 * t, "rim", 5, w=1.5)
tris = {}
for p in parts: tris[p["grp"]] = tris.get(p["grp"], 0) + sum(len(f) - 2 for f in p["f"])
if os.environ.get("COUNT"):
    import collections; c = collections.Counter(); [c.update({(p["grp"], p["mat"], len(p["f"])): sum(len(f) - 2 for f in p["f"])}) for p in parts]; print(c.most_common(40)); print(KIND, tris, sum(tris.values())); sys.exit()
print(KIND, tris, sum(tris.values()))
# ================= meshes, one picture, light
from PIL import Image, ImageDraw, ImageFilter
SIZE = int(os.environ.get("SIZE", 2048)); SPP = int(os.environ.get("SPP", 96))
def pictures():
    k = 4; w, h = 640, 236; i = Image.new("RGB", (w * k, h * k), (6, 8, 12)); d = ImageDraw.Draw(i); P = lambda cx, cy, r, a: (cx + r * math.cos(a), cy + r * math.sin(a))
    hot, cool = ((240, 242, 245), (225, 70, 45)) if T else ((70, 165, 235), (245, 246, 250))
    for cx in (150, 490):
        for r, c in ((104, (26, 30, 38)), (98, (10, 12, 17))): d.ellipse([(cx - r) * k, (118 - r) * k, (cx + r) * k, (118 + r) * k], fill=c)
        for q in range(41):
            a = math.radians(140 + 260 * q / 40); big = q % 5 == 0; c = (235, 80, 60) if cx > 300 and q > 32 else (235, 238, 242); d.line([tuple(k * z for z in P(cx, 118, 94, a)), tuple(k * z for z in P(cx, 118, 80 if big else 87, a))], fill=c, width=(5 if big else 2) * k)
        b = [(cx - 72) * k, 46 * k, (cx + 72) * k, 190 * k]
        if not T: d.arc(b, 140, 140 + (120 if cx < 300 else 95), fill=hot, width=9 * k); d.ellipse([(cx - 40) * k, 78 * k, (cx + 40) * k, 158 * k], fill=(18, 23, 32))
        a = math.radians(140 + (120 if cx < 300 else 95)); d.line([tuple(k * z for z in P(cx, 118, 12 if T else 46, a)), tuple(k * z for z in P(cx, 118, 84, a))], fill=cool, width=6 * k)
        if T: d.ellipse([(cx - 15) * k, 103 * k, (cx + 15) * k, 133 * k], fill=(40, 42, 46))
    d.rounded_rectangle([262 * k, 34 * k, 378 * k, 202 * k], 14 * k, fill=(14, 19, 28)); # the road between the dials
    d.polygon([(292 * k, 190 * k), (348 * k, 190 * k), (327 * k, 88 * k), (313 * k, 88 * k)], fill=(40, 50, 66)); d.rounded_rectangle([309 * k, 138 * k, 331 * k, 172 * k], 6 * k, fill=(225, 230, 236)); [d.line([(x * k, 190 * k), (y * k, 88 * k)], fill=(90, 190, 130), width=3 * k) for x, y in ((284, 310), (356, 330))]
    for n in range(8): d.rectangle([(284 + n * 9) * k, 56 * k, (290 + n * 9) * k, 66 * k], fill=(90, 200, 130) if n < 6 else (45, 52, 62))
    i.resize((w, h), Image.LANCZOS).save(OUT + "/dial.png")
    w, h = 640, 370; i = Image.new("RGB", (w * 2, h * 2), (22, 29, 41)); d = ImageDraw.Draw(i); R = np.random.default_rng(4)
    for x in range(-2, 12):
        for y in range(-2, 9):
            if R.random() < .85: q = [(x * 118 + y * 22 + a, y * 96 - x * 14 + b) for a, b in ((8, 8), (104, -4), (118, 78), (20, 90))]; d.polygon(q, fill=tuple(int(v) for v in np.array((31, 40, 56)) + R.integers(0, 9)))
    d.line([(150, 740), (560, 420), (700, 300), (760, -20)], fill=(70, 84, 110), width=40); d.line([(-20, 250), (700, 300), (1300, 200)], fill=(56, 68, 90), width=28); d.line([(560, 760), (560, 420), (700, 300), (760, -20)], fill=(58, 150, 245), width=18, joint="curve")
    d.polygon([(560, 440), (526, 520), (560, 502), (594, 520)], fill=(250, 250, 252)); d.rounded_rectangle([0, 0, 120, 740], 0, fill=(12, 15, 21))
    for n, c in enumerate(((70, 190, 110), (60, 140, 240), (240, 150, 50), (225, 70, 80), (150, 155, 165))): d.rounded_rectangle([30, 40 + n * 138, 90, 100 + n * 138], 16, fill=c)
    d.rounded_rectangle([860, 470, 1240, 700], 26, fill=(14, 18, 26)); d.rounded_rectangle([890, 500, 1010, 620], 14, fill=(176, 72, 52)); d.rounded_rectangle([1036, 520, 1200, 538], 9, fill=(205, 210, 218)); d.rounded_rectangle([1036, 560, 1150, 574], 7, fill=(110, 118, 130)); d.rounded_rectangle([890, 654, 1210, 662], 4, fill=(60, 68, 80)); d.rounded_rectangle([890, 654, 1030, 662], 4, fill=(240, 240, 245))
    i.resize((w, h), Image.LANCZOS).save(OUT + "/screen.png")
pictures()
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = "CYCLES"; S.cycles.samples = SPP; S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 5; S.view_settings.view_transform = "Standard"
W = S.world = bpy.data.worlds.new("w"); W.use_nodes = True; N, K = W.node_tree.nodes, W.node_tree.links; tc, sp, rp = N.new("ShaderNodeTexCoord"), N.new("ShaderNodeSeparateXYZ"), N.new("ShaderNodeValToRGB"); K.new(tc.outputs["Generated"], sp.inputs[0]); mp = N.new("ShaderNodeMath"); mp.operation = "MULTIPLY_ADD"; mp.inputs[1].default_value = mp.inputs[2].default_value = .5; K.new(sp.outputs[2], mp.inputs[0]); K.new(mp.outputs[0], rp.inputs[0]); K.new(rp.outputs[0], N["Background"].inputs[0]); e = rp.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = .47, (.34, .33, .32, 1), .53, (1, 1.02, 1.06, 1); N["Background"].inputs[1].default_value = 2.4
L = bpy.data.lights.new("s", "SUN"); L.energy = 2.2; L.angle = .5; o = bpy.data.objects.new("s", L); o.rotation_euler = Vector((-.62, .38, -.9)).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(o)
ATLAS = bpy.data.images.new("atlas", SIZE, SIZE, float_buffer=True); mats = {}
def material(a):
    if a in mats: return mats[a]
    q = mats[a] = bpy.data.materials.new(a); q.use_nodes = True; N, K = q.node_tree.nodes, q.node_tree.links; B = N["Principled BSDF"]
    if a in ("dial", "screen"):
        i = N.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(f"{OUT}/{a}.png"); u = N.new("ShaderNodeUVMap"); u.uv_map = "src"; K.new(u.outputs[0], i.inputs[0]); K.new(i.outputs[0], B.inputs["Emission Color"]); B.inputs["Emission Strength"].default_value = 1.; B.inputs["Base Color"].default_value = (0, 0, 0, 1)
    else:
        c, r = MAT[a]; B.inputs["Base Color"].default_value = (*c, 1); B.inputs["Roughness"].default_value = r; b = N.new("ShaderNodeBevel"); b.inputs[0].default_value = .012 if a.startswith("leather") else .005; b.samples = 6
        if a in ("soft", "pad", "leather", "leather2", "roof", "floor", "rim"): # grain
            n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 260; n.inputs["Detail"].default_value = 3; m = N.new("ShaderNodeMixRGB"); m.blend_type = "MULTIPLY"; m.inputs[0].default_value = 1; m.inputs[1].default_value = (*c, 1); r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = (.93, .93, .93, 1); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].color = (1.06, 1.06, 1.06, 1); r.color_ramp.elements[1].position = .7; K.new(n.outputs[0], r.inputs[0]); K.new(r.outputs[0], m.inputs[2]); K.new(m.outputs[0], B.inputs["Base Color"])
        K.new(b.outputs[0], B.inputs["Normal"])
    i = N.new("ShaderNodeTexImage"); i.image = ATLAS; i.name = "bake"; u = N.new("ShaderNodeUVMap"); u.uv_map = "uv"; K.new(u.outputs[0], i.inputs[0]); N.active = i; return q
objs = {}
for p in parts:
    b = bmesh.new(); vs = [b.verts.new(q) for q in p["v"]]; b.verts.index_update(); u = b.loops.layers.uv.new("uv"); sr = b.loops.layers.uv.new("src")
    for f in p["f"]:
        try: g = b.faces.new([vs[i] for i in f])
        except ValueError: continue
        g.smooth = True
        if p["src"]:
            for l, q in zip(g.loops, p["src"]): l[sr].uv = q
    bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); b.normal_update()
    if not p["closed"]:
        at = p["at"]; out = isinstance(at[0], str); at = Vector(at[1] if out else at); bad = sum(g.calc_area() * (1 if g.normal.dot(at - g.calc_center_median()) > 0 else -1) for g in b.faces) < 0
        if bad != out: bmesh.ops.reverse_faces(b, faces=b.faces[:])
        b.normal_update()
    me = bpy.data.meshes.new("p"); b.to_mesh(me); b.free(); me.materials.append(material(p["mat"])); me.set_sharp_from_angle(angle=.7); o = bpy.data.objects.new("p", me); S.collection.objects.link(o)
    # its own unwrapping, in metres times its weight, so all pieces fit together in one picture
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; me.uv_layers["uv"].active = True; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.); bpy.ops.object.mode_set(mode="OBJECT")
    uv = np.empty(len(me.loops) * 2); me.uv_layers["uv"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); A3 = sum(q.area for q in me.polygons); A2 = 0
    for q in me.polygons: z = uv[list(q.loop_indices)]; x, y = z.T; A2 += abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))) / 2
    uv = (uv * math.sqrt(A3 / max(A2, 1e-12)) * p["w"] * .2).ravel(); me.uv_layers["uv"].data.foreach_set("uv", uv); objs.setdefault(p["grp"], []).append(o)
G = {}
for g, l in objs.items():
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); G[g] = l[0]; l[0].name = l[0].data.name = g
for o in G.values(): o.select_set(True)
bpy.context.view_layer.objects.active = G["front"]; [o.data.uv_layers.__setattr__("active", o.data.uv_layers["uv"]) for o in G.values()]
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=.0016, shape_method="CONCAVE"); bpy.ops.object.mode_set(mode="OBJECT")
S.render.bake.margin = 6; S.render.bake.use_clear = False
def bake(names, hide=()):
    for g, o in G.items(): o.hide_render = g in hide; o.select_set(g in names)
    bpy.context.view_layer.objects.active = G[names[0]]; bpy.ops.object.bake(type="COMBINED", pass_filter={"DIRECT", "INDIRECT", "DIFFUSE", "EMIT", "COLOR"}, margin=6, use_clear=False)
if T: bake(["front", "wheel", "rear_jeep"], ("rear_pickup",)); bake(["rear_pickup"], ("rear_jeep",))
else: bake(list(G))
a = np.empty(SIZE * SIZE * 4, "f4"); ATLAS.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[::-1, :, :3]; np.save(OUT + "/bake.npy", a.astype("f2"))
for o in G.values(): o.data.uv_layers.remove(o.data.uv_layers["src"]); o.hide_render = False
# one material, the picture only
M = bpy.data.materials.new("cockpit"); M.use_nodes = True
for o in G.values(): o.data.materials.clear(); o.data.materials.append(M); o.data.polygons.foreach_set("material_index", np.zeros(len(o.data.polygons), "i4"))
for g, o in G.items():
    Z = Matrix.Translation((0, -EYE, 0))
    if g == "wheel": Q = Matrix.Translation((WX, EYE, WZ)) @ Matrix.Rotation(TILT, 4, "Y"); o.data.transform(Q.inverted()); o.matrix_world = Z @ Q
    else: o.data.transform(Z)
bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in G.values()]; bpy.ops.export_scene.gltf(filepath=f"{OUT}/cockpit_{KIND}.glb", export_format="GLB", use_selection=True, export_yup=True, export_materials="PLACEHOLDER"); print("done", KIND)
