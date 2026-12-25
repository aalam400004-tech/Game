"""Mirrored pictures (a mirrored picture in Lens Studio may vanish as a back side). Run after make_assets.cjs."""
from pathlib import Path
from PIL import Image

T = Path(__file__).parent.parent / "Assets/Textures"
for old, new in {"whoosh": "whoosh_right", "shake": "shake_left"}.items():
    Image.open(T / f"{old}.png").transpose(Image.Transpose.FLIP_LEFT_RIGHT).save(T / f"{new}.png")
