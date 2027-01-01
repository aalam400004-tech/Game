"""python tools/take_assets.py (after make_ui.cjs): the designer's pictures and sounds in assets/ -> Assets/, light and under their names in the game"""
import os, shutil, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import imagequant
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); T = H + "/Assets/Textures/"
def light(i, name, n=256): imagequant.quantize_pil_image(i.convert("RGBA"), dithering_level=.6, max_colors=n).save(T + name + ".png", optimize=True)
for n in ("elantra", "accord", "camry", "shas", "cruiser"):
    at = lambda f: Image.open(f"{H}/assets/{n}/{f}.png")
    light(at("body"), n + "_body"); light(at("wheel").resize((128, 128), Image.Resampling.LANCZOS), n + "_wheel", 128); light(at("menu"), n + "_cut")
    at("mask").convert("L").resize((256, 256), Image.Resampling.LANCZOS).save(T + n + "_body_mask.png", optimize=True); at("menu_mask").convert("L").save(T + n + "_cut_mask.png", optimize=True)
# the shadow on the floor: the shape of the four wheels, as in hud.cjs; its picture is the box of the car with 60 more on each side (1080 wide screen), drawn at a quarter
import json, re
G0 = json.loads(re.sub(r"(\w+):", r'"\1":', re.sub(r"(?<![0-9])\.(\d)", r"0.\1", re.search(r"const G0=(\{.*?\]\]\});", open(H + "/tools/hud.cjs").read())[1])))
for n, P in G0.items():
    w, h = Image.open(f"{H}/assets/{n}/menu.png").size; W = min(890, 450 * w / h); B = W * h / w
    m = Image.new("L", (round(W + 120) // 2, round(B + 120) // 2)); ImageDraw.Draw(m).polygon([((60 + W * a) / 2, (60 + B * b) / 2) for a, b in P], fill=170); m = m.filter(ImageFilter.GaussianBlur(8)).resize((round(W + 120) // 4, round(B + 120) // 4))
    o = Image.new("LA", m.size, 16); o.putalpha(m); o.save(T + n + "_shade.png", optimize=True)
# the town and the skies
C = H + "/assets/city/"; shutil.copy(C + "city_day.png", T + "city.png"); shutil.copy(C + "city_night.png", T + "city_night.png")
for n in ("day", "sunset", "night"): light(Image.open(f"{H}/assets/sky/sky_{n}.png"), "sky_" + n)
shutil.copy(H + "/assets/ui/garage.png", T + "garage.png")
# the sounds; Lens Studio can not change the pitch, so the engine is two loops: a low one and a high one, mixed by the speed
A = H + "/Assets/Audio/"; os.makedirs(A, exist_ok=True)
for f in os.listdir(H + "/assets/sounds"):
    if f != "engine.wav": shutil.copy(f"{H}/assets/sounds/{f}", A + f)
q = wave.open(H + "/assets/sounds/engine.wav"); e = np.frombuffer(q.readframes(-1), "<i2").astype(float)
for n, k in (("engine", .8), ("engine_high", 1.6)):
    m = round(len(e) / k); x = np.interp(np.arange(m) * len(e) / m, np.arange(len(e) + 1), np.append(e, e[0]))
    with wave.open(A + n + ".wav", "wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(q.getframerate()); o.writeframes(x.astype("<i2").tobytes())
