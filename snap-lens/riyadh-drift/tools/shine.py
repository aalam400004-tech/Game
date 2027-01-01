"""python3 shine.py carsdir [names] : mixes the passes of game_cars.py into body.png, mask.png and gloss.png. Quick, so the paint can be tuned by eye"""
import sys, os, numpy as np, cv2
from PIL import Image
D = sys.argv[1]; names = sys.argv[2].split(",") if len(sys.argv) > 2 else [n for n in os.listdir(D) if os.path.exists(f"{D}/{n}/raw.npz")]
enc = lambda x: np.where(x < .0031308, x * 12.92, 1.055 * np.clip(x, 1e-6, None) ** (1 / 2.4) - .055).clip(0, 1); half = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, -1).mean((1, 3)); st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(seed, n=512, hi=9): g = np.random.default_rng(seed); F = np.fft.fft2(g.normal(size=(n, n))); f = np.hypot(np.fft.fftfreq(n)[:, None] * n, np.fft.fftfreq(n)[None] * n); F *= np.where(f > 0, np.maximum(f, 1) ** -1.35, 0) * np.exp(-(f / hi / 4) ** 2); x = np.fft.ifft2(F).real; return ((x - x.mean()) / x.std()).astype(np.float32)
C = noise(4)
def env(n, p):
    """What a surface facing n sees: road, a bright line at the horizon with the street's buildings in it, blue sky with clouds"""
    z = n[..., 2]; e = 2 * z * np.clip(z, 0, 1) - 0 if False else z; az = np.arctan2(n[..., 1], n[..., 0]); k = lambda *q: np.stack([np.interp(e, [a for a, _ in q], [c[i] for _, c in q]) for i in range(3)], -1)
    c = k((-1, (.0, .0, .0)), (-.05, (.012, .011, .010)), (.06, (.020, .019, .018)), (.13, (.26, .25, .235)), (.24, (.19, .20, .215)), (.42, (.085, .115, .165)), (.75, (.05, .085, .145)), (1, (.06, .10, .17)))
    u = cv2.remap(C, (np.mod(p[..., 0] * 62 + n[..., 0] * 150, 512)).astype(np.float32), (np.mod(p[..., 1] * 80 + n[..., 1] * 150, 512)).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); cl = st(.1, 1.5, u) * st(.35, .7, e); c += cl[..., None] * np.array((.17, .165, .155)); return c
def calm(a, weight, lab, sig):
    """Blur inside every piece of the unwrapped car on its own, so nothing leaks between pieces"""
    from scipy import ndimage as nd; out = a.copy(); r = int(sig * 3); H, W = lab.shape
    for i, s in enumerate(nd.find_objects(lab), 1):
        if s is None: continue
        q = (slice(max(s[0].start - r, 0), s[0].stop + r), slice(max(s[1].start - r, 0), s[1].stop + r)); m = ((lab[q] == i) * weight[q]).astype(np.float32); d = cv2.GaussianBlur(m, (0, 0), sig); v = cv2.GaussianBlur(a[q] * (m[..., None] if a.ndim == 3 else m), (0, 0), sig); v = v / ((d[..., None] if a.ndim == 3 else d) + 1e-5); k = (lab[q] == i) & (d > 1e-3); out[q][k] = v[k]
    return out
def space(a, P, on, sig=1.5, h=.03):
    """Blur in the room itself (3 cm cells), so neighbours on the car stay neighbours even where the unwrapped picture is cut"""
    from scipy import ndimage as nd; o = np.array((-2.9, -1.3, -.1)); D_ = (200, 90, 74); q = ((P - o) / h); a = a if a.ndim == 3 else a[..., None]; i = np.ravel_multi_index(np.clip(np.rint(q[on]).astype(int), 0, np.array(D_) - 1).T, D_); c = nd.gaussian_filter(np.bincount(i, minlength=np.prod(D_)).reshape(D_).astype(np.float32), sig); out = np.zeros_like(a)
    for k in range(a.shape[2]): g = nd.gaussian_filter(np.bincount(i, a[on][:, k], minlength=np.prod(D_)).reshape(D_).astype(np.float32), sig); out[..., k][on] = (nd.map_coordinates(g, q[on].T, order=1) / (nd.map_coordinates(c, q[on].T, order=1) + 1e-5))
    return out
def pickup(n, white, N, P, al):
    """The pickup keeps its stripes and door lines, without the grain of the picture"""
    return cv2.bilateralFilter(cv2.medianBlur(white.astype(np.float32), 3), 7, .22, 2.5)
