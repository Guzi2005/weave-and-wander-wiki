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
