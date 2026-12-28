"""Turns the renders of climber.py into small textures: python pack_art.py renders_dir     (or: pack_art.py --ui file.png ... to shrink drawn pictures in place)"""
import sys, os, json, re
from PIL import Image
import imagequant
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "Assets", "Textures")
def save(im, path): imagequant.quantize_pil_image(im, dithering_level=1.0, max_colors=256).save(path, optimize=True)
if sys.argv[1] == "--ui":
    for f in sys.argv[2:]: save(Image.open(f).convert("RGBA"), f)
    sys.exit()
D = sys.argv[1]; FLIP = ["climb_1", "climb_2", "slide", "fly"]  # looking the other way: a mirrored picture may vanish in Lens Studio
src = open(os.path.join(HERE, "climber.py")).read(); VIEW = eval(re.search(r"^VIEW = (\{.*\})", src, re.M)[1]); boxes = {}; os.makedirs(OUT, exist_ok=True)
for n in eval(re.search(r"^NAMES = (.*)$", src, re.M)[1]):
    im = Image.open(os.path.join(D, n + ".png")).convert("RGBA"); s = im.width; z, w = VIEW.get(n, (1.05, 3.1)); k = w / s; b = im.getbbox(); a = im.crop(b)
    boxes[n] = [round(v, 4) for v in ((b[0] - s / 2) * k, (b[1] - s / 2) * k - (z if n in VIEW else 0), a.width * k, a.height * k)]; big = {"cap": 420, "cap_gold": 420, "drop": 110, "fly": 170, "cloud": 230}.get(n, 150 if n.startswith("flag") else 280); r = min(1, big / max(a.size)); save(a.resize((round(a.width * r), round(a.height * r)), Image.LANCZOS), os.path.join(OUT, n + ".png"))
    if n in FLIP: boxes[n + "_l"] = [round(-boxes[n][0] - boxes[n][2], 4)] + boxes[n][1:]; save(a.resize((round(a.width * r), round(a.height * r)), Image.LANCZOS).transpose(Image.Transpose.FLIP_LEFT_RIGHT), os.path.join(OUT, n + "_l.png"))
json.dump(boxes, open(os.path.join(HERE, "art.json"), "w"), indent=0); print(len(boxes), "pictures", sum(os.path.getsize(os.path.join(OUT, n + ".png")) for n in boxes) // 1024, "KB")
