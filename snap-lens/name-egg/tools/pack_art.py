"""Turns the renders of creatures.py into small textures. python pack_art.py renders_dir      (or: pack_art.py --ui file.png ... to shrink drawn pictures in place)"""
import sys, os, json, math
from PIL import Image, ImageChops, ImageFilter
import imagequant
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "Assets", "Textures")
def save(im, path): imagequant.quantize_pil_image(im, dithering_level=1.0, max_colors=256).save(path, optimize=True)
if sys.argv[1] == "--ui":
    for f in sys.argv[2:]: save(Image.open(f).convert("RGBA"), f)
    sys.exit()
import re; src = open(os.path.join(HERE, "creatures.py")).read(); SCALE = eval(re.search(r"^SCALE = (.*)$", src, re.M)[1]); EYES = eval(re.search(r"^EYES = (.*)$", src, re.M)[1]); D = sys.argv[1]; boxes = {}
os.makedirs(OUT, exist_ok=True)
def put(name, im, x, y, size, scale):
    k = scale / size; foot = .5 + 1.15 * math.cos(math.atan(.2)) / scale; boxes[name] = [round(v, 4) for v in ((x - size / 2) * k, (y - size * foot) * k, im.width * k, im.height * k)]; save(im, os.path.join(OUT, name + ".png"))
for f in sorted(os.listdir(D)):
    n, e = os.path.splitext(f)
    if e != ".png" or n.endswith("-shut"): continue
    im = Image.open(os.path.join(D, f)).convert("RGBA"); s = im.width; b = im.getbbox(); egg = n.startswith(("egg", "shell")); put(n if egg else "creature_" + n, im.crop(b), b[0], b[1], s, SCALE.get(n, 2.9))
    shut = os.path.join(D, n + "-shut.png")
    if not egg:
        eye = Image.open(shut).convert("RGBA"); part = im   # the same size, empty outside EYES
        d = ImageChops.difference(part.convert("RGB"), eye.convert("RGB")).convert("L").filter(ImageFilter.MedianFilter(5)).point(lambda v: 255 if v > 26 else 0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2.2))
        d.paste(0, (0, 0, s, round((1 - EYES[3]) * s) + 6)); eye.putalpha(ImageChops.multiply(eye.getchannel("A"), d)); b = eye.getbbox(); put("blink_" + n, eye.crop(b), b[0], b[1], s, SCALE.get(n, 2.9))
json.dump(boxes, open(os.path.join(HERE, "art.json"), "w"), indent=0)
print(len(boxes), "pictures", sum(os.path.getsize(os.path.join(OUT, n + ".png")) for n in boxes) // 1024, "KB")
