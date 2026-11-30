import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chinaIchMuseum,withResearchPresets} from '../public/library/research-presets.js';
import {buildRelations} from '../public/library/relations.js';
import {renderKnowledgeArticle} from '../public/library/knowledge-base.js';

const read = name => JSON.parse(readFileSync(new URL('../public/library/research/'+name, import.meta.url),'utf8'));
const provinces = read('provinces.json');
const ethnicities = [...read('ethnic-a.json'),...read('ethnic-b.json')];
const knowledge = {provinces,ethnicities,provinceMap:new Map(provinces.map(p=>[p.id,p])),ethnicMap:new Map(ethnicities.map(e=>[e.id,e]))};

test('built-in museum is added once without replacing or mutating local research', () => {
  const local = Object.freeze({id:'WW-R-LOCAL',title:'用户资料'});
  const resources = Object.freeze([local]);
  const result = withResearchPresets(resources);
  assert.deepEqual(resources,[local]);
  assert.deepEqual(withResearchPresets(result),result);
  assert.equal(result.filter(r=>r.id===chinaIchMuseum.id).length,1);
  const custom = {...chinaIchMuseum,title:'本地自定义内容'};
  const merged = withResearchPresets([local,custom]);
  assert.equal(merged.find(r=>r.id===custom.id),custom);
  for(const id of ['cnarts','cnarts-library']){
    assert.equal(merged.filter(r=>r.id===id && r.kind==='institutions').length,1);
  }
});

test('museum and Beijing are connected in both directions and the province article', () => {
  const bootstrap = {data:{records:[],collections:[]},state:{}};
  const graph = buildRelations(bootstrap,[],knowledge);
  const museum = graph.get('#/research/item/china-ich-museum');
  const province = graph.get('#/atlas/region/110000');
  assert.ok(museum.edges.some(e=>e.href===province.href));
  assert.ok(province.edges.some(e=>e.href===museum.href));
  assert.ok(province.edges.some(e=>e.href==='#/region/110000'));
  assert.match(renderKnowledgeArticle('110000',knowledge), /href="#\/research\/institutions\/entries\/china-ich-museum"/);
  assert.equal(knowledge.provinceMap.get(chinaIchMuseum.regionId)?.name,'北京市');
});
