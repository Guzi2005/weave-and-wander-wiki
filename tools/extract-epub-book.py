"""Extract structured chapter/article text, real captions, and illustrations from EPUB books into W&W Wiki."""
from __future__ import annotations
import io
import json
import posixpath
import re
import shutil
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from bs4 import BeautifulSoup, Tag
from PIL import Image

ROOT = Path(r"D:\workspace\W&W Wiki")
BIB_PATH = ROOT / "public/library/research/book-bibliography.json"
SCAN_IDX_PATH = ROOT / "public/library/research/book-scan-index.json"
SCANS_DIR = ROOT / "public/library/research/book-scans"
ASSETS_DIR = ROOT / "public/assets/book-analysis"

SKIP_IMG_RE = re.compile(
    r"(facebook|twitter|instagram|pinterest|youtube|tumblr|logo|colophon|publisher|signup|icon|ornament|divider|rule|dingbat|sec\.jpg|cover|title\.jpg)",
    re.I,
)
FESTIVAL_KEYWORDS = [
    "春节", "元旦", "元宵", "上元", "上巳", "寒食", "清明", "端午", "七夕", "中元", "中秋", "重阳", "冬至", "腊八", "除夕",
    "火把节", "泼水节", "三月街", "那达慕", "狂欢节", "Carnival", "Christmas", "Easter",
]


def dominant_swatches(img: Image.Image, count: int = 5) -> list[str]:
    small = img.convert("RGB").resize((96, 96), Image.LANCZOS)
    pal = small.quantize(colors=14, method=Image.MEDIANCUT)
    palette = pal.getpalette()
    counts = sorted(pal.getcolors() or [], reverse=True)
    out = []
    for _, idx in counts:
        r, g, b = palette[idx * 3 : idx * 3 + 3]
        if min(r, g, b) > 235 or max(r, g, b) < 20:
            continue
        hx = f"#{r:02x}{g:02x}{b:02x}"
        if hx not in out:
            out.append(hx)
        if len(out) >= count:
            break
    return out


def clean_text(text: str) -> str:
    text = re.sub(r"\r\n?", "\n", text)
    lines = [re.sub(r"[ \t\u3000]+", " ", ln).strip() for ln in text.split("\n")]
    lines = [ln for ln in lines if ln]
    return "\n".join(lines)


def resolve_zip_path(base_dir: str, rel_href: str) -> str:
    rel_href = rel_href.split("#")[0].split("?")[0]
    return posixpath.normpath(posixpath.join(base_dir, rel_href)).lstrip("/")


def extract_caption_for_img(img_tag: Tag) -> tuple[str, Tag | None]:
    """Return (caption_text, caption_element_to_skip_in_body_or_None)."""
    parent = img_tag.parent
    # 1. Inside <div class="inline_group|insert_group"> or <figure> with <p class="caption|captionx"> or <figcaption>
    if parent:
        cap_el = parent.find(["figcaption", "p"], class_=re.compile(r"caption", re.I))
        if not cap_el:
            fig = parent.find_parent(["figure", "div"])
            if fig and fig.name == "figure":
                cap_el = fig.find("figcaption")
        if cap_el:
            t = clean_text(cap_el.get_text(" ", strip=True))
            if t:
                return t[:260], cap_el

        # 2. Next sibling element with △... or caption class
        sib = parent.find_next_sibling(["p", "div", "figcaption"])
        if sib:
            t = clean_text(sib.get_text(" ", strip=True))
            cls = " ".join(sib.get("class") or []).lower()
            if t and (t.startswith("△") or "caption" in cls or (len(t) <= 140 and re.match(r"^(图\s*\d|Fig\.|Plate|Illustration)", t, re.I))):
                return t[:260], sib

    # 3. Non-generic alt text
    alt = (img_tag.get("alt") or "").strip()
    if alt and len(alt) > 6 and not re.match(r"^(images?|img|fig|pic|photo|illustration)\s*\d*$", alt, re.I):
        return alt[:220], None
    return "", None


