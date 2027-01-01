"""python map.py font.ttf out.html: our own drawing of the map of Riyadh, from the real lines of the streets"""
import json, math, sys, base64, os
H = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(H + "/../data/streets.json")); F = base64.b64encode(open(sys.argv[1], "rb").read()).decode()
K = .132; CX, CY = 690, 1215            # pixels for a metre, and where Kingdom Tower stands
P = lambda x, y: (CX + x * K, CY - y * K)
def near(name, y=None, x=None):
    """The point of a street at this height (y) or this side (x), and its direction on the page"""
    best = None
    for s in S:
        if name not in s["n"] or "فرعي" in s["n"]: continue
        for a, b in zip(s["p"], s["p"][1:]):
            d = abs((a[1] + b[1]) / 2 - y) if y is not None else abs((a[0] + b[0]) / 2 - x)
            if math.dist(a, b) > 25 and (best is None or d < best[0]): best = (d, a, b)
    _, a, b = best; m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i = 1 if y is not None else 0
    def far(k): return min((p for s in S if name in s["n"] and "فرعي" not in s["n"] for p in s["p"]), key=lambda p: abs(p[i] - m[i] - k) + .2 * abs(p[1 - i] - m[1 - i]))
    a, b = far(-450), far(450); (x0, y0), (x1, y1) = P(*a), P(*b); t = math.degrees(math.atan2(y1 - y0, x1 - x0)); t = t - 180 if t > 90 else t + 180 if t < -90 else t; return (x0 + x1) / 2, (y0 + y1) / 2, t
def cross(n1, n2):
    A = [p for s in S if n1 in s["n"] for p in s["p"]]; B = [p for s in S if n2 in s["n"] for p in s["p"]]; return min((math.dist(a, b), a) for a in A for b in B)[1]
o = []; path = lambda s: "M" + "L".join("%.1f %.1f" % P(*p) for p in s["p"])
for w, back, front, wide in ((1, "#D9BE94", "#FFF8EA", 7), (2, "#CFAE7E", "#FFFFFF", 10), (3, "#B9741F", "#FFB43A", 14)):
    d = "".join(path(s) for s in S if s["w"] == w); o += [f'<path d="{d}" stroke="{back}" stroke-width="{wide+4}"/>', f'<path d="{d}" stroke="{front}" stroke-width="{wide}"/>']
roads = '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' + "".join(o) + "</g>"
def label(txt, at, size=27, dy=0):
    x, y, t = at; return f'<text transform="translate({x:.0f} {y:.0f}) rotate({t:.1f})" y="{size*.34+dy:.0f}" font-size="{size}" class="r">{txt}</text>'
names = [("طريق الملك فهد", near("طريق الملك فهد", y=3500), 34), ("شارع العليا", near("شارع العليا", y=3300), 28), ("طريق التخصصي", near("طريق التخصصي", y=1100), 28), ("طريق العروبة", near("طريق العروبة", x=-3000), 28), ("طريق الملك عبدالله", near("طريق الملك عبدالله", x=-3250), 30), ("الدائري الشمالي", near("الدائري الشمالي", x=-900), 30), ("طريق الملك عبدالعزيز", near("طريق الملك عبدالعزيز", y=1600), 28), ("شارع التحلية", near("طريق الأمير محمد بن عبد العزيز", x=2050), 26), ("طريق مكة", near("طريق مكة المكرمة", x=-1900), 28)]
L = "".join(label(t, a, z) for t, a, z in names)
def sh(x, y, w): return f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{w*.34}" fill="#6B3F12" opacity=".28"/>'
def kingdom(x, y, k=1):
    return f'<g transform="translate({x:.0f} {y:.0f}) scale({k})">{sh(6,0,62)}<path d="M-46 0L-60-20 60-20 46 0Z" fill="#C7B79D"/><path d="M-32-10C-40-90-40-170-30-262C-30-210-18-176 0-176C18-176 30-210 30-262C40-170 40-90 32-10Z" fill="#8FC2DE"/><path d="M0-176C18-176 30-210 30-262C40-170 40-90 32-10L0-10Z" fill="#5E97BB"/><path d="M-31-262H31V-252H-31Z" fill="#EEF6FB"/><path d="M-36-60H36M-37-100H37M-36-140H36" stroke="#DDF0FA" stroke-width="2" opacity=".6"/></g>'
def faisal(x, y, k=1):
    return f'<g transform="translate({x:.0f} {y:.0f}) scale({k})">{sh(6,0,52)}<path d="M-38 0L0-224 0 0Z" fill="#C9D3DA"/><path d="M38 0L0-224 0 0Z" fill="#8C9CA8"/><path d="M-30-46H30M-23-90H23M-15-134H15" stroke="#5F707C" stroke-width="5"/><circle cy="-168" r="15" fill="#F2A93B"/><circle cx="-5" cy="-173" r="5" fill="#FFE3A8"/></g>'
