"""python compare.py shots(prefix) catalogue.png out.jpg : the model beside the catalogue from the same two places, then from behind and the side"""
import sys; from PIL import Image, ImageDraw, ImageFont; import os
P, C, O = sys.argv[1:4]; F = ImageFont.truetype(os.path.dirname(os.path.abspath(__file__)) + "/../../assets/font.ttf", 50); S = Image.new("RGB", (2060, 100 + 3 * 520 + 90), "#1C1410"); d = ImageDraw.Draw(S); cat = Image.open(C).convert("RGB")
for x, t in ((20, "الكتالوج"), (1040, "مجسمنا")): d.text((x + 500, 50), t, "#FFB52E", F, "mm", direction="rtl")
for i, b in enumerate(((680, 255, 1310, 570), (45, 250, 665, 560))): S.paste(cat.crop(b).resize((1000, 500), 3), (20, 100 + i * 520)); S.paste(Image.open(f"{P}_{i}.png").convert("RGB").resize((1000, 500), 3), (1040, 100 + i * 520))
d.text((1030, 1185), "مجسمنا من ورا ومن الجنب", "#FFB52E", F, "mm", direction="rtl")
for i in (2, 3): S.paste(Image.open(f"{P}_{i}.png").convert("RGB").resize((1000, 500), 3), (20 + (i - 2) * 1020, 1230))
S.save(O, quality=92)