def save_image(zf: zipfile.ZipFile, img_zip_path: str, out_img_dir: Path, plate_num: int, max_side: int = 960):
    raw_img = zf.read(img_zip_path)
    im = Image.open(io.BytesIO(raw_img))
    w, h = im.size
    if min(w, h) < 160 or max(w, h) < 220:
        return None
    im_rgb = im.convert("RGB")
    if max(w, h) > max_side:
        scale = max_side / max(w, h)
        im_rgb = im_rgb.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    fname = f"plate-{plate_num:03d}.webp"
    im_rgb.save(out_img_dir / fname, format="WEBP", quality=82)
    return fname, im_rgb.width, im_rgb.height, dominant_swatches(im_rgb)


def extract_epub_gdrdrcsh(book_id: str, epub_path: Path):
    """High-precision article-level extraction for 《古代人的日常生活》."""
    out_img_dir = ASSETS_DIR / book_id
    if out_img_dir.exists():
        shutil.rmtree(out_img_dir)
    out_img_dir.mkdir(parents=True, exist_ok=True)
    SCANS_DIR.mkdir(parents=True, exist_ok=True)

    units = []
    seen_imgs = set()
    saved_plates = 0
    prefaces = []
    toc_items = []

    with zipfile.ZipFile(epub_path, "r") as zf:
        names = set(zf.namelist())
        cont = ET.fromstring(zf.read("META-INF/container.xml"))
        rootfile = cont.find(".//{urn:oasis:names:tc:opendocument:xmlns:container}rootfile").attrib["full-path"]
        opf = ET.fromstring(zf.read(rootfile))
        ns = {"opf": "http://www.idpf.org/2007/opf", "dc": "http://purl.org/dc/elements/1.1/"}
        meta_out = {}
        for tag in ["title", "creator", "publisher", "date", "language", "identifier"]:
            els = [e.text.strip() for e in opf.findall(f".//dc:{tag}", ns) if e.text and e.text.strip()]
            if els:
                meta_out[tag] = els
        manifest = {i.attrib["id"]: i.attrib["href"] for i in opf.findall(".//opf:manifest/opf:item", ns)}
        spine = [i.attrib["idref"] for i in opf.findall(".//opf:spine/opf:itemref", ns)]
        opf_dir = posixpath.dirname(rootfile)

        page_num = 0
        for idref in spine:
            href = manifest.get(idref, "")
            # Skip cover, blank title page, TOC page, and back promo pages
            if any(k in href for k in ["cover_page", "part0000", "part0001", "part0009", "part0010", "part0011"]):
                continue
            full = resolve_zip_path(opf_dir, href)
            if full not in names:
                continue
            doc_dir = posixpath.dirname(full)
            soup = BeautifulSoup(zf.read(full).decode("utf-8", errors="ignore"), "html.parser")
            for bad in soup(["script", "style"]):
                bad.decompose()

            body = soup.body or soup
            h1 = body.find("h1")
            part_title = clean_text(h1.get_text(" ", strip=True)) if h1 else ""
            if part_title:
                toc_items.append({"title": part_title, "level": 1, "locator": f"单元 {page_num + 1}"})

            # Split body children by h2 into clean individual essays
            sections: list[tuple[str, list[Tag]]] = []
            cur_title = part_title or "序"
            cur_nodes: list[Tag] = []
            for child in body.children:
                if not isinstance(child, Tag):
                    continue
                if child.name == "h2":
                    if cur_nodes:
                        sections.append((cur_title, cur_nodes))
                    cur_title = clean_text(child.get_text(" ", strip=True))
                    cur_nodes = []
                elif child.name == "h1":
                    continue
                else:
                    cur_nodes.append(child)
            if cur_nodes:
                sections.append((cur_title, cur_nodes))

            for sec_idx, (sec_title, nodes) in enumerate(sections):
                blocks = []
                plates = []
                skip_els = set()
                # First pass: collect images & captions
                for nd in nodes:
                    imgs = [nd] if nd.name in ("img", "image") else nd.find_all(["img", "image"])
                    for img_tag in imgs:
                        src = img_tag.get("src") or img_tag.get("xlink:href") or ""
                        if not src:
                            continue
                        img_zip = resolve_zip_path(doc_dir, src)
                        if img_zip not in names or img_zip in seen_imgs or SKIP_IMG_RE.search(posixpath.basename(img_zip)):
                            continue
                        cap, cap_el = extract_caption_for_img(img_tag)
                        if cap_el is not None:
                            skip_els.add(id(cap_el))
                        # Skip pure chapter-opener decorative art without museum caption on empty opener chunks
                        if not cap and sec_idx == 0 and len(sections) > 1:
                            continue
                        seen_imgs.add(img_zip)
                        saved_plates += 1
                        res = save_image(zf, img_zip, out_img_dir, saved_plates)
                        if not res:
                            saved_plates -= 1
                            continue
                        fname, iw, ih, sw = res
                        clean_cap = cap.lstrip("△").strip() if cap else f"{sec_title} · 插图"
                        plates.append({
                            "image": f"/assets/book-analysis/{book_id}/{fname}",
                            "caption": clean_cap,
                            "rgb": sw,
                            "width": iw,
                            "height": ih,
                        })

                for nd in nodes:
                    if id(nd) in skip_els:
                        continue
                    t = clean_text(nd.get_text(" ", strip=True))
                    if t and not t.startswith("△"):
                        blocks.append(t)

                full_text = "\n\n".join(blocks)
                if len(full_text) < 80 and not plates:
                    continue

                page_num += 1
                label = f"{part_title.split('：')[0]} · {sec_title}" if (part_title and sec_title != part_title and "：" in part_title) else sec_title
                if sec_title != part_title:
                    toc_items.append({"title": sec_title, "level": 2, "locator": f"单元 {page_num}"})
                if sec_title in ("序", "序言") and not prefaces:
                    prefaces.append((sec_title, full_text[:850]))

                fests = [kw for kw in FESTIVAL_KEYWORDS if kw in full_text]
                unit = {"page": page_num, "label": label, "text": full_text[:12000]}
                if plates:
                    unit["plates"] = plates
                if fests:
                    unit["festivals"] = fests
                units.append(unit)

    return units, saved_plates, prefaces, meta_out, toc_items


