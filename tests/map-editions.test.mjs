import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {adminCountries} from '../public/library/adm1.js';
import {mapEditions,mapSourceId,mapVersionSection,resolveMapLayer} from '../public/library/map-editions.js';
import {includeMapBooks,mapBooks,mapInstitutions} from '../public/library/map-sources.js';
import {lithuaniaSwatch,lithuaniaLayerLabel} from '../public/library/lithuania-map.js';
import {talveMap,talveAreas} from '../public/library/cultural-areas.js';
import {citedWork} from '../public/library/cited-works.js';

test('芬兰十个民间文化区及分区保留图例编号、原名、聚焦链接与论文回链',async()=>{
  const {culture,distribution}=mapEditions('finland');
  assert.equal(culture,talveMap);
  assert.equal(resolveMapLayer('finland','ethnic'),'distribution');
  assert.equal(resolveMapLayer('finland','culture'),'culture');
  assert.notEqual(culture.file,distribution.file);
  const data=JSON.parse(await readFile(new URL('../public/library/'+culture.file+'.geo.json',import.meta.url)));
  assert.equal(data.source.url,culture.url);
  const paper=citedWork(culture.url).record;
  assert.equal(paper.id,culture.work);
  assert.equal(paper.paper.map.href,culture.href);
  const html=mapVersionSection(adminCountries['246'],'246',String);
  assert.match(html,/world-246:map-editions/);
  assert.ok(html.includes('#/asset/'+paper.id+'?pdfPage=40'));
  assert.deepEqual(talveAreas.map(a=>a.code),['IA','IAa','IB','IC','IIA','IIAa','IIAb','IIB','IIC','IICa']);
  assert.deepEqual(data.features.map(f=>f.properties),talveAreas.map(({href,...area})=>area));
  for(const area of talveAreas){
    assert.ok(html.includes(area.href)&&html.includes(area.nativeName));
    assert.equal(new URLSearchParams(area.href.split('?')[1]).get('region'),area.id);
  }
});

test('保加利亚七组仅据转引编目，保留卷年与出版年，不移植为现行边界',()=>{
  const html=mapVersionSection(adminCountries['100'],'100',String);
  for(const name of ['Добруджанци','Тракийци','Рупци','Полянци','Балканци','Шопи','Македонци']){
    assert.ok(html.includes(name));
  }
  assert.match(html,/1942 年第 10 卷.+1943 年/);
  assert.equal(mapEditions('bulgaria').culture,undefined);
  for(const url of ['https://geography.bg/publication/magazines/item/691-vol10-1942-11','https://www.tourism.government.bg/bg/node/6118']){
    const {record}=citedWork(url);
    assert.ok(html.includes('#/asset/'+record.id));
    assert.equal(record.paper.map.href,'#/region/world-100');
    assert.equal(record.paper.readable,false);
  }
});

test('专题版次可回溯图版与书目，地图只用短后缀',async()=>{
  for(const code of ['616','112','643']){
    const country=adminCountries[code];
    const {ethnic,costume}=mapEditions(country.key);
    const data=JSON.parse(await readFile(new URL('../public/library/'+country.key+'-ethnography.geo.json',import.meta.url)));
    assert.equal(data.source.url,ethnic.book.url);
    assert.equal(new Set(data.features.map(f=>f.properties.id)).size,{poland:19,belarus:6,russia:11}[country.key]);
    const html=mapVersionSection(country,code,String);
    assert.ok(html.includes('data-ai-section="world-'+code+':map-editions"'));
    for(const view of [ethnic,costume]){
      assert.match(view.label,/（.{1,8}）$/u);
      assert.ok(html.includes('#/asset/'+view.book.id));
    }
    for(const point of costume.points){
      assert.ok(Number.isFinite(point.lat)&&Number.isFinite(point.lon)&&point.ref);
      assert.ok(html.includes(point.url));
    }
  }
  assert.equal(lithuaniaLayerLabel('county'),'行政县');
  assert.equal(lithuaniaLayerLabel('ethnic'),'民族志区域（EKGT）');
  for(let i=0;i<5;i++)assert.equal(lithuaniaSwatch('ethnic',i),lithuaniaSwatch('county',i));
});

