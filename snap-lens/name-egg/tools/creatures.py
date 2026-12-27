"""Our creatures. Run: python creatures.py out_dir [size] [samples] [names...]   (python with bpy and pillow)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creature_kit import *

def nuvo():  # a lavender cloud lamb: curly wool, cream face, small golden horns
    wool = melt([ball((0, 0, 1.3), (.7, .6, .6)), ball((0, .03, .56), (.44, .4, .42)), ball((-.3, -.05, 1.8), .25), ball((.3, -.05, 1.8), .25), ball((0, -.14, 1.9), .28), ball((-.62, 0, 1.5), .22), ball((.62, 0, 1.5), .22), ball((-.6, 0, 1.12), .22), ball((.6, 0, 1.12), .22), ball((.42, .4, .5), .2)], .035, 8)
    top, low = rgb("#E9DBFF"), rgb("#B49CFF"); paint(wool, lambda p, n: lerp(low, top, step(.2, 1.7, p.z)))
    wool.data.materials.append(material("wool", rough=.9, attr="Col")); fur(wool, .13, 9000, 16, rough=.03, curl=.02, bare=lambda p: 1 - .96 * (1 - step(.85, 1.12, math.hypot(p.x / .56, (p.z - 1.24) / .44))) * (p.y < -.1))
    face = ball((0, -.33, 1.24), (.56, .42, .45)); face = melt([face, ball((0, -.62, 1.1), (.2, .17, .13))], .02, 6, "face")
    cream, pink = rgb("#FFE6CF"), rgb("#FF9DB5"); paint(face, lambda p, n: lerp(cream, pink, max(blush(p, V((s * .38, -.66, 1.04)), 0) for s in (-1, 1)))); face.data.materials.append(material("skin", rough=.45, sss=.35, sheen=.5, attr="Col")); sk = Skin(face)
    for s in (-1, 1):
        eye(sk, s * .245, 1.27, .185, "#7A5BFF"); tube([(s * .5, -.18, 1.72), (s * .7, -.22, 1.95), (s * .92, -.26, 1.88), (s * .93, -.28, 1.7)], [.115, .1, .07, .025], material("horn", "#FFC75A", .25, sss=.2, coat=.7))
        ear = melt([ball((s * .92, -.24, 1.36), (.27, .1, .14), (0, s * 22, 0))], .02, 4, "ear"); paint(ear, lambda p, n: lerp(cream, pink, .7 * (1 - step(.4, .9, math.hypot((abs(p.x) - .94) / .2, (p.z - 1.35) / .12))) * (n.y < 0))); ear.data.materials.append(material("ear", rough=.5, sss=.35, attr="Col"))
        foot = ball((s * .27, -.2, .13), (.18, .24, .15), mat=material("hoof", "#FFE6CF", .4, sss=.3)); arm = ball((s * .44, -.4, .68), (.12, .13, .19), (20, s * -28, 0), material("hand", "#FFE6CF", .4, sss=.3))
    ball((0, -.785, 1.15), (.06, .035, .042), mat=material("nose", "#FF7E9E", .2, coat=.8)); smile(sk, 1.075, .085, material("line", "#7A3B55", .5))

def pip():  # a mint baby dragon with coral frills and a cream belly
    b = [ball((0, 0, 1.36), (.72, .62, .6)), ball((0, -.18, 1.14), (.62, .52, .36)), ball((0, .03, .56), (.5, .46, .5)), tube([(0, .3, .35), (.35, .62, .2), (.8, .55, .22), (1.02, .3, .5)], [.27, .2, .13, .05])]
    for s in (-1, 1): b += [ball((s * .29, -.14, .14), (.2, .27, .15)), tube([(s * .4, -.18, .82), (s * .56, -.4, .68), (s * .5, -.56, .74)], [.13, .115, .1])]
    o = melt(b, .022, 7); a, d, cream, pink = rgb("#6FE3C1"), rgb("#1FA99B"), rgb("#FFF3CF"), rgb("#FF8E8E")
    spots = [V((-.42, -.3, 1.8)), V((-.2, -.42, 1.88)), V((.46, -.25, 1.78)), V((.62, .1, 1.62)), V((.75, .52, .33))]
    def f(p, n):
        c = lerp(d, a, step(.05, 1.25, p.z)); belly = (1 - step(.82, 1, math.hypot(p.x / .36, (p.z - .55) / .42))) * step(.05, -.12, p.y); c = lerp(c, cream, belly)
        c = lerp(c, d, .7 * max(1 - step(.055, .085, (p - s).length) for s in spots)); return lerp(c, pink, max(blush(p, V((s * .44, -.6, 1.13)), 0, .6, .17) for s in (-1, 1)))
    paint(o, f); o.data.materials.append(material("skin", rough=.32, sss=.3, coat=.35, attr="Col")); sk = Skin(o); coral = material("frill", "#FF6F61", .35, sss=.45, coat=.3)
    for s in (-1, 1):
        eye(sk, s * .31, 1.33, .225, "#FFB02E", "#2A1420")
        for k, (z, l, t) in enumerate(((1.62, .42, 38), (1.4, .48, 8), (1.18, .36, -22))): r = math.radians(t); tube([(s * .6, .08, z), (s * (.6 + l * .5 * math.cos(r)), .05, z + l * .55 * math.sin(r) + .03), (s * (.6 + l * math.cos(r)), 0, z + l * math.sin(r))], [.07, .1, .045], coral)
        ball((s * .055, -.7, 1.215), (.016, .01, .02), mat=material("nostril", "#12685F", .5))
        for k in (-1, 0, 1): ball((s * .29 + k * .1, -.4, .1), (.04, .035, .035), mat=material("claw", "#FFF3CF", .25, coat=.5))
    for k, (y, z, r) in enumerate(((-.26, 1.92, .08), (-.0, 1.95, .1), (.28, 1.86, .09))): tube([(0, y, z - .06), (0, y + .04, z + r), (0, y + .1, z + r * 1.9)], [r, r * .75, .012], coral)
    grin(sk, 1.1, .12)

def lumi():  # the rare one: a midnight star fox, starlight in its fur, a glowing star on the forehead
    b = [ball((0, 0, 1.28), (.72, .6, .56)), ball((0, -.36, 1.1), (.34, .32, .24)), ball((0, .04, .58), (.44, .42, .5)), tube([(0, .32, .32), (.55, .6, .4), (.95, .45, .95), (.86, .3, 1.5)], [.16, .3, .36, .04])]
    for s in (-1, 1): b += [tube([(s * .4, .02, 1.55), (s * .54, .02, 1.95), (s * .62, .02, 2.32)], [.27, .2, .03]), ball((s * .24, -.16, .16), (.17, .24, .17)), ball((s * .3, -.4, .66), (.115, .13, .2), (24, s * -14, 0))]
    o = melt(b, .025, 6); night, dusk, glow, pale, pink = rgb("#2B2F86"), rgb("#7A5BE8"), rgb("#8CF0FF"), rgb("#F3EEFF"), rgb("#FF9AD0")
    def f(p, n):
        c = lerp(dusk, night, step(.5, 1.75, p.z)); w = 1 - step(.8, 1.05, math.hypot(p.x / .5, (p.z - 1.06) / .27)); chest = 1 - step(.7, 1.05, math.hypot(p.x / .27, (p.z - .62) / .36)); c = lerp(c, pale, max(w, chest) * step(.0, -.2, p.y))
        if p.x > .4 and p.y > .1: c = lerp(c, glow, step(.95, 1.45, p.z))
        if p.z > 1.6: inner = 1 - step(.5, 1, math.hypot((abs(p.x) - .53) / .15, (p.z - 1.9) / .3)); c = lerp(c, pink, inner * (n.y < -.2)); c = lerp(c, glow, step(2.1, 2.3, p.z))
        if p.z < .14: c = lerp(c, pale, .9)
        return lerp(c, pink, max(blush(p, V((s * .43, -.46, 1.08)), 0, .7, .15) for s in (-1, 1)))
    paint(o, f); o.data.materials.append(material("fur", rough=.75, sheen=.4, attr="Col")); sk = Skin(o)
    def bare(p):
        k = 1
        for s in (-1, 1): k = min(k, .04 + .96 * step(.2, .32, (V((p.x, 0, p.z)) - V((s * .31, 0, 1.3))).length) if p.y < 0 else 1)
        k = min(k, .12 + .88 * step(.1, .32, (p - V((0, -.68, 1.1))).length)); return k * (.45 if p.z > 1.75 and p.x < .7 or p.y < -.2 else 1) * (1.0 if p.y < .2 or p.x < .4 else 1)
    fur(o, .115, 12000, 16, rough=.018, bare=bare)
    for s in (-1, 1): eye(sk, s * .305, 1.3, .215, "#3FD9FF", "#120E33")
    ball((0, -.69, 1.17), (.065, .045, .048), mat=material("nose", "#1A1440", .15, coat=1)); smile(sk, 1.08, .085, material("line", "#3A2A6A", .5))
    p, n = sk.at(0, 1.62); star = [V((math.sin(math.pi * k / 5) * (.15 if k % 2 == 0 else .07), 0, math.cos(math.pi * k / 5) * (.15 if k % 2 == 0 else .07))) for k in range(10)]
    me = bpy.data.meshes.new("s"); me.from_pydata([V((0, -.07, 0))] + star + [V((0, .05, 0))], [], [f for k in range(10) for f in ((0, 1 + k, 1 + (k + 1) % 10), (11, 1 + (k + 1) % 10, 1 + k))]); g = link(bpy.data.objects.new("s", me)); g.location = p + n * .13; g.rotation_euler = (math.radians(-28), 0, 0); me.materials.append(material("star", "#FFE27A", .2, emit=1.1, coat=1))
        

SCALE = {"lumi": 3.15}
ALL = {"nuvo": nuvo, "pip": pip, "lumi": lumi}
if __name__ == "__main__":
    out, size, samples = sys.argv[1], int((sys.argv + ["", "512"])[2] or 512) if len(sys.argv) > 2 else 512, int(sys.argv[3]) if len(sys.argv) > 3 else 48; os.makedirs(out, exist_ok=True)
    for n in sys.argv[4:] or ALL: reset(size, samples); ALL[n](); camera(scale=SCALE.get(n, 2.9), turn=.12); render(os.path.abspath(f"{out}/{n}.png"))
