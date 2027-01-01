"""Regenerate from Natural Earth 1:10m v5.1.1 admin_1_states_provinces
(https://github.com/nvkelso/natural-earth-vector, GeoJSON) and DataV
https://geo.datav.aliyun.com/areas_v3/bound/{parent}_full.json.
Keep curated national layers and Taiwan county data. Geometry is for overview.
"""
from pathlib import Path
from collections import defaultdict
import json,re
from shapely.geometry import shape, mapping
from shapely import set_precision

lib=Path('public/library')
china=lib/'china-divisions'
cache=Path('.local-development')
def read(path):
    return json.loads(path.read_text(encoding='utf8'))
def save(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def feature(geom,props,step):
    g=shape(geom)
    if not g.is_valid:g=g.buffer(0)
    simple=set_precision(g.simplify(step,preserve_topology=True),step/10)
    if simple.is_empty:simple=g
    assert simple.geom_type in ('Polygon','MultiPolygon') and not simple.is_empty,props
    return dict(type='Feature',properties=props,geometry=mapping(simple))
def layer(path,features):
    save(path,dict(type='FeatureCollection',features=features))
def counties():
    rows=[]
    for parent in read(china/'directory.json'):
        code=parent['id']
        if parent['level']!='city' or not code.isdigit() or code in {
            '330200','511100','513400','522700','620200','441900','442000','460400'}:continue
        features=[]
        for f in read(cache/'atlas-counties'/(code+'.json'))['features']:
            p=f['properties']
            id=str(p['adcode'])
            name=p['name']
            assert id[:4]==code[:4] and len(id)==6 and name
            level='district' if name.endswith('区') else 'county'
            rows.append(dict(id=id,name=name,parent=code,level=level))
            props=dict(adcode=id,name=name,parent=code,level=level,label=p.get('centroid') or p['center'])
            features.append(feature(f['geometry'],props,.0003))
        assert features
        layer(china/(code+'.geo.json'),features)
    assert len(rows)==len({r['id'] for r in rows})
    save(china/'counties.json',rows)
    print('counties',len(rows))
def extra(iso,two):
    # geo.api.gouv.fr /departements/<id>/communes?format=geojson&geometry=contour
    dept={'GLP':971,'MTQ':972,'GUF':973,'REU':974}.get(iso)
    path=cache/'atlas-counties'
    if dept:
        data=read(path/(str(dept)+'.fr'))
        return '市镇','https://geo.api.gouv.fr/departements/'+str(dept)+'/communes?format=geojson&geometry=contour','法国行政区划 API · 市镇边界',[
            (f['geometry'],f['properties']['nom'],f['properties']['code']) for f in data['features']]
    if iso in ('KIR','NIU'):
        # geoBoundaries gbOpen ADM1 simplifiedGeometryGeoJSON
        data=read(path/(iso+'.layer'))
        m=read(path/(iso+'.meta'))
        credit='geoBoundaries · '+m['boundarySource']+' '+str(m['boundaryYearRepresented'])+' · '+m['boundaryLicense']+'（边界简化）'
        return '群岛' if iso=='KIR' else '村','https://www.geoboundaries.org/api/current/gbOpen/'+iso+'/ADM1/',credit,[
            (f['geometry'],f['properties']['shapeName'],f['properties']['shapeISO'] or f['properties']['shapeID']) for f in data['features']]
    if iso=='FRO':
        source='https://gis.us.fo/arcgis/rest/services/fyrisitingarlig_kort/us_kommunur/MapServer/0'
        # /query?where=1%3D1&outFields=*&outSR=4326&geometryPrecision=5&f=geojson
        data=read(path/'FRO.layer')
        return '市镇',source,'Umhvørvisstovan · Kommunur',[
            (f['geometry'],f['properties']['municipality'],str(f['properties']['municipality_id'])) for f in data['features']]
    if iso=='GUM':
        import shapefile
        reader=shapefile.Reader(str(path/'guam.zip'))
        return '市镇','https://www2.census.gov/geo/tiger/TIGER2024/COUSUB/tl_2024_66_cousub.zip','美国人口普查局 · TIGER 2024',[
            (reader.shape(r.oid).__geo_interface__,r.NAME,r.GEOID) for r in reader.records() if r.ALAND]
    if iso=='PRI':
        import shapefile
        reader=shapefile.Reader(str(path/'counties.zip'))
        return '市镇','https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_500k.zip','美国人口普查局 · 2024 市镇边界',[
            (reader.shape(r.oid).__geo_interface__,r.NAME,r.GEOID) for r in reader.records() if r.STATEFP=='72']

def world():
    groups=defaultdict(list)
    for f in read(cache/'atlas11/ne4.json')['features']:
        groups[f['properties']['adm0_a3']].append(f)
    curated=set(read(lib/'atlas-countries.json'))|{'036','112','156','392','440','616','643','010'}
    countries={}
    missing=[]
    for country in read(lib/'world-m49.json')['countries']:
        code=country['m49Code']
        if code=='442':  # ACT cantons, maintained by import-luxembourg-cantons.py
            countries[code]=read(lib/'atlas-coverage.json')[code]
            continue
        if code in curated:continue
        iso=country['isoAlpha3']
        two=country['isoAlpha2']
        group=groups['SDS' if iso=='SSD' else iso]
        key='adm'+iso.lower()
        if iso=='ISR':group=group+groups['PSX']
        add=extra(iso,two)
        if add:
            typ,source,credit,items=add
            features=[]
            for geom,name,suffix in items:
                id=suffix if suffix.startswith(two+'-') else two+'-'+suffix
                props=dict(id=id,name=name,nameEn=name,local=not suffix.startswith(two+'-'))
                features.append(feature(geom,props,.0003))
            layer(lib/(key+'.geo.json'),features)
            countries[code]=dict(key=key,name=country['name'],type=typ,source=source,credit=credit,rows=[f['properties'] for f in features])
            continue
        if len(group)<2:
            missing.append(country['name'])
            continue
        features=[]
        used=set()
        key='adm'+iso.lower()
        for f in group:
            p=f['properties']
            name=p['name_zh'] or p['name'] or p['name_en']
            if not name:continue
            id=p['iso_3166_2'] or ''
            prefix='PS' if p['adm0_a3']=='PSX' else two
            local=not re.fullmatch(prefix+'-[A-Z0-9]+',id) or id in used
            if local:id=prefix+'-N'+re.sub('[^0-9]','',p['adm1_code'])
            assert id not in used
            used.add(id)
            props=dict(id=id,name=name,nameEn=p['name_en'] or p['name'] or name)
            if local:props['local']=True
            features.append(feature(f['geometry'],props,.004))
        if len(features)<2:
            missing.append(country['name'])
            continue
        layer(lib/(key+'.geo.json'),features)
        countries[code]=dict(key=key,name=country['name'],type='行政区划',rows=[f['properties'] for f in features])
    save(lib/'atlas-coverage.json',countries)
    print('countries',len(countries),'areas',sum(len(r['rows']) for r in countries.values()),'no split',missing)
if __name__=='__main__':
    counties()
    world()
