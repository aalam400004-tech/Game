"""Fewer colours in the pictures (256 each, the look stays), so the lens stays small. Run last, by make_assets.cjs. Needs pillow and imagequant."""
from pathlib import Path
import imagequant
from PIL import Image

T = Path(__file__).parent.parent / "Assets/Textures"
for f in T.glob("*.png"):
    small = imagequant.quantize_pil_image(Image.open(f).convert("RGBA"), dithering_level=0.8, max_colors=256)
    small.save(f, optimize=True)
print("pictures", round(sum(f.stat().st_size for f in T.glob("*.png")) / 1e6, 2), "MB")
