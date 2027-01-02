import test from 'node:test';
import assert from 'node:assert/strict';
import {addFuClothing} from '../lib/fu-clothing.mjs';
import {neprajzDolls} from '../lib/neprajz-dolls.mjs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {buildRelations} from '../public/library/relations.js';
import {websiteCode} from '../public/library/website-code.js';

test('馆藏数据库与布达佩斯民族志博物馆及每件原馆藏品互通，外套保留共享空间来源',()=>{
  const resources=withResearchPresets(),catalog='neprajz-collection',museum='neprajz';
  const portal=resources.find(r=>r.id===catalog);
  assert.equal(resources.filter(r=>r.url?.startsWith('https://gyujtemeny.neprajz.hu/')).length,1);
  assert.equal(websiteCode(portal.id),'WW-WEB-NEPRAJZ-COLLECTION');
  assert.equal(portal.host,resources.find(r=>r.id===museum).title);
  const data={records:neprajzDolls(),collections:[]};
  addFuClothing(data);
  const graph=buildRelations({data,state:{}},resources);
  const check=(a,b)=>assert.equal(graph.get(a).edges.filter(e=>e.href===b).length,1,a+' → '+b);
  const site='#/research/item/'+catalog,org='#/research/item/'+museum;
  check(org,site);check(site,org);
  for(const r of data.records){
    if(!r.source?.url?.startsWith(portal.url)){
      assert.notEqual(r.source?.website_id,catalog);
      continue;
    }
    assert.equal(r.source.website_id,catalog);
    assert.equal(r.source.site_id,museum);
    for(const other of [org,site]){
      check('#/asset/'+r.id,other);check(other,'#/asset/'+r.id);
    }
  }
  check('#/research/item/fu-dataspace','#/asset/WW-FU-NM-97015');
});
