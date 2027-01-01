"""Import the unmodified WGS84 polygons from ACT / SIG-GR, CC BY 4.0.
https://download.data.public.lu/resources/cantons-in-luxembourg-2026/20260121-020309/cantons-lux-2026.geojson
Run with the path to the downloaded GeoJSON. ISO 3166-2:LU keys, not district IDs.
"""
import json
import sys
from pathlib import Path
from shapely.geometry import shape

lib = Path(__file__).resolve().parents[1] / 'public/library'
source = 'https://data.public.lu/en/datasets/cantons-in-luxembourg-2026/'
names = {
    'Capellen': ('CA', '卡佩伦县'), 'Esch-sur-Alzette': ('ES', '阿尔泽特河畔埃施县'),
    'Luxembourg': ('LU', '卢森堡县'), 'Mersch': ('ME', '梅尔施县'),
    'Clervaux': ('CL', '克莱沃县'), 'Diekirch': ('DI', '迪基希县'),
    'Redange': ('RD', '雷当日县'), 'Wiltz': ('WI', '维尔茨县'),
    'Vianden': ('VD', '维安登县'), 'Echternach': ('EC', '埃希特纳赫县'),
    'Grevenmacher': ('GR', '格雷文马赫县'), 'Remich': ('RM', '雷米希县')
}


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def update(file, transform):
    path = lib / file
    raw = path.read_text(encoding='utf-8')
    obj = json.loads(raw)
    result = transform(obj)
    path.write_text(compact(result) + ('\n' if raw.endswith('\n') else ''), encoding='utf-8')


features = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))['features']
assert len(features) == 12 and {f['properties']['name'] for f in features} == names.keys()
rows, layer, borders, colors, shapes = [], [], [], {}, {}
for f in sorted(features, key=lambda item: item['properties']['code']):
    p = f['properties']
    suffix, name = names[p['name']]
    key = 'LU-' + suffix
    row = dict(id=key, name=name, nameEn=p['name'], nativeName=p['name'], cantonCode=p['code'])
    rows.append(row)
    layer.append(dict(type='Feature', properties=row, geometry=f['geometry']))
    geom = shape(f['geometry'])
    assert geom.is_valid and 5 < geom.centroid.x < 7 and 49 < geom.centroid.y < 51
    contacts = [k for k, other in shapes.items() if geom.distance(other) <= .0008]
    borders.append([key, *contacts])
    used = {colors[k] for k in contacts}
    colors[key] = next(i for i in [p['fourcolor'] - 1, *range(6)] if i not in used)
    shapes[key] = geom

entry = dict(key='admlux', name='卢森堡', type='县', source=source,
             credit='ACT Luxembourg · SIG-GR / GIS-GR · 2026-01-21 · CC BY 4.0', rows=rows)
coverage = lib / 'atlas-coverage.json'
original = coverage.read_text(encoding='utf-8')
old = compact(json.loads(original)['442'])
assert original.count(old) == 1
coverage.write_text(original.replace(old, compact(entry)), encoding='utf-8')
(lib / 'admlux.geo.json').write_text(compact(dict(type='FeatureCollection', features=layer)) + '\n', encoding='utf-8')
update('atlas-neighbors.json', lambda data: [r for r in data if not r[0].startswith('LU-')] + borders)
update('atlas-color-index.json', lambda data: dict({k: v for k, v in data.items() if not k.startswith('LU-')}, **colors))