test('地图书目可重复加载、保留本地条目，关联机构双向可达',()=>{
  const local={id:mapBooks.find(b=>!b.org).id,title:'本地修订'};
  const db={records:[local]};
  includeMapBooks(db);includeMapBooks(db);
  assert.equal(db.records.length,mapBooks.length);
  assert.equal(db.records[0],local);
  const index={records:db.records.map(({id,media})=>({id,media}))};
  includeMapBooks(index);
  assert.equal(index.records.filter(r=>r.coverNote==='本站书衣').length,2);
  assert.equal(local.title,'本地修订');
  assert.equal(local.media[0].path,mapBooks.find(b=>b.id===local.id).cover);
  local.media=[{path:'/media/curated.webp'}];
  includeMapBooks(db);
  assert.deepEqual(local.media,[{path:'/media/curated.webp'}]);
  for(const book of mapBooks.filter(r=>r.org)){
    const org=mapInstitutions.find(o=>o.id===book.org);
    const record=db.records.find(r=>r.id===book.id);
    assert.ok(org.relatedLinks.some(link=>link.href==='#/asset/'+book.id));
    assert.ok(record.mapCatalog.org.href.endsWith('/'+org.id));
  }
});

test('十一国区划目录、边界和 GREG 历史分布图对应，保留混居组合',async()=>{
  const counts={mongolia:[22,15],latvia:[42,11],estonia:[15,4],ukraine:[27,16],germany:[16,4],uk:[4,7],
    ireland:[26,1],bulgaria:[28,5],finland:[19,5],france:[18,10],usa:[51,41]};
  const load=async name=>JSON.parse(await readFile(new URL('../public/library/'+name+'.geo.json',import.meta.url)));
  for(const [key,[adminCount,ethnicCount]] of Object.entries(counts)){
    const [code,country]=Object.entries(adminCountries).find(([,c])=>c.key===key);
    const admin=await load(key),ethnic=await load(key+'-ethnography');
    assert.deepEqual(admin.features.map(f=>f.properties),country.rows);
    for(const [layer,count] of [[admin,adminCount],[ethnic,ethnicCount]]){
      assert.equal(layer.features.length,count);
      assert.equal(new Set(layer.features.map(f=>f.properties.id)).size,count);
      for(const f of layer.features){
        assert.ok(f.properties.name&&f.geometry.coordinates.length);
        assert.match(f.geometry.type,/^(Multi)?Polygon$/);
      }
    }
    const view=mapEditions(key).distribution;
    assert.equal(view.book.url,ethnic.source.url);
    assert.equal(view.label,'历史分布（GREG，1960s初）');
    assert.ok(mapVersionSection(country,code,String).includes('#/asset/'+view.book.id));
  }
  assert.ok((await load('latvia-ethnography')).features.some(f=>f.properties.name.includes('、')));
  assert.equal((await load(mapEditions('ireland').provinces.file)).features.length,4);
});

test('日本民族分布版保留北海道五处阿伊努人图斑，行政版注明国土交通省来源',async()=>{
  const {japanMap}=await import('../public/library/map-editions.js');
  const {features,source}=JSON.parse(await readFile(new URL('../public/library/japan-ethnography.geo.json',import.meta.url)));
  assert.equal(mapEditions('japan').distribution.book.url,source.url);
  assert.deepEqual(features.map(f=>f.properties.nativeName),['Ainu','Japanese']);
  assert.equal(features[0].geometry.coordinates.length,5);
  const html=mapVersionSection(japanMap,'392',String);
  assert.match(html,/国土交通省/);
  assert.match(html,/country=japan&amp;layer=distribution/);
  assert.match(html,/WW-BIB-JP-OBAYASHI-1990/);
  assert.match(html,/WW-BIB-JP-MINZOKU-1982/);
  assert.match(html,/WW-BIB-GREG-2010/);
});

