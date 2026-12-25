"""The shoe that points left: shoe.png mirrored (a mirrored picture in Lens Studio may vanish as a back side). Run after make_assets.cjs."""
from pathlib import Path
from PIL import Image

T = Path(__file__).parent.parent / "Assets/Textures"
Image.open(T / "shoe.png").transpose(Image.Transpose.FLIP_LEFT_RIGHT).save(T / "shoe_left.png")
