#!/usr/bin/env python3
"""Assemble src/ into two self-contained pages at the repo root: index.html (the game hub) and admin.html (the admin panel).
Also writes firestore.rules (with the admin email filled in). No dependencies. Run: python3 src/build.py
Test builds: FB_TEST=1 python3 src/build.py <outdir>  (uses a demo Firebase config for the local emulator)."""
import os, re, sys, json
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
rd = lambda p: open(os.path.join(here, p), encoding='utf-8').read()
out_dir = sys.argv[1] if len(sys.argv) > 1 else root

cfg = rd('site-config.js') + '\n' + rd('firebase-config.js')
if os.environ.get('FB_TEST'):
    cfg = rd('site-config.js') + "\nconst FB_CONFIG = {apiKey:'demo',projectId:'demo-hub',authDomain:'localhost'};\nconst ADMIN_UID = '';\nconst ADMIN_EMAIL = 'admin@example.com';\n"
if os.environ.get('FB_OFF'):
    cfg = rd('site-config.js') + "\nconst FB_CONFIG = null;\nconst ADMIN_UID = '';\nconst ADMIN_EMAIL = '';\n"
m = re.search(r"ADMIN_EMAIL\s*=\s*'([^']*)'", cfg)
admin_email = m.group(1) if m else ''
m = re.search(r"ADMIN_UID\s*=\s*'([^']*)'", cfg)
admin_uid = m.group(1) if m else ''
rules = rd('firestore.rules').replace('__ADMIN_EMAIL__', admin_email or 'nobody@invalid').replace('__ADMIN_UID__', admin_uid or 'no-admin-yet')

SITE_URL = 'https://aalam400004-tech.github.io/Game/'
DESC = 'ألعاب عالم ٤٠٤: ست ألعاب سحب وإفلات، العب لحالك أو تحدّى أصحابك أونلاين. مجانية وبدون تحميل.'
HEAD = f'''<meta name="description" content="{DESC}">
<meta name="theme-color" content="#12283c">
<link rel="icon" type="image/png" sizes="32x32" href="brand/favicon-32.png">
<link rel="apple-touch-icon" href="brand/icon-180.png">
<meta name="apple-mobile-web-app-title" content="عالم ٤٠٤">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ألعاب عالم ٤٠٤">
<meta property="og:title" content="ألعاب عالم ٤٠٤">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{SITE_URL}">
<meta property="og:image" content="{SITE_URL}brand/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="ar_SA">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE_URL}brand/og.png">'''

def page(title, css, body, scripts, js, head=''):
    tags = ''.join(f'<script>{s}</script>\n' for s in scripts)
    return f'''<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
{head}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lalezar&family=Tajawal:wght@400;500;700&display=swap">
<style>
{css}
</style></head><body>
{body}
{tags}<script>
(() => {{
{js}
}})();
</script>
</body></html>
'''

order = ['js/00-core.js', 'js/g-bottle.js', 'js/g-basket.js', 'js/g-paper.js', 'js/g-puck.js', 'js/g-cans.js', 'js/g-penalty.js',
         'js/10-net.js', 'js/20-shell.js', 'js/25-bot.js', 'js/30-cloud.js', 'js/40-progress.js', 'js/45-people.js', 'js/90-boot.js']
parts = [p for p in order if os.path.exists(os.path.join(here, p))]
game = page('ألعاب عالم ٤٠٤', rd('style.css'), rd('body.html'),
            [rd('vendor/peerjs.min.js'), rd('vendor/matter.min.js'), rd('vendor/fb.min.js')],
            cfg + '\n' + '\n'.join(rd(p) for p in parts), HEAD)
assert '</script' not in rules.lower()
admin = page('لوحة الأدمن · ألعاب عالم ٤٠٤', rd('admin/admin.css'),
             rd('admin/body.html') + f'\n<script type="text/plain" id="rules-src">{rules}</script>',
             [rd('vendor/fb.min.js')], cfg + '\n' + rd('admin/admin.js'),
             '<meta name="robots" content="noindex"><link rel="icon" type="image/png" sizes="32x32" href="brand/favicon-32.png">')
os.makedirs(out_dir, exist_ok=True)
for name, txt in (('index.html', game), ('admin.html', admin), ('firestore.rules', rules)):
    open(os.path.join(out_dir, name), 'w', encoding='utf-8').write(txt)
    print('wrote', name, len(txt), 'bytes')
print('parts:', parts, '| firebase:', 'off (no config)' if re.search(r'^const FB_CONFIG = null', cfg, re.M) else 'ON', '| admin:', admin_uid or admin_email or '-')
