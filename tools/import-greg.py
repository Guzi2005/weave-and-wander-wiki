"""Run from repository root with the GREG zip, pyshp, numpy and Shapely 2.
Source https://icr.ethz.ch/data/greg/ (Weidmann, Rød & Cederman, 2010).
Preproject and clip once to the atlas basemap, keeping GREG global IDs even
when a group changes position within a mixed settlement.
"""
import json, re, subprocess, sys
from pathlib import Path
from collections import defaultdict
import numpy as np
import shapefile
from shapely import transform, union_all, get_rings, build_area
from shapely.geometry import shape, box, LineString

lib=Path('public/library')
directory=json.loads((lib/'world-m49.json').read_text(encoding='utf8'))['countries']
script="""
import {atlasPaths} from './public/library/atlas-paths.js';
import fs from 'node:fs';
global.fetch=async url=>({ok:true,json:()=>JSON.parse(fs.readFileSync(url))});
process.stdout.write(JSON.stringify((await atlasPaths()).countries))
"""
masks=json.loads(subprocess.check_output(['node','--input-type=module','-e',script]))
# Match historical FIPS first. Clipping by geometry alone leaks thin fragments
# into neighbouring countries wherever the two sources disagree on a border.
pairs="""
DZA:AG EGY:EG LBY:LY MAR:MO SDN:SU TUN:TS ESH:WI ETH:ET AGO:AO BEN:BN BWA:BC BFA:UV BDI:BY GNQ:EK TGO:TO ERI:ET CPV:CV GMB:GA COG:CF COD:CG DJI:DJ GIN:GV GNB:PU GHA:GH GAB:GB ZWE:ZI CMR:CM COM:CN CIV:IV KEN:KE LSO:LT LBR:LI REU:RE RWA:RW MDG:MA MWI:MI MLI:ML MUS:MP MRT:MR MOZ:MZ NAM:WA ZAF:SF SSD:SU NER:NG NGA:NI SLE:SL SEN:SG SYC:SE STP:TP SWZ:WZ SOM:SO TZA:TZ UGA:UG ZMB:ZA TCD:CD CAF:CT
AUS:AS NZL:NZ PNG:PP FJI:FJ SLB:BP VUT:NH NCL:NC GUM:GQ PYF:FP ASM:AQ NIU:NE WSM:WS TON:TN
GRL:GL CAN:CA USA:US ARG:AR ABW:AA ATG:AC BRB:BB BHS:BF PRY:PA PAN:PM BRA:BR PRI:RQ BOL:BL BLZ:BH DOM:DR DMA:DO ECU:EC GUF:FG COL:CO CRI:CR GRD:GJ CUB:CU GLP:GP GUY:GY HTI:HA HND:HO CYM:CJ CUW:NT FLK:FK MTQ:MB PER:PE MEX:MX NIC:NU SLV:ES KNA:SC LCA:ST VCT:VC SUR:NS TTO:TD GTM:GT VEN:VE URY:UY JAM:JM CHL:CI
PRK:KN KOR:KS MNG:MG JPN:JA CHN:CH,TW,MC AFG:AF PAK:PK BTN:BT BGD:BG NPL:NP LKA:CE IRN:IR IND:IN TLS:ID PHL:RP KHM:CB LAO:LA MYS:MY MMR:BM THA:TH BRN:BX SGP:SN IDN:ID VNM:VM KAZ:UR KGZ:UR TJK:UR TKM:UR UZB:UR ARE:TC OMN:MU AZE:UR BHR:BA GEO:UR QAT:QA KWT:KU LBN:LE CYP:CY SAU:SA TUR:TU SYR:SY ARM:UR YEM:YN,YS IRQ:IZ ISR:IS,GZ JOR:JO
ALB:AL AND:AN MKD:YO BIH:YO MNE:YO HRV:YO MLT:MT PRT:PO SRB:YO SMR:SM SVN:YO ESP:SP GRC:GR ITA:IT BLR:UR BGR:BU POL:PL RUS:UR CZE:CZ ROU:RO MDA:UR SVK:CZ UKR:UR HUN:HU IRL:EI EST:UR ISL:IC DNK:DA FRO:FO FIN:FI LVA:UR LTU:UR NOR:NO SWE:SW GBR:UK AUT:AU BEL:BE DEU:GE,GW FRA:FR NLD:NL LIE:LS LUX:LU MCO:MN CHE:SZ
"""
fips=dict(x.split(':') for x in pairs.split())
def project(p):
    s=280/np.arcsinh(np.tan(np.radians(72)))
    return np.column_stack((500+s*.8*np.radians((p[:,0]-15+540)%360-180),
                            280-s*np.arcsinh(np.tan(np.radians(.8*p[:,1])))))