def extract_epub_dress_codes(book_id: str, epub_path: Path):
    """High-precision chapter & scholarly plate extraction for Dress Codes (Richard Thompson Ford, 2021)."""
    out_img_dir = ASSETS_DIR / book_id
    if out_img_dir.exists():
        shutil.rmtree(out_img_dir)
    out_img_dir.mkdir(parents=True, exist_ok=True)
    SCANS_DIR.mkdir(parents=True, exist_ok=True)

    units = []
    seen_imgs = set()
    saved_plates = 0
    prefaces = []
    toc_items = []

    with zipfile.ZipFile(epub_path, "r") as zf:
        names = set(zf.namelist())
        cont = ET.fromstring(zf.read("META-INF/container.xml"))
        rootfile = cont.find(".//{urn:oasis:names:tc:opendocument:xmlns:container}rootfile").attrib["full-path"]
        opf = ET.fromstring(zf.read(rootfile))
        ns = {"opf": "http://www.idpf.org/2007/opf", "dc": "http://purl.org/dc/elements/1.1/"}
        meta_out = {}
        for tag in ["title", "creator", "publisher", "date", "language", "identifier", "description"]:
            els = [e.text.strip() for e in opf.findall(f".//dc:{tag}", ns) if e.text and e.text.strip()]
            if els:
                meta_out[tag] = els
        manifest = {i.attrib["id"]: i.attrib["href"] for i in opf.findall(".//opf:manifest/opf:item", ns)}
        spine = [i.attrib["idref"] for i in opf.findall(".//opf:spine/opf:itemref", ns)]
        opf_dir = posixpath.dirname(rootfile)

        page_num = 0
        for idref in spine:
            href = manifest.get(idref, "")
            low = href.lower()
            if any(k in low for k in ["signup", "cover", "title.xhtml", "copyright", "dedication", "epigraph", "also_by", "about_author", "adcard", "newsletter", "index", "notes", "endnote", "biblio", "acknow", "photo_credit", "toc"]):
                continue
            full = resolve_zip_path(opf_dir, href)
            if full not in names:
                continue
            doc_dir = posixpath.dirname(full)
            soup = BeautifulSoup(zf.read(full).decode("utf-8", errors="ignore"), "html.parser")
            for bad in soup(["script", "style"]):
                bad.decompose()

            # Build readable chapter title from chapter number + chapter title headings
            headings = [clean_text(h.get_text(" ", strip=True)) for h in soup.find_all(["h1", "h2", "h3"])[:2]]
            headings = [h for h in headings if h]
            if "insert" in low:
                heading = "Color Plate Insert · 彩色图版插页"
            elif "fm01" in low:
                heading = "Historical Milestones and Important Dress Codes · 服饰法规大事年表"
            elif len(headings) >= 2 and headings[0].lower().startswith(("chapter", "part")) and len(headings[0]) < 24:
                heading = f"{headings[0]}: {headings[1]}"
            elif headings:
                heading = headings[0]
            else:
                t_el = soup.find("title")
                heading = clean_text(t_el.get_text(" ", strip=True)) if t_el else ""

            # Skip bare part-divider pages without prose or plates
            plates = []
            skip_els = set()
            for img_tag in soup.find_all(["img", "image"]):
                src = img_tag.get("src") or img_tag.get("xlink:href") or ""
                if not src:
                    continue
                img_zip = resolve_zip_path(doc_dir, src)
                if img_zip not in names or img_zip in seen_imgs or SKIP_IMG_RE.search(posixpath.basename(img_zip)):
                    continue
                cap, cap_el = extract_caption_for_img(img_tag)
                if cap_el is not None:
                    skip_els.add(id(cap_el))
                seen_imgs.add(img_zip)
                saved_plates += 1
                res = save_image(zf, img_zip, out_img_dir, saved_plates)
                if not res:
                    saved_plates -= 1
                    continue
                fname, iw, ih, sw = res
                if not cap:
                    if "fm01" in low:
                        cap = f"Historical Milestones and Important Dress Codes Timeline (Page {len(plates)+1})"
                    else:
                        cap = f"{heading} · Figure {len(plates)+1}"
                plates.append({
                    "image": f"/assets/book-analysis/{book_id}/{fname}",
                    "caption": cap,
                    "rgb": sw,
                    "width": iw,
                    "height": ih,
                })

            blocks = []
            for el in soup.find_all(["h1", "h2", "h3", "h4", "p", "li", "blockquote"]):
                if id(el) in skip_els:
                    continue
                cls = " ".join(el.get("class") or []).lower()
                if "caption" in cls:
                    continue
                t = clean_text(el.get_text(" ", strip=True))
                if t and (not blocks or blocks[-1] != t):
                    blocks.append(t)
            full_text = "\n\n".join(blocks)
            if "insert" in low and plates:
                full_text = f"全书 21 幅核心历史服饰彩色插页图版，涵盖中世纪垂褶袍服、伊丽莎白一世宫廷华服、圣女贞德男装、修女服饰体系、七年战争军服妆容至当代礼仪着装。\n\n" + "\n".join(f"• {p['caption']}" for p in plates)

            if len(full_text) < 250 and not plates:
                continue

            page_num += 1
            if "intro" in low and not prefaces:
                prefaces.append(("Introduction", full_text[:950]))
            lvl = 1 if heading.startswith(("Part", "Introduction", "Color Plate", "Historical Milestones", "Conclusion")) else 2
            toc_items.append({"title": heading, "level": lvl, "locator": f"单元 {page_num}"})

            fests = [kw for kw in FESTIVAL_KEYWORDS if kw.lower() in full_text.lower()]
            unit = {"page": page_num, "label": heading or f"Chapter {page_num}", "text": full_text[:14000]}
            if plates:
                unit["plates"] = plates
            if fests:
                unit["festivals"] = fests
            units.append(unit)

    return units, saved_plates, prefaces, meta_out, toc_items


