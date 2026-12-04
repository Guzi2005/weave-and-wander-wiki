"""Make one WebP contact sheet per Black Silk crest family (requires Pillow and requests)."""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit

from PIL import Image, ImageChops, ImageOps
import requests


ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "public/library/black-silk-catalog.json"
MANIFEST = ROOT / "public/library/black-silk-plates.json"
PLATES = ROOT / "public/assets/research/black-silk/plates"
CACHE = ROOT / ".local-development/black-silk-images"
CELL = 160
LOCAL = threading.local()
RESAMPLE = getattr(Image, "Resampling", Image).LANCZOS


def original(url):
    location = urlsplit(url)
    if location.scheme != "https" or location.hostname not in {"www.black-silk.com", "black-silk.com"}:
        raise ValueError(f"Unexpected crest image address: {url}")
    key = hashlib.sha256(url.encode()).hexdigest()
    path = CACHE / key[:2] / key
    if path.exists():
        return path
    if not hasattr(LOCAL, "session"):
        LOCAL.session = requests.Session()
        LOCAL.session.headers["User-Agent"] = "Weave-and-Wander Wiki catalog import/1.0"
    for attempt in range(4):
        try:
            response = LOCAL.session.get(url, timeout=(8, 20))
            response.raise_for_status()
            with Image.open(io.BytesIO(response.content)) as image:
                image.load()
            path.parent.mkdir(parents=True, exist_ok=True)
            temporary = path.with_suffix(".part")
            temporary.write_bytes(response.content)
            temporary.replace(path)
            return path
        except (OSError, requests.RequestException):
            if attempt == 3:
                raise
            time.sleep(0.5 * 2**attempt)


def transparent_crest(source):
    # All catalogue originals are monochrome ink on white. On tinted paper,
    # gray edge pixels should be translucent ink, not an opaque white fringe.
    image = ImageOps.exif_transpose(source).convert("RGBA")
    image.thumbnail((CELL, CELL), RESAMPLE)
    coverage = ImageOps.invert(image.convert("L")).point(lambda a: 0 if a <= 4 else a)
    ink = Image.new("RGBA", image.size)
    ink.putalpha(ImageChops.multiply(coverage, image.getchannel("A")))
    return ink


def make_sheet(group, pool):
    slug = group["slug"]
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", slug):
        raise ValueError(f"Unexpected family slug: {slug}")
    addresses = [variant["image"] for variant in group["variants"]]
    if not addresses:
        return None
    sources = dict(zip(dict.fromkeys(addresses), pool.map(original, dict.fromkeys(addresses))))
    columns = math.ceil(math.sqrt(len(addresses)))
    rows = math.ceil(len(addresses) / columns)
    sheet = Image.new("RGBA", (columns * CELL, rows * CELL))
    for index, address in enumerate(addresses):
        with Image.open(sources[address]) as source:
            image = transparent_crest(source)
            x = index % columns * CELL + (CELL - image.width) // 2
            y = index // columns * CELL + (CELL - image.height) // 2
            sheet.paste(image, (x, y))
    name = slug + ".webp"
    output = PLATES / name
    temporary = output.with_suffix(".part")
    sheet.save(temporary, format="WEBP", lossless=True, method=2)
    with Image.open(temporary) as result:
        result.load()
        if result.size != sheet.size:
            raise ValueError(f"Incorrect plate dimensions: {slug}")
    temporary.replace(output)
    cover_name = slug + "-cover.webp"
    cover = sheet.crop((0, 0, CELL, CELL))
    cover.save(PLATES / cover_name, format="WEBP", lossless=True, method=2)
    base = "/assets/research/black-silk/plates/"
    return {"image": base + name, "cover": base + cover_name, "cols": columns, "rows": rows, "size": CELL}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()
    catalog = json.loads(CATALOG.read_text(encoding="utf-8-sig"))
    PLATES.mkdir(parents=True, exist_ok=True)
    manifest = {}
    total = 0
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        for group in catalog:
            if group["slug"] in manifest:
                raise ValueError("Duplicate crest family: " + group["slug"])
            entry = make_sheet(group, pool)
            if entry:
                manifest[group["slug"]] = entry
                total += len(group["variants"])
            print(f"{len(manifest)} sheets, {total} images", flush=True)
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
