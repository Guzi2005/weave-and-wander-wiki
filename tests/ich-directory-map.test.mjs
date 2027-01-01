import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {japanDirectories,japanLists} from '../public/library/ich/national.js';
import {regionTotals,calendarAreas,geoShapes} from '../public/library/ich/inventory-map.js';
import {festivalCatalogs} from '../public/library/ich/festival-catalogs.js';
import {adminCountries} from '../public/library/adm1.js';

const read=f=>readFileSync(new URL('../public/library/'+f,import.meta.url),'utf8');
const data=f=>JSON.parse(read(f+'.json'));
const japan=data('ich/japan'),china=data('ich/china-catalog').entries,belarus=data('ich/belarus');
test('日本子目录由已收录的名录生成，手册另载不混入正式项目数',()=>{
  const groups=japanDirectories(japan);
  assert.equal(groups.length,5);
  assert.equal(new Set(groups.map(g=>g.href)).size,groups.length);
  for(const g of groups)assert.ok(japanLists[g.group][1]);
  assert.deepEqual(groups.find(g=>g.group==='304'),{group:'304',href:'#/research/techniques/catalog/japan/304',count:14,extra:1});
  assert.equal(groups.reduce((n,g)=>n+g.count+g.extra,0),japan.length);
});

test('分区统计涵盖全部页，跨区分别计入，同区多个地点仅计一次',()=>{
  const codes=row=>row.regions.map(g=>g.code);
  const jp=regionTotals(japan,codes);
  assert.equal(jp.unplaced,1);
  assert.equal(jp.counts.size,29);
  assert.equal(regionTotals(belarus,codes).counts.size,6);
  assert.equal(regionTotals(china,r=>r.provinceIds).counts.size,32);
  assert.deepEqual([...regionTotals([['a','b','a'],['a']],r=>r).counts],[['a',2],['b',1]]);
  assert.equal(regionTotals([],r=>r).counts.size,0);
});

test('各国节庆目录仅按已有地区代码设色，所有定位都落在对应的底图内',()=>{
  const ch=new Set(geoShapes(data('china.geo').features,p=>String(p.adcode),p=>p.name).map(([code])=>code));
  const jp=new Set(data('japan-boundaries').map(r=>r.code));
  const world=new Set(data('world-m49').countries.map(c=>'world-'+c.m49Code));
  let regional=0;
  for(const c of festivalCatalogs){
    assert.ok(world.has(c.region));
    const {counts}=regionTotals(c.rows,r=>calendarAreas(r.entry));
    if(!counts.size)continue;
    regional++;
    const code=c.region.slice(6);
    const native=code==='156'?ch:code==='392'?jp:new Set(data((code==='440'?'lithuania-counties':adminCountries[code].key)+'.geo')
      .features.map(({properties:p})=>code==='440'?'LT-'+p.registerCode:p.id));
    for(const area of counts.keys())assert.ok(native.has(area),c.country+' '+area);
  }
  assert.equal(regional,33);
  assert.deepEqual(calendarAreas({places:[{locator:'world-156'},{locator:'330100'},{locator:'330110'}]}),['330000']);
});

test('地方证据绑定具体地点，活动例证与传承地分列',()=>{
  const entries=slug=>festivalCatalogs.find(c=>c.slug===slug).rows.map(r=>r.entry);
  for(const [slug,n] of Object.entries({korea:2,thailand:31,singapore:5,finland:2,luxembourg:3})){
    const items=entries(slug);
    assert.equal(regionTotals(items,calendarAreas).counts.size,n);
    for(const e of items)for(const p of e.places){
      assert.ok(p.author&&p.role&&p.label&&new URL(p.url).protocol==='https:');
      assert.ok(e.nodeRefs.includes(p.href));
    }
  }
  assert.equal(entries('korea').find(e=>e.id==='festival-ganggangsullae').places[0].role,'传承地');
  assert.match(entries('thailand')[0].places[0].role,/2026/);
  assert.equal(new Set(entries('singapore')[0].places.map(p=>p.role)).size,2);
});

test('卢森堡以现行十二县定位两地陶市与跳步游行',()=>{
  const meta=data('atlas-coverage')['442'],layer=data('admlux.geo'),colors=data('atlas-color-index');
  const ids=meta.rows.map(r=>r.id);
  assert.equal(meta.type,'县');
  assert.equal(new Set(ids).size,12);
  assert.deepEqual(layer.features.map(f=>f.properties),meta.rows);
  const borders=data('atlas-neighbors').filter(([key])=>key.startsWith('LU-'));
  assert.deepEqual(borders.map(([key])=>key).sort(),ids.slice().sort());
  for(const [key,...others] of borders){
    assert.match(key,/^LU-[A-Z]{2}$/);
    assert.ok(Number.isInteger(colors[key]));
    for(const other of others)assert.notEqual(colors[key],colors[other]);
  }
  const places=festivalCatalogs.find(c=>c.slug==='luxembourg').rows.flatMap(r=>calendarAreas(r.entry));
  assert.deepEqual(places.sort(),['LU-CA','LU-EC','LU-LU']);
});

test('区划图谱沿用县名，日历保留具体场所名',async()=>{
  const {buildRelations}=await import('../public/library/relations.js');
  const graph=buildRelations({data:{records:[]}});
  for(const [id,name] of [['ca','卡佩伦县'],['ec','埃希特纳赫县'],['lu','卢森堡县']]){
    const node=graph.get('#/region/world-442/adm1/lu-'+id);
    assert.equal(node.label,name);
    assert.ok(node.edges.some(e=>e.label==='相关节日'));
  }
});