def persist_book(book_id: str, units: list, saved_plates: int, prefaces: list, meta_out: dict, toc_items: list):
    (SCANS_DIR / f"{book_id}.json").write_text(json.dumps(units, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    idx = json.loads(SCAN_IDX_PATH.read_text(encoding="utf-8"))
    idx[book_id] = len(units)
    SCAN_IDX_PATH.write_text(json.dumps(idx, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    bib = json.loads(BIB_PATH.read_text(encoding="utf-8"))
    entry = bib.setdefault(book_id, {})
    facts = [f for f in entry.get("facts", []) if f and f[0] != "电子书拆解"]
    existing_fact_keys = {f[0] for f in facts}

    def add_fact(k, v, src):
        if v and k not in existing_fact_keys:
            facts.append([k, v, src])
            existing_fact_keys.add(k)

    if meta_out.get("publisher"):
        add_fact("出版社", meta_out["publisher"][0], "EPUB OPF 元数据")
    if meta_out.get("creator"):
        add_fact("著者", "、".join(meta_out["creator"]), "EPUB OPF 元数据")
    if meta_out.get("date"):
        add_fact("出版日期", meta_out["date"][0][:10], "EPUB OPF 元数据")
    if meta_out.get("identifier"):
        for ident in meta_out["identifier"]:
            digits = re.sub(r"[^0-9Xx]", "", ident)
            if len(digits) in (10, 13):
                add_fact("ISBN", digits, "EPUB OPF 元数据")
                break
    facts.append(["电子书拆解", f"已拆解 {len(units)} 个正文单元与 {saved_plates} 幅附原图注插图", "EPUB 原文与插图拆解"])
    entry["facts"] = facts

    extracts = entry.setdefault("extracts", [])
    existing_labels = {e[0] for e in extracts if e}
    ai_sections = entry.setdefault("aiSections", [])

    if meta_out.get("description") and not any(l.startswith("内容简介") for l in existing_labels):
        desc_clean = clean_text(BeautifulSoup(meta_out["description"][0], "html.parser").get_text(" ", strip=True))
        if len(desc_clean) > 40:
            extracts.append(["内容简介", "EPUB 出版元数据", desc_clean[:1000]])
            if "intro" not in ai_sections:
                ai_sections.append("intro")

    if prefaces and "序言摘录" not in existing_labels:
        p_head, p_txt = prefaces[0]
        extracts.append(["序言摘录", f"EPUB《{p_head}》原文摘录", p_txt])
        if "preface" not in ai_sections:
            ai_sections.append("preface")

    if not entry.get("toc") and toc_items:
        entry["toc"] = toc_items
        entry["tocSource"] = "EPUB 章节目录拆解"
        if "contents" not in ai_sections:
            ai_sections.append("contents")

    BIB_PATH.write_text(json.dumps(bib, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    r1 = extract_epub_gdrdrcsh(
        "WW-BIB-GDRDRCSH-2020",
        Path(r"D:\Zotero Files\Zotero\storage\4RZ6Y3PM\讲历史的王老师 - 2020 - 古代人的日常生活.epub"),
    )
    persist_book("WW-BIB-GDRDRCSH-2020", *r1)

    r2 = extract_epub_dress_codes(
        "WW-BIB-DC-FORD-2021",
        Path(r"D:\Zotero Files\Zotero\storage\VD65MTWW\Ford - 2021 - Dress codes how the laws of fashion made history.epub"),
    )
    persist_book("WW-BIB-DC-FORD-2021", *r2)

    print(json.dumps([
        {
            "book_id": "WW-BIB-GDRDRCSH-2020",
            "units": len(r1[0]),
            "plates": r1[1],
            "sample_captions": [p["caption"] for u in r1[0] for p in u.get("plates", [])][:6],
        },
        {
            "book_id": "WW-BIB-DC-FORD-2021",
            "units": len(r2[0]),
            "plates": r2[1],
            "sample_captions": [p["caption"] for u in r2[0] for p in u.get("plates", [])][:6],
        },
    ], ensure_ascii=False, indent=2))
