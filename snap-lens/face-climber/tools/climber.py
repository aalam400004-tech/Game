"""Our climber and the things on the mountain. python climber.py out_dir size samples [names...]   (python with bpy)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit

TEAL, DEEP, CREAM, PINK = "#5FE0E6", "#1A97BE", "#FFF1D8", "#FF8FA0"
def turned(objs, yaw=0, pitch=0, roll=0, at=(0, 0, 1.3)):
    """Turns a finished part (the head) around a point"""
    e = bpy.data.objects.new("pivot", None); link(e); e.location = at; bpy.context.view_layer.update()
    for o in objs:
        if o.parent is None: o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
    e.rotation_euler = Euler([math.radians(a) for a in (pitch, roll, yaw)], "XYZ"); bpy.context.view_layer.update()
def head(mood="happy", look=(0, 0)):
    """Looks towards -Y before it is turned. A fuzzy ball with a cream face, small ears and a red helmet with a lamp."""
    before = set(bpy.data.objects); b = melt([ball((0, 0, 1.38), (.68, .6, .58)), ball((0, -.3, 1.22), (.42, .32, .28))] + [ball((s * .63, .02, 1.6), (.19, .12, .19)) for s in (-1, 1)], .024, 6)
    top, low, cream, pink = rgb(TEAL), rgb(DEEP), rgb(CREAM), rgb(PINK)
    def mask(p): return (1 - step(.82, 1.02, min(math.hypot(p.x / .47, (p.z - 1.3) / .37), math.hypot((abs(p.x) - .22) / .3, (p.z - 1.46) / .28)))) * step(.0, -.2, p.y)
    def f(p, n):
        c = lerp(low, top, step(.85, 1.55, p.z)); c = lerp(c, pink, .8 * (1 - step(.06, .13, math.hypot(abs(p.x) - .65, p.z - 1.6))) * (n.y < -.2)); c = lerp(c, cream, mask(p))
        return lerp(c, pink, max(blush(p, V((s * .4, -.5, 1.17)), 0, .8, .16) for s in (-1, 1)))
    paint(b, f); b.data.materials.append(material("fur", rough=.75, sheen=.4, attr="Col")); sk = Skin(b)
    fur(b, .11, 11000, 16, rough=.02, bare=lambda p: .03 + .97 * (1 - mask(p)) * (1 - .75 * step(1.62, 1.75, p.z)))
    for s in (-1, 1): eye(sk, s * .235, 1.4, .2 if mood != "scared" else .225, "#FF9A2E", "#2A1420", look, closed=True if mood == "joy" else None)
    ball((0, -.655, 1.27), (.062, .045, .046), mat=material("nose", "#3A2233", .2, coat=1))
    if mood in ("happy", "joy"): grin(sk, 1.165, .1)
    elif mood == "scared": m = grin(sk, 1.12, .12); m.scale.z *= 1.25
    else: smile(sk, 1.15, .09, material("line", "#7A3B55", .5))
    red, white = material("helmet", "#FF3B4E", .16, coat=1), material("stripe", "#FFFFFF", .25, coat=.8); dome = ball((0, .04, 1.62), (.61, .58, .62), seg=96)
    bpy.ops.object.transform_apply(location=True, scale=True)
    for v in dome.data.vertices:
        if v.co.z < 1.66: v.co.z = 1.66 - (1.66 - v.co.z) * .06
    paint(dome, lambda p, n: rgb("#FFFFFF") if abs(p.x) < .1 else rgb("#FF3348")); dome.data.materials.append(material("shell", rough=.14, coat=1, attr="Col"))
    rim = [(.625 * math.cos(a), .04 + .585 * math.sin(a), 1.66) for a in [math.pi * 2 * k / 24 for k in range(25)]]; tube(rim, [.05] * 25, material("rim", "#D4152C", .2, coat=1), 4)
    ball((0, -.53, 1.86), (.14, .1, .14), mat=material("ring", "#4A5168", .25, metal=.7)); ball((0, -.6, 1.86), (.1, .06, .1), mat=material("lamp", "#FFF2A0", .1, emit=1.4))
    return [o for o in bpy.data.objects if o not in before]
def body(hands, feet, back=True):
    """hands and feet: [left, right] places. back: we see his back, he holds on to the wall behind him (+Y)."""
    g = 1 if back else -1; parts = [ball((0, 0, .62), (.46, .42, .48))]
    for s, h in zip((-1, 1), hands): parts.append(tube([(s * .34, 0, .86), ((s * .5 + h[0]) / 2 + s * .08, h[1] * .6, (.9 + h[2]) / 2), h], [.14, .1, .09]))
    for s, q in zip((-1, 1), feet): parts.append(tube([(s * .22, 0, .4), ((s * .3 + q[0]) / 2 + s * .07, q[1] * .5, (.3 + q[2]) / 2), q], [.18, .135, .11]))
    o = melt(parts, .024, 6); top, low = rgb(TEAL), rgb(DEEP); cream = rgb(CREAM)
    paint(o, lambda p, n: lerp(lerp(low, top, step(-.1, 1.0, p.z)), cream, (1 - step(.8, 1, math.hypot(p.x / .3, (p.z - .58) / .34))) * (p.y * g > .1)))
    o.data.materials.append(material("fur", rough=.75, sheen=.4, attr="Col")); fur(o, .07, 12000, 14, rough=.02, bare=lambda p: step(.17, .34, min((p - V(q)).length for q in list(hands) + list(feet))) * (.45 if p.y * g > .1 and math.hypot(p.x / .3, (p.z - .58) / .34) < 1 else 1))
    glove, boot, sole = material("glove", "#FFC02E", .4, sss=.2, coat=.3), material("boot", "#FF7A2E", .35, coat=.4), material("sole", "#5A3A66", .5)
    for h in hands: ball(h, (.2, .18, .2), mat=glove); cuff = V(h) + (V((0, 0, .9)) - V(h)).normalized() * .15; ball(cuff, (.15, .15, .1), mat=boot)
    for q in feet: ball(q, (.225, .24, .19), mat=boot); ball((q[0], q[1], q[2] - .12), (.215, .24, .08), mat=sole)
    if back:  # the backpack with a bedroll and a coil of rope
        p = melt([ball((x, -.52, z), (.22, .2, .22)) for x in (-.16, 0, .16) for z in (.4, .58, .76)], .02, 8, "pack"); p.data.materials.append(material("pack", "#FFB31F", .5, sheen=.2))
        ball((0, -.72, .47), (.2, .09, .15), mat=material("pocket", "#F07A12", .5)); tube([(-.36, -.55, 1.02), (0, -.6, 1.03), (.36, -.55, 1.02)], [.12, .12, .12], material("roll", "#8C5BE8", .6))
        for x in (-.17, .17): tube([(x, -.7, .9), (x, -.735, 1.02), (x, -.66, 1.13), (x, -.52, 1.15)], [.03] * 4, material("strap", "#5A3A66", .5))
    else:
        for s in (-1, 1): tube([(s * .26, -.2, 1.02), (s * .3, -.42, .8), (s * .3, -.42, .55), (s * .38, -.2, .34)], [.045] * 4, material("strap", "#FFB31F", .5))
        ball((0, .4, .7), (.32, .2, .36), mat=material("pack", "#FFB31F", .5))
def pose(hands, feet, mood, yaw, pitch=0, roll=0, back=True, look=(0, 0), lift=0):
    h = head(mood, look); turned(h, yaw, pitch, roll); body(hands, feet, back)
# he sees the wall (+Y); the head looks back over the shoulder towards us
def climb_1(): pose([(-.78, .1, 1.98), (.86, .1, 1.1)], [(-.46, .1, -.12), (.6, .1, .28)], "happy", 34, -8, 5)
def climb_2(): pose([(-.86, .1, 1.1), (.8, .1, 1.98)], [(-.6, .1, .28), (.46, .1, -.12)], "happy", 34, -8, -5)
def slide(): pose([(-.95, .1, 1.62), (-.72, .1, 2.02)], [(.3, .05, -.16), (.74, .05, .02)], "scared", 30, 0, 14, look=(.15, 0))
def falling(): pose([(-1.0, -.1, 1.6), (1.0, -.1, 1.72)], [(-.68, -.3, .02), (.62, -.35, .2)], "scared", 0, 0, 6, back=False)
def hanging(): pose([(-.2, -.1, 2.42), (.2, -.1, 2.3)], [(-.46, -.25, -.06), (.48, -.35, .12)], "scared", 0, 0, -6, back=False)
def cheer(): pose([(-.95, -.1, 1.9), (.95, -.1, 1.9)], [(-.3, -.1, -.04), (.3, -.1, -.04)], "joy", 0, -4, 0, back=False)

def noisy(o, k, f, seed=0):
    for v in o.data.vertices: v.co += v.normal * noise.noise(v.co * f + V((seed, 0, 0))) * k
    o.data.update(); return o
def snow(gold=False):
    """The snow cap for the player's head, 3.2 wide: a soft peak with drips along the front"""
    random.seed(4); parts = [ball((0, 0, .42), (1.45, .8, .52)), tube([(0, 0, .62), (.04, 0, .92), (.1, 0, 1.32), (.06, 0, 1.64)], [.72, .64, .38, .2]), tube([(-.62, 0, .4), (-.6, 0, .98)], [.55, .22]), tube([(.72, 0, .4), (.76, 0, .82)], [.5, .2]), ball((-.95, 0, .3), (.6, .6, .5)), ball((.95, 0, .3), (.6, .6, .5))]
    for x, l in ((-1.36, .62), (-1.08, .3), (-.78, .5), (-.45, .18), (-.12, .36), (.22, .14), (.52, .42), (.84, .24), (1.12, .56), (1.38, .4)): parts.append(tube([(x, -.42 * math.cos(x * .8), .25), (x * 1.02, -.56 * math.cos(x * .8), -.05), (x * 1.03, -.52 * math.cos(x * .8), -.05 - l)], [.24, .19, .1]))
    o = noisy(melt(parts, .03, 9), .05, 2.6); a, b = (rgb("#FFE36A"), rgb("#F59A0E")) if gold else (rgb("#EAF4FF"), rgb("#6FB4F2"))
    paint(o, lambda p, n: lerp(b, a, step(-.7, 1.1, p.z + .55 * n.z - .45 * abs(n.x) + .25 * noise.noise(p * 2.4)))); o.data.materials.append(material("snow", rough=.2 if gold else .55, sss=.3, coat=1 if gold else .25, metal=.35 if gold else 0, attr="Col")); 
    if gold: lit(o.data.materials[0], .25)
