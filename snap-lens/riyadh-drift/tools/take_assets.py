"""python tools/take_assets.py (after make_ui.cjs): the designer's pictures and sounds in assets/ -> Assets/, light and under their names in the game"""
import os, shutil, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import imagequant
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); T = H + "/Assets/Textures/"
def light(i, name, n=256): imagequant.quantize_pil_image(i.convert("RGBA"), dithering_level=.6, max_colors=n).save(T + name + ".png", optimize=True)
def photo(i, name, q=88):
    i.convert("RGB").save(T + name + ".jpg", quality=q, optimize=True, subsampling=2)
    if os.path.exists(T + name + ".png"): os.remove(T + name + ".png")
def find(f): return next((q for q in (f + ".png", f + ".jpg") if os.path.exists(q)), None)
import json, struct
from scipy import ndimage as nd
def places(glb, n=1024):
    """Where on the car every pixel of its unwrapped picture sits, in metres"""
    b = open(glb, "rb").read(); k = struct.unpack("<I", b[12:16])[0]; J = json.loads(b[20:20 + k]); B = b[28 + k:]; a = J["meshes"][0]["primitives"][0]
    def read(q, t, w): q = J["accessors"][q]; v = J["bufferViews"][q["bufferView"]]; return np.frombuffer(B, t, q["count"] * (1 if t == "<u2" else w), v.get("byteOffset", 0) + q.get("byteOffset", 0)).reshape(-1, w)
    p, u, f = read(a["attributes"]["POSITION"], "<f4", 3), read(a["attributes"]["TEXCOORD_0"], "<f4", 2) * n - .5, read(a["indices"], "<u2", 3); P = np.zeros((n, n, 3)); on = np.zeros((n, n), bool)
    for t in f:
        q = u[t]; x0, y0 = np.floor(q.min(0)).astype(int).clip(0, n - 1); x1, y1 = np.ceil(q.max(0)).astype(int).clip(0, n - 1); X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(d) < 1e-9: continue
        g = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (Y - q[0, 1])) / d; h = ((q[1, 0] - q[0, 0]) * (Y - q[0, 1]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / d; m = (g > -.02) & (h > -.02) & (g + h < 1.02); P[Y[m], X[m]] = p[t[0]] + g[m][:, None] * (p[t[1]] - p[t[0]]) + h[m][:, None] * (p[t[2]] - p[t[0]]); on[Y[m], X[m]] = True
    return P[tuple(nd.distance_transform_edt(~on, return_distances=False, return_indices=True))], on
def calm(gloss, mask, glb, soft=.07, h=.03):
    """Reflections with sharp edges (clouds, the line of the horizon) look like dents in the paint when the car moves. On the paint they are blurred in the room itself (3 cm cells), so nothing shows where the unwrapped picture is cut; glass and lights keep theirs."""
    P, on = places(glb); g, m = np.array(gloss, float), np.array(mask, float) / 255; o = P[on].min(0) - .3; D = tuple(((P[on].max(0) + .3 - o) / h).astype(int) + 1); q = (P - o) / h; i = np.ravel_multi_index(np.rint(q[on]).astype(int).T, D); at = q.reshape(-1, 3).T
    cells = lambda x: nd.map_coordinates(nd.gaussian_filter(np.bincount(i, x[on], minlength=np.prod(D)).reshape(D), soft / h), at, order=1).reshape(m.shape)
    w = cells(m) + 1e-4; s = np.dstack([cells(g[..., k] * m) / w for k in range(3)]); m = m[..., None]; return Image.fromarray((g * (1 - m) + s * m).clip(0, 255).round().astype(np.uint8))
DEEP = 1.7  # car paint is darker in its folds and on its sides than a matt body is
def paint(body, mask, deep=1.0):
    """Where paint and glass share a pixel it is half white: the paint alone, from its nearest whole pixel. Otherwise a light dashed line runs round every window"""
    b, m = (np.array(body, float) / 255) ** 2.2, np.array(mask, float) / 255; far, at = nd.distance_transform_edt(m < .97, return_indices=True); b = np.where((far < 6)[..., None] & (m > .03)[..., None], b[tuple(at)], b); return np.where((m > .03)[..., None], nd.gaussian_filter(nd.median_filter(b, (3, 3, 1)), (.6, .6, 0)) ** deep if deep > 1 else b, b)
def coat(body, mask, gloss):
    """The second layer of a car: what is not paint, and the reflections. The game draws the body in the colour of the paint and this over it, so a new colour costs nothing.
    Wanted: body x (paint where the mask is white) + gloss, in real light. For every pixel: the see-through picture that comes nearest to it for dark and for bright paint."""
    lin = lambda x: np.array(x, float) / 255; b, g, m = lin(body) ** 2.2, lin(gloss) ** 2.2, lin(mask)[..., None]; rest = (b - m * paint(body, mask)).clip(0, 1); P = (.01, .08, .3, .85); A = np.stack([(np.where(m > .03, paint(body, mask, DEEP), b) * p) ** (1 / 2.2) for p in P]); W = np.stack([(paint(body, mask, DEEP) * m * p + rest + g).clip(0, 1) ** (1 / 2.2) for p in P])
    dA, dW = A - A.mean(0), W - W.mean(0); k = ((dA * dW).sum((0, 3)) / ((dA * dA).sum((0, 3)) + 1e-5)).clip(0, 1); C = (W - A * k[..., None]).mean(0).clip(0, 1); a = np.maximum(1 - k, C.max(2)); a[a < .035] = 0; return Image.fromarray(np.dstack([(C / np.maximum(a, 1e-3)[..., None]).clip(0, 1) * 255, a * 255]).round().astype(np.uint8))
for n in ("elantra", "accord", "camry", "shas", "cruiser"):
    new = f"{H}/assets/cars2/{n}"; d = new if find(new + "/body") else f"{H}/assets/{n}"; old = lambda f: Image.open(f"{H}/assets/{n}/{f}.png"); at = lambda f, mode: Image.open(find(f"{d}/{f}")).convert(mode).resize((1024, 1024), Image.Resampling.LANCZOS)
    body = at("body", "RGB"); photo(Image.fromarray((paint(body, at("mask", "L"), DEEP if os.path.exists(d + "/parts.json") else 1) ** (1 / 2.2) * 255).round().clip(0, 255).astype(np.uint8)), n + "_body", 60); light(coat(body, at("mask", "L"), calm(at("gloss", "RGB"), at("mask", "L"), d + "/car.glb") if find(d + "/gloss") and not os.path.exists(d + "/parts.json") else Image.new("RGB", (1024, 1024))).resize((512, 512), Image.Resampling.LANCZOS), n + "_coat", 192); light(Image.open(find(d + "/wheel")).resize((128, 128), Image.Resampling.LANCZOS), n + "_wheel", 128)
    menu = lambda f: Image.open((new if os.path.exists(new + "/menu.png") else f"{H}/assets/{n}") + f"/{f}.png"); light(menu("menu"), n + "_cut", 64); menu("menu_mask").convert("L").resize((350, round(350 * menu("menu").height / 700)), Image.Resampling.LANCZOS).save(T + n + "_cut_mask.png", optimize=True)
    if os.path.exists(T + n + "_body_mask.png"): os.remove(T + n + "_body_mask.png")
q = find(H + "/assets/parked/parked"); photo(Image.open(q).resize((768, 768), Image.Resampling.LANCZOS) if q else Image.new("RGB", (64, 64), "#C9CBCB"), "parked", 70)
# the shadow on the floor: the shape of the four wheels, as in hud.cjs; its picture is the box of the car with 60 more on each side (1080 wide screen), drawn at a quarter
import json, re
G0 = json.loads(re.sub(r"(\w+):", r'"\1":', re.sub(r"(?<![0-9])\.(\d)", r"0.\1", re.search(r"const G0=(\{.*?\]\]\});", open(H + "/tools/hud.cjs").read())[1])))
for n, P in G0.items():
    own = f"{H}/assets/cars2/{n}"; mine = os.path.exists(own + "/menu.png"); P = json.load(open(own + "/car.json"))["ground"] if mine else P  # a car from bring_car.py has its own photo
    w, h = Image.open((own if mine else f"{H}/assets/{n}") + "/menu.png").size; W = min(890, 450 * w / h); B = W * h / w
    m = Image.new("L", (round(W + 120) // 2, round(B + 120) // 2)); ImageDraw.Draw(m).polygon([((60 + W * a) / 2, (60 + B * b) / 2) for a, b in P], fill=170); m = m.filter(ImageFilter.GaussianBlur(8)).resize((round(W + 120) // 4, round(B + 120) // 4))
    o = Image.new("LA", m.size, 16); o.putalpha(m); o.save(T + n + "_shade.png", optimize=True)
shutil.copy(H + "/assets/ui/garage.png", T + "garage.png")
# the sounds; Lens Studio can not change the pitch, so the engine is two loops: a low one and a high one, mixed by the speed
A = H + "/Assets/Audio/"; os.makedirs(A, exist_ok=True)
for f in os.listdir(H + "/assets/sounds"):
    if f != "engine.wav": shutil.copy(f"{H}/assets/sounds/{f}", A + f)
q = wave.open(H + "/assets/sounds/engine.wav"); e = np.frombuffer(q.readframes(-1), "<i2").astype(float)
for n, k in (("engine", .8), ("engine_high", 1.6)):
    m = round(len(e) / k); x = np.interp(np.arange(m) * len(e) / m, np.arange(len(e) + 1), np.append(e, e[0]))
    with wave.open(A + n + ".wav", "wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(q.getframerate()); o.writeframes(x.astype("<i2").tobytes())
from scipy.signal import resample
for n in ("engine", "engine_high", "skid", "end", "record", "go", "brake"):  # 16,000 steps a second are enough for a phone, a quarter lighter; the loops stay closed
    with wave.open(A + n + ".wav") as q: r = q.getframerate(); x = np.frombuffer(q.readframes(-1), "<i2").astype(float)
    with wave.open(A + n + ".wav", "wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(16000); o.writeframes(resample(x, round(len(x) * 16000 / r)).clip(-32767, 32767).astype("<i2").tobytes())
