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
        

def oval(p, c, r): return math.sqrt(sum(((a - b) / k) ** 2 for a, b, k in zip(p, c, r) if k))
def cheeks(c, p, x, z, y=-.5, k=.65, r=.16, col="#FF8FA8"): return lerp(c, rgb(col), max(blush(p, V((s * x, y, z)), 0, k, r) for s in (-1, 1)))
def eyes_bare(x, z, r=.2, nose=(0, -.62, 1.1), low=.35):
    """Short fur round the eyes and mouth"""
    def f(p):
        if p.y > 0: return 1
        k = min(.04 + .96 * step(r, r + .12, math.hypot(abs(p.x) - x, p.z - z)), .12 + .88 * step(.1, .32, (p - V(nose)).length)); return k * (low + (1 - low) * step(-.35, 0, p.y))
    return f
def limbs(foot=(.25, -.16, .15), fr=(.17, .23, .16), hand=(.36, -.38, .68), hr=(.115, .13, .19), lean=16):
    return [q for s in (-1, 1) for q in (ball((s * foot[0], foot[1], foot[2]), fr), ball((s * hand[0], hand[1], hand[2]), hr, (24, s * -lean, 0)))]
def skin_of(o, f, name="fur", **k): paint(o, f); o.data.materials.append(material(name, attr="Col", **(k or dict(rough=.75, sheen=.4)))); return Skin(o)

def bun():  # a peach bunny with long ears, one of them folded, and a cotton tail
    b = [ball((0, 0, 1.12), (.68, .58, .54)), ball((0, -.36, .96), (.3, .24, .2)), ball((0, .04, .5), (.44, .42, .44)), ball((.42, .36, .42), .2),
         tube([(-.27, .02, 1.5), (-.38, .02, 1.9), (-.42, -.02, 2.32)], [.13, .19, .11]), tube([(.27, .02, 1.5), (.42, .02, 1.95), (.7, -.08, 2.08), (.9, -.16, 1.78)], [.13, .18, .17, .1])]
    o = melt(b + limbs(hand=(.34, -.38, .62)), .025, 6); top, low, white, pink = rgb("#FFC9A3"), rgb("#FF9F7E"), rgb("#FFF6EA"), rgb("#FF8CA6")
    def f(p, n):
        c = lerp(low, top, step(.1, 1.2, p.z)); c = lerp(c, white, (1 - step(.75, 1.05, min(oval((p.x, p.z), (0, .92), (.34, .24)), oval((p.x, p.z), (0, .5), (.28, .32))))) * (p.y < -.1))
        if p.x > .33 and p.y > .25: c = white
        if p.z < .13: c = white
        if n.y < -.35 and p.z > 1.62: d = abs(p.x + .4) if p.x < 0 else 9; c = lerp(c, pink, .85 * (1 - step(.06, .13, d)) * step(1.62, 1.8, p.z))
        return cheeks(c, p, .43, .95)
    sk = skin_of(o, f); fur(o, .085, 12000, 16, bare=eyes_bare(.29, 1.15, .19, (0, -.6, .97)))
    for s in (-1, 1): eye(sk, s * .29, 1.15, .205, "#C8643C", "#2A1210")
    ball((0, -.605, 1.03), (.055, .035, .04), mat=material("nose", "#FF6F8F", .2, coat=.8)); smile(sk, .955, .08, material("line", "#8A4038", .5))

