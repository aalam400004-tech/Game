"""Assets/Textures/palette.png: every colour of the drawing in one picture, so that a whole drawing is one mesh.
Upright stripes of CELL pixels: first the lines (Palette.ts: LINES) with the rough edges of wax, then the same ones plain, then the fills. python3 tools/make_palette.py"""
import json, math, random, re
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent
layout = (root / "Assets/Scripts/Layout.ts").read_text()
CELL, TALL = 40, 128
tint = json.loads(re.search(r"TINT: .*?= ({.*?});", layout).group(1))
free = json.loads(re.search(r"FREE = (\[.*?\])", layout).group(1))
fill = {k: v for k, v in re.findall(r'(\w+): "(#\w+)"', re.search(r"FILL = {(.*?)}", layout).group(1))}
lines = list(dict.fromkeys(list(tint.values()) + free))
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
solid = [(*rgb(c), 255) for c in lines + [fill["white"], fill["skin"], fill["hair"], fill["mouth"], "#FF6F91", fill["lips"]]] + [(*rgb("#FF9A9A"), 190)]
# Wax: the line itself is the inner 1 / 1.4 of the stripe (Sketch.ts makes it that much wider), its edges are ragged. The last row fits to the first.
random.seed(7)
S = 4
grain = Image.new("L", ((CELL - 4) * S, TALL * S))
pen = ImageDraw.Draw(grain)
waves = [[(n, random.uniform(0.4, 1) * 0.036, random.uniform(0, 6.3)) for n in (3, 7, 13, 21, 30)] for _ in (0, 1)]
for y in range(grain.height):
    a, b = (sum(k * math.sin(n * 2 * math.pi * y / grain.height + p) for n, k, p in w) for w in waves)
    pen.line([((0.15 + a) * grain.width, y), ((0.85 + b) * grain.width, y)], 255)
for _ in range(46):  # small bare spots
    x, y, r = random.uniform(0.12, 0.88) * grain.width, random.uniform(0, grain.height), random.uniform(1, 3.2) * S / 2
    pen.ellipse([x - r, y - r, x + r, y + r], 90)
grain = grain.resize((CELL - 4, TALL), Image.Resampling.LANCZOS)
out = Image.new("RGBA", (CELL * (len(lines) + len(solid)), TALL), (255, 255, 255, 0))
for i, c in enumerate(lines):
    out.paste((*rgb(c), 0), (CELL * i, 0, CELL * (i + 1), TALL))  # the colour goes on under the clear edge
    cell = Image.new("RGBA", grain.size, (*rgb(c), 255)); cell.putalpha(grain); out.paste(cell, (CELL * i + 2, 0))
for i, c in enumerate(solid):
    out.paste(c, (CELL * (len(lines) + i), 0, CELL * (len(lines) + i + 1), TALL))
out.save(root / "Assets/Textures/palette.png")
print(out.size, lines)
