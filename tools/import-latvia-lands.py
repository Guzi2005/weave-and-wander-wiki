"""Import the CSB historical lands from https://data.gov.lv/dati/dataset/vesturiskas-zemes
(CC0 1.0). Requires pyshp, pyproj and shapely. Pass the original zip as argument.
"""
import json
import sys
from pathlib import Path

import shapefile
from pyproj import Transformer
from shapely.geometry import mapping, shape
from shapely.ops import transform, unary_union, polygonize, linemerge
from shapely import set_precision

names={'LVK':'库尔泽梅','LVS':'塞利亚','LVL':'拉特加莱','LVZ':'泽姆加莱','LVV':'维泽梅'}
project=Transformer.from_crs(3059,4326,always_xy=True).transform
features=[]
rows=list(shapefile.Reader(sys.argv[1]).iterShapeRecords())
lands=[shape(row.shape.__geo_interface__) for row in rows]
# Simplify each shared boundary only once before rebuilding the polygons.
edges=linemerge(unary_union([g.boundary for g in lands]))
faces=list(polygonize(edges.simplify(80)))
for row,original in zip(rows,lands):
    _,code,native=row.record
    geom=unary_union([f for f in faces if original.contains(f.representative_point())])
    assert original.symmetric_difference(geom).area < original.area*.01
    geom=set_precision(transform(project,geom),.0001)
    assert geom.is_valid and geom.area>0
    features.append(dict(type='Feature',properties=dict(id=code,name=names[code],nativeName=native),geometry=mapping(geom)))
assert {f['properties']['id'] for f in features}==set(names)
source=dict(author='Centrālā statistikas pārvalde',title='Vēsturiskās zemes',license='CC0 1.0',
            url='https://data.gov.lv/dati/dataset/vesturiskas-zemes',
            law='https://likumi.lv/ta/id/324253-latviesu-vesturisko-zemju-likums')
out=Path(__file__).resolve().parents[1]/'public/library/latvia-lands.geo.json'
out.write_text(json.dumps(dict(type='FeatureCollection',source=source,features=features),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
