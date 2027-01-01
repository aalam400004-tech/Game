"""python3 compare.py shotsdir out.jpg : every car in the game beside its rear photo in the catalogue"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, features
D, O = sys.argv[1:3]; H = os.path.dirname(os.path.abspath(__file__)); F = lambda s: ImageFont.truetype(H + "/../assets/font.ttf", s); W, h = 800, 500
rows = (("camry", "red", 0, "كامري"), ("elantra", "blue", 1, "إلنترا"), ("accord", "night", 2, "أكورد"), ("shas", "beige", 3, "شاص"), ("cruiser", "white", 4, "جيب")); S = Image.new("RGB", (W * 2 + 60, 120 + len(rows) * (h + 20)), "#1C1410"); d = ImageDraw.Draw(S); kw = dict(direction="rtl") if features.check("raqm") else {}
d.text((20 + W / 2, 60), "داخل اللعبة", "#FFB52E", F(56), "mm", **kw); d.text((40 + W * 1.5, 60), "الكتالوج", "#FFB52E", F(56), "mm", **kw)
for i, (n, c, k, t) in enumerate(rows):
    y = 120 + i * (h + 20); a = Image.open(f"{D}/show_{n}_{c}.png").convert("RGB"); a = a.crop((0, 800 - 738, 1180, 800)).resize((W, h), 3); p = Image.open(f"{H}/../data/catalogue/i-00{k}.jpg").convert("RGB"); p = p.crop((676, 170, 1344, 588)).resize((W, h), 3); S.paste(a, (20, y)); S.paste(p, (40 + W, y)); d.rounded_rectangle((30, y + 10, 230, y + 84), 36, "#1C1410"); d.text((130, y + 47), t, "#FFF1D6", F(44), "mm", **kw)
S.save(O, quality=90)
