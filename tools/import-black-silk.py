"""Rebuild the Black Silk catalogue from its public pages (requests, beautifulsoup4)."""
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://www.black-silk.com'
CACHE = ROOT / '.local-development/black-silk-pages'
GROUPS = ROOT / '.local-development/black-silk-groups'
TAGS = dict(zip(['natural','plant','animal','architectural','artifact','geometric','letter'],
                ['自然纹','植物纹','动物纹','建筑纹','器物纹','几何纹','文字纹']))


def page(url):
    key = urlsplit(url).path.strip('/').replace('/', '__')
    file = CACHE / (key + '.html')
    if not file.exists():
        for attempt in range(6):
            try:
                response = requests.get(url, timeout=(8, 25))
                response.raise_for_status()
                if b'</html>' not in response.content:
                    raise ValueError('Incomplete document '+url)
                file.write_bytes(response.content)
                break
            except (requests.RequestException, ValueError):
                if attempt == 5:
                    raise
                time.sleep(attempt + 1)
    return BeautifulSoup(file.read_bytes(), 'html.parser')


def links(doc):
    return [a['href'] for a in doc.select('a[href]') if re.fullmatch(
        re.escape(BASE) + r'/crest-list/(?!feed/)[^/]+/', a['href'])]


def listing(url):
    doc = page(url)
    last = max([1] + [int(n) for a in doc.select('a[href]') for n in re.findall(
        re.escape(url)+r'page/(\d+)/$', a['href'])])
    urls = links(doc)
    for i in range(2, last + 1):
        urls.extend(links(page(f'{url}page/{i}/')))
    return list(dict.fromkeys(urls))


def group(url):
    doc = page(url)
    slug = urlsplit(url).path.strip('/').split('/')[-1]
    tags = [tag for key, tag in TAGS.items() if doc.select_one(f'a[href="{BASE}/crest_cat/{key}-crest/"]')]
    variants = []
    for cell in doc.select('.post_content .col'):
        image = cell.find('img')
        if not image:
            continue
        parts = list(cell.stripped_strings)
        number, *names = parts
        variants.append(dict(number=number, name=''.join(names), image=urljoin(url,image['src'])))
    if not variants or len(variants) != len(doc.select('.post_content img')):
        raise ValueError(f'Incomplete plate collection: {url}')
    if any(not re.fullmatch(r'[0-9]{4}', v['number']) or not v['name'] for v in variants):
        raise ValueError(f'Unexpected plate caption: {url}')
    row = dict(slug=slug, title=doc.h1.get_text(strip=True), url=url, tags=tags, variants=variants)
    (GROUPS/(slug+'.json')).write_text(json.dumps(row,ensure_ascii=False),encoding='utf8')
    return row


def main():
    CACHE.mkdir(parents=True,exist_ok=True)
    GROUPS.mkdir(parents=True,exist_ok=True)
    with ThreadPoolExecutor(max_workers=6) as pool:
        archives=list(pool.map(listing,[BASE+'/crest-list/']+[BASE+'/crest_cat/'+key+'-crest/' for key in TAGS]))
        urls=archives[0]
        if not urls or set().union(*archives[1:]) != set(urls):
            raise ValueError('Category/archive membership mismatch')
        rows=list(pool.map(group,urls))
    for row in rows:
        categories=[tag for tag, urls in zip(TAGS.values(),archives[1:]) if row['url'] in urls]
        if set(categories) != set(row['tags']):
            raise ValueError('Category mismatch: '+row['slug'])
    out = ROOT/'public/library/black-silk-catalog.json'
    out.write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
    print(len(rows),'groups;',sum(len(row['variants']) for row in rows),'variants')


if __name__ == '__main__':
    main()
