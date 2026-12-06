"""Build museum-grade archival dissection for 《贵州少数民族服饰资料（布依族）》(贵州人民出版社, 1983)."""
from __future__ import annotations
import json
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(r"D:\workspace\W&W Wiki")
SRC_DIR = ROOT / ".local-development/book-ocr/WW-BIB-GZSSMZ-BYZ-1980"
BOOK_ID = "WW-BIB-GZSSMZ-BYZ-1983"
OLD_ID = "WW-BIB-GZSSMZ-BYZ-1980"

OUT_IMG_DIR = ROOT / "public/assets/book-analysis" / BOOK_ID
IMPRINT_IMG = ROOT / "public/assets/research/book-imprints/ww-bib-gzssmz-byz-1983-2.webp"
SCANS_FILE = ROOT / f"public/library/research/book-scans/{BOOK_ID}.json"
SCAN_IDX_PATH = ROOT / "public/library/research/book-scan-index.json"
BIB_PATH = ROOT / "public/library/research/book-bibliography.json"
RECORDS_PATH = ROOT / "data/records.json"

MENTIONS = [
    {"name": "布依族", "href": "#/ethnic/ethnic-09"},
    {"name": "贵州省", "href": "#/region/520000"},
]

PLATES_META = [
    (4, "彩图一 · 蜡染百褶裙盛装布依族女子", "乔德珑",
     "坐姿布依族盛装女子。头缠蓝白几何纹花布包头帕；身着靛蓝宽袖右衽大襟短衣，袖身自上而下饰蜡染涡卷纹、蓝白格纹与折枝花卉纹三段宽带，领缘镶红白菱格纹与青绿几何花边，内衬朱红高领；腰束宽幅品红丝绸长带，下配黑底蓝白几何镶边围腰与靛蓝白地菱点纹蜡染百褶长裙，底摆加宽深靛蓝裙脚；足穿素黑圆口布鞋。右侧钤画师朱文印。"),
    (5, "彩图二 · 挎芭蕉竹篮的布依族青年女子", "余碧芳",
     "立姿布依族青年女子，右手挎满载青芭蕉的竹编背篓。头缠多层白色细褶头帕，外露乌黑盘发假髻；身着靛蓝立领大襟长袖衣，肩部与袖口镶翠绿花纹滚边，胸前系黑布半身围兜，兜心以挑花刺绣折枝花果纹，红绳系颈，腰后垂黄红彩带；下穿深青直筒宽脚长裤，裤脚饰蓝白双道边与水禽折枝纹，翻卷浅灰裤脚；足穿浅蓝搭袢布鞋，腕戴白银镯。左下角钤朱文印。"),
    (6, "彩图三 · 背竹篓的布依族蜡染百褶裙女子", "余碧芳",
     "侧身立姿，背负斜纹人字编竹篓。头系红蓝锯齿纹发带并垂蓝白条纹布帕；穿靛蓝立领短上衣，领缘饰黄绿三角纹，肩头镶红蓝方格纹饰片，宽袖饰紫白卷草蜡染纹；腰间束浅青绿长丝绸腰带并垂长飘带，前系黑底蓝白菱格宽边长围腰；下配蓝白菱点纹蜡染百褶长裙，裙腰保留锯齿几何蜡染接片；足着粉红袜与黑色搭扣布鞋。左下角钤朱文印。"),
    (7, "彩图四 · 戴宽幅靛蓝折角包头的布依族女子", "陈慎恪",
     "正面立姿，左手轻抚头帕。头戴高阔斜折靛蓝土布包头，两端垂于颈侧；上着藕荷紫拼蓝袖大襟衣，袖口翻白边，肩颈饰深青底绿边云肩，胸前系黑布梯形绣花围腰胸兜，兜心绣粉底红花，银链银扣挂颈；下着宽腿墨青长裤与黑色浅口布鞋；右手挽白绿条纹织花流苏布挎包，腕戴银镯。左下角钤朱文印。"),
    (8, "彩图五 · 挑担吹叶的布依族行旅女子", "乔德珑",
     "侧身行进姿，右肩扛青竹扁担，前挂方竹篮、后悬竹编背笠与刺绣蓝底花卉布包，左手捏树叶吹奏木叶曲。头以白布绕粗发辫包扎成尖结；身着绛紫色立领大襟短衫，腰缠两道白布绣花腰带，腰侧垂白丝穗并缀彩色料珠；下着深墨蓝宽筒长裤，足穿白色搭袢布鞋。左下角钤圆朱文印。"),
    (9, "彩图六 · 撑黑伞提竹篮的布依族青衣女子", "乔德珑",
     "正面立姿，右手撑黑布折叠伞，左臂挽方口竹编提篮。头包蓝黑格纹土布大花帕；上穿青灰色立领斜襟布衫，领口与翻折袖口露出浅粉白内衣袖缘；下着素面深靛青宽长裤与黑色船形布鞋。整体色彩素雅沉静，呈现日常赶场装束。左下角钤椭圆朱文印。"),
    (10, "彩图七 · 戴三道白条高筒青布帽的坐姿女子", "乔德珑",
     "坐于山石上轻嗅红花，右手腕与左手腕皆戴红色手镯，耳垂流苏状银坠。头戴高筒深青布帽，侧面斜饰三条清晰白条纹；上穿靛蓝立领大襟衣，领肩与袖口镶墨绿底几何挑花宽边；腰系白色长腰带，垂端绣花草并接墨绿尖角；下穿黑色宽长裤，左手挽深紫底大红花卉绣布挎包。左下角钤圆朱文印。"),
    (11, "彩图八 · 木架织花带的布依族女子", "陈慎恪",
     "端坐长木凳，俯身于双立柱木质织带架前手工编织花带，架垂两枚葫芦形坠锤。头包深蓝布帕，额前露白底蓝点饰带与红彩花边；上着青灰右衽大襟长衣，圆领与大襟边缘饰黑地橘红绣花云肩及滚边，宽白翻袖内露浅绿底红花刺绣内袖；下着墨蓝长裤，裤脚镶浅蓝双道花边，足穿绣花露趾布鞋。右下角钤朱文印。"),
    (12, "彩图九 · 背竹篓采花的布依族青年女子", "乔德珑",
     "步履轻快，背负满盛藤叶的竹背篓，左手轻拈黄色野菊。束高髻、耳际簪小花；内穿白色立领斜襟短衫，袖身织细灰条纹；外罩深黑无袖宽围兜，胸前以深红宽背带系大蝴蝶结，用于固定背篓并作醒目装饰；下着靛蓝直筒长裤与白色搭袢布鞋，双腕佩银镯。左下角钤「乔」字朱文印。"),
    (13, "彩图十 · 吹奏乐器配花包的布依族女子", "乔德珑",
     "斜倚山石，背负花编竹斗笠，双手执管吹奏，胸前悬垂一枚布依族传统绣花珠穗「花包」。头包宽幅白布头帕，额际露黄白滚边；上着浅米黄立领长袖衫，袖口翻白，外罩黑色无袖长围兜，兜摆饰细白滚边；下穿墨黑长裤与白色搭袢布鞋。右下角钤「乔」字朱文印。"),
    (14, "彩图十一 · 吹奏竹笛的两位布依族男青年", "乔德珑",
     "二人并坐山石之上，手持竹笛（勒尤/双管笛）合奏，笛尾缀红珠黄穗，身后皆背竹编斗笠。二人均以厚白土布多层缠绕成宽大包头；前景男青年着靛蓝立领对襟/大襟布衣，领口饰白锯齿纹、胸露红内襟，衣襟与两口袋均滚双道细白边，腰束白布带，下穿墨灰宽裤与白布鞋；后景男青年着白色立领布衫与浅蓝长裤。右侧钤朱文印。"),
    (15, "彩图十二 · 戴银盘假髻头饰的梳妆布依族女子（附背面头饰细部）", "余碧芳",
     "坐于长条木凳上手持椭圆小镜整理发饰，左上角特设背面头饰结构图。正面与背面清晰展示布依族假髻盘头形制：外裹黑布、额际点缀白色小花点饰带，顶部插银梳，后脑假髻正中嵌圆形放射状银盘饰；上穿灰紫色右衽大襟衣，云肩、大襟与袖口镶黑底金绿绣花及白色锯齿牙边，内露暗红里袖；下着黑宽裤与绣花系带凉鞋。左侧钤「余」「碧芳」朱文双印。"),
    (16, "彩图十三 · 执竹筛的布依族青年女子", "陈慎恪",
     "站姿，左手平托圆口竹编筛盘，右侧可见原藏书淡蓝圆章痕。头裹蓝灰叠折布帕，额前饰黑白串珠状花带，脑后长辫垂于左肩；上穿靛蓝灰大襟衣，袖口翻宽白边，肩颈饰黑地金绿边云肩，颈挂银珠链，胸前系黑布围兜，兜心嵌红地刺绣梯形牌饰，腰后垂白丝穗；下穿墨黑长裤与蓝布鞋。右下角钤朱文印。"),
    (17, "彩图十四 · 挽绿绸带挎花包的布依族少女", "陈慎恪",
     "缓步前行，左肩斜挎深褐暗纹流苏布挎包。乌发盘髻并垂长辫，额箍浅蓝白发带，右侧簪暖橙花饰并垂蓝白飘带；内穿橙点白翻领衬衫，外罩浅蓝灰短上衣，两肩拼贴深墨蓝方形护肩贴布，腰间束草绿丝绸腰带并留长飘尾；下穿墨黑直筒长裤，足着浅绿袜与黑色搭扣布鞋。右下角钤朱文印。"),
    (18, "彩图十五 · 持斗笠采花的布依族青年女子", "乔德珑",
     "回眸微笑，右臂抱竹编花斗笠，腰后背篓插满盛放山花绿叶。头裹白色流苏布头帕；上穿天蓝色立领斜襟布衫，袖口镶墨绿几何花边，腰束宽幅白布腰带并于侧前方打结长垂；下着黑色直筒长裤，裤脚上方绣浅青双道卷草纹饰带，翻卷灰青裤脚；足穿白色搭袢布鞋，腕戴银镯。右下角钤「乔」字朱文印。"),
    (19, "彩图十六 · 抛接绣花包的布依族女子", "乔德珑",
     "回身昂首抛接空中飞舞的布依族定情「花包」（心形绣囊缀彩珠黄穗与长飘带，常见于「赶表」「丢花包」节庆交往）。发髻前系白发带并簪红花，佩长银耳坠与银镯；上穿淡青绿立领右衽短衫，腰间斜系深靛蓝长布带，下配黑色长裤，裤脚饰暗青蓝卷草绣花宽边；足穿黑色搭袢布鞋。右下角钤「德珑」朱文印。"),
]