def cap(): snow()
def cap_gold(): snow(True)
def cloud():
    o = melt([ball((0, 0, 0), (.6, .4, .45)), ball((-.6, 0, -.1), (.42, .34, .33)), ball((.62, 0, -.08), (.46, .36, .36)), ball((.25, 0, .25), (.42, .35, .4)), ball((-.28, 0, .2), (.36, .32, .34)), ball((0, 0, -.22), (.95, .35, .2))], .025, 7)
    paint(o, lambda p, n: lerp(rgb("#A9CFF5"), rgb("#FFFFFF"), step(-.4, .2, p.z + .2 * n.z))); o.data.materials.append(material("cloud", rough=.8, sss=.3, attr="Col")); sk = Skin(o)
    for s in (-1, 1): eye(sk, s * .19, .02, .1, "#4A6A9A", "#1A2440")
    smile(sk, -.12, .06, material("line", "#5A6A9A", .5), "smile", r=.018)
def drop():
    o = ball((0, 0, 0), 1, seg=96)
    for v in o.data.vertices:
        z = v.co.z; k = math.sqrt(max(0, 1 - z * z)); r = (.62 * (1 - step(-.35, 1, z)) + .02) if z > -.35 else .62 * math.sqrt(max(0, 1 - ((z + .35) / .65) ** 2)); q = r / k if k > .001 else 0; v.co = V((v.co.x * q, v.co.y * q, z))
    o.data.update(); paint(o, lambda p, n: lerp(rgb("#1E8BFF"), rgb("#8FE6FF"), step(-.6, .5, p.z + .4 * n.x))); o.data.materials.append(material("water", rough=.05, sss=.4, coat=1, attr="Col")); lit(o.data.materials[0], .15); sk = Skin(o)
    for s in (-1, 1): eye(sk, s * .2, -.32, .15, "#1660C8", "#0A1E50")
    smile(sk, -.56, .08, material("line", "#0E3A8A", .4), "smile", r=.022)
