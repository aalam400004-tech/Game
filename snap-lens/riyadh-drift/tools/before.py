"""python3 before.py beforedir afterdir out.jpg : the same views before and after"""
import sys; from PIL import Image, ImageDraw, ImageFont; import os
B, A, O = sys.argv[1:4]; F = ImageFont.truetype(os.path.dirname(os.path.abspath(__file__)) + "/../assets/font.ttf", 56); S = Image.new("RGB", (1660, 120 + 4 * 520), "#1C1410"); d = ImageDraw.Draw(S)
for x, t in ((20, "قبل"), (840, "بعد")): d.text((x + 400, 60), t, "#FFB52E", F, "mm", direction="rtl")
for i, n in enumerate(("accord_white_12", "camry_red_-32", "elantra_blue_32", "cruiser_white_32")):
    for x, D in ((20, B), (840, A)): S.paste(Image.open(f"{D}/look_{n}.png").convert("RGB").crop((60, 20, 1000, 608)).resize((800, 500), 3), (x, 120 + i * 520))
S.save(O, quality=92)
