import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localities,localWorks,placesIn,projectPlaces} from '../public/library/localities.js';
import {renderKnowledgeArticle} from '../public/library/knowledge-base.js';
import provinces from '../public/library/research/provinces.json' with {type:'json'};
import catalog from '../public/library/ich/china-catalog.json' with {type:'json'};

const knowledge={provinceMap:new Map(provinces.map(row=>[row.id,row])),ethnicMap:new Map()};
test('乡镇与村落的父级、项目、图形对应',()=>{
  assert.equal(new Set(localities.map(row=>row.id)).size,localities.length);
  for(const row of localities){
    assert.equal(row.id.slice(0,-3),row.parent);
    const html=renderKnowledgeArticle(row.id,knowledge);
    assert.ok(html.includes('#/region/'+row.parent),row.name);
    for(const id of row.projects)assert.ok(catalog.entries.some(item=>item.id===id));
    if(!row.mapped)continue;
    const geo=JSON.parse(readFileSync(new URL('../public/library/china-divisions/'+row.parent+'.geo.json',import.meta.url)));
    const matches=geo.features.filter(f=>f.properties.adcode===row.id);
    assert.equal(matches.length,1);
    assert.equal(matches[0].properties.name,row.name);
    assert.ok(matches[0].geometry.coordinates.length);
  }
});
test('余姚下辖区划与非遗细分，跨地区共用介绍不串项',()=>{
  assert.equal(placesIn('330281').length,21);
  assert.deepEqual(projectPlaces('14478').map(row=>row.name),['小曹娥镇','朗海村']);
  assert.ok(localWorks('330281102').some(row=>row.href.endsWith('/14478')));
  assert.equal(projectPlaces('13994').length,0);
  assert.equal(projectPlaces('13995').length,4);
  assert.match(renderKnowledgeArticle('330281102203',knowledge),/浙江省.*宁波市.*余姚市.*小曹娥镇.*朗海村/s);
});
