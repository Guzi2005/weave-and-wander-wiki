"""Import project slides from the cached UNESCO pages. Run via import-ich-photos.ps1."""
import argparse
from html import unescape
import json
from pathlib import Path
import re
from urllib.parse import urljoin


BASE = 'https://ich.unesco.org'
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets/ich-photos'


def slides(page):
    for block in re.findall(r'<dl class="slideshow-item">(.*?)</dl>', page, re.S):
        photo_id = re.search(r'photoID=(\d+)', block)[1]
        variants = dict(re.findall(r'(/img/photo/thumb/[^" ,]+\.webp)(?:\?[^" ,]*)? (\d+)w', block))
        source = min(variants, key=lambda url: abs(int(variants[url]) - 700))
        caption = re.search(r'class="[^"]*copyright-caption">(.*?)</dd>', block, re.S)[1]
        yield photo_id, urljoin(BASE, source), ' '.join(unescape(re.sub('<[^>]+>', ' ', caption)).split())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', required=True, type=Path)
    parser.add_argument('--queue', required=True, type=Path)
    args = parser.parse_args()
    entries = json.loads((ROOT / 'public/library/ich/catalog.json').read_bytes())['entries']
    by_entry, sources = {}, {}
    for entry in entries:
        project = entry['id']
        page = (args.cache / 'pages' / (project + '.html')).read_text('utf-8-sig')
        items = []
        for photo, url, credit in slides(page):
            sources[photo] = url
            items.append(dict(id=photo, credit=credit))
        if not items:
            raise ValueError('No slides found: ' + project)
        by_entry[project] = items
    (OUT / 'images').mkdir(parents=True, exist_ok=True)
    args.queue.write_text(json.dumps(sources), encoding='utf8')
    manifest = OUT / 'photos.json'
    temp = manifest.with_suffix('.tmp')
    temp.write_text(json.dumps(by_entry, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    temp.replace(manifest)
    print(f'{len(by_entry)} galleries, {len(sources)} distinct images')


if __name__ == '__main__':
    main()