def fly():
    """A round cheeky bee flying to the right"""
    o = ball((0, 0, 0), (.62, .5, .5), seg=192); bpy.ops.object.transform_apply(scale=True); paint(o, lambda p, n: rgb("#3A2A4A") if .02 < (-p.x + .12) % .34 < .17 and p.x < .12 else rgb("#FFC928")); o.data.materials.append(material("bee", rough=.3, sheen=.3, sss=.2, coat=.5, attr="Col")); sk = Skin(o)
    for x in (.14, .42): eye(sk, x, .08, .14, "#D8412E", "#24101A")
    smile(sk, -.13, .07, material("line", "#7A3B1A", .5), "smile", x=.29, r=.018); tube([(-.6, 0, 0), (-.74, 0, 0), (-.86, 0, .02)], [.07, .045, .006], material("sting", "#3A2A4A", .3)); wing = material("wing", "#DDF4FF", .15, coat=1, emit=.25)
    for y, t in ((-.12, 16), (.14, -14)): ball((-.12 + t * .012, y, .66), (.2, .05, .38), (0, t, 0), wing)
    for x in (.2, .4): tube([(x, -.1, .42), (x + .06, -.12, .62), (x + .16, -.14, .68)], [.02, .02, .05], material("feel", "#3A2A4A", .4))
