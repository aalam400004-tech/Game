#!/usr/bin/env python3
"""Checks that the font has a glyph for every character the lens shows as live text.
usage: python3 tools/check_font.py   (needs: pip install fonttools)"""
import os
import re
import sys
from fontTools.ttLib import TTFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
cmap = TTFont(os.path.join(ROOT, "Assets/Fonts/HazzirTajawal-ExtraBold.ttf")).getBestCmap()
text = open(os.path.join(ROOT, "Assets/Scripts/RiddleData.ts"), encoding="utf8").read()
riddles = text.split("export const RANKS")[0]
live = "".join(re.findall(r'"([^"]*)"', riddles)) + "سؤال من ٠١٢٣٤٥٦٧٨٩"
missing = sorted({c for c in live if ord(c) > 32 and ord(c) not in cmap})
print("characters checked:", len(set(live)), "missing:", missing or "none")
sys.exit(1 if missing else 0)
