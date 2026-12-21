"""Build QamoosTajawal-ExtraBold.ttf from Tajawal ExtraBold (SIL OFL 1.1).

What it changes: adds cmap entries for the Arabic Presentation Forms-B block
(U+FE70-U+FEFC), pointing at the glyphs Tajawal's own init/medi/fina/rlig
features already use. Lens Studio's text engine can then draw pre-shaped
text (ArabicText.ts fallback mode) with the same look as native shaping.
The family is renamed, as the OFL asks for modified versions.

usage: python3 build_font.py <Tajawal_800ExtraBold.ttf> <out.ttf>
"""
import sys
from fontTools.ttLib import TTFont

# base letter: (isolated, final, initial, medial); 0 = form does not exist
FORMS = {
    0x0621: (0xFE80, 0, 0, 0), 0x0622: (0xFE81, 0xFE82, 0, 0),
    0x0623: (0xFE83, 0xFE84, 0, 0), 0x0624: (0xFE85, 0xFE86, 0, 0),
    0x0625: (0xFE87, 0xFE88, 0, 0), 0x0626: (0xFE89, 0xFE8A, 0xFE8B, 0xFE8C),
    0x0627: (0xFE8D, 0xFE8E, 0, 0), 0x0628: (0xFE8F, 0xFE90, 0xFE91, 0xFE92),
    0x0629: (0xFE93, 0xFE94, 0, 0), 0x062A: (0xFE95, 0xFE96, 0xFE97, 0xFE98),
    0x062B: (0xFE99, 0xFE9A, 0xFE9B, 0xFE9C), 0x062C: (0xFE9D, 0xFE9E, 0xFE9F, 0xFEA0),
    0x062D: (0xFEA1, 0xFEA2, 0xFEA3, 0xFEA4), 0x062E: (0xFEA5, 0xFEA6, 0xFEA7, 0xFEA8),
    0x062F: (0xFEA9, 0xFEAA, 0, 0), 0x0630: (0xFEAB, 0xFEAC, 0, 0),
    0x0631: (0xFEAD, 0xFEAE, 0, 0), 0x0632: (0xFEAF, 0xFEB0, 0, 0),
    0x0633: (0xFEB1, 0xFEB2, 0xFEB3, 0xFEB4), 0x0634: (0xFEB5, 0xFEB6, 0xFEB7, 0xFEB8),
    0x0635: (0xFEB9, 0xFEBA, 0xFEBB, 0xFEBC), 0x0636: (0xFEBD, 0xFEBE, 0xFEBF, 0xFEC0),
    0x0637: (0xFEC1, 0xFEC2, 0xFEC3, 0xFEC4), 0x0638: (0xFEC5, 0xFEC6, 0xFEC7, 0xFEC8),
    0x0639: (0xFEC9, 0xFECA, 0xFECB, 0xFECC), 0x063A: (0xFECD, 0xFECE, 0xFECF, 0xFED0),
    0x0641: (0xFED1, 0xFED2, 0xFED3, 0xFED4), 0x0642: (0xFED5, 0xFED6, 0xFED7, 0xFED8),
    0x0643: (0xFED9, 0xFEDA, 0xFEDB, 0xFEDC), 0x0644: (0xFEDD, 0xFEDE, 0xFEDF, 0xFEE0),
    0x0645: (0xFEE1, 0xFEE2, 0xFEE3, 0xFEE4), 0x0646: (0xFEE5, 0xFEE6, 0xFEE7, 0xFEE8),
    0x0647: (0xFEE9, 0xFEEA, 0xFEEB, 0xFEEC), 0x0648: (0xFEED, 0xFEEE, 0, 0),
    0x0649: (0xFEEF, 0xFEF0, 0, 0), 0x064A: (0xFEF1, 0xFEF2, 0xFEF3, 0xFEF4),
}
LAM_ALEF = {0x0622: (0xFEF5, 0xFEF6), 0x0623: (0xFEF7, 0xFEF8),
            0x0625: (0xFEF9, 0xFEFA), 0x0627: (0xFEFB, 0xFEFC)}


def singles(gsub, tag):
    out = {}
    for fr in gsub.FeatureList.FeatureRecord:
        if fr.FeatureTag != tag:
            continue
        for li in fr.Feature.LookupListIndex:
            for st in gsub.LookupList.Lookup[li].SubTable:
                if hasattr(st, "mapping"):
                    out.update(st.mapping)
    return out


def ligatures(gsub, tags):
    out = {}
    for fr in gsub.FeatureList.FeatureRecord:
        if fr.FeatureTag not in tags:
            continue
        for li in fr.Feature.LookupListIndex:
            for st in gsub.LookupList.Lookup[li].SubTable:
                for first, ligs in getattr(st, "ligatures", {}).items():
                    for lig in ligs:
                        out[tuple([first] + list(lig.Component))] = lig.LigGlyph
    return out


def main(src, dst):
    f = TTFont(src)
    cmap = f.getBestCmap()
    gsub = f["GSUB"].table
    fina, init, medi = singles(gsub, "fina"), singles(gsub, "init"), singles(gsub, "medi")
    add = {}
    for base, (iso, fin, ini, med) in FORMS.items():
        g = cmap[base]
        add[iso] = g
        if fin: add[fin] = fina.get(g, g)
        if ini: add[ini] = init.get(g, g)
        if med: add[med] = medi.get(g, g)
    ligs = ligatures(gsub, ("rlig", "liga"))
    lam = cmap[0x0644]
    for alef, (iso, fin) in LAM_ALEF.items():
        a = cmap[alef]
        cands_iso = [(init.get(lam, lam), fina.get(a, a)), (lam, a), (lam, fina.get(a, a))]
        cands_fin = [(medi.get(lam, lam), fina.get(a, a))] + cands_iso
        for target, cands in ((iso, cands_iso), (fin, cands_fin)):
            for c in cands:
                if c in ligs:
                    add[target] = ligs[c]
                    break
            else:
                print("no lam-alef ligature for", hex(target))
    missing = [hex(k) for k, v in add.items() if v is None]
    assert not missing, missing
    for table in f["cmap"].tables:
        if table.isUnicode():
            table.cmap.update(add)
    for n in f["name"].names:
        s = n.toUnicode()
        if "Tajawal" in s and n.nameID in (1, 3, 4, 6, 16):
            n.string = s.replace("Tajawal", "QamoosTajawal" if n.nameID != 6 else "QamoosTajawal")
    f.save(dst)
    print("added", len(add), "presentation-form mappings ->", dst)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
