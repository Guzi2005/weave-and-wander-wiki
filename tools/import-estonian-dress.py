"""Join the existing Eesti Rahvarõivad index with the pre-1917 parish layer.
Run with pyshp, pyproj and Shapely 2, passing the Kihelkond_kuni_1917.zip file.
"""
import json
import sys
from pathlib import Path
import shapefile
from pyproj import Transformer
from shapely import set_precision
from shapely.geometry import shape, mapping
from shapely.ops import transform, unary_union

lib=Path(__file__).resolve().parents[1]/'public/library'
index=(lib/'estonian-regions.js').read_text(encoding='utf8')
regions=json.loads(index.split('const regions=')[1].split(';')[0])
parishes=list(shapefile.Reader(sys.argv[1]).iterShapeRecords())
project=Transformer.from_crs(3301,4326,always_xy=True).transform
features=[]
for slug,label,entries in regions:
    names={name.replace(' kihelkond','') for _,name in entries}
    matched=[r for r in parishes if r.record.NIMI in names]
    zh,native=label.split(' · ')
    props=dict(id=slug,name=zh,nativeName=native,parishes=sorted({r.record.NIMI for r in matched}))
    merged=unary_union([shape(r.shape.__geo_interface__).buffer(0) for r in matched])
    geom=set_precision(transform(project,merged),.0005)
    assert geom.is_valid and not geom.is_empty
    features.append(dict(type='Feature',properties=props,geometry=mapping(geom)))
source=dict(author='Rahvusarhiiv / Eesti Keele Instituut',title='Kihelkond kuni 1917',
            url='https://geoportaal.maaruum.ee/docs/haldus_asustus/ajaloolised/Kihelkond_kuni_1917.zip',
            classification='https://rahvaroivad.ee/regioonid')
print([len(f['properties']['parishes']) for f in features])
(lib/'estonia-dress.geo.json').write_text(json.dumps(dict(type='FeatureCollection',source=source,features=features),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')

# The source repeats ID 94. Use the unique name rather than the numeric field.
def parish_layers():
    from unicodedata import normalize
    rows, paths = [], []
    for row in parishes:
        name = row.record.NIMI
        key = normalize('NFKD', name).encode('ascii', 'ignore').decode().lower()
        props = dict(id=key, name=name+' 教区' if name!='Tallinn' else name,
                     nativeName=name+' kihelkond' if name!='Tallinn' else '', county=row.record.MAAKOND, governorate=row.record.KUBERMANG)
        original = shape(row.shape.__geo_interface__).buffer(0)
        geom = set_precision(transform(project, original.simplify(65)), .0005)
        assert geom.is_valid and not geom.is_empty
        rows.append(dict(type='Feature', properties=props, geometry=mapping(geom)))
        # Locator in the original L-EST97 projection, 1 unit per kilometre.
        outline = original.simplify(720)
        rings = []
        for part in getattr(outline, 'geoms', [outline]):
            for ring in [part.exterior, *part.interiors]:
                rings.append('M'+' '.join(f'{x/1000-365:.1f},{6622-y/1000:.1f}' for x,y in ring.coords)+'Z')
        paths.append(f'<path id="{key}" d="{"".join(rings)}"/>')
    assert len({r['properties']['id'] for r in rows}) == len(rows)
    data = dict(type='FeatureCollection', source={k:source[k] for k in ('author','title','url')}, features=rows)
    (lib/'estonia-parishes.geo.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',',':'))+'\n', encoding='utf8')
    svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 250" fill="#b9d7ce" stroke="#fffdf5" stroke-width=".65" fill-rule="evenodd">',
           '<style>path:target{fill:#b43920;stroke:#862819}</style>', *paths, '</svg>']
    (lib/'estonia-parishes.svg').write_text('\n'.join(svg)+'\n', encoding='utf8')

parish_layers()
