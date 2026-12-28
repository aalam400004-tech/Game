"""Turns the renders of pieces.py into small textures: python pack_art.py renders_dir     (or: pack_art.py --ui file.png ... to shrink drawn pictures in place)"""
import sys, os, json, re
from PIL import Image
import imagequant
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "Assets", "Textures")
def save(im, path): imagequant.quantize_pil_image(im, dithering_level=1.0, max_colors=256).save(path, optimize=True)
if sys.argv[1] == "--ui":
    for f in sys.argv[2:]: save(Image.open(f).convert("RGBA"), f)
    sys.exit()
D = sys.argv[1]; src = open(os.path.join(HERE, "pieces.py")).read(); VIEW = eval(re.search(r"^VIEW = (\{.*\})", src, re.M)[1]); boxes = {}; os.makedirs(OUT, exist_ok=True)
for n in eval(re.search(r"^NAMES = (.*)$", src, re.M)[1]):
    im = Image.open(os.path.join(D, n + ".png")).convert("RGBA"); s = im.width; z, w = VIEW.get(n, (0, 2.7)); k = w / s; b = im.getbbox(); a = im.crop(b)
    boxes[n] = [round(v, 4) for v in ((b[0] - s / 2) * k, (b[1] - s / 2) * k - z, a.width * k, a.height * k)]; big = {"corn_gold": 230, "pop_face": 260}.get(n, 190); r = min(1, big / max(a.size)); save(a.resize((round(a.width * r), round(a.height * r)), Image.LANCZOS), os.path.join(OUT, n + ".png"))
json.dump(boxes, open(os.path.join(HERE, "art.json"), "w"), indent=0); print(len(boxes), "pictures", sum(os.path.getsize(os.path.join(OUT, n + ".png")) for n in boxes) // 1024, "KB")