def tango():  # an orange kitten with stripes and a raised tail
    b = [ball((0, 0, 1.24), (.74, .6, .56)), ball((0, -.38, 1.06), (.3, .24, .2)), ball((0, .04, .56), (.42, .42, .48)), tube([(0, .34, .3), (.5, .56, .3), (.88, .42, .7), (.8, .36, 1.2)], [.15, .14, .14, .13])]
    for s in (-1, 1): b.append(tube([(s * .42, 0, 1.52), (s * .53, 0, 1.78), (s * .6, 0, 2.02)], [.27, .17, .04]))
    o = melt(b + limbs(), .025, 6); a, d, white, pink = rgb("#FFAE45"), rgb("#E8651C"), rgb("#FFF4E0"), rgb("#FF8CA0")
    def f(p, n):
        c = lerp(rgb("#FF9630"), a, step(.2, 1.4, p.z)); st = 0
        if p.z > 1.45 and abs(p.x) < .34: st = 1 - step(.045, .075, abs(abs(p.x) - (.17 if abs(p.x) > .085 else 0)))
        if abs(p.x) > .52 and .85 < p.z < 1.6: st = max(st, 1 - step(.035, .065, abs((p.z - .15 * abs(p.x)) % .2 - .1)))
        if p.y > .12 and p.z < 1.3: st = max(st, 1 - step(.05, .08, abs((p.z + .5 * p.x) % .26 - .13)))
        c = lerp(c, d, .9 * st); c = lerp(c, white, (1 - step(.75, 1.05, min(oval((p.x, p.z), (0, 1.03), (.32, .22)), oval((p.x, p.z), (0, .56), (.26, .34))))) * (p.y < -.1))
        if p.z < .14: c = white
        if n.y < -.3 and p.z > 1.6: c = lerp(c, pink, .9 * (1 - step(.5, 1, oval((abs(p.x), p.z), (.53, 1.74), (.13, .2)))))
        return cheeks(c, p, .46, 1.02)
    sk = skin_of(o, f); fur(o, .08, 12000, 16, bare=eyes_bare(.31, 1.26, .2, (0, -.62, 1.07)))
    for s in (-1, 1): eye(sk, s * .31, 1.26, .215, "#53C76B", "#13200F")
    ball((0, -.62, 1.13), (.055, .035, .04), mat=material("nose", "#FF6F8F", .2, coat=.8)); smile(sk, 1.05, .09, material("line", "#7A3420", .5))

def sunny():  # a round yellow chick with a feather crest and little wings
    b = [ball((0, 0, .98), (.74, .64, .72)), ball((0, 0, .6), (.66, .58, .46))]
    for x, z, r in ((-.12, 1.98, 16), (0, 2.06, 0), (.13, 1.96, -18)): b.append(tube([(x * .4, 0, 1.6), (x * .8, 0, 1.8), (x * 1.6, .03, z)], [.09, .085, .035]))
    for s in (-1, 1): b.append(ball((s * .76, -.06, .8), (.15, .27, .34), (0, s * -32, 0)))
    o = melt(b, .026, 6); a, d, white = rgb("#FFE25A"), rgb("#FFB72E"), rgb("#FFF8D8")
    sk = skin_of(o, lambda p, n: cheeks(lerp(lerp(d, a, step(.2, 1.3, p.z)), white, .85 * (1 - step(.6, 1.05, oval((p.x, p.z), (0, .56), (.4, .34)))) * (p.y < 0)), p, .46, 1, -.45)); fur(o, .12, 11000, 16, rough=.03, bare=eyes_bare(.29, 1.18, .19, (0, -.65, 1.02), .5))
    for s in (-1, 1):
        eye(sk, s * .29, 1.18, .195, "#A85A22", "#24120C")
        for k in (-1, 0, 1): tube([(s * .26, -.3, .14), (s * .26 + k * .06, -.5, .09), (s * .26 + k * .13, -.62, .05)], [.065, .055, .045], material("foot", "#FF8A2B", .35, sss=.3, coat=.3))
    m = material("beak", "#FF8A2B", .28, sss=.3, coat=.5); ball((0, -.68, 1.06), (.13, .15, .065), (-8, 0, 0), m); ball((0, -.65, .985), (.09, .1, .045), (12, 0, 0), m)

def bubu():  # a blue baby whale with a water spout and a white belly
    b = [ball((0, 0, .92), (.82, .7, .7)), ball((0, -.06, .6), (.68, .6, .42)), tube([(.2, .4, .6), (.72, .6, .62), (1.02, .5, .98)], [.4, .22, .11]), ball((.86, .48, 1.2), (.2, .08, .12), (0, 28, 0)), ball((1.2, .48, 1.1), (.2, .08, .12), (0, -58, 0))]
    for s in (-1, 1): b.append(ball((s * .8, -.18, .62), (.3, .17, .1), (0, s * 34, s * -14)))
    o = melt(b, .023, 7); a, d, white = rgb("#63C2FF"), rgb("#2374E0"), rgb("#F4FBFF")
    def f(p, n):
        c = lerp(a, d, step(.7, 1.6, p.z)); lim = .62 - .3 * p.x * p.x; w = (1 - step(lim - .03, lim + .02, p.z)) * step(.35, .1, p.y); g = 1 - step(.012, .028, abs((p.x + .075) % .15 - .075)); c = lerp(c, lerp(white, rgb("#A9D8F5"), g * step(.5, .4, p.z)), w)
        for q in ((-.34, -.35, 1.5), (-.16, -.4, 1.56), (.42, -.3, 1.46)): c = lerp(c, rgb("#BFE8FF"), .8 * (1 - step(.05, .07, (p - V(q)).length)))
        return cheeks(c, p, .53, .78, -.5, .75)
    sk = skin_of(o, f, "skin", rough=.28, sss=.25, coat=.45); water = material("water", "#A8E9FF", .08, sss=.3, coat=1)
    for s in (-1, 1): eye(sk, s * .4, 1.0, .19, "#39B8FF", "#0D1830"); tube([(0, .02, 1.58), (s * .07, .02, 1.82), (s * .27, .02, 1.9), (s * .33, .02, 1.74)], [.05, .06, .07, .075], water)
    grin(sk, .78, .125); ball((0, .02, 2.02), (.075, .075, .095), mat=water)

