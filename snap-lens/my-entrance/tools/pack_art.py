"""Shrinks drawn pictures in place: python pack_art.py file.png ..."""
import sys
from PIL import Image
import imagequant
for f in sys.argv[1:]: imagequant.quantize_pil_image(Image.open(f).convert("RGBA"), dithering_level=1.0, max_colors=256).save(f, optimize=True)
