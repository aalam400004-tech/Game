"""Assets/Textures/lights.png: every lamp and ray in one picture, so that all lights are one mesh. Columns: the five colours. Rows: four strengths, each a lamp over a ray.
Assets/Textures/night_soft.png: the night for when nobody cut the person out: it goes clear towards the face. python3 tools/make_lights.py"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
LAMP, RAY, LEVELS = 120, 30, 4  # the same numbers stand in Lights.ts
out = Image.new("RGBA", (5 * LAMP, LEVELS * (LAMP + RAY)))
fade = lambda im, k: Image.merge("RGBA", (*im.split()[:3], im.getchannel("A").point(lambda a: round(a * k))))
for i in range(5):
    lamp = Image.open(root / f"tools/lights/lamp_{i + 1}.png").convert("RGBA").resize((LAMP - 2, LAMP - 2), Image.Resampling.LANCZOS)
    ray = Image.open(root / f"tools/lights/streak_{i + 1}.png").convert("RGBA").resize((LAMP - 2, RAY - 2), Image.Resampling.LANCZOS)
    for n in range(LEVELS):
        out.paste(fade(lamp, 1 - n / LEVELS), (i * LAMP + 1, n * (LAMP + RAY) + 1))
        out.paste(fade(ray, 1 - n / LEVELS), (i * LAMP + 1, n * (LAMP + RAY) + LAMP + 1))
out.save(root / "Assets/Textures/lights.png")
night = Image.open(root / "Assets/Textures/night.png").convert("RGBA").resize((540, 960), Image.Resampling.LANCZOS)
clear = Image.new("L", (1, 960))
for y in range(960):
    u = min(1, max(0, (2 * y - 260) / 420))
    clear.putpixel((0, y), round(255 * (0.92 - 0.67 * u * u * (3 - 2 * u))))
a = night.getchannel("A").tobytes(); c = clear.tobytes()
night.putalpha(Image.frombytes("L", night.size, bytes(v * c[i // 540] // 255 for i, v in enumerate(a))))
night.save(root / "Assets/Textures/night_soft.png")
