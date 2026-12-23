#!/usr/bin/env python3
"""Checks that the font has a glyph for every character of the live text.
usage: python3 tools/check_font.py   (needs: pip install fonttools)"""
import re, sys
from pathlib import Path
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent / "Assets"
cmap = TTFont(root / "Fonts/QamoosTajawal-ExtraBold.ttf").getBestCmap()
live = "".join(re.findall(r'"((?:[^"\\]|\\.)*)"', (root / "Scripts/Texts.ts").read_text(encoding="utf8")))
live += "".join(re.findall(r'"(.)"', (root / "Scripts/Layout.ts").read_text(encoding="utf8"))) + "×|٪٠١٢٣٤٥٦٧٨٩"
missing = sorted({c for c in live if c not in " \\{}" and ord(c) not in cmap})
print("characters checked:", len(set(live)), "missing:", missing or "none")
sys.exit(bool(missing))