def plain(b, mask, ro, N, P, al, flat, form):
    """Pickup only: dark glass, paint without leftovers of the photo, and smooth metal tubes"""
    x, y, z_ = P[..., 0], P[..., 1], P[..., 2]; pc = np.repeat((flat * form)[..., None], 3, 2); on = al > .5; c = b / (b.max(-1, keepdims=True) + 1e-4)
    def put(w, col, m, r): w = w * on; old = b.mean(-1) * mask; b[:] = b * (1 - w[..., None]) + col * w[..., None]; mask[:] = ((old * (1 - w) + m * w * np.broadcast_to(col, b.shape).mean(-1)) / (b.mean(-1) + 1e-5)).clip(0, 1); ro[:] = ro * (1 - w) + r * w
    k = mask > .5; f = mask.copy(); b[~k] *= (1 - mask[~k])[:, None]; b[k] *= f[k][:, None] ** .5; mask[:] = k # a stripe's edge is dark, never pale
    beige = (mask < .6) & (b.max(-1) > .30) & (c[..., 2] < .78) & (c[..., 1] > .74); put(beige.astype(np.float32), pc, 1, .28)
    tyre = (np.hypot(y - .31, z_ - 1.25) < .42) & (mask < .1) & (b.max(-1) < .06); bar = (x > -.64) & (x < -.52) & (z_ > 1.02) & ~tyre; rail = (x < -.5) & (z_ > .95) & (z_ < 1.3) & ((np.abs(y) > .7) | (x < -2.3)) & (N[..., 2] > .5); bed = (x < -1.1) & (x > -2.45) & (np.abs(y) < .74) & (z_ > .85) & (z_ < 1.1) & (N[..., 2] < .5); strut = (x < -.5) & (x > -1.3) & (z_ > 1.06) & (np.abs(y) > .62) & ~tyre; arch = (np.abs(y) > .80) & (np.abs(np.hypot(x + 1.59, z_ - .40) - .50) < .09) & (z_ > .70); put((bar | rail | strut | arch).astype(np.float32), pc, 1, .28); put(((np.abs(y) > .55) & (x < -1.95) & (x > -2.6) & (z_ < .67) & (z_ > .40) & ((np.abs(N[..., 1]) > .6) | (z_ < .58))).astype(np.float32), np.full(3, .012), 0, .6)
    steel = np.interp(N[..., 2], (-1, -.2, .15, .3, .7, 1), (.03, .06, .10, .42, .55, .70)); tube = ((np.abs(y) > .78) & (z_ < .47) & (z_ > .25) & (np.abs(x) < 1.05)) | ((x < -2.45) & (z_ > .40) & (z_ < .66) & ((np.abs(y + .60) > .30) | (N[..., 0] > -.6))); put(tube.astype(np.float32), np.repeat(steel[..., None], 3, 2), 0, .2)
    # the windscreen: one dark pane with round corners and a black rubber edge
    near = (N[..., 0] > .45) & (N[..., 2] > .2) & (np.abs(x - (1.12 - (z_ - 1.25) * .76)) < .16) & (z_ > 1.2); hw = np.interp(z_, (1.3, 1.77), (.70, .61)); q = np.hypot(np.maximum(np.abs(y + .0) - hw + .09, 0), np.maximum(np.abs(z_ - 1.522) - .220 + .09, 0)) - .09
    edge = st(.034, .010, q) * near; put(edge, np.full(3, .012), 0, .5); pane = st(.004, -.010, q) * near; put(pane, np.array((.020, .024, .028)) * (1 + .9 * st(1.25, 1.8, z_))[..., None], 0, .04)
    # the small window behind the seats
    near = (x > -.52) & (x < -.40) & (z_ > 1.06) & (np.abs(y) < .72); put(near.astype(np.float32), pc, 1, .28); q = np.hypot(np.maximum(np.abs(y) - .56 + .07, 0), np.maximum(np.abs(z_ - 1.52) - .17 + .07, 0)) - .07; put(st(.034, .010, q) * near, np.full(3, .012), 0, .5); put(st(.004, -.010, q) * near, np.array((.020, .024, .028)) * (1 + .9 * st(1.35, 1.7, z_))[..., None], 0, .04)
    # calm edge of the side windows
    side = (np.abs(N[..., 1]) > .6) & (x > -.4) & (x < 1.02 - (z_ - 1.25) * .76) & (z_ > 1.15) & (np.abs(y) > .5) & (np.abs(y) < np.interp(z_, (1.2, 1.4, 1.6, 1.8), (.835, .80, .767, .728)) + .02) & on; lab = __import__("scipy.ndimage", fromlist=["x"]).label(on)[0]; dark = ((ro < .12) | (b.max(-1) < .10)) & side & (mask < .5); w = st(.35, .65, calm(dark.astype(np.float32), np.ones_like(al), lab, 3)) * side; room = np.array((.020, .024, .028)); mix = room * w[..., None] + pc * (1 - w[..., None]); b[side] = mix[side]; mask[side] = ((1 - w) * pc.mean(-1) / (mix.mean(-1) + 1e-4)).clip(0, 1)[side]; ro[side] = (.04 * w + .28 * (1 - w))[side]
    # the phone mixes neighbouring dots, so the colour reaches two dots into everything dark: black stays black and no pale line shows
    w = (cv2.dilate(mask.astype(np.float32), np.ones((5, 5), np.uint8)) > .5) & (b.max(-1) < .12); mask[w] = 1
