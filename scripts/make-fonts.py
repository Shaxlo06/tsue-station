"""Cuts the web fonts in app/fonts out of the originals (both SIL Open Font License 1.1, see app/fonts/*-OFL.txt).

    python scripts/make-fonts.py <folder with Geist.ttf and SC.ttf from github.com/google/fonts>

Geist covers all Latin and Cyrillic letters of the site, including Karakalpak, Kazakh, Kyrgyz and Tajik. Chinese comes
from Noto Sans SC, reduced to the characters in messages/zh-Hans.json and lib/legal.ts: run this again after changing them.
Characters outside the subset (texts written by the administrator) fall through to the visitor's own Chinese font.
Needs fonttools and brotli.
"""
import re, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

src, root = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
out = root / "app" / "fonts"

def cut(font, codes, name):
    options = subset.Options(flavor="woff2", layout_features=["*"], notdef_outline=True)
    s = subset.Subsetter(options)
    s.populate(unicodes=codes)
    s.subset(font)
    font = instancer.instantiateVariableFont(font, {"wght": (400, 700)})
    font.flavor = "woff2"
    font.save(out / name)
    print(name, (out / name).stat().st_size // 1024, "KB,", len(font.getBestCmap()), "characters")

span = lambda *r: [c for a, b in r for c in range(a, b + 1)]
geist = lambda: TTFont(src / "Geist.ttf")
# U+1E20 and U+1E21 are Ḡ ḡ of the Uzbek alphabet; U+0301 is needed for Ǵ ǵ of Karakalpak: the browser builds them from the letter and the accent
cut(geist(), span((0x20, 0x17F), (0x1F4, 0x1F5), (0x18E, 0x18F), (0x2B9, 0x2BC), (0x2C6, 0x2DD), (0x300, 0x304), (0x2010, 0x2044), (0x1E20, 0x1E21), (0x20AC, 0x20AC), (0x2116, 0x2122), (0x2190, 0x2193), (0x2212, 0x2212)), "geist-latin.woff2")
cut(geist(), span((0x300, 0x304), (0x400, 0x52F)), "geist-cyrillic.woff2")
text = (root / "messages/zh-Hans.json").read_text("utf-8") + "".join(re.findall(r'"zh-Hans": \{.*?\n  \},', (root / "lib/legal.ts").read_text("utf-8"), re.S)) + (root / "lib/ecosystem-i18n.ts").read_text("utf-8") + "，。、；：？！（）【】《》“”‘’—…·年月日时分秒星期一二三四五六七八九十上下午"
cut(TTFont(src / "SC.ttf"), sorted({ord(c) for c in text if ord(c) > 0x2E7F or c in "“”‘’—…·"}), "noto-sans-sc.woff2")