def kafd(x, y, k=1):
    b = lambda a, w, h, c, d, top: f'<path d="M{a} 0V{-h}L{a+w*.5} {-h-top}V0Z" fill="{c}"/><path d="M{a+w*.5} 0V{-h-top}L{a+w} {-h+top*.4}V0Z" fill="{d}"/>'
    return f'<g transform="translate({x:.0f} {y:.0f}) scale({k})">{sh(4,0,108)}' + b(-92, 40, 128, "#A9CFC9", "#6FA39C", 10) + b(52, 40, 138, "#B5C6DF", "#7C93B8", 8) + b(-50, 40, 200, "#9DBBD8", "#6386AB", 18) + b(20, 38, 176, "#D8C7AE", "#A98F6D", 14) + f'<path d="M-16 0L-20-120 -8-268 6-284V0Z" fill="#86B7E0"/><path d="M6 0V-284L20-250 26-120 22 0Z" fill="#41719E"/><path d="M-20-120L6-170 26-120 6-64Z" fill="#CFE6F7" opacity=".55"/></g>'
def tag(x, y, t, size=34):
    w = len(t) * size * .5 + 40; return f'<g transform="translate({x:.0f} {y:.0f})"><rect x="{-w/2}" y="{-size*.85}" width="{w}" height="{size*1.6}" rx="{size*.8}" fill="#3A2415"/><text y="{size*.28}" font-size="{size}" fill="#FFF3DC" text-anchor="middle">{t}</text></g>'
def zone(p, n):
    x, y = P(*p); return f'<g transform="translate({x:.0f} {y:.0f})"><circle r="46" fill="#E5322D" opacity=".22"/><circle r="31" fill="#E5322D" stroke="#fff" stroke-width="5"/><text y="13" font-size="38" fill="#fff" text-anchor="middle">{n}</text></g>'
ab = cross("طريق الملك فهد", "طريق الملك عبدالله"); th = cross("طريق التخصصي", "طريق الأمير محمد بن عبد العزيز"); Z = [(-4300, 5900), ab, (-820, 180), th]
print(Z, file=sys.stderr)
g = lambda lon, lat: P((lon - 46.67441) * 101130, (lat - 24.71133) * 110800)
towers = kafd(*g(46.6414, 24.7628), .92) + kingdom(*g(46.67441, 24.71133)) + faisal(*g(46.68495, 24.69019), .72)
tags = tag(*[a + b for a, b in zip(g(46.6414, 24.7628), (0, 34))], "المالية", 36) + tag(*[a + b for a, b in zip(g(46.67441, 24.71133), (30, 36))], "برج المملكة", 36) + tag(*[a + b for a, b in zip(g(46.68495, 24.69019), (20, 34))], "الفيصلية", 32)
zones = "".join(zone(p, n) for p, n in zip(Z, "١٢٣٤"))
legend = "".join(f'<g transform="translate({(1030, 530)[i%2]} {1742+(i//2)*66})"><circle cx="-22" cy="-11" r="24" fill="#E5322D"/><text x="-22" y="0" font-size="30" fill="#fff" text-anchor="middle">{"١٢٣٤"[i]}</text><text x="-60" font-size="31" fill="#FFF3DC" direction="rtl" text-anchor="start">{t}</text></g>' for i, t in enumerate(["ساحة المالية", "تقاطع الملك عبدالله", "ساحة المملكة", "تقاطع التحلية"]))
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><rect width="1080" height="1920" fill="#F0DAB2"/>{roads}<g text-anchor="middle">{L}</g>{towers}{tags}{zones}
<rect width="1080" height="150" fill="#3A2415"/><text x="540" y="95" font-size="58" fill="#FFF3DC" text-anchor="middle">خريطة اللعبة: شمال الرياض</text>
<g transform="translate(985 225)"><circle r="44" fill="#FFF8EA" stroke="#3A2415" stroke-width="5"/><path d="M0-32L13 6H-13Z" fill="#E5322D"/><text y="30" font-size="20" fill="#3A2415" text-anchor="middle">شمال</text></g>
<rect y="1650" width="1080" height="270" fill="#3A2415"/><text x="1054" y="1697" font-size="30" fill="#FFB43A" direction="rtl" text-anchor="start">مساحات التفحيط</text>{legend}<text x="540" y="1893" font-size="21" fill="#CDB48F" direction="rtl" text-anchor="middle">الرسم رسمنا، وخطوط الشوارع من © OpenStreetMap contributors, Overture Maps</text></svg>'''
open(sys.argv[2], "w").write(f'<meta charset="utf-8"><style>@font-face{{font-family:Q;src:url(data:font/ttf;base64,{F})}}body{{margin:0}}svg{{display:block;font-family:Q}}.r{{fill:#4A2C14;stroke:#FFF3DC;stroke-width:7;paint-order:stroke;stroke-linejoin:round}}</style>{svg}')