test('历史族群分布和本国文化区可分别访问，旧地址仍打开原图',async()=>{
  for(const key of [...Object.values(adminCountries).map(c=>c.key),'japan']){
    const views=mapEditions(key);
    assert.equal(resolveMapLayer(key,'ethnic'),views.ethnic?'ethnic':views.distribution?'distribution':'');
    assert.ok(!Object.values(views).some(v=>v.label==='民族志区域（GREG）'));
  }
  const {culture,distribution}=mapEditions('latvia');
  assert.notEqual(culture.file,distribution.file);
  const data=JSON.parse(await readFile(new URL('../public/library/'+culture.file+'.geo.json',import.meta.url)));
  assert.equal(data.source.url,culture.url);
  const html=mapVersionSection(adminCountries['428'],'428',String);
  assert.ok(html.includes(data.source.law)&&html.includes('https://data.gov.lv/dati/dataset/vesturiskas-zemes')&&!html.includes('lv-csb'));
  assert.deepEqual(data.features.map(f=>f.properties.nativeName).sort(),['Kurzeme','Latgale','Sēlija','Vidzeme','Zemgale']);
});

test('GREG 全球分片均能按本站 M49 国家面访问，混居区编号互异',async()=>{
  const {hasGreg,gregRegion,gregName}=await import('../public/library/greg.js');
  const load=async file=>JSON.parse(await readFile(new URL('../public/library/'+file+'.json',import.meta.url)));
  const {countries,groups}=await load('greg-groups');
  const directory=await load('world-m49');
  const covered=directory.countries.filter(row=>hasGreg(row.m49Code));
  assert.equal(covered.length,202);
  assert.equal(covered.length,Object.keys(countries).length);
  const used=new Set();
  for(const chunk of new Set(Object.values(countries))){
    const rows=await load('greg/'+chunk);
    for(const [code,areas] of Object.entries(rows)){
      assert.equal(countries[code],chunk);
      assert.ok(gregRegion('world-'+code)&&areas.length);
      for(const [ids,d] of areas){
        assert.ok(ids.length>=1&&ids.length<=3&&ids.length===new Set(ids).size);
        assert.ok(d.startsWith('M')&&d.endsWith('Z')&&!/NaN|Infinity/.test(d));
        for(const id of ids){
          used.add(id);
          assert.ok(gregName(ids).includes(groups[id][0]));
        }
      }
    }
  }
  assert.equal(used.size,921);
  for(const id of ['china','lithuania','russia','poland','belarus','world-356','']){
    assert.equal(resolveMapLayer(id,'distribution'),'distribution');
  }
  assert.equal(resolveMapLayer('world-010','distribution'),'');
});

test('中国 GREG 的全部本地族群有中文名，跨境异名保留数据集原文',async()=>{
  const {gregName}=await import('../public/library/greg.js');
  const rows=JSON.parse(await readFile(new URL('../public/library/greg/030.json',import.meta.url)))['156'];
  const ids=new Set(rows.flatMap(([groups])=>groups));
  const names=new Set([...ids].map(id=>gregName([id],'156').split(' · ')[0]));
  assert.equal(ids.size,52);
  assert.equal(names.size,ids.size);
  for(const name of names)assert.match(name,/^\p{Script=Han}+族$/u);
  assert.equal(gregName([275,1176],'156'),'汉族、京族 · Chinese (Han) / Vietnamese');
  assert.equal(gregName([1176],'704'),'越南人 · Vietnamese');
  assert.equal(gregName([1067,507],'156'),'傣族、景颇族 · Tay / Kachins');
});

