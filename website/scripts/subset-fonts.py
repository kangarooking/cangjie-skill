"""Optional, manual WOFF2 subset build for the Cangjie website. See ../README.md."""
import argparse
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WEBSITE = Path(__file__).resolve().parents[1]
FONTS = WEBSITE / "public" / "press" / "fonts"
LATIN = set(range(0x20, 0x100)) | set(range(0x2000, 0x2070))


def characters():
    points = LATIN.copy()
    for base in (WEBSITE / "src", WEBSITE.parent / "registry"):
        for path in base.rglob("*"):
            if path.suffix in (".astro", ".ts", ".yaml"):
                points.update(ord(c) for c in path.read_text(encoding="utf-8") if ord(c) > 0x2000)
    return points


def write(source, name, axes, codepoints):
    font = TTFont(source, recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["kern", "liga", "rlig", "ccmp", "locl", "calt"]
    cutter = subset.Subsetter(options=options)
    cutter.populate(unicodes=codepoints)
    cutter.subset(font)
    instantiateVariableFont(font, axes, inplace=True)
    font.flavor = "woff2"
    dest = FONTS / (name + ".woff2")
    font.save(dest)
    print(f"{dest.name}  {dest.stat().st_size:,} bytes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for face in ("song", "bodoni", "italic"):
        parser.add_argument("--" + face, type=Path, required=True)
    args = parser.parse_args()
    for path in (args.song, args.bodoni, args.italic):
        if not path.is_file():
            parser.error(f"Cannot find {path}")
    write(args.italic, "Bodoni-Text-Italic", {"opsz": 24, "wght": 580}, LATIN)
    write(args.italic, "Bodoni-Italic", {"opsz": 96, "wght": 400}, LATIN)
    write(args.bodoni, "Bodoni", {"opsz": 96, "wght": 400}, LATIN)
    write(args.song, "Song", {"wght": (400, 800)}, characters())


if __name__ == "__main__":
    main()