def roro():  # a red panda with a ringed tail and white brows
    b = [ball((0, 0, 1.24), (.76, .6, .55)), ball((0, -.38, 1.05), (.29, .25, .2)), ball((0, .04, .56), (.43, .42, .48)), tube([(0, .34, .3), (.6, .6, .3), (1.0, .42, .72), (.98, .32, 1.2)], [.17, .23, .25, .1])]
    for s in (-1, 1): b += [ball((s * .56, 0, 1.68), (.22, .12, .22)), ball((s * .66, -.05, 1.1), (.2, .3, .2))]
    o = melt(b + limbs(), .025, 6); a, d, dark, white = rgb("#E8602C"), rgb("#B93A1C"), rgb("#4A1E1C"), rgb("#FFF1DE")
    def f(p, n):
        c = lerp(d, a, step(.4, 1.5, p.z)); front = p.y < -.1
        if p.y > .12 and p.x > .25 and p.z < 1.4: c = lerp(rgb("#F08A4A"), d, 1 - step(.06, .1, abs((p.z * 1.0 + p.x * .35) % .3 - .15)))
        elif p.z < .86: c = dark
        if front:
            c = lerp(c, white, 1 - step(.75, 1.05, oval((p.x, p.z), (0, 1.02), (.3, .2)))); c = lerp(c, white, 1 - step(.7, 1.05, oval((abs(p.x), p.z), (.3, 1.55), (.13, .075)))); c = lerp(c, white, 1 - step(.7, 1.05, oval((abs(p.x), p.z), (.64, 1.08), (.16, .2))))
        if p.z > 1.55 and abs(p.x) > .4: c = lerp(white, dark, (1 - step(.55, .85, oval((abs(p.x), p.z), (.56, 1.68), (.2, .2)))) * (n.y < 0))
        return c
    sk = skin_of(o, f); fur(o, .1, 12000, 16, bare=eyes_bare(.31, 1.25, .2, (0, -.63, 1.06)))
    for s in (-1, 1): eye(sk, s * .31, 1.25, .205, "#B5652A", "#1E0E0C")
    ball((0, -.63, 1.13), (.065, .045, .045), mat=material("nose", "#22100F", .15, coat=1)); smile(sk, 1.045, .085, material("line", "#4A1E1C", .5))

def inki():  # a pink jelly octopus with curled arms and a tiny bow of suckers
    b = [ball((0, 0, 1.2), (.7, .62, .68)), ball((0, 0, .72), (.52, .48, .3))]
    for k in range(7): a = math.radians(-90 + (k - 3) * 40); x, y = math.cos(a), math.sin(a); r = 1 if k % 2 else .92; b.append(tube([(x * .3, y * .3, .62), (x * .56 * r, y * .56 * r, .24), (x * .82 * r, y * .8 * r, .13), (x * .98 * r, y * .94 * r, .3)], [.2, .16, .12, .07]))
    o = melt(b, .023, 6); a, d, light = rgb("#FF8FC8"), rgb("#D94BA8"), rgb("#FFD9F0")
    def f(p, n):
        c = lerp(d, a, step(.05, 1.3, p.z)); c = lerp(c, light, .8 * step(.55, .1, p.z) * step(.1, -.6, n.z + n.y * .3))
        for x, z, r in ((-.36, 1.66, .1), (-.2, 1.78, .055), (.4, 1.62, .07)): c = lerp(c, light, .75 * (1 - step(r * .8, r, math.hypot(p.x - x, p.z - z))) * (p.y < 0))
        return cheeks(c, p, .45, 1.0, -.45, .7, .15, "#FF4F7E")
    sk = skin_of(o, f, "skin", rough=.18, sss=.5, coat=.8)
    for s in (-1, 1): eye(sk, s * .29, 1.2, .205, "#8A4DFF", "#200C2E")
    smile(sk, .985, .1, material("line", "#8A2260", .4), "smile")

