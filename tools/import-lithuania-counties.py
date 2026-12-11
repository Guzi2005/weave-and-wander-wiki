import json
import urllib.parse
import urllib.request
from pathlib import Path

# Apskritys, Address Register. Source geometry is generalized in WGS 84 for display.
url = 'https://utility.arcgis.com/usrsvcs/servers/130d0bc3cf144fa5a09ea800b64bcc6d/rest/services/Hosted/Apskritys/FeatureServer/0/query'
source = 'https://www.arcgis.com/home/item.html?id=130d0bc3cf144fa5a09ea800b64bcc6d'
names = [
    ('AL', '阿利图斯县'), ('KU', '考纳斯县'), ('KL', '克莱佩达县'),
    ('MR', '马里亚姆波列县'), ('PN', '潘涅维日县'), ('SA', '首莱县'),
    ('TA', '陶拉格县'), ('TE', '泰尔夏伊县'), ('UT', '乌捷纳县'), ('VL', '维尔纽斯县')
]
query = urllib.parse.urlencode(dict(where='1=1', outFields='objectid,aps_kodas,aps_pav',
    returnGeometry='true', outSR=4326, f='geojson', geometryPrecision=5, maxAllowableOffset=0.00045))
with urllib.request.urlopen(url + '?' + query, timeout=60) as response:
    data = json.load(response)
features = sorted(data['features'], key=lambda item: int(item['properties']['aps_kodas']))
assert [int(f['properties']['aps_kodas']) for f in features] == list(range(1, 11))

def display_coordinates(coords):
    # ArcGIS sometimes returns full-precision doubles even with geometryPrecision=5.
    if isinstance(coords[0], (int, float)):
        return [round(value, 5) for value in coords]
    return [display_coordinates(part) for part in coords]

for feature, (code, label) in zip(features, names):
    p = feature['properties']
    assert feature['geometry']['type'] in ('Polygon', 'MultiPolygon')
    feature['geometry']['coordinates'] = display_coordinates(feature['geometry']['coordinates'])
    feature['properties'] = dict(id='WW-LT-COUNTY-' + code, name=label,
        nativeName=p['aps_pav'].replace('apskr.', 'apskritis'), registerCode=p['aps_kodas'],
        registerName=p['aps_pav'])
data = dict(type='FeatureCollection', source=source, attribution='VĮ Registrų centras; UAB „Hnit Baltic“. CC BY 4.0.', features=features)
dest = Path(__file__).resolve().parents[1] / 'public/library/lithuania-counties.geo.json'
dest.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')

# Keep the record supplement small so Node can load the catalogue without map geometry.
def vertices(coords):
    if isinstance(coords[0], (int, float)):
        yield tuple(coords)
    else:
        for part in coords:
            yield from vertices(part)

points = [set(vertices(f['geometry']['coordinates'])) for f in features]
catalogue = []
for i, feature in enumerate(features):
    # Adjacent polygons share scores of border vertices. A single meeting point is excluded.
    neighbors = [f['properties']['id'] for j, f in enumerate(features)
                 if j != i and len(points[i] & points[j]) > 2]
    catalogue.append({**feature['properties'], 'neighbors': neighbors})
dest = Path(__file__).resolve().parents[1] / 'public/library/lt-register.json'
dest.write_text(json.dumps(catalogue, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
