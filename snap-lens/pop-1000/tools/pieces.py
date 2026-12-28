"""The 3D pieces: corn kernels, popped corn, the chili. python pieces.py out_dir size samples [names...]   (python with bpy)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit

def shape(o, f):
    for v in o.data.vertices: v.co = f(v.co)
    return o
def drop(v):  # a corn kernel: round and fat on top, narrow at the bottom, a dent in the crown
    z = v.z; k = (.62 + .38 * step(-1, .35, z)); return V((v.x * .86 * k, v.y * .66 * k, z * 1.0 - .16 * math.exp(-(v.x ** 2 + v.y ** 2) / .12) * step(.4, 1, z)))
def kernel(top="#FFD52E", low="#F58A12", tip="#FFF3CF", mood="ok", gold=False):
    o = ball((0, 0, 0), 1, seg=96); shape(o, drop); a, b, c = rgb(top), rgb(low), rgb(tip); hot = rgb("#FF5A1E")
    paint(o, lambda p, n: lerp(lerp(lerp(b, a, step(-.7, .4, p.z)), c, 1 - step(-.92, -.62, p.z)), hot, .75 * (1 - step(.12, .3, min(math.hypot(p.x - .42, p.z + .13), math.hypot(p.x + .42, p.z + .13)))) * (p.y < 0)))
    o.data.materials.append(material("corn", rough=.16, sss=.35, coat=1, attr="Col", metal=.0)); sk = Skin(o)
    if gold: lit(o.data.materials[0], .35)
    for s in (-1, 1): eye(sk, s * .27, .12, .175 if mood == "ok" else .2, "#9A4A12", "#2A1208")
    if mood == "ok": smile(sk, -.12, .11, material("line", "#7A3410", .4), "smile", r=.026)
    else: grin(sk, -.16, .1)
    return o
def corn(): kernel()
def corn_hot(): kernel("#FFA21E", "#F0410F", "#FFE0A0", "wow")
def corn_gold():  # the big one: a golden star kernel with a halo of sparks
    kernel("#FFF07A", "#FFB300", "#FFFBE0", "wow", True); g = material("crown", "#FFC21F", .16, metal=.85, coat=1)
    for k in range(5): a = math.pi * 2 * k / 5 - math.pi / 2; tube([(.42 * math.cos(a), .32 * math.sin(a), .78), (.5 * math.cos(a), .4 * math.sin(a), 1.12), (.56 * math.cos(a), .44 * math.sin(a), 1.34)], [.13, .09, .03], g); ball((.57 * math.cos(a), .45 * math.sin(a), 1.4), .075, mat=material("gem", ["#FF4F8B", "#4FC3FF", "#7CE07C", "#FF4F8B", "#4FC3FF"][k], .1, coat=1))
    ball((0, 0, .8), (.52, .42, .1), mat=g)
def popped(seed, face=False, butter=.5, caramel=False):
    random.seed(seed); parts = [ball((0, 0, 0), .5)]
    n = 11
    for k in range(n):  # lobes spread evenly over a ball
        z = 1 - 2 * (k + .5) / n; r = math.sqrt(1 - z * z); a = k * 2.4 + random.uniform(-.35, .35); d = random.uniform(.46, .68); q = V((r * math.cos(a), r * math.sin(a), z)) * d
        if face and q.y < -.3 and abs(q.z) < .4: q.y *= .75
        parts.append(ball(q, random.uniform(.3, .43))); parts.append(ball(q * 1.42 + V((random.uniform(-.1, .1), random.uniform(-.1, .1), random.uniform(-.1, .1))), random.uniform(.15, .24)))
    if face: parts.append(ball((0, -.36, .02), (.5, .42, .42)))
    o = melt(parts, .028, 3)
    for v in o.data.vertices: w = noise.noise(v.co * 3.2 + V((seed, 0, 0))) * .05 + noise.noise(v.co * 8 + V((seed, 5, 0))) * .018; v.co += v.normal * (w * (.25 if face and v.co.y < -.45 and abs(v.co.x) < .5 and abs(v.co.z) < .4 else 1))
    o.data.update(); white, cream, but, hull = (rgb("#FFC24A"), rgb("#F59A1F"), rgb("#D9690F"), rgb("#8A3A08")) if caramel else (rgb("#F3E9D2"), rgb("#EFCF8E"), rgb("#F5B02E"), rgb("#B9601A")); spot = V((random.uniform(-.4, .4), -.5, -.45)) if not face else V((.6, .2, -.8))
    def f(p, n):
        d = p.length; c = lerp(cream, white, step(.55, .82, d)); c = lerp(c, but, butter * step(.1, .55, noise.noise(p * 2.1 + V((0, seed * 3.1, 0))))); c = lerp(c, but, .8 * (1 - step(.42, .6, d))); c = lerp(c, hull, .8 * (1 - step(.12, .24, (p - spot).length)))
        return cheek(c, p) if face else c
    cheek = lambda c, p: lerp(c, rgb("#FF8FA0"), max(blush(p, V((s * .4, -.72, -.1)), 0, .75, .17) for s in (-1, 1)))
    paint(o, f); m = material("pop", rough=.42, sss=.3, coat=.55 if caramel else .15, attr="Col"); o.data.materials.append(m)
    if face:
        sk = Skin(o)
        for s in (-1, 1): eye(sk, s * .24, .1, .17, "#8A4A1A", "#24100A")
        grin(sk, -.13, .12)
def pop_1(): popped(3)
def pop_2(): popped(8)
def pop_3(): popped(14, butter=.9)
def pop_face(): popped(5, True)
def gold_1(): popped(3, caramel=True)
def gold_2(): popped(8, caramel=True)
def chili():  # the rocket: a cheeky red chili flying upwards
    o = melt([tube([(0, 0, .62), (0, 0, .2), (.05, 0, -.45), (.24, 0, -.98), (.5, 0, -1.22)], [.42, .47, .36, .17, .04]), ball((0, 0, .55), (.45, .42, .3))], .02, 5); a, b = rgb("#FF4A2E"), rgb("#C8101E")
    paint(o, lambda p, n: lerp(b, a, step(-1.1, .5, p.z))); o.data.materials.append(material("chili", rough=.12, sss=.2, coat=1, attr="Col")); sk = Skin(o); g = material("stem", "#35B24A", .3, sss=.2, coat=.6)
    cap = melt([ball((0, 0, .8), (.36, .33, .13))] + [tube([(.2 * math.cos(k), .2 * math.sin(k), .84), (.4 * math.cos(k), .38 * math.sin(k), .7), (.46 * math.cos(k), .43 * math.sin(k), .52)], [.1, .09, .02]) for k in [i * 1.047 for i in range(6)]], .018, 3, "cap"); cap.data.materials.append(g); tube([(0, 0, .85), (.03, 0, 1.08), (.16, 0, 1.24)], [.1, .075, .085], g)
    for s in (-1, 1): eye(sk, s * .19, .3, .15, "#FFB52E", "#24080A")
    grin(sk, .06, .1)

NAMES = ["corn", "corn_hot", "corn_gold", "pop_1", "pop_2", "pop_3", "pop_face", "gold_1", "gold_2", "chili"]
VIEW = {"corn": (0, 2.5), "corn_hot": (0, 2.5), "corn_gold": (.2, 3.0), "chili": (0, 3.0)}   # middle height, width seen
if __name__ == "__main__":
    out, size, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); os.makedirs(out, exist_ok=True)
    for n in sys.argv[4:] or NAMES: z, w = VIEW.get(n, (0, 2.7)); reset(size, samples); globals()[n](); camera(z=z, scale=w, turn=.0, tilt=.12); render(os.path.abspath(f"{out}/{n}.png"))
