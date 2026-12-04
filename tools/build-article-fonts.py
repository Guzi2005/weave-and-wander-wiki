"""Build frequency-ranked WOFF2 font slices for W&W Wiki article typography.

Usage:
  python tools/build-article-fonts.py

Produces:
  - public/library/article-fonts/faces.css (Wiki Typewriter Latin only)
  - public/library/article-fonts/runyuan.css + runyuan-45w-*.woff2
  - public/library/article-fonts/regional/faces.css + mincho-jp-*.woff2 + ming-tc-*.woff2
"""
import glob
import json
import os
import tempfile
from collections import Counter
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
FONTS_DIR = ROOT / "public" / "library" / "article-fonts"
REGIONAL_DIR = FONTS_DIR / "regional"

NOTO_JP_PATH = Path(r"C:\Windows\Fonts\NotoSerifJP-VF.ttf")
IMING_PATH = Path(os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\Windows\Fonts\I-Ming-5-10-2.ttf"))
RUNYUAN_PATH = Path(os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\Windows\Fonts\HYRunYuan-45W.ttf"))


def format_unicode_range(codepoints):
    cps = sorted(set(codepoints))
    if not cps:
        return ""
    ranges = []
    start = prev = cps[0]
    for cp in cps[1:]:
        if cp == prev + 1:
            prev = cp
        else:
            ranges.append(f"U+{start:X}" if start == prev else f"U+{start:X}-{prev:X}")
            start = prev = cp
    ranges.append(f"U+{start:X}" if start == prev else f"U+{start:X}-{prev:X}")
    return ",".join(ranges)


def subset_to_woff2(src_path, codepoints, out_path):
    font = TTFont(src_path)
    opts = Options()
    opts.flavor = "woff2"
    opts.layout_features = ["kern", "liga", "ccmp"]
    opts.hinting = False
    opts.name_IDs = [0, 1, 2, 4, 6]
    opts.drop_tables += ["DSIG", "vhea", "vmtx", "VORG"]
    opts.desubroutinize = False
    subsetter = Subsetter(options=opts)
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)
    actual_cps = sorted(font.getBestCmap().keys())
    font.flavor = "woff2"
    font.save(out_path)
    return actual_cps


def collect_frequencies():
    zh_freq = Counter()
    ja_freq = Counter()

    def feed(counter, text, weight=1):
        if not text:
            return
        for ch in str(text):
            cp = ord(ch)
            if 0x3000 <= cp <= 0x9FFF or 0xF900 <= cp <= 0xFAFF or 0xFF00 <= cp <= 0xFFEF:
                counter[cp] += weight

    # High weight for titles & section headings in records.json / seed
    for rec_path in (ROOT / "data/records.json", ROOT / "seed/records.json"):
        if not rec_path.exists():
            continue
        data = json.loads(rec_path.read_text(encoding="utf-8"))
        for r in data.get("records", []):
            feed(zh_freq, r.get("title"), 10)
            feed(zh_freq, r.get("category"), 5)
            feed(zh_freq, r.get("place"), 3)
            feed(zh_freq, r.get("notes"), 1)
            for n in r.get("names") or []:
                if str(n.get("lang", "")).startswith("ja"):
                    feed(ja_freq, n.get("text"), 8)
                else:
                    feed(zh_freq, n.get("text"), 5)
            for obs in r.get("observations") or []:
                feed(zh_freq, obs, 1)
        break

    # Black-silk Japanese kamon catalog
    bs_path = ROOT / "public/library/black-silk-catalog.json"
    if bs_path.exists():
        for g in json.loads(bs_path.read_text(encoding="utf-8")):
            feed(ja_freq, g.get("title"), 12)
            for v in g.get("variants", []):
                feed(ja_freq, v.get("name"), 3)
    feed(ja_freq, "京の黒染屋家紋一覧日本京都府京都市馬場染工業株式会社桜葵紋様図版", 50)

    # All library JSON & authoring JS files for realistic Wiki vocabulary frequency
    scan_paths = (
        glob.glob(str(ROOT / "public/library/**/*.json"), recursive=True)
        + glob.glob(str(ROOT / "public/library/**/*.js"), recursive=True)
        + [
            str(ROOT / "public/research.js"),
            str(ROOT / "public/atlas.js"),
            str(ROOT / "public/player-pages.js"),
        ]
    )
    for p in scan_paths:
        if "black-silk" in p or "world-map" in p or "geo.json" in p:
            continue
        try:
            feed(zh_freq, Path(p).read_text(encoding="utf-8", errors="ignore"), 1)
        except OSError:
            pass

    return zh_freq, ja_freq


def build_jis_x_0208():
    cps = set()
    for b1 in list(range(0x81, 0xA0)) + list(range(0xE0, 0xEB)):
        for b2 in list(range(0x40, 0x7F)) + list(range(0x80, 0xFD)):
            try:
                ch = bytes([b1, b2]).decode("cp932")
                if len(ch) == 1:
                    cps.add(ord(ch))
            except UnicodeDecodeError:
                pass
    return cps


def build_big5_l1():
    cps = set()
    for b1 in range(0xA4, 0xC7):
        for b2 in list(range(0x40, 0x7F)) + list(range(0xA1, 0xFF)):
            if b1 == 0xC6 and b2 > 0x7E:
                continue
            try:
                ch = bytes([b1, b2]).decode("big5")
                if len(ch) == 1:
                    cps.add(ord(ch))
            except UnicodeDecodeError:
                pass
    return cps


def chunk_by_frequency(cmap, base_set, freq_counter, tier_sizes, tail_chunk_size, pool_filter):
    used = set(base_set) & cmap
    chunks = []
    ranked = [cp for cp, _ in freq_counter.most_common() if cp in cmap and cp not in used and pool_filter(cp)]

    # Merge base_set + first tier into slice 0 for single-request hot path
    first_take = ranked[: tier_sizes[0]]
    chunks.append(sorted(used | set(first_take)))
    used.update(first_take)

    cursor = tier_sizes[0]
    for size in tier_sizes[1:]:
        part = [cp for cp in ranked[cursor : cursor + size] if cp not in used]
        cursor += size
        if part:
            chunks.append(sorted(part))
            used.update(part)

    # Remaining site-used characters before unused tail
    rem_hot = [cp for cp in ranked[cursor:] if cp not in used]
    for i in range(0, len(rem_hot), tail_chunk_size):
        part = rem_hot[i : i + tail_chunk_size]
        chunks.append(sorted(part))
        used.update(part)

    # Unused pool characters ordered by codepoint so unicode-range stays compact
    tail = sorted(cp for cp in cmap if cp not in used and pool_filter(cp))
    for i in range(0, len(tail), tail_chunk_size):
        chunks.append(tail[i : i + tail_chunk_size])
    return chunks


def save_license(font_path, out_file):
    f = TTFont(font_path, lazy=True)
    parts = []
    for nid in (0, 4, 5, 13, 14):
        rec = f["name"].getName(nid, 3, 1, 0x0409) or f["name"].getName(nid, 1, 0, 0)
        if rec:
            parts.append(rec.toUnicode())
    out_file.write_text("\n\n".join(parts) + "\n", encoding="utf-8")


def main():
    zh_freq, ja_freq = collect_frequencies()
    jis_cps = build_jis_x_0208()
    big5_cps = build_big5_l1()

    # 0. Slim faces.css to Wiki Typewriter Latin only & remove unused WenKai/Typewriter CJK slices
    (FONTS_DIR / "faces.css").write_text(
        '@font-face{font-family:"Wiki Typewriter Latin";src:local("ZhaohuaTypeWriter Light"),url("./typewriter-0.woff2") format("woff2");font-display:swap;unicode-range:U+0000-024F}\n',
        encoding="utf-8",
    )
    removed = 0
    for pattern in ("wenkai-*.woff2", "OFL-WenKai.txt"):
        for f in FONTS_DIR.glob(pattern):
            f.unlink()
            removed += 1
    for i in range(1, 20):
        f = FONTS_DIR / f"typewriter-{i}.woff2"
        if f.exists():
            f.unlink()
            removed += 1
    print(f"Cleaned {removed} unused font files; faces.css is now {(FONTS_DIR / 'faces.css').stat().st_size} bytes")

    # 1. Frequency-ranked Wiki RunYuan 45W
    ry_cmap = set(TTFont(RUNYUAN_PATH, lazy=True).getBestCmap().keys())
    for f in FONTS_DIR.glob("runyuan-45w-*.woff2"):
        f.unlink()
    ry_base = {
        cp for cp in ry_cmap
        if (0x0020 <= cp <= 0x007E)
        or (0x2010 <= cp <= 0x203B)
        or (0x3000 <= cp <= 0x301F)
        or (0xFF01 <= cp <= 0xFF5E)
    }
    ry_chunks = chunk_by_frequency(
        ry_cmap,
        ry_base,
        zh_freq,
        tier_sizes=[350, 550, 700],
        tail_chunk_size=650,
        pool_filter=lambda cp: (0x3000 <= cp <= 0x9FFF) or (0xF900 <= cp <= 0xFAFF) or (0xFF00 <= cp <= 0xFFEF),
    )
    ry_css = []
    ry_total = 0
    for idx, chunk in enumerate(ry_chunks):
        out = FONTS_DIR / f"runyuan-45w-{idx}.woff2"
        actual = subset_to_woff2(RUNYUAN_PATH, chunk, out)
        ry_total += out.stat().st_size
        ur = format_unicode_range(actual)
        ry_css.append(
            f'@font-face{{font-family:"Wiki RunYuan 45W";src:local("HYRunYuan-45W ExtraLight"),local("HYRunYuan-DEW"),url("./runyuan-45w-{idx}.woff2") format("woff2");font-weight:400;font-display:swap;unicode-range:{ur}}}'
        )
    (FONTS_DIR / "runyuan.css").write_text("\n".join(ry_css) + "\n", encoding="utf-8")
    print(f"Wiki RunYuan 45W: {len(ry_chunks)} slices, {ry_total/1024/1024:.2f} MB, slice0={(FONTS_DIR/'runyuan-45w-0.woff2').stat().st_size//1024}KB, css={(FONTS_DIR/'runyuan.css').stat().st_size//1024}KB")

    # 2. Frequency-ranked Wiki Mincho JP & Wiki Ming TC
    if REGIONAL_DIR.exists():
        for f in REGIONAL_DIR.glob("*"):
            f.unlink()
    REGIONAL_DIR.mkdir(parents=True, exist_ok=True)
    save_license(NOTO_JP_PATH, REGIONAL_DIR / "LICENSE-NotoSerifJP.txt")
    save_license(IMING_PATH, REGIONAL_DIR / "LICENSE-IMing.txt")

    reg_css = []
    with tempfile.TemporaryDirectory() as td:
        tmp_jp = Path(td) / "noto-serif-jp-300.ttf"
        jp_vf = TTFont(NOTO_JP_PATH)
        jp_300 = instantiateVariableFont(jp_vf, {"wght": 300}, inplace=True)
        jp_300["OS/2"].usWeightClass = 400
        jp_300.save(tmp_jp)
        jp_cmap = set(jp_300.getBestCmap().keys())

        jp_base = {
            cp for cp in jp_cmap
            if (0x0020 <= cp <= 0x007E)
            or (0x2010 <= cp <= 0x203B)
            or (0x3000 <= cp <= 0x30FF)
            or (0xFF01 <= cp <= 0xFF5E)
        }
        jp_chunks = chunk_by_frequency(
            jp_cmap,
            jp_base,
            ja_freq,
            tier_sizes=[280, 570],
            tail_chunk_size=600,
            pool_filter=lambda cp: cp in jis_cps or cp in ja_freq,
        )
        jp_total = 0
        for idx, chunk in enumerate(jp_chunks):
            out = REGIONAL_DIR / f"mincho-jp-{idx}.woff2"
            actual = subset_to_woff2(tmp_jp, chunk, out)
            jp_total += out.stat().st_size
            ur = format_unicode_range(actual)
            reg_css.append(
                f'@font-face{{font-family:"Wiki Mincho JP";src:url("./mincho-jp-{idx}.woff2") format("woff2");font-weight:400;font-display:swap;unicode-range:{ur}}}'
            )
        print(f"Wiki Mincho JP: {len(jp_chunks)} slices, {jp_total/1024/1024:.2f} MB, slice0={(REGIONAL_DIR/'mincho-jp-0.woff2').stat().st_size//1024}KB")

    iming_cmap = set(TTFont(IMING_PATH, lazy=True).getBestCmap().keys())
    missing_from_ry = {cp for cp in (set(zh_freq) | set(ja_freq)) if cp not in ry_cmap and cp in iming_cmap}
    tc_base = {
        cp for cp in iming_cmap
        if (0x0020 <= cp <= 0x007E)
        or (0x2010 <= cp <= 0x203B)
        or (0x3000 <= cp <= 0x301F)
        or (0xFF01 <= cp <= 0xFF5E)
    } | missing_from_ry
    tc_chunks = chunk_by_frequency(
        iming_cmap,
        tc_base,
        zh_freq,
        tier_sizes=[300, 500],
        tail_chunk_size=600,
        pool_filter=lambda cp: cp in big5_cps or cp in missing_from_ry,
    )
    tc_total = 0
    for idx, chunk in enumerate(tc_chunks):
        out = REGIONAL_DIR / f"ming-tc-{idx}.woff2"
        actual = subset_to_woff2(IMING_PATH, chunk, out)
        tc_total += out.stat().st_size
        ur = format_unicode_range(actual)
        reg_css.append(
            f'@font-face{{font-family:"Wiki Ming TC";src:url("./ming-tc-{idx}.woff2") format("woff2");font-weight:400;font-display:swap;unicode-range:{ur}}}'
        )
    (REGIONAL_DIR / "faces.css").write_text("\n".join(reg_css) + "\n", encoding="utf-8")
    print(f"Wiki Ming TC: {len(tc_chunks)} slices, {tc_total/1024/1024:.2f} MB, slice0={(REGIONAL_DIR/'ming-tc-0.woff2').stat().st_size//1024}KB, regional css={(REGIONAL_DIR/'faces.css').stat().st_size//1024}KB")


if __name__ == "__main__":
    main()