def koko():  # a grey-blue koala with huge fluffy ears hugging a leaf
    b = [ball((0, 0, 1.24), (.68, .58, .55)), ball((0, .04, .56), (.46, .43, .47))]
    for s in (-1, 1): b.append(ball((s * .72, .04, 1.58), (.32, .16, .3)))
    o = melt(b + limbs(hand=(.24, -.42, .66), lean=34), .025, 6); a, d, white, pink = rgb("#B9D3E6"), rgb("#7F9CC4"), rgb("#F8FCFF"), rgb("#FFB3C6")
    def f(p, n):
        c = lerp(d, a, step(.2, 1.5, p.z)); c = lerp(c, white, (1 - step(.7, 1.05, oval((p.x, p.z), (0, .54), (.28, .34)))) * (p.y < -.1) * (p.y > -.42))
        if abs(p.x) > .5 and p.z > 1.2 and n.y < 0: c = lerp(c, lerp(pink, white, .25), 1 - step(.45, 1, oval((abs(p.x), p.z), (.74, 1.57), (.24, .22))))
        return cheeks(c, p, .43, 1.03)
    base = eyes_bare(.32, 1.27, .19, (0, -.58, 1.12)); sk = skin_of(o, f); fur(o, .1, 12000, 16, rough=.03, bare=lambda p: 1 if abs(p.x) > .55 and p.z > 1.3 else base(p))
    for s in (-1, 1): eye(sk, s * .32, 1.27, .195, "#5B7BD6", "#10141F")
    ball((0, -.6, 1.2), (.105, .075, .155), mat=material("nose", "#2E3550", .22, coat=.8)); smile(sk, .985, .075, material("line", "#3A4468", .5), "smile")
    leaf = material("leaf", "#4CC46A", .35, sss=.3, coat=.4); stem = tube([(.12, -.58, .5), (.2, -.6, .7), (.3, -.6, .86)], [.022, .022, .018], material("stem", "#2E8A4A", .5))
    for x, z, t in ((.42, .98, 40), (.2, .92, -30)): ball((x, -.6, z), (.075, .025, .17), (-10, t, 0), leaf)

def aura():  # rare: a pearl unicorn with a rainbow mane and a golden horn
    b = [ball((0, 0, 1.3), (.66, .58, .54)), ball((0, -.36, 1.1), (.36, .28, .24)), ball((0, .04, .58), (.43, .42, .46))]
    for s in (-1, 1): b.append(tube([(s * .4, .02, 1.62), (s * .52, .0, 1.84), (s * .56, -.02, 2.04)], [.15, .12, .03]))
    o = melt(b + limbs(hand=(.34, -.38, .7)), .022, 7); white, shade, pink, gold = rgb("#FFF9FF"), rgb("#D9CCFF"), rgb("#FFA8D0"), rgb("#FFC94D")
    def f(p, n):
        c = lerp(shade, white, step(.1, 1.1, p.z)); c = lerp(c, lerp(white, pink, .45), (1 - step(.7, 1.05, oval((p.x, p.z), (0, 1.07), (.33, .2)))) * (p.y < -.3))
        if n.y < -.3 and p.z > 1.66: c = lerp(c, pink, .9 * (1 - step(.4, 1, oval((abs(p.x), p.z), (.52, 1.83), (.08, .15)))))
        return cheeks(gold if p.z < .13 else c, p, .45, 1.1, -.42)
    sk = skin_of(o, f, "skin", rough=.3, sss=.25, coat=.5)
    for s in (-1, 1): eye(sk, s * .31, 1.34, .205, "#B45CFF", "#1F1038"); ball((s * .1, -.645, 1.14), (.02, .012, .026), mat=material("nostril", "#D9689C", .5))
    smile(sk, 1.0, .09, material("line", "#A84A80", .5), "smile"); horn = material("horn", "#FFCB45", .16, metal=.75, coat=1)
    for k in range(6): u = k / 5; ball((0, -.3 - .12 * u, 1.84 + .42 * u), (.105 - .085 * u, .105 - .085 * u, .062), (16, 0, 0), horn)
    cols = ["#FF6FA8", "#FFA24D", "#FFE05A", "#62E0A0", "#58B8FF", "#A477FF"]
    for k, c in enumerate(cols):
        m = material("mane", c, .3, sss=.35, coat=.6); u = k / 5; tube([(-.1 + .1 * u, -.1 + .1 * k, 1.84), (.3 + .06 * k, -.24 + .1 * k, 1.9 - .02 * k), (.66 + .035 * k, -.18 + .1 * k, 1.5 - .05 * k), (.7 + .05 * k, -.2 + .1 * k, 1.05 - .09 * k), (.86 + .04 * k, -.2 + .1 * k, .86 - .1 * k)], [.08, .12, .12, .1, .03], m)
        if k < 4: tube([(.05 - .02 * k, -.2, 1.84), (-.16 - .07 * k, -.4 + .05 * k, 1.8), (-.34 - .09 * k, -.42 + .07 * k, 1.66 - .02 * k)], [.07, .085, .025], m)
        tube([(.2, .4, .45), (.62 + .03 * k, .55, .62 + .06 * k - .1), (.95 + .02 * k, .5, .28 + .1 * k), (1.12, .45, .12 + .13 * k)], [.06, .09, .09, .02], m)

