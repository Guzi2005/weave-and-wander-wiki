"""Generate Australian ADM1 geometry from the same Natural Earth archive as import-atlas-countries.py."""
import json
from pathlib import Path
from collections import defaultdict
import shapefile
from shapely.geometry import mapping, shape
from shapely import union_all, set_precision

names = {
    'ACT': ('首都领地', 'Australian Capital Territory'),
    'NSW': ('新南威尔士州', 'New South Wales'),
    'NT': ('北领地', 'Northern Territory'),
    'QLD': ('昆士兰州', 'Queensland'),
    'SA': ('南澳大利亚州', 'South Australia'),
    'TAS': ('塔斯马尼亚州', 'Tasmania'),
    'VIC': ('维多利亚州', 'Victoria'),
    'WA': ('西澳大利亚州', 'Western Australia'),
    'JBT': ('杰维斯湾领地', 'Jervis Bay Territory'),
}
parts = defaultdict(list)
reader = shapefile.Reader('.local-development/atlas11/ne2.zip')
for rec in reader.iterRecords():
    if rec.adm0_a3 != 'AUS':
        continue
    # JBT is a local identifier. Group the offshore islands with their states.
    code = {'Jervis Bay Territory':'JBT','Macquarie Island':'TAS','Lord Howe Island':'NSW'}.get(rec.name, rec.iso_3166_2[3:])
    parts[code].append(shape(reader.shape(rec.oid).__geo_interface__))
assert set(parts)==set(names)
features=[]
for code,(name,en) in names.items():
    row = dict(id='AU-'+code,name=name,nameEn=en,type='领地' if name.endswith('领地') else '州')
    g = set_precision(union_all(parts[code]).simplify(.004).buffer(0),.0001)
    features.append(dict(type='Feature',properties=row,geometry=mapping(g)))
def save(file,data):
    Path('public/library',file).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
save('australia-directory.json',[f['properties'] for f in features])
save('australia.geo.json',dict(type='FeatureCollection',source='https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_1_states_provinces.zip',features=features))
