#!/usr/bin/env python3
"""Assemble src/ parts into one self-contained index.html at the repo root (no dependencies). Run: python3 src/build.py [out.html]"""
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(here, p), encoding='utf-8').read()
order = ['js/00-core.js', 'js/g-bottle.js', 'js/g-basket.js', 'js/g-paper.js', 'js/g-puck.js', 'js/g-cans.js',
         'js/10-net.js', 'js/20-shell.js', 'js/90-boot.js']
js = '\n'.join(rd(p) for p in order if os.path.exists(os.path.join(here, p)))
html = f'''<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>ساحة الألعاب</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lalezar&family=Tajawal:wght@400;500;700&display=swap">
<style>
{rd('style.css')}
</style></head><body>
{rd('body.html')}
<script>{rd('vendor/peerjs.min.js')}</script>
<script>{rd('vendor/matter.min.js')}</script>
<script>
(() => {{
{js}
}})();
</script>
</body></html>
'''
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(here), 'index.html')  # repo root = the published page
open(out, 'w', encoding='utf-8').write(html)
print('wrote', out, len(html), 'bytes; parts:', [p for p in order if os.path.exists(os.path.join(here, p))])