def blaze():  # rare: a golden lion cub with a mane of living flame
    b = [ball((0, -.04, 1.24), (.6, .54, .5)), ball((0, -.4, 1.06), (.28, .22, .19)), ball((0, .04, .56), (.42, .4, .46)), tube([(0, .34, .3), (.55, .55, .28), (.9, .45, .62)], [.1, .08, .07])]
    for s in (-1, 1): b.append(ball((s * .42, -.12, 1.7), (.16, .09, .16)))
    o = melt(b + limbs(), .024, 6); a, d, white = rgb("#FFD062"), rgb("#F59A28"), rgb("#FFF6DC")
    def f(p, n):
        c = lerp(d, a, step(.1, 1.3, p.z)); c = lerp(c, white, (1 - step(.7, 1.05, min(oval((p.x, p.z), (0, 1.04), (.3, .21)), oval((p.x, p.z), (0, .56), (.26, .33))))) * (p.y < -.1))
        if p.z > 1.6 and abs(p.x) > .3 and n.y < 0: c = lerp(c, rgb("#FF7A4D"), .8 * (1 - step(.4, .9, oval((abs(p.x), p.z), (.42, 1.7), (.12, .12)))))
        return cheeks(c, p, .4, 1.03, -.45)
    sk = skin_of(o, f); fur(o, .06, 11000, 14, bare=eyes_bare(.27, 1.26, .19, (0, -.62, 1.07)))
    for s in (-1, 1): eye(sk, s * .27, 1.26, .195, "#FF7A1F", "#2A0E08")
    ball((0, -.61, 1.13), (.06, .04, .042), mat=material("nose", "#B8452E", .2, coat=.8)); grin(sk, 1.01, .085)
    def flame(at, d, l, r, twist):
        d = V(d).normalized(); side = V((-d.z, 0, d.x)) * twist; fire = melt([tube([V(at), V(at) + d * l * .45 + side * l * .16, V(at) + d * l * .8 - side * l * .1, V(at) + d * l * 1.1 + side * l * .06], [r, r * 1.05, r * .55, .012])], .018, 3, "fire")
        root = V(at); col = [rgb(c) for c in ("#FFE04A", "#FFA21F", "#FF6A1A", "#F03A12")]
        paint(fire, lambda p, n: (lambda u: lerp(col[min(2, int(u))], col[min(2, int(u)) + 1], u - min(2, int(u))))(max(0, min(3, (p - root).dot(d) / l * 3)))); m = material("fire", rough=.35, sss=.4, coat=.5, attr="Col"); t = m.node_tree; t.links.new(t.nodes["Attribute"].outputs["Color"], t.nodes["Principled BSDF"].inputs["Emission Color"]); t.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = .35; fire.data.materials.append(m)
    for k in range(17): a = math.radians(-52 + k * 284 / 16); x, z = math.cos(a), math.sin(a); flame((x * .5, .08, 1.24 + z * .42), (x, 0, z + .28), .5 + .13 * (k % 2) + .12 * max(0, z), .17, 1 if k % 2 else -1)
    for k in range(11): a = math.radians(-20 + k * 22); x, z = math.cos(a), math.sin(a); flame((x * .42, -.12, 1.3 + z * .36), (x, 0, z + .3), .36 + .06 * (k % 2), .13, -1 if k % 2 else 1)
    for k in range(3): flame((.9, .45, .62), ((-.35, 0, 1), (.1, 0, 1), (.6, 0, .8))[k], .4, .12, 1)