test('域外统计包含国内混居区中的族群，排除无关族群并保留每处交集',async()=>{
  const {gregDistribution}=await import('../public/library/greg.js');
  const domestic=[[[1,2],'a'],[[3],'b']];
  const world=[['002',[[[1,4],'c'],[[4,2,3],'d']]],['001',domestic],['003',[[[4],'e']]],['004',[[[2],'f']]]];
  assert.deepEqual(gregDistribution('001',domestic,world),[
    ['001',domestic],['002',[[[1],'c'],[[2,3],'d']]],['004',[[[2],'f']]]
  ]);
  assert.deepEqual(world[0][1][0][0],[1,4]);
});

test('GREG 混居图斑按全球族群编号着色，顺序和国家不改变颜色',async()=>{
  const {gregPaint,gregColor}=await import('../public/library/greg.js');
  const nodes=[];
  function node(tag,attrs){
    if(tag==='rect')nodes.push(attrs.fill);
    return {append(){}};
  }
  const colors=gregPaint(node(),node);
  const russian=colors.paint([944]),ukrainian=colors.paint([1157]);
  assert.notEqual(russian,ukrainian);
  assert.equal(russian,gregColor(944));
  colors.paint([944,1157]);
  colors.paint([1157,944,226]);
  assert.deepEqual(nodes,[russian,ukrainian,ukrainian,russian,gregColor(226)]);
});

test('日本文化厅按别名语种标注，GREG 归属大学，数据提供者不再单设机构',()=>{
  const jp=mapInstitutions.find(x=>x.id==='jp-bunka');
  assert.deepEqual(jp.names.map(x=>x.lang),['ja','en']);
  assert.ok(jp.logo);
  assert.ok(!mapInstitutions.some(x=>['eth-icr','lv-csb'].includes(x.id)));
  assert.equal(mapInstitutions.find(x=>x.id==='eth-zurich').institutionType,'大学');
  assert.ok(mapBooks.some(x=>x.org==='eth-zurich'&&x.url.includes('/greg/')));
});


test('封面只使用当前图层的来源机构，没有机构时清空',()=>{
  for(const [country,layer,org] of [
    ['russia','costume','iea-ras'],['russia','ethnic',''],['russia','admin',''],
    ['poland','costume','ptl'],['belarus','ethnic','sutd'],['estonia','dress','rahvaroivas'],
    ['lithuania','ethnic','ekgt'],['lithuania','county',''],['japan','admin',''],
    ['world-356','distribution','eth-zurich'],['estonia','distribution','eth-zurich']
  ])assert.equal(mapSourceId(country,layer),org);
  assert.doesNotMatch(mapVersionSection(adminCountries['643'],'643',String),/地图来源机构/);
});

test('研究所图集使用图书架的封面与站内条目链接',async()=>{
  const {renderShelfBook}=await import('../public/library/asset-preview.js');
  const entry=mapInstitutions.find(org=>org.id==='iea-ras');
  const book=mapBooks.find(book=>book.org===entry.id);
  const html=renderShelfBook(book);
  assert.ok(html.includes('href="'+entry.relatedLinks[0].href+'"'));
  assert.ok(html.includes('data-cover="'+book.cover+'"'));
  assert.match(html,/class="ap-book-cover"/);
});

test('单族群只跨境匹配同码，无需在起始国单列',async()=>{
  const {gregGroupAreas}=await import('../public/library/greg.js');
  const world=(await Promise.all(['030','151','034'].map(async chunk=>
    Object.entries(JSON.parse(await readFile(new URL('../public/library/greg/'+chunk+'.json',import.meta.url))))))).flat();
  assert.deepEqual(gregGroupAreas(world,762).map(([code])=>code),['156']);
  const groups=gregGroupAreas(world,221);
  assert.deepEqual(groups.map(([code])=>code).sort(),['496','643']);
  assert.ok(groups.every(([,rows])=>rows.every(([ids])=>ids.length===1&&ids[0]===221)));
});
