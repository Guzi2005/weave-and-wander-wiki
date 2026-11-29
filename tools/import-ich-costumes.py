"""Import UNESCO's Costumes filter, Dive graph and individual nomination pages.

Run with Python 3.10+, e.g. python tools/import-ich-costumes.py --cache <snapshot-directory>.
Use an empty cache for a fresh snapshot. Previously edited bilingual fields survive refresh.
"""
import argparse
import collections
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from html import unescape
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

SOURCE = 'https://ich.unesco.org/en/lists?text=&term%5B%5D=vocabulary_ich-21&multinational=3&secondary_filter=1'
DIVE = 'https://ich.unesco.org/dive/data/'
OUTPUT = Path(__file__).resolve().parents[1] / 'public/library/ich/catalog.json'
ROW = re.compile(r'<a class="link" href="([^"]+)" title="Reference: (\d+)">(.+?)</a></h4></div><div class="flex-table-cell-meta">(.*?)</div>', re.S)
TERM = re.compile(r'<a class="link (primary|secondary)" href="([^"]*?term\[\]=(vocabulary_(?:thesaurus|ich))-(\d+)[^"]*)">([^<]*)</a>')
ANCHOR = re.compile(r'<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>', re.I | re.S)


def clean(value):
    return ' '.join(unescape(re.sub(r'<[^>]+>', ' ', value)).split())


def read_source(path, url):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        request = Request(url, headers={'User-Agent': 'WW-Wiki research catalogue importer'})
        with urlopen(request, timeout=120) as response:
            data = response.read()
        temp = path.with_suffix('.part')
        temp.write_bytes(data)
        temp.replace(path)
    return path.read_text(encoding='utf-8-sig')


def documents(page):
    block = re.search(r'class="module-content nomination-file">(.*?)</article>', page, re.S)
    if not block:
        raise ValueError('Nomination documents section missing')
    rows = []
    for li in re.findall(r'<li\b[^>]*>(.*?)</li>', block[1], re.S):
        kind = clean(li.split('<a', 1)[0]).rstrip(': ')
        for url, language in ANCHOR.findall(li):
            if url.startswith('https://ich.unesco.org/doc/'):
                rows.append({'title': f'{kind} · {clean(language)}', 'url': unescape(url)})
    return rows


def translated(existing, fields):
    return {key:existing[key] for key in fields if existing.get(key)}


def build(cache, retrieved, previous):
    listing = read_source(cache/'list.html', SOURCE)
    rows = ROW.findall(listing)
    totals = re.search(r'(\d+) elements corresponding to (\d+) regions and (\d+) countries', listing)
    if not totals or len(dict.fromkeys(row[1] for row in rows)) != len(rows) or int(totals[1]) != len(rows):
        raise ValueError('Result count differs from the UNESCO page')
    version = re.search(r"version\s*=\s*'([^']+)'", read_source(cache/'version.js', DIVE+'version.js'))[1]
    graph = json.loads(read_source(cache/'graph.json', DIVE+'graph_en.json?v='+version))
    with ThreadPoolExecutor(max_workers=4) as pool:
        pages = list(pool.map(lambda row: read_source(cache/'pages'/f'{row[1]}.html',row[0]),rows))
    nodes = graph['nodes']
    edges = collections.defaultdict(list)
    for edge in graph['edges']:
        if edge['predicate'] == 'related':
            edges[edge['subject']].append(edge)
    old = {kind:{row['id']:row for row in previous.get(kind,[])} for kind in ('entries','countries','concepts')}
    countries, concepts, entries = {}, {}, []
    for (url, id_, title, participants), page in zip(rows, pages):
        title = clean(title)
        element = 'element_'+str(int(id_))
        meta = nodes[element]['meta']
        country_links = {clean(label):url for url,label in re.findall(r'<option value="(https://ich.unesco.org/en/state/[^"]+)">([^<]+)</option>',page)}
        country_ids, roles = [], {}
        for edge in edges[element]:
            key = edge['object']
            node = nodes[key]
            if node['type'] == 'country':
                label = node['label']
                countries[key] = dict(id=key,label=label,url=country_links[label],**translated(old['countries'].get(key,{}),['labelZh','labelZhOfficial']))
                country_ids.append(key)
            elif node['type'] == 'concept':
                roles[key] = 'primary' if edge['weight'] == 3 else 'secondary'
                family, number = key.rsplit('_',1)
                href = 'https://ich.unesco.org/en/lists?term[]='+family+'-'+number+'&secondary_filter=1'
                concepts[key] = dict(id=key,label=node['label'],type=node['group'],url=href,**translated(old['concepts'].get(key,{}),['labelZh','labelZhOfficial']))
        # The live project pages also assign sustainable development goals with vocabulary IDs.
        for role, href, family, number, label in TERM.findall(page):
            key = family+'_'+number
            group = nodes.get(key,{}).get('group','sdg' if label.strip().startswith('SDG ') else 'main')
            concepts[key] = dict(id=key,label=clean(label),type=group,url=unescape(href),**translated(old['concepts'].get(key,{}),['labelZh','labelZhOfficial']))
            roles[key] = role
        if not country_ids or 'vocabulary_ich_21' not in roles:
            raise ValueError(f'Incomplete relationships: {id_}')
        decisions = [{'title':clean(label),'url':unescape(href)} for href,label in ANCHOR.findall(page) if '/en/decisions/' in href.lower()]
        decisions = list({row['url']: row for row in decisions}.values())
        if not decisions:
            raise ValueError('No decision for '+id_)
        docs = documents(page)
        kind = url.split('/')[4]
        summary = f"{title} ({meta['year']}). Participating States: {clean(participants)}."
        themes = [concepts[k]['label'] for k in roles if roles[k]=='primary' and concepts[k]['type'] in ('main','unesco')]
        if themes:
            summary += ' UNESCO indexes this entry under ' + ', '.join(themes) + '.'
        row = dict(id=id_, title=title, url=url, year=int(meta['year']),list=kind,countryIds=country_ids,
                   conceptIds=list(roles),conceptRoles=roles,decisionUrl=decisions[-1]['url'],decisions=decisions,
                   documents=docs,summary=summary)
        row.update(translated(old['entries'].get(id_,{}),['titleZh','summaryZh','summary','titleZhOfficial','titleZhSource','summaryZhOfficial','nominationPassages']))
        entries.append(row)
    if len(countries) != int(totals[3]):
        raise ValueError('Country count differs from official result set')
    return dict(source=SOURCE+'#tabs',retrieved=retrieved,graphSource=DIVE+'graph_en.json?v='+version,
                graphGenerated=graph['meta']['generated'],entries=entries,countries=list(countries.values()),concepts=list(concepts.values()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',required=True,type=Path)
    parser.add_argument('--retrieved',type=date.fromisoformat,default=date.today())
    parser.add_argument('--output',type=Path,default=OUTPUT)
    args = parser.parse_args()
    previous = json.loads(args.output.read_bytes()) if args.output.exists() else {}
    result = build(args.cache,str(args.retrieved),previous)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    temp = args.output.with_suffix('.tmp')
    temp.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    temp.replace(args.output)
    print({kind:len(result[kind]) for kind in ('entries','countries','concepts')})
