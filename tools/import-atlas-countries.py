"""Run from the Wiki root with pyshp 2.3 and Shapely 2. Input files in .local-development/atlas11.
Download source as ne2.zip (Natural Earth 5.1.1), lv as lv.json (Geoportal of Latvia,
CC BY 4.0 via geoBoundaries), and https://icr.ethz.ch/data/greg/GREG.zip as full.zip.
GREG: Weidmann, Rød & Cederman (2010), Journal of Peace Research 47(4), 491–499.
FIPS codes refer to historical boundaries. Intersect UR with each modern country,
combine GE and GW, and retain all names on each mixed settlement polygon.
Latvian changes: Rēzeknes novads is LV-077, not the duplicate LV-073 in the file.
Varakļāni merged into Madona on 2025-07-01."""
import json
from pathlib import Path
from collections import defaultdict
import shapefile
from shapely.geometry import shape, mapping, box
from shapely import union_all, set_precision, get_parts

cache=Path('.local-development/atlas11')
out=Path('public/library')
source='https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_1_states_provinces.zip'
lv='https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/LVA/ADM1/geoBoundaries-LVA-ADM1_simplified.geojson'
countries={}
for line in """MNG 496 mongolia 蒙古国 省与首都
LVA 428 latvia 拉脱维亚 自治市与城市
EST 233 estonia 爱沙尼亚 县
UKR 804 ukraine 乌克兰 州、自治共和国与特别市
DEU 276 germany 德国 联邦州
GBR 826 uk 英国 构成国
IRL 372 ireland 爱尔兰 郡
BGR 100 bulgaria 保加利亚 州
FIN 246 finland 芬兰 区
FRA 250 france 法国 大区
USA 840 usa 美国 州与联邦特区""".splitlines():
 iso,code,key,name,typ=line.split()
 countries[iso]=dict(code=code,key=key,name=name,type=typ,rows=[])