def flag(col="#FF3348"):
    tube([(0, 0, -.9), (0, 0, 0), (0, 0, .95)], [.045, .045, .045], material("pole", "#FFE9C4", .3, coat=.6)); ball((0, 0, 1.0), .09, mat=material("knob", "#FFC21F", .15, metal=.8, coat=1))
    me = bpy.data.meshes.new("f"); N, M = 110, 72; vs = [(.03 + 1.05 * i / N, .1 * math.sin(i / N * 7) * (i / N) , .88 - .0 * i - j / M * .68 + .05 * math.sin(i / N * 6)) for i in range(N + 1) for j in range(M + 1)]; me.from_pydata(vs, [], [(i * (M + 1) + j, i * (M + 1) + j + 1, (i + 1) * (M + 1) + j + 1, (i + 1) * (M + 1) + j) for i in range(N) for j in range(M)]); o = link(bpy.data.objects.new("f", me)); active(o); bpy.ops.object.shade_smooth()
    k = o.modifiers.new("s", "SOLIDIFY"); k.thickness = .05; bpy.ops.object.modifier_apply(modifier="s"); white = rgb("#FFFFFF"); c = rgb(col)
    def peaks(p):  # two white mountains
        x, z = p.x - .53, p.z - .36 - .05 * math.sin(p.x / 1.05 * 6); return 0 < z < max(.36 - abs(x + .08) * 1.45, .24 - abs(x - .2) * 1.35)
    me.update(); paint(o, lambda p, n: white if peaks(p) else c); o.data.materials.append(material("cloth", rough=.5, sheen=.3, coat=.2, attr="Col"))
def flag_1(): flag()
def flag_2(): flag("#2E8BFF")
def flag_3(): flag("#FFB31F")
def flag_4(): flag("#1FC46A")
def flag_gold(): flag("#FF8A00")

NAMES = ["climb_1", "climb_2", "slide", "falling", "hanging", "cheer", "cap", "cap_gold", "cloud", "drop", "fly", "flag_1", "flag_2", "flag_3", "flag_4"]
VIEW = {"cap": (.45, 3.7), "cap_gold": (.45, 3.7), "cloud": (0, 2.5), "drop": (0, 2.3), "fly": (.1, 2.2), "flag_1": (0, 2.6), "flag_2": (0, 2.6), "flag_3": (0, 2.6), "flag_4": (0, 2.6)}   # middle height, width seen
if __name__ == "__main__":
    out, size, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); os.makedirs(out, exist_ok=True)
    for n in sys.argv[4:] or NAMES: z, w = VIEW.get(n, (1.05, 3.1)); reset(size, samples); globals()[n](); camera(z=z, scale=w, turn=.0, tilt=.1); render(os.path.abspath(f"{out}/{n}.png"))