PLATE = dict(camry=.715, elantra=.55, accord=.74, cruiser=.90)
BELT = dict(camry=.97, elantra=.94, accord=.95, shas=1.12, cruiser=1.16)
def hubs(n):
    """Where the axles are on the bent car (the same sum as cars.bend, for two points)"""
    d = f"/tmp/car/{n}"; f = np.load(d + "/fit.npz"); i = np.load(d + "/mesh.npz")["info"]; q = np.array([(x, i[1] * .97, i[5]) for x in (i[3], i[4])]) * f["scale3"]; A = f["at"] * (1, 0, 1) + np.abs(f["at"]) * (0, 1, 0); r = ((q[:, None] - A[None]) ** 2).sum(-1); q = q + (.01 * np.exp(-r / 2 / .81)) @ f["pull"]; return q[:, 0], float(i[5])
def sun(n, d, w): d = np.array(d) / np.linalg.norm(d); return np.clip((n * d).sum(-1), 0, 1) ** w
for n in names:
    z = {k: v.astype(np.float32) for k, v in np.load(f"{D}/{n}/raw.npz").items()}; N = z["nrm"] * 2 - 1; N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6; P = (z["pos"] - .5) * 10; ro = z["ro"][..., 0]; up = lambda a: cv2.resize(a, (1024, 1024), interpolation=cv2.INTER_LINEAR)
    lit = half(z["lit"][..., :3]); al = half(z["lit"][..., 3:])[..., 0]; pa = half((z["m1"] - z["m0"]).clip(0, 1)).mean(-1) * .70; re = half(z["m0"]).mean(-1); mask = pa / (pa + re + 1e-4)
    q = np.percentile(lit[al > .9].max(-1), 96); b = (lit / q).clip(0, 1.15); form = np.interp(N[..., 2], (-.6, -.1, .15, .45, .8, 1), (.30, .62, .82, .93, 1.04, 1.10)) * np.interp(P[..., 2], (.1, .45, .8), (.66, .90, 1.04)); m3 = mask[..., None]; bl = cv2.GaussianBlur(b.mean(-1) * (al > .5), (0, 0), 5) / (cv2.GaussianBlur((al > .5).astype(np.float32), (0, 0), 5) + 1e-3); lab = __import__("scipy.ndimage", fromlist=["x"]).label(al > .5)[0]; white = half((z["m1"] - z["m0"]).clip(0, 1)).mean(-1)
    # paint is one calm surface: smooth light, then only the thin lines on top
    N0 = N; N = space(N, P, al > .5).astype(np.float32); N = np.where(P[..., :1] < -.46, N0, N) if n == "shas" else N; N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6; form = np.interp(N[..., 2], (-.6, -.1, .15, .45, .8, 1), (.30, .62, .82, .93, 1.04, 1.10)) * np.interp(P[..., 2], (.1, .45, .8), (.66, .90, 1.04))
    pv = (al > .5) & (white > .55); li = lit.mean(-1) / (white + .05); sm = space(np.dstack([li * pv, pv.astype(np.float32)]), P, al > .5, 2.2); flat = sm[..., 0] / (sm[..., 1] + 1e-3); flat = np.where(sm[..., 1] > .03, flat, np.median(li[pv])); flat = (flat / np.percentile(flat[pv], 90)).clip(0, 1.08); white = pickup(n, white, N, P, al) if n == "shas" else white; flat = np.full_like(flat, .95) if n == "shas" else flat; top = np.percentile(white[al > .9], 90); line = (white / top).clip(0, 1); k = (mask > .5)[..., None]; b = np.where(k, np.repeat((flat * np.clip(line / (mask + 1e-3), 0, 1) ** 1.5)[..., None], 3, 2), b if n != "shas" else b * np.clip((b.mean(-1) + .01) / (bl + .01), .05, 1)[..., None] ** 1.6)
    b[(ro < .03) & (mask < .1)] *= .25; b = b * (1 - m3) + (b * form[..., None]) * m3 # deeper sides, so the shape reads
    if n == "shas": plain(b, mask, ro, N, P, al, flat, form)
    if "ph" in z and n != "shas": # every edge is our own drawing; the catalogue photo is only seen through the glass and inside the lamps, where nothing can bend
        ph, pw = half(z["ph"]), half(z["phw"]); ink = 1 - mask; pane = ink * (1 - st(.06, .12, ro)); side_ = np.abs(N[..., 1]) > .45; tail_ = N[..., 0] < -.45; see = np.clip(pw[..., 0], 0, 1) * (1 - st(.3, .7, pw[..., 1]))
        see = calm(see.astype(np.float32), np.ones_like(al), lab, 3) * st(.25, .8, see); val = ph.max(-1) + 1e-3; ph = ph * np.minimum(1, .40 / (val + .01))[..., None] ** pane[..., None]
        room = np.array((.017, .020, .023)) * (1 + 1.3 * st(.9, 1.4, P[..., 2]))[..., None]; w = (see * (side_ | (tail_ & (n == "cruiser"))))[..., None]; look = room * (1 - w) + (ph ** 1.25 * np.array((.34, .38, .40)) + .004) * w; b = b * (1 - pane[..., None]) + look * pane[..., None]
        # calm edges of the glass, and nothing left over round the plate
        ps = st(.35, .65, calm(pane.astype(np.float32), np.ones_like(al), lab, 4)); paint_ = np.repeat((flat * form)[..., None], 3, 2); off = np.clip(pane - ps, 0, 1); on_ = np.clip(ps - pane, 0, 1) * (mask > .5); b = b * (1 - off[..., None]) + paint_ * off[..., None]; b = b * (1 - on_[..., None]) + room * on_[..., None]; mask = (mask + off) * (1 - on_); ro = ro * (1 - off) + .28 * off; ro = ro * (1 - on_) + .04 * on_; ed = (ps > .01) & (ps < .99) & (mask > .01); mix = room * ps[..., None] + paint_ * (1 - ps[..., None]); b[ed] = mix[ed]; mask[ed] = ((1 - ps) * paint_.mean(-1) / (mix.mean(-1) + 1e-4)).clip(0, 1)[ed]  # the glass half of an edge stays dark, never a pale dot
        ink = 1 - mask; pane = ps
        y_, z_ = np.abs(P[..., 1]), np.abs(P[..., 2] - PLATE[n]); rim = (N[..., 0] < -.4) & (y_ < .31) & (z_ < .082) & ~((y_ < .264) & (z_ < .057)); b[rim] = paint_[rim]; mask[rim] = 1; ro[rim] = .28
        red = st(.10, .25, b[..., 0] - b[..., 1]) * ink * (1 - pane); b *= 1 + .35 * red[..., None]; sheen = w = pf = door = np.zeros_like(mask)
    elif "ph" in z: raise SystemExit("shas keeps its first pictures")
    else: door = sheen = w = pf = np.zeros_like(mask)
    shine = np.interp(ro, (.02, .10, .30, .42, .7), (1, 1, .80, .25, 0)); glass = st(.14, .07, ro) if False else 1 - st(.07, .16, ro); g = env(N, P) * (1 - .55 * door)[..., None] * (shine * (1 - .80 * w * np.clip(pf + .6 * (1 - pf), 0, 1)))[..., None]; lum = g.mean(-1, keepdims=True); g = g * (.10 + .85 * st(.10, .28, lum)) * (1 - glass[..., None] * .86); # only the bright parts of the street show in the paint, so its colour stays deep
    mir = (np.abs(P[..., 1]) > .88) & (N[..., 0] < -.5) & (P[..., 0] > .3) & (P[..., 0] < 1.5) & (P[..., 2] > .85) & (P[..., 2] < 1.45) & (mask < .3); b[mir] = (np.array((.020, .023, .028)) + np.clip(P[..., 2:] - (1.0 if n not in ("shas", "cruiser") else 1.25), 0, .1) * np.array((1.2, 1.5, 1.9)))[mir] # mirror glass: road below, sky above
    g *= np.interp(mask, (0, .5), (.75, 1 if n != "shas" else .6))[..., None]; s = .75 * sun(N, (-.50, .20, .84), 420) + .07 * sun(N, (-.50, .20, .84), 40) + .30 * sun(N, (-.80, -.35, .48), 300); g += (s * shine)[..., None] * np.array((1, .97, .90)); g += (sheen * w * pf * .55)[..., None]; g[(al < .5) | mir] = 0
    Image.fromarray((enc(b) * 255).astype(np.uint8)[::-1]).save(f"{D}/{n}/body.png", optimize=True); Image.fromarray((mask * 255).astype(np.uint8)[::-1]).save(f"{D}/{n}/mask.png", optimize=True); Image.fromarray((enc(half(g)) * 255).astype(np.uint8)[::-1]).save(f"{D}/{n}/gloss.png", optimize=True); w = f"{D}/{n}/wheel_lit.png"; os.path.exists(w) or os.rename(f"{D}/{n}/wheel.png", w); a = np.array(Image.open(w).convert("RGBA")).astype(np.float32); a[..., :3] *= .68 + .12 * a[..., :3] / 255; Image.fromarray(a.astype(np.uint8)).save(f"{D}/{n}/wheel.png"); print("SHINE", n)