regions=dict(zip('Occitanie|Auvergne-Rhône-Alpes|Nouvelle-Aquitaine|Grand Est|Bourgogne-Franche-Comté|Île-de-France|Provence-Alpes-Côte-d\'Azur|Centre-Val de Loire|Hauts-de-France|Pays de la Loire|Normandie|Bretagne|Corse|Guyane française|Martinique|Guadeloupe|Réunion|Mayotte'.split('|'),'OCC奥克西塔尼 ARA奥弗涅-罗讷-阿尔卑斯 NAQ新阿基坦 GES大东 BFC勃艮第-弗朗什-孔泰 IDF法兰西岛 PAC普罗旺斯-阿尔卑斯-蓝色海岸 CVL中央-卢瓦尔河谷 HDF上法兰西 PDL卢瓦尔河地区 NOR诺曼底 BRE布列塔尼 COR科西嘉 GF法属圭亚那 MQ马提尼克 GP瓜德罗普 RE留尼汪 YT马约特'.split()))
ireland=dict(zip('DL LM CN MN LH D WW WX KK WD CO KY LK CE G MO SO MH KE CW LS OY WH LD RN TA'.split(),'多尼戈尔 利特里姆 卡文 莫纳亨 劳斯 都柏林 威克洛 韦克斯福德 基尔肯尼 沃特福德 科克 凯里 利默里克 克莱尔 戈尔韦 梅奥 斯莱戈 米斯 基尔代 卡洛 莱伊什 奥法利 韦斯特米斯 朗福德 罗斯康芒 蒂珀雷里'.split()))
uk={'England':('GB-ENG','英格兰'),'Scotland':('GB-SCT','苏格兰'),'Wales':('GB-WLS','威尔士'),'Northern Ireland':('GB-NIR','北爱尔兰')}
fix={'UA-32':'基辅州','UA-30':'基辅市','UA-43':'克里米亚自治共和国','UA-40':'塞瓦斯托波尔市','BG-22':'索非亚市州','BG-23':'索非亚州','US-WV':'西弗吉尼亚州','US-NE':'内布拉斯加州','FI-18':'新地区'}
def save(name,data):
 (out/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def feature(props,g):
 g=set_precision(g.simplify(.004).buffer(0),.0001)
 # The flat world map ends at 165 W. Cut rings before projection to avoid a line across Eurasia.
 if g.bounds[0]<-165<g.bounds[2]:
  g=union_all([g.intersection(box(-180,-90,-165.0001,90)),g.intersection(box(-165,-90,180,90))])
 if g.geom_type=='GeometryCollection':
  g=union_all([p for p in get_parts(g) if p.geom_type=='Polygon'])
 return dict(type='Feature',properties=props,geometry=mapping(g))
def build():
 geos=defaultdict(list)
 labels={}
 r=shapefile.Reader(str(cache/'ne2.zip'))
 for rec in r.iterRecords():
  iso=rec.adm0_a3
  id=rec.iso_3166_2
  if id in ('UA-43','UA-40'):iso='UKR'
  if iso=='ALD':iso='FIN'
  if iso not in countries or iso=='LVA':continue
  en=rec.name_en or rec.name
  zh=fix.get(id,rec.name_zh).translate(str.maketrans('蘭區納','兰区纳'))
  if iso=='GBR':
   en=rec.geonunit
   id,zh=uk[en]
  if iso=='IRL':
   zh=ireland[id[3:]]+'郡'
   en={'IE-D':'Dublin','IE-TA':'Tipperary','IE-LS':'Laois'}.get(id,rec.name)
  if iso=='FRA':
   en=rec.region
   s=regions[en]
   n=3 if len(s)>2 and s[2].isascii() else 2
   id,zh='FR-'+s[:n],s[n:]
  if rec.adm0_a3=='ALD':id,zh,en='FI-01','奥兰群岛','Åland'
  if id=='UA-32':en='Kyiv Oblast'
  if id=='UA-30':en='Kyiv City'
  labels[id]=(zh,en)
  geos[iso,id].append(shape(r.shape(rec.oid).__geo_interface__).buffer(0))
 names='阿卢克斯内 利瓦尼 古尔贝内 文茨皮尔斯 瓦尔卡 萨拉斯皮尔斯 叶尔加瓦 雷泽克内 尤尔马拉 文茨皮尔斯 里加 利耶帕亚 南库尔泽梅 库尔迪加 萨尔杜斯 塔尔西 图库姆斯 多贝莱 叶尔加瓦 马鲁佩 包斯卡 奥格雷 艾兹克劳克莱 叶卡布皮尔斯 卢扎 雷泽克内 巴尔维 马多纳 斯米尔泰内 采锡斯 瓦尔米耶拉 阿达日 罗帕日 锡古尔达 普雷利 克拉斯拉瓦 陶格夫皮尔斯 凯卡瓦 奥莱内 萨乌尔克拉斯蒂 林巴日 上道加瓦 瓦拉克利亚尼'.split()
 for f,zh in zip(json.loads((cache/'lv.json').read_text(encoding='utf8'))['features'],names):
  p=f['properties']
  en=p['shapeName']
  id='LV-077' if en=='Rēzeknes novads' else p['shapeISO']
  if id!='LV-102':labels[id]=(zh+('自治市' if en.endswith(' novads') else '市'),en)
  geos['LVA','LV-059' if id=='LV-102' else id].append(shape(f['geometry']).buffer(0))
 for iso,c in countries.items():
  features=[]
  c['mask']=union_all([g for (country,id),parts in geos.items() if country==iso for g in parts])
  for (country,id),parts in sorted(geos.items()):
   if iso!=country:continue
   name,en=labels[id]
   row=dict(id=id,name=name,nameEn=en)
   typ={'MN-1':'首都','UA-30':'特别市','UA-40':'特别市','UA-43':'自治共和国','US-DC':'联邦特区','FI-01':'自治区'}.get(id)
   if iso=='LVA':typ='自治市' if name.endswith('自治市') else '城市'
   if iso in ('MNG','USA','UKR') and not typ:typ='省' if iso=='MNG' else '州'
   if typ:row['type']=typ
   c['rows'].append(row)
   features.append(feature(row,union_all(parts)))
  print(iso,len(features))
  save(c['key']+'.geo.json',dict(type='FeatureCollection',source=lv if iso=='LVA' else source,features=features))
 save('atlas-countries.json',{v['code']:{k:x for k,x in v.items() if k!='mask'} for v in countries.values()})
greg='https://icr.ethz.ch/data/greg/'
def ethnography():
 r=shapefile.Reader(str(cache/'full.zip'),encoding='latin1')
 translations={}
 for line in """Ainu 阿伊努人
Japanese 日本人
Kazakhs 哈萨克人
Uriankhai-Monchak 乌梁海蒙查克人
Olöts 厄鲁特人
Khalka-Mongols 喀尔喀蒙古人
Altayan Urlankhai 阿尔泰乌梁海人
Torgut 土尔扈特人
Zakhchins 扎哈沁人
Bayat 巴雅特人
Tuvinians 图瓦人
Khoton 和通人
Därbäts 杜尔伯特人
Darkhat 达尔哈特人
Uriankhai of former Shabinsky area 原沙宾地区乌梁海人
Buryats 布里亚特人
Evenks (incl. Hamnigans) 鄂温克人（含哈米尼干人）
Russians 俄罗斯人
Letts 拉脱维亚人
Poles 波兰人
Livonians 利沃尼亚人
Lithuanians 立陶宛人
Byelorussians 白俄罗斯人
Estonians 爱沙尼亚人
Bulgarians 保加利亚人
Ukrainians 乌克兰人
Moldavians 摩尔多瓦人
Gagauz 加告兹人
Albanians 阿尔巴尼亚人
Rumanians 罗马尼亚人
Hungarians or Magyars 匈牙利人
Germans 德意志人
Greeks 希腊人
Lusatians 索布人
Danes 丹麦人
Frisians 弗里斯兰人
Scotsmen 苏格兰人
Gaels 盖尔人
Welsh 威尔士人
Englishmen 英格兰人
English Irish and Scotch Irish 英格兰裔及苏格兰裔爱尔兰人
Irishmen 爱尔兰人
Tatars 鞑靼人
Turks 土耳其人
Finns 芬兰人
Swedes 瑞典人
Saami 萨米人
Norwegians 挪威人
Bretons 布列塔尼人
French 法兰西人
Basques 巴斯克人
Catalans 加泰罗尼亚人
Flemings 弗拉芒人
Alsatians and Lotharingians 阿尔萨斯人与洛林人
Italians 意大利人
Corsicans 科西嘉人
Aleuts 阿留申人
Apaches 阿帕奇人
Arapahos 阿拉帕霍人
Athapaskans 阿萨巴斯卡人
Cubans 古巴人
English Canadians 英语加拿大人
Eskimos 爱斯基摩人（原图旧称）
French Canadians 法语加拿大人
Hawaiians 夏威夷人
Hopi 霍皮人
Iloko 伊洛卡诺人
Iroquois 易洛魁人
Japanese 日本人
Mexicans 墨西哥人
Muscogee 马斯科吉人
Navahos 纳瓦霍人
Ojibway 奥吉布瓦人
Papago 托霍诺奥奥德姆人
Pima 皮马人
Salish 萨利希人
Shoshones 肖肖尼人
Sioux 苏族
Tlinkit 特林吉特人
Tsimshian 钦西安人
US Americans 美国人（原图分类）""".splitlines():
  k,v=line.rsplit(' ',1)
  translations[k]=v
 historical={'MNG':'MG','LVA':'UR','EST':'UR','UKR':'UR','DEU':'GE,GW','GBR':'UK','IRL':'EI','BGR':'BU','FIN':'FI','FRA':'FR','USA':'US'}
 # Japan already uses MLIT prefectures. Only use Natural Earth as a clipping mask here.
 ne=shapefile.Reader(str(cache/'ne2.zip'))
 japan=union_all([shape(ne.shape(x.oid).__geo_interface__).buffer(0) for x in ne.iterRecords() if x.adm0_a3=='JPN'])
 historical['JPN']='JA'
 for iso,fips in historical.items():
  c={'key':'japan','mask':japan} if iso=='JPN' else countries[iso]
  key=c['key']
  mask=c['mask']
  zones=defaultdict(list)
  for row in r.iterShapeRecords(bbox=mask.bounds):
   if row.record.FIPS_CNTRY not in fips.split(','):continue
   g=shape(row.shape.__geo_interface__).buffer(0).intersection(mask)
   if g.area<.00001:continue
   names=tuple(t for t in row.record[7:10] if t)
   zones[names].extend(part for part in get_parts(g) if part.geom_type=='Polygon')
  features=[]
  for i,(names,parts) in enumerate(sorted(zones.items())):
   props=dict(id=iso+'-GREG-'+str(i+1),name='、'.join(translations[t] for t in names),nativeName=' / '.join(names))
   features.append(feature(props,union_all(parts)))
  if iso=='JPN':
   # Reuse the same simplified edges for the five enclaves and the surrounding polygon.
   ainu,japanese=features
   japanese['geometry']=mapping(shape(japanese['geometry']).difference(shape(ainu['geometry'])))
  print(iso,len(features))
  save(key+'-ethnography.geo.json',dict(type='FeatureCollection',source=dict(url=greg,edition='GREG 2010'),features=features))
  if iso=='IRL':
   admin=json.loads((out/(key+'.geo.json')).read_text(encoding='utf8'))['features']
   features=[]
   for line in ['Ulster 阿尔斯特 CN DL MN','Connacht 康诺特 G LM MO RN SO','Munster 芒斯特 CE CO KY LK TA WD','Leinster 伦斯特 CW D KE KK LS LD LH MH OY WH WX WW']:
    en,zh,*codes=line.split()
    parts=[shape(f['geometry']) for f in admin if f['properties']['id'][3:] in codes]
    assert len(parts)==len(codes)
    features.append(feature(dict(id='IE-'+en,name=zh,nativeName=en),union_all(parts)))
   save('ireland-provinces.geo.json',dict(type='FeatureCollection',source='https://www.ireland.com/en-us/help-and-advice/practical-information/irelands-counties-and-provinces/',features=features))

if __name__=='__main__':
 build()
 ethnography()
