import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import manifest from '../public/assets/node-styles/manifest.json' with {type:'json'};
import {createAssetItems} from '../public/library/asset-preview.js';
import {buildRelations} from '../public/library/relations.js';
import {illustrateEntries} from '../public/library/relation-art.js';
import {overviewGraph,styleSearchNodes} from '../public/library/relation-overview.js';

const data={nodes:manifest.entries,records:[],assets:{}};
const link={from:'#/asset/node-hero-tassel',to:'#/asset/node-aigala-tassel',label:'对照'};
const graph=buildRelations({data},[],undefined,[link],undefined,undefined,undefined,illustrateEntries);
const items=createAssetItems(data);
const index=overviewGraph(graph,items);
const group=id=>index.get('#/relations?group='+id);

test('样式图谱同步完整清单、别名、预设和人工关联',()=>{
  for(const n of data.nodes){
    const node=graph.get('#/asset/node-'+n.id);
    assert.ok(node?.cover,n.id);
    assert.ok(existsSync(new URL('../public'+node.cover,import.meta.url)),node.cover);
    if(n.aliases?.length)assert.deepEqual(node.alternateNames,n.aliases);
    for(const v of n.culturalStyles||[]){
      const preset=graph.get(node.href+'?preset='+encodeURIComponent(v.id));
      assert.equal(preset.label,v.title);
      assert.equal(preset.cover,v.image||n.image);
    }
  }
  assert.equal(graph.get(link.from).subgroup,'流苏');
  assert.ok(graph.get(link.from).edges.some(e=>e.href===link.to&&e.relation===link));
  assert.equal(graph.get('#/asset/node-pleated-skirt').subgroup,'半身裙');
  assert.equal(graph.get('#/asset/node-simuna').kind,'ensemble');
});

test('总览递归复用图鉴的目录、发辫家族和封面',()=>{
  function check(id,cards){
    assert.deepEqual(group(id).members.map(n=>n.label),cards.map(c=>c.title));
    for(const card of cards){
      if(card.href)continue;
      const children=[...(card.families||[]),...(card.children||[])];
      const node=children.length?group(card.id):graph.get('#/asset/'+card.id);
      assert.equal(node.cover,card.cover,card.id);
      if(children.length)check(card.id,children);
      for(const v of card.variants||[])assert.ok(graph.has('#/asset/node-'+v.id));
    }
  }
  check('style',items.filter(i=>i.kind==='nodes'&&!i.group));
  const results=styleSearchNodes(group('style'),graph).map(n=>n.href);
  assert.equal(results.length,new Set(results).size);
  for(const id of ['hero-tassel','double-front','fez?preset=naoussa','kirivoo'])
    assert.ok(results.includes('#/asset/node-'+id));
  assert.ok(styleSearchNodes(group('node-ethnic-accessories'),graph).some(n=>n.href===link.from));
});
