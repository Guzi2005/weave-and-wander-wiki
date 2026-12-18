import test from 'node:test';
import assert from 'node:assert/strict';
import {groupArcs,arcPath} from '../public/library/relation-groups.js';

const root={x:40,y:60};
const node=(angle,subgroup)=>({
  x:root.x+150*Math.cos(angle),y:root.y+150*Math.sin(angle),
  kind:'component',href:'#/asset/node-test',subgroup
});
const band={inner:100,outer:200,start:2,span:2};

test('沿角度合并相邻子组，跨过负半轴仍按扇环切分',()=>{
  const members=[node(3.64,'发辫'),node(2.4,'帽子'),node(3.05,'帽子')];
  const arcs=groupArcs({...band,members},root,100);
  assert.deepEqual(arcs.map(a=>[a.title,a.level]),[['节点样式',0],['帽子',1],['发辫',1]]);
  assert.equal(arcs[1].start+arcs[1].span,arcs[2].start);
  assert.equal(arcs[2].start+arcs[2].span,4);
});

test('未分类节点只标主组，其他圈的节点不参与分段',()=>{
  const members=[node(3),{...node(3.5,'帽子'),x:500}];
  const arcs=groupArcs({bands:[band],members},root,100);
  assert.deepEqual(arcs.map(a=>a.title),['节点样式']);
  assert.notEqual(arcPath(arcs[0]),arcPath(arcs[0],Math.PI));
});
