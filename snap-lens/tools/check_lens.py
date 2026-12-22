#!/usr/bin/env python3
"""Quick checks every lens must pass, whatever the game is.

usage: python3 snap-lens/tools/check_lens.py snap-lens/<lens> [...]

Exit code 1 if any lens fails. The safe zone and game logic are covered by each
lens's own tools/test.cjs; this only makes sure that test exists.
"""
import re
import sys
from pathlib import Path

MAX_BYTES = 4 * 1024 * 1024
HEAVY = {".fbx", ".glb", ".gltf", ".obj"}
README_SECTIONS = ["الخطوات داخل Lens Studio", "مصادر الـ API"]
REQUIRE = re.compile(r"""requireAsset\(\s*["']([^"']+)["']""")
COMMENT = re.compile(r"/\*.*?\*/|(?<!:)//[^\n]*", re.S)


def check(lens: Path):
    errors, warnings = [], []
    assets = lens / "Assets"
    if not assets.is_dir():
        return ["ما فيه مجلد Assets"], warnings, 0

    files = [p for p in assets.rglob("*") if p.is_file()]
    size = sum(p.stat().st_size for p in files)
    if size >= MAX_BYTES:
        errors.append(f"الحجم {size / 1048576:.1f} ميقا، والحد 4")
    errors += [f"ملف 3D: {p.relative_to(lens)}" for p in files if p.suffix.lower() in HEAVY]

    scripts = [p for p in files if p.suffix in (".ts", ".js")]
    if not scripts:
        errors.append("ما فيه سكربتات في Assets")
    used = set()
    for script in scripts:
        code = COMMENT.sub("", script.read_text(encoding="utf-8"))
        for ref in REQUIRE.findall(code):
            target = (script.parent / ref).resolve()
            used.add(target)
            if not target.is_file():
                errors.append(f"{script.name} يطلب ملف مو موجود: {ref}")
    if used:  # lenses that load by code: leftovers only add size
        for p in files:
            if p.suffix.lower() in (".png", ".jpg", ".wav", ".mp3") and p.resolve() not in used:
                warnings.append(f"ملف ما يستخدمه الكود: {p.relative_to(lens)}")

    readme = lens / "README.md"
    text = readme.read_text(encoding="utf-8") if readme.is_file() else ""
    if not text:
        errors.append("ما فيه README.md")
    else:
        errors += [f'README ناقصه قسم "{s}"' for s in README_SECTIONS if s not in text]

    for name in ("tools/test.cjs", "preview/screens.png"):
        if not (lens / name).is_file():
            errors.append(f"ما فيه {name}")
    return errors, warnings, size


def main(paths):
    if not paths:
        sys.exit(__doc__)
    failed = False
    for path in map(Path, paths):
        errors, warnings, size = check(path)
        failed |= bool(errors)
        print(f"{'❌' if errors else '✅'} {path.name} ({size / 1048576:.2f} ميقا)")
        for e in errors:
            print(f"   ❌ {e}")
        for w in warnings:
            print(f"   ⚠️ {w}")
    sys.exit(failed)


if __name__ == "__main__":
    main(sys.argv[1:])
