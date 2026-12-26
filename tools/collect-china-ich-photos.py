"""Prepare a private contact sheet from public project pages. Python: requests, beautifulsoup4, Pillow.
python tools/collect-china-ich-photos.py urls.json .local-snapshots/ich-review
urls.json is a list of {id, url, site} from a local heritage or other public archive.
Review each caption, photo, locality and applicant. Copy only verified rows from
candidates.json to reviewed.json and supply caption, credit and corrected source title.
node tools/china-ich-photos.mjs --import reviewed.json --cache .local-snapshots/ich-review
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html import escape
from io import BytesIO
import json
from pathlib import Path
import sys
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup
from PIL import Image


def fetch(url):
    parts = urlsplit(url)
    if parts.scheme not in ('http', 'https') or not parts.hostname or parts.username:
        raise ValueError(url)
    with requests.get(url, stream=True, timeout=(5, 12)) as response:
        response.raise_for_status()
        data = response.raw.read(9000001, decode_content=True)
        if len(data) > 9000000:
            raise ValueError('文件过大')
        return data, response.url


def collect(job):
    entry, page, folder = job
    url = page['url']
    try:
        raw, base = fetch(url)
        try:
            raw = raw.decode('utf8')
        except UnicodeDecodeError:
            raw = raw.decode('gb18030', 'replace')
        doc = BeautifulSoup(raw, 'html.parser')
    except (requests.RequestException, ValueError, OSError) as error:
        print(entry['id'], url, error)
        return []
    heading = doc.select_one('h1') or doc.title
    title = heading.get_text(strip=True) if heading else ''
    article = doc.select_one('article, .TRS_Editor, .article-content') or doc
    seen, results = set(), []
    for im in article.select('img'):
        src = im.get('data-original') or im.get('data-src') or im.get('src')
        if not src or any(k in src.lower() for k in ('logo', 'icon', 'qrcode', 'data:', '.gif', '.svg')):
            continue
        image = urljoin(base, src)
        if image in seen:
            continue
        seen.add(image)
        try:
            data, _ = fetch(image)
            with Image.open(BytesIO(data)) as pic:
                w, h = pic.size
                if pic.format not in ('JPEG', 'PNG', 'WEBP') or min(w, h) < 158 or w*h > 45000000:
                    continue
                pic.verify()
        except (requests.RequestException, ValueError, OSError, SyntaxError, Image.DecompressionBombError):
            continue
        key = sha256(data).hexdigest()
        (folder / (key+'.img')).write_bytes(data)
        nearby = im.find_next(string=lambda text: text.strip() and text.parent.name not in ('script', 'style'))
        results.append(dict(id=entry['id'], projectCode=entry['projectCode'], projectTitle=entry['title'],
                            area=entry['area'], site=page['site'], title=title, url=url, image=image,
                            sha256=key, caption='', context=(im.get('alt', '')+' '+str(nearby or '').strip())[:180]))
    return results


def main(source, output):
    base = Path(__file__).resolve().parents[1] / 'public/library/ich'
    rows = {r['id']: r for r in json.loads((base/'china-catalog.json').read_bytes())['entries']}
    existing = json.loads((base/'project-images.json').read_bytes())
    folder = Path(output)
    folder.mkdir(parents=True, exist_ok=True)
    pages = json.loads(Path(source).read_bytes())
    jobs = [(rows[p['id']], p, folder) for p in pages if p['id'] not in existing]
    with ThreadPoolExecutor(4) as pool:
        candidates = [item for group in pool.map(collect, jobs) for item in group]
    (folder/'candidates.json').write_text(json.dumps(candidates, ensure_ascii=False, indent=2), encoding='utf8')
    parts = ['<meta charset=utf-8><style>img{max-width:360px;max-height:220px}article{display:inline-grid;width:380px;margin:8px}</style>']
    for i, item in enumerate(candidates):
        label = ' / '.join(item[k] for k in ('id', 'projectTitle', 'area', 'site'))
        parts.append(f'<article><strong>#{i} {escape(label)}</strong><img src="{item["sha256"]}.img">'
                     f'<a href="{escape(item["url"])}">{escape(item["title"])}</a>{escape(item["context"])}</article>')
    (folder/'index.html').write_text('\n'.join(parts), encoding='utf8')
    print(len(jobs), '个来源，', len(candidates), '张候选图')


if __name__ == '__main__':
    main(*sys.argv[1:])