EYES = (.2, .8, .42, .68)
RARE = ["lumi", "aura", "blaze"]
ALL = {f.__name__: f for f in (nuvo, pip, bun, tango, sunny, bubu, roro, inki, koko, lumi, aura, blaze)}
SCALE = {"lumi": 3.15, "nuvo": 2.9, "roro": 3.05, "bubu": 3.0, "blaze": 3.1, "aura": 3.0, "inki": 2.9}
def egg(cut=None, thick=.05):
    front = cut == "front"; cut = "low" if front else cut   # front: only the near side of the lower half, drawn over the creature
    """Our egg: pearl with soft spots. cut: None whole, "low" or "top" for the two broken halves"""
    zig = lambda a: 1.62 + .13 * (1 - 2 * abs((a / (2 * math.pi) * 9 + .2) % 1 * 2 - 1)) + .03 * math.sin(3 * a + 1); nu, nv = 320, 260; vs, fs = [], []   # zig: angle from the top, where the shell breaks
    spots = []; random.seed(5)
    while len(spots) < 34:
        a, b, r = random.uniform(0, 6.283), math.acos(random.uniform(-.92, .93)), random.uniform(.09, .24) * (1 - .55 * len(spots) / 34); q = V((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
        if all((q - o).length > r + k + .055 for o, k, _ in spots): spots.append((q, r, rgb(["#FF7FB2", "#5CC4FF", "#A583FF", "#FFBE3D", "#5BDDAA"][len(spots) % 5])))
    def at(a, t, k=1): x = .8 * (1 - .13 * math.cos(t)) * k; return V((math.sin(t) * math.cos(a) * x, math.sin(t) * math.sin(a) * x, 1.03 + 1.03 * k * math.cos(t)))
    sides = [(1, 0)] if cut is None else [(1, 0), (1 - thick, 1)]; angle = []
    for k, _ in sides:
        for j in range(nv + 1):
            for i in range(nu): a = 2 * math.pi * i / nu; lo, hi = {None: (0, math.pi), "top": (0, zig(a)), "low": (zig(a), math.pi)}[cut]; t = lo + (hi - lo) * j / nv; vs.append(at(a, t, k)); angle.append((a, t, k))
    row = lambda s, j, i: s * (nv + 1) * nu + j * nu + i % nu
    for s, _ in enumerate(sides): fs += [((row(s, j, i), row(s, j + 1, i), row(s, j + 1, i + 1), row(s, j, i + 1)) if s == 0 else (row(s, j, i + 1), row(s, j + 1, i + 1), row(s, j + 1, i), row(s, j, i))) for j in range(nv) for i in range(nu)]
    if cut: j = nv if cut == "top" else 0; fs += [(row(0, j, i), row(0, j, i + 1), row(1, j, i + 1), row(1, j, i)) for i in range(nu)]
    if front: fs = [f for f in fs if sum(vs[i][1] for i in f) / 4 < .02 and (f[0] < (nv + 1) * nu or f[2] < (nv + 1) * nu)]
    me = bpy.data.meshes.new("egg"); me.from_pydata(vs, [], fs); me.polygons.foreach_set("material_index", [int(f[0] >= (nv + 1) * nu) for f in fs]); o = link(bpy.data.objects.new("egg", me)); active(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=.0001); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode="OBJECT"); bpy.ops.object.shade_smooth_by_angle(angle=.9)
    top, low = rgb("#FFEFD2"), rgb("#F2BFD9")
    def f(p, n):
        q = V((p.x / .8, p.y / .8, (p.z - 1.03) / 1.03))
        c = lerp(low, top, step(.1, 1.5, p.z)); u = q.normalized()
        for s, r, col in spots: c = lerp(c, col, .92 * (1 - step(r * .93, r, (u - s).length)))
        return c
    paint(o, f); o.data.materials.append(material("shell", rough=.3, sss=.12, coat=.6, attr="Col")); o.data.materials.append(material("inside", "#FFDFA8", .6))
EGG = {"shell_front": "front", "egg": None, "shell_low": "low", "shell_top": "top"}
if __name__ == "__main__":
    import creature_kit
    out, size, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); os.makedirs(out, exist_ok=True)
    for n in sys.argv[4:] or [*ALL, *EGG]:
        n, _, shut = n.partition("-"); creature_kit.BLINK = bool(shut); reset(size, samples); egg(EGG[n]) if n in EGG else ALL[n](); camera(z=1.15, scale=SCALE.get(n, 2.9), turn=.12)
        if shut: r = bpy.context.scene.render; r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = EYES   # only the part that changes
        render(os.path.abspath(f"{out}/{n}{'-shut' if shut else ''}.png"))
