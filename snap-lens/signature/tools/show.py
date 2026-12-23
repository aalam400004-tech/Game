"""Draws the TypeScript output: show.py ts.json out.png"""
import json, sys, numpy as np
from sign import render, Image
D = json.load(open(sys.argv[1])); K = list(D); n = len(K) // 3; im = Image.new("RGB", (n * 400, 3 * 260), (42, 46, 64))
for i, k in enumerate(K): im.paste(render([[0, "s", np.array(p, float)] for p in D[k]], 390, 250), (i // 3 * 400, i % 3 * 260))
im.save(sys.argv[2])
