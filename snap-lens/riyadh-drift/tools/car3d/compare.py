"""python compare.py folder out.jpg : every car from the two places of the catalogue picture, the catalogue on the left and our model (folder/<car>_b_0.png, _1.png) on the right"""
import sys, os, numpy as np; from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); D, O = sys.argv[1:3]; F = ImageFont.truetype(H + "/../../assets/font.ttf", 46); CARS = (("elantra", "i-001", "الإلنترا"), ("camry", "i-000", "الكامري"), ("accord", "i-002", "الأكورد"), ("cruiser", "i-004", "اللاندكروزر"), ("shas", "i-003", "الشاص")); W = 620; rows = []
for n, c, t in CARS:
    z = np.load(f"{H}/cam_{n}.npz", allow_pickle=True); pic = Image.open(f"{H}/../../data/catalogue/{c}.jpg").convert("RGB"); ours = [Image.open(f"{D}/{n}_b_{i}.png").convert("RGB") for i in (0, 1)]; h = ours[0].height * W // ours[0].width; R = Image.new("RGB", (4 * W + 50, h + 70), "#1C1410"); d = ImageDraw.Draw(R); d.text((2 * W + 25, 34), t, "#FFB52E", F, "mm", direction="rtl")
    for i in (0, 1): x, y = z["crop"][i]; R.paste(pic.crop((x, y, x + 620, y + int(620 * h / W))).resize((W, h), 3), (10 + i * (W + 5), 70)); R.paste(ours[i].resize((W, h), 3), (2 * W + 35 + i * (W + 5), 70))
    rows.append(R)
S = Image.new("RGB", (rows[0].width, 90 + sum(r.height for r in rows) + 10), "#1C1410"); d = ImageDraw.Draw(S); d.text((W + 10, 48), "الكتالوج", "#FFFFFF", F, "mm", direction="rtl"); d.text((3 * W + 40, 48), "مجسمنا", "#FFFFFF", F, "mm", direction="rtl"); y = 90
for r in rows: S.paste(r, (0, y)); y += r.height
S.save(O, quality=90)