def pieces(g):
    if g.geom_type=='Polygon':
        yield g
    elif hasattr(g,'geoms'):
        for child in g.geoms:
            yield from pieces(child)
def path(geom):
    out=[]
    for poly in pieces(geom.simplify(.018)):
        for ring in get_rings(poly):
            coords=np.asarray(ring.coords)[:-1].round(3)
            if len(coords)>=3:
                out.append('M'+'L'.join(f'{x},{y}' for x,y in coords)+'Z')
    return ''.join(out)
groups={}
zones=defaultdict(lambda:defaultdict(list))
for row in shapefile.Reader(sys.argv[1],encoding='latin1').iterShapeRecords():
    r=row.record
    ids=tuple(i for i in r[4:7] if i)
    for i,name in zip(ids,r[7:10]):
        assert groups.setdefault(i,name)==name
    g=shape(row.shape.__geo_interface__).buffer(0)
    if g.bounds[0]<-165<g.bounds[2]:
        g=union_all([g.intersection(box(-180,-90,-165.0001,90)),g.intersection(box(-165,-90,180,90))])
    # Keep distinct group IDs only. The Turkish source includes [600,600].
    zones[r[0]][tuple(dict.fromkeys(ids))].append(transform(g,project).buffer(0))
labels={}
for p in lib.glob('*-ethnography.geo.json'):
    data=json.loads(p.read_text(encoding='utf8'))
    if 'GREG' not in str(data.get('source')):continue
    for f in data['features']:
        props=f['properties']
        labels.update(zip(props['nativeName'].split(' / '),props['name'].split('、')))
labels.update({'Chinese (Han)':'汉族','Tibetans':'藏族','Uighurs':'维吾尔族','Chuang':'壮族','Koreans':'朝鲜族','Manchus':'满族','Miao':'苗族','Yi':'彝族','Hui':'回族','Mongols of Chinese Peoples\' Republic':'蒙古族','Yao':'瑶族','Tung':'侗族','Chinese':'华人','Vietnamese':'越南人','Thais':'泰人','Portuguese':'葡萄牙人','Spaniards':'西班牙人','Italians':'意大利人','Swedes':'瑞典人','Norwegians':'挪威人','Danes':'丹麦人','Greeks':'希腊人','Turks':'土耳其人','Dutch':'荷兰人','Czechs':'捷克人','Slovaks':'斯洛伐克人','Hungarians':'匈牙利人','Romanians':'罗马尼亚人','Serbs':'塞尔维亚人','Croats':'克罗地亚人','Uzbeks':'乌兹别克人','Kazakhs':'哈萨克人','Kirghis':'柯尔克孜人','Tatars':'鞑靼人','Georgians':'格鲁吉亚人','Armenians':'亚美尼亚人','Kurds':'库尔德人','Persians':'波斯人','Punjabis':'旁遮普人','Bengalis':'孟加拉人','Tamils':'泰米尔人','English Canadians':'英语加拿大人','French Canadians':'法语加拿大人'})
countries={}
for row,mask in zip(directory,masks):
    iso,code=row['isoAlpha3'],row['m49Code']
    assert code==mask['m49Code']
    lines=[LineString([tuple(map(float,p.split(','))) for p in ring.split('L')]) for ring in re.findall('M([^Z]+)Z',mask['d']) if ring.count('L')>=2]
    boundary=build_area(union_all(lines))
    rows=[]
    by_ids=defaultdict(list)
    for k in fips.get(iso,'').split(','):
        for ids,polys in zones[k].items():
            by_ids[ids].extend(polys)
    # This historical IN polygon falls outside today's IN mask. Intersect
    # its original geometry with the adjacent basemap mask as well.
    if iso=='PAK':
        by_ids[(220,)].extend(zones['IN'][(220,)])
    for ids,polys in sorted(by_ids.items()):
        g=union_all(polys).intersection(boundary)
        if g.is_empty:continue
        d=path(g)
        if d:rows.append([ids,d])
    if rows:countries[code]=rows
    print(iso,len(rows),flush=True)
def save(file,data):
    (lib/file).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
chunks=defaultdict(dict)
index={}
(lib/'greg').mkdir(exist_ok=True)
for row in directory:
    code=row['m49Code']
    if code in countries:
        chunk=row['subRegionCode']
        chunks[chunk][code]=countries[code]
        index[code]=chunk
for chunk,regions in chunks.items():
    save('greg/'+chunk+'.json',regions)
save('greg-groups.json',{'groups':{i:[name,labels.get(name,'')] for i,name in sorted(groups.items())},'countries':index})
