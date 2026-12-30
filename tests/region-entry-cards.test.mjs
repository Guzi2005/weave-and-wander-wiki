import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addFourDCultureRecords} from '../lib/fourdculture.mjs';
import {addLithuaniaCounties} from '../lib/lithuania-counties.mjs';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {renderWorldArticle} from '../public/library/world-map.js';
import {domesticDirectory} from '../public/library/area-techniques.js';

const db={records:[],assets:{},nodes:[],motifs:[]};
addFourDCultureRecords(db);addLithuaniaCounties(db);
const preview=createAssetPreview(db);
const section=(html,key)=>html.split(':'+key+'">')[1]?.split('</section>')[0]||'';

test('国家、民族志区域与县级目录按明确归属分卡，图版不重复',()=>{
  const map=JSON.parse(readFileSync(new URL('../public/library/world-m49.json',import.meta.url)));
  const country=renderWorldArticle('world-440',map,db.records);
  const areas=section(country,'subregions'),local=section(country,'local-entries');
  assert.equal((areas.match(/class="region-entry-card"/g)||[]).length,15);
  assert.match(local,/WW-4DC-LT-SHIRT/);assert.doesNotMatch(areas,/WW-4DC-LT-SHIRT/);
  const region=preview.render('asset:WW-4DC-LT-AUKSTAITIJA');
  assert.match(section(region,'local-entries'),/WW-4DC-LT-SHIRT/);
  assert.doesNotMatch(region,/<h2>图像<\/h2>/);
  assert.match(section(region,'local-entries'),/region-card-plates[\s\S]*?LT-FIG-02[\s\S]*?LT-FIG-03[\s\S]*?LT-FIG-04[\s\S]*?LT-SKIRT/);
  assert.equal((region.match(/src="[^"]*lt-01.jpg"/g)||[]).length,1);
  const county=preview.render('asset:WW-LT-COUNTY-KU');
  assert.doesNotMatch(section(county,'subregions'),/href=/);
  const minor=preview.render('asset:WW-4DC-LT-MINOR');
  assert.match(section(minor,'local-entries'),/暂无/);assert.doesNotMatch(minor,/WW-4DC-LT-SHIRT/);
  const yambol=preview.render('asset:WW-4DC-BG-YAMBOL');
  assert.equal((section(yambol,'subregions').match(/class="region-entry-card"/g)||[]).length,6);
  assert.match(section(yambol,'local-entries'),/WW-4DC-BG-SUKMAN/);
});

test('凉山县级目录采用行政隶属，图版采用来源的地区标引',()=>{
  const rows=[{id:'plate',title:'图版',source:{places:[{regionId:'513431'}]}}];
  const knowledge={provinceMap:new Map()};
  assert.equal((section(domesticDirectory('513400',knowledge,rows),'subregions').match(/region-entry-card"/g)||[]).length,17);
  const county=domesticDirectory('513431',knowledge,rows);
  assert.match(section(county,'local-entries'),/#\/asset\/plate/);
  assert.doesNotMatch(section(county,'subregions'),/#\/asset\/plate/);
});

test('地域编号与来源解耦、地址可逆，行政县和民族志区域不混作上下级',async()=>{
  const {archiveCode,recordHref,geographicId,geography}=await import('../public/library/geography.js');
  const areas=db.records.filter(record=>record.category==='地区');
  const codes=new Set();
  for(const record of areas){
    const {id}=record;
    assert.ok(geography(id),id);
    assert.match(archiveCode(id),/^WW-GEO-(?:\d{3}|X)-/);
    assert.ok(!codes.has(archiveCode(id)));
    codes.add(archiveCode(id));
    assert.equal(geographicId(recordHref(id)),id);
    assert.doesNotMatch(recordHref(id),/4dc|asset/i);
    if(record.region_parent_id)assert.equal(geography(record.region_parent_id).parent,geography(id).parent);
  }
  assert.equal(recordHref('WW-4DC-BG-GALICHNIK'),'#/region/world-807/place/galichnik');
  assert.equal(recordHref('WW-4DC-LT-SHIRT'),'#/asset/WW-4DC-LT-SHIRT');
  const area=preview.render('asset:WW-4DC-LT-AUKSTAITIJA');
  assert.match(area,/WW-GEO-440-ETHNO-AUKSTAITIJA/);
  assert.doesNotMatch(area.split('</nav>')[0],/4DCulture/);
  const county=preview.render('asset:WW-LT-COUNTY-KU');
  assert.match(county,/data-asset-metadata>[\s\S]*<dt>县代码<\/dt><dd>2<\/dd><dt>相邻<\/dt><dd><a href="#\/region\/world-440\/adm1\/1"/);
  assert.doesNotMatch(county,/按登记册的县界|县代码为|<h2>关联条目/);
});

test('联邦主体目录与地图边界一一对应',()=>{
  const load=name=>JSON.parse(readFileSync(new URL('../public/library/'+name,import.meta.url)));
  const rows=load('russia-directory.json');
  assert.deepEqual(rows,load('russia.geo.json').features.map(f=>f.properties));
  assert.equal(rows.find(row=>row.id==='RU-KYA').name,'克拉斯诺亚尔斯克边疆区');
  assert.equal(rows.find(row=>row.id==='RU-YAR').name,'雅罗斯拉夫尔州');
  for(const row of rows){
    assert.doesNotMatch(row.name,/[諾亞爾邊區貝維達國羅奧倫]/);
    const html=renderWorldArticle('world-643-'+row.id.toLowerCase(),{});
    assert.ok(html.includes('WW-GEO-643-ADM1-'+row.id));
  }
});