def dominant_swatches(img: Image.Image, count: int = 5) -> list[str]:
    small = img.convert("RGB").resize((120, 120), Image.LANCZOS)
    pal = small.quantize(colors=16, method=Image.MEDIANCUT)
    palette = pal.getpalette()
    counts = sorted(pal.getcolors() or [], reverse=True)
    out = []
    for _, idx in counts:
        r, g, b = palette[idx * 3 : idx * 3 + 3]
        if min(r, g, b) > 232 or max(r, g, b) < 18:
            continue
        hx = f"#{r:02x}{g:02x}{b:02x}"
        if hx not in out:
            out.append(hx)
        if len(out) >= count:
            break
    return out


def smart_trim_plate(im: Image.Image, pad: int = 34) -> Image.Image:
    """Trim outer near-white scan margins while preserving artwork and artist seals cleanly."""
    rgb = im.convert("RGB")
    w, h = rgb.size
    # Build mask of non-white pixels (ignore tiny edge scan specks within 14px of page border)
    gray = rgb.convert("L")
    px = gray.load()
    min_x, min_y, max_x, max_y = w, h, 0, 0
    for y in range(18, h - 18, 2):
        for x in range(18, w - 18, 2):
            if px[x, y] < 235:
                if x < min_x: min_x = x
                if x > max_x: max_x = x
                if y < min_y: min_y = y
                if y > max_y: max_y = y
    if max_x <= min_x or max_y <= min_y:
        return rgb
    box = (
        max(0, min_x - pad),
        max(0, min_y - pad),
        min(w, max_x + pad),
        min(h, max_y + pad),
    )
    cropped = rgb.crop(box)
    if max(cropped.size) > 1000:
        scale = 1000 / max(cropped.size)
        cropped = cropped.resize((round(cropped.width * scale), round(cropped.height * scale)), Image.LANCZOS)
    return cropped


