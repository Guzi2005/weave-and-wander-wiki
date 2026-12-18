import test from 'node:test';
import assert from 'node:assert/strict';
import {expansionPair} from '../public/library/relation-expansion.js';
import {neighborhood} from '../public/library/relation-neighborhood.js';

function fixture(){
  const graph=new Map();
  function add(from,to,policy){
    for(const href of [from,to])if(!graph.has(href))graph.set(href,{href,kind:'record',edges:[]});
    const [a,b]=policy?expansionPair(policy):[];
    graph.get(from).edges.push({href:to,label:'同名关系',...a});
    graph.get(to).edges.push({href:from,label:'同名关系',...b});
  }
  const visible=(focus,branches)=>neighborhood(graph,focus,{depth:6,branches}).nodes.map(n=>n.href);
  return {graph,add,visible};
}

test('单向关系只由方向字段决定上下行，改名不改变通行方向',()=>{
  for(const direction of ['up','down']){
    const {graph,add,visible}=fixture();
    add('parent','child',{mode:'one-way',direction});
    const [start,end]=direction==='up'?['child','parent']:['parent','child'];
    assert.deepEqual(visible(start),[start,end]);
    for(const n of graph.values())n.edges[0].label='已改名';
    assert.deepEqual(visible(start),[start,end]);
    assert.deepEqual(visible(end),[end]);
  }
});

test('默认双向，一跳停止，已有自动子节点仍可按需展开手动关系',()=>{
  const {add,visible}=fixture();
  add('a','b');
  add('b','c',{mode:'one-hop'});
  add('c','d',{mode:'both'});
  add('b','e',{mode:'manual'});
  assert.deepEqual(visible('a'),['a','b','c']);
  assert.deepEqual(visible('a',new Map([['b',true]])),['a','b','c','e']);
  assert.deepEqual(visible('d'),['d','c','b']);
  assert.ok(visible('b').includes('a'));
});

test('补链策略可独立于地域名称使用，隐藏旁支',()=>{
  const {add,visible}=fixture();
  const policy={mode:'bridge'};
  add('root','a');add('root','c');
  add('a','b',policy);add('b','c',policy);add('b','other',policy);
  assert.deepEqual(visible('root'),['root','a','c','b']);
});
