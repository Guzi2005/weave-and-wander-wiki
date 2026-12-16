import test from 'node:test';
import assert from 'node:assert/strict';
import {illustrate,arrowFor} from '../public/library/relation-art.js';
import {neighborhood} from '../public/library/relation-neighborhood.js';
import {arrange} from '../public/library/relation-layout.js';

test('摩梭套装以真实部件为中心连线，采用关系指向节点样式',()=>{
  const id='WW-MOS-001',main='#/asset/'+id;
  const records=['','-C01','-C02','-C03','-C04','-P01'].map(s=>({id:id+s}));
  const graph=new Map(records.map(r=>['#/asset/'+r.id,{href:'#/asset/'+r.id,edges:[]}]));
  illustrate(graph,{records},[]);
  const model=neighborhood(graph,main);
  assert.equal(model.total,5);
  const {layout,links}=arrange(model,920,'auto');
  assert.equal(layout,'扇形');
  assert.equal(links.find(e=>e.from.href.endsWith('P01')).label,'手持');
  assert.equal(links.find(e=>e.from.href.endsWith('C04')&&e.to.href===main).label,'穿戴');
  assert.deepEqual(links.filter(e=>e.label==='采用').map(e=>e.to.label).sort(),['双辫','腰带']);
  for(const n of model.nodes)assert.ok(Number.isFinite(n.x+n.y+n.r));
});

test('自动布局优先扇形，复杂图改用多层圆环，忽略本站收录边',()=>{
  const root={href:'a',label:'示例',edges:[]},graph=new Map([['a',root]]);
  for(let i=0;i<24;i++){
    const href='s'+i;
    graph.set(href,{href,label:href,edges:[]});
    root.edges.push({href,label:i?'对照':'收录在本站'});
  }
  const model=neighborhood(graph,'a',{limit:24});
  assert.equal(model.total,23);
  assert.equal(arrange(model,740,'auto').layout,'圆环');
  assert.equal(arrowFor(root,graph.get('s1')).label,'参考');
  root.edges[1].label='同片';
  assert.ok(arrowFor(root,graph.get('s1')).contact);
  for(const w of [320,760,1240]){
    for(const mode of ['fan','ring','classic']){
      const bounds=arrange(model,w,mode);
      for(const n of model.nodes){
        assert.ok(Math.abs(n.x-bounds.cx)+n.r<=bounds.width/2);
        assert.ok(Math.abs(n.y-bounds.cy)+n.r<=bounds.height/2);
      }
    }
  }
});