def main():
    if OUT_IMG_DIR.exists():
        shutil.rmtree(OUT_IMG_DIR)
    OUT_IMG_DIR.mkdir(parents=True, exist_ok=True)
    IMPRINT_IMG.parent.mkdir(parents=True, exist_ok=True)

    # 1. Save Page 2 colophon imprint image
    p2 = Image.open(SRC_DIR / "2.jpg").convert("RGB")
    p2_small = p2.resize((round(p2.width * 900 / p2.height), 900), Image.LANCZOS)
    p2_small.save(IMPRINT_IMG, format="WEBP", quality=82)

    # 2. Save Page 3 publication note image
    p3 = smart_trim_plate(Image.open(SRC_DIR / "3.jpg"), pad=48)
    p3.save(OUT_IMG_DIR / "preface-p03.webp", format="WEBP", quality=82)

    units = [
        {
            "page": 1,
            "label": "版权页（PDF 第 2 页）",
            "text": (
                "责任编辑 / 封面设计：宋承志\n"
                "书名：贵州少数民族服饰资料（布依族）\n"
                "绘者：乔德珑、余碧芳、陈慎恪 绘\n"
                "出版：贵州人民出版社出版（贵阳市延安中路 5 号）\n"
                "发行与印刷：贵州省新华书店发行 · 贵州新华印刷厂印刷\n"
                "规格：787×1092 毫米 16 开本 2 印张\n"
                "版次：1983 年 2 月第 1 版 1983 年 2 月第 1 次印刷\n"
                "统一书号：8115·929 ｜ 定价：1.00 元"
            ),
            "plates": [{
                "image": "/assets/research/book-imprints/ww-bib-gzssmz-byz-1983-2.webp",
                "caption": "原书版权页书影（核实出版年为 1983 年 2 月第 1 版，纠正旧著录 1980 年误记）",
                "rgb": [],
                "width": p2_small.width,
                "height": p2_small.height,
            }],
            "mentions": MENTIONS,
        },
        {
            "page": 2,
            "label": "出版说明（PDF 第 3 页）",
            "text": (
                "出版说明\n\n"
                "贵州是我们祖国大家庭中的一个多民族省份，居住着汉、苗、布依、侗、水、仡佬等民族。"
                "他们在长期的劳动和斗争生活中，用刺绣、蜡染、挑花等手工艺创造自己特有的服饰，它是我国整个文化遗产的组成部分。\n\n"
                "这套《贵州少数民族服饰资料》将分辑介绍他们的服饰特点，供美术工作者研究参考。本辑选编布依族部分，计彩图十六幅。\n\n"
                "——编者"
            ),
            "plates": [{
                "image": f"/assets/book-analysis/{BOOK_ID}/preface-p03.webp",
                "caption": "原书《出版说明》书影（PDF 第 3 页）",
                "rgb": [],
                "width": p3.width,
                "height": p3.height,
            }],
            "mentions": MENTIONS,
        },
    ]

    toc = [
        {"title": "版权页", "level": 1, "locator": "PDF 第 2 页"},
        {"title": "出版说明", "level": 1, "locator": "PDF 第 3 页"},
    ]

    for idx, (pdf_page, title, artist, desc) in enumerate(PLATES_META, start=1):
        im = smart_trim_plate(Image.open(SRC_DIR / f"{pdf_page}.jpg"), pad=36)
        fname = f"plate-{idx:02d}.webp"
        im.save(OUT_IMG_DIR / fname, format="WEBP", quality=84)
        sw = dominant_swatches(im, count=5)
        units.append({
            "page": idx + 2,
            "label": f"{title}（PDF 第 {pdf_page} 页）",
            "text": f"{desc}\n\n画师署名：{artist} 绘（据画面钤印核校）｜原书位置：PDF 第 {pdf_page} 页（彩图第 {idx} 幅）",
            "plates": [{
                "image": f"/assets/book-analysis/{BOOK_ID}/{fname}",
                "caption": f"{title}（{artist} 绘 · PDF 第 {pdf_page} 页）",
                "rgb": sw,
                "width": im.width,
                "height": im.height,
            }],
            "mentions": MENTIONS,
        })
        toc.append({"title": title, "level": 1, "locator": f"PDF 第 {pdf_page} 页"})

    # 3. Write per-book scan JSON and update book-scan-index.json
    SCANS_FILE.write_text(json.dumps(units, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    scan_idx = json.loads(SCAN_IDX_PATH.read_text(encoding="utf-8"))
    scan_idx.pop(OLD_ID, None)
    scan_idx[BOOK_ID] = len(units)
    SCAN_IDX_PATH.write_text(json.dumps(scan_idx, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 4. Update book-bibliography.json
    bib = json.loads(BIB_PATH.read_text(encoding="utf-8"))
    bib.pop(OLD_ID, None)
    bib[BOOK_ID] = {
        "facts": [
            ["出版社", "贵州人民出版社（贵阳市延安中路 5 号）", "版权页 · PDF 第 2 页"],
            ["绘者", "乔德珑、余碧芳、陈慎恪", "版权页 · PDF 第 2 页"],
            ["责任编辑与封面设计", "宋承志", "版权页 · PDF 第 2 页"],
            ["版印记录", "1983 年 2 月第 1 版 1983 年 2 月第 1 次印刷", "版权页 · PDF 第 2 页"],
            ["统一书号", "8115·929（定价 1.00 元）", "版权页 · PDF 第 2 页"],
            ["开本印张", "787×1092 毫米 16 开本 2 印张", "版权页 · PDF 第 2 页"],
            ["电子文件", "20 页（正文含版权页、出版说明与彩图 16 幅）", "原书核校"],
        ],
        "contributors": [
            {"role": "绘者", "name": "乔德珑"},
            {"role": "绘者", "name": "余碧芳"},
            {"role": "绘者", "name": "陈慎恪"},
            {"role": "责任编辑", "name": "宋承志"},
        ],
        "imprints": [
            {"page": 2, "image": "/assets/research/book-imprints/ww-bib-gzssmz-byz-1983-2.webp"}
        ],
        "toc": toc,
        "tocSource": "全书 16 幅布依族彩图逐幅视觉核校编目（PDF 第 2–19 页）",
        "extracts": [
            [
                "内容简介",
                "AI 依据全书 16 幅彩图与出版说明整理",
                "本书为贵州人民出版社 1983 年出版的《贵州少数民族服饰资料》布依族分辑，由乔德珑、余碧芳、陈慎恪绘制十六幅彩图。图版系统呈现贵州不同支系布依族男女的日常劳作、赶场行旅、织带梳妆与吹笛丢花包等装束，涵盖蜡染百褶裙、蓝白包头帕、三道白条高帽、假髻银盘头饰、云肩大襟衣、绣花围兜及男装白边对襟衫等典型形制。",
            ],
            [
                "序言摘录",
                "出版说明 · PDF 第 3 页",
                "贵州是我们祖国大家庭中的一个多民族省份，居住着汉、苗、布依、侗、水、仡佬等民族。他们在长期的劳动和斗争生活中，用刺绣、蜡染、挑花等手工艺创造自己特有的服饰，它是我国整个文化遗产的组成部分。这套《贵州少数民族服饰资料》将分辑介绍他们的服饰特点，供美术工作者研究参考。本辑选编布依族部分，计彩图十六幅。——编者",
            ],
        ],
        "aiSections": ["contents", "intro", "preface"],
    }
    BIB_PATH.write_text(json.dumps(bib, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 5. Update data/records.json (rename OLD_ID -> BOOK_ID and correct 1980 -> 1983 colophon facts)
    db = json.loads(RECORDS_PATH.read_text(encoding="utf-8"))
    for r in db["records"]:
        if r.get("id") in (OLD_ID, BOOK_ID):
            r["id"] = BOOK_ID
            r.setdefault("source", {})
            r["source"]["author"] = "乔德珑；余碧芳；陈慎恪"
            r["source"]["year"] = "1983"
            r["notes"] = (
                "出版社：贵州人民出版社\n"
                "出版年：1983-02\n"
                "书号：8115·929\n"
                "开本：16开（2印张，彩图16幅）\n"
                "丛书：贵州少数民族服饰资料"
            )
    lib_recs = db.get("library", {}).get("records", {})
    if OLD_ID in lib_recs:
        lib_recs[BOOK_ID] = lib_recs.pop(OLD_ID)
    if BOOK_ID in lib_recs:
        lib_recs[BOOK_ID]["note"] = (
            "出版社：贵州人民出版社\n"
            "出版年：1983-02\n"
            "书号：8115·929\n"
            "开本：16开（2印张，彩图16幅）\n"
            "丛书：贵州少数民族服饰资料"
        )
        lib_recs[BOOK_ID].setdefault("source", {})["author"] = "乔德珑；余碧芳；陈慎恪"
    RECORDS_PATH.write_text(json.dumps(db, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    total_kb = sum(p.stat().st_size for p in OUT_IMG_DIR.glob("*.webp")) / 1024
    print(json.dumps({
        "book_id": BOOK_ID,
        "units": len(units),
        "plates": 16,
        "img_total_kb": round(total_kb, 1),
        "imprint_kb": round(IMPRINT_IMG.stat().st_size / 1024, 1),
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
