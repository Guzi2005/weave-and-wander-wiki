import test from 'node:test';
import assert from 'node:assert/strict';
import {makeNode,parseGraph,toGraph,MAX_NODES} from '../public/experience/beads/graph.js';
import {STUDIO_PRESETS} from '../public/experience/beads/materials.js';
import {parseLibraryItem,parseBead} from '../public/experience/beads/recipe.js';
import {parseStrand} from '../public/experience/beads/model.js';
import {renderPixels} from '../public/experience/beads/render.js';

const sample=STUDIO_PRESETS[0].bead;
const render=finish=>renderPixels({...sample,finish},.5,.32,'studio',92,28);
const template=()=>({version:2,nodes:[
  makeNode('surface','n0',460,0),
  makeNode('bands','n1',0,30,{scale:3.5}),
  makeNode('invert','n2',230,60,{}, {a:'n1'}),
]});

test('旧图层配方按纹理与混色端口迁移，保留金砂、原始参数和预览',()=>{
  for(const {bead} of STUDIO_PRESETS){
    const old=structuredClone(bead.finish),graph=toGraph(old);
    assert.deepEqual(parseGraph(graph),graph);
    assert.deepEqual(old,bead.finish);
    assert.deepEqual(render(graph),render(old));
  }
  const graph=toGraph(sample.finish);
  assert.deepEqual(graph.nodes.at(-1).links,{color:'n3'});
  assert.deepEqual(graph.nodes[3].links,{factor:'n2',a:'n1'});
  const gold=toGraph(STUDIO_PRESETS[1].bead.finish);
  assert.equal(gold.nodes.find(n=>n.id===gold.nodes.at(-1).links.metal).type,'max');
});

test('同一掩膜分支驱动粗糙度、凹凸、透光和颜色，独立断开且计算与节点顺序无关',()=>{
  const graph=template(),surface=graph.nodes[0],plain=render(graph);
  for(const port of ['roughness','bump','transmit','color']){
    surface.links[port]='n1';
    const changed=render(graph);
    assert.notDeepEqual(changed,plain,port);
    if(port==='transmit')assert.notDeepEqual(changed.filter((_,i)=>i%4===3),plain.filter((_,i)=>i%4===3));
    if(port==='bump'){
      surface.values.strength=0;assert.deepEqual(render(graph),plain);
      surface.values.strength=.35;
    }
    delete surface.links[port];assert.deepEqual(render(graph),plain);
  }
  surface.links={roughness:'n2',bump:'n1',transmit:'n1'};
  const result=render(graph);
  graph.nodes.reverse();assert.deepEqual(render(graph),result);
  graph.nodes[0].x+=180;assert.deepEqual(render(graph),result);
  surface.links.roughness='n1';assert.notDeepEqual(render(graph),result);
  const bead={...sample,finish:graph},entry={kind:'preset',name:'雕花琉璃',bead};
  assert.deepEqual(parseLibraryItem(JSON.parse(JSON.stringify(entry))),entry);
  assert.deepEqual(parseStrand({schema:'ww-bead-strand',version:1,length:19,beads:[bead]}).beads[0],bead);
});

test('颜色可转灰度，混合、映射和数值运算可串联，未连线节点不影响材质',()=>{
  const graph=template(),s=graph.nodes[0];
  graph.nodes.push(makeNode('rgb','n3',0,0,{tint:'#4455af'}),
    makeNode('range','n4',15,15,{low:.2,high:.75},{a:'n3'}),
    makeNode('multiply','n5',45,45,{},{a:'n4',b:'n1'}),
    makeNode('add','n6',50,50,{},{a:'n5'}));
  assert.deepEqual(render(graph),render(template()));
  s.links.transmit='n6';
  const first=render(parseGraph(graph));
  graph.nodes[3].values.tint='#f8c55a';
  assert.notDeepEqual(render(graph),first);
});

test('图纸和发布接口拒绝循环、悬空线、重复 ID、未知端口及超限参数',()=>{
  for(const change of [
    ns=>ns[1].links.gain='n2',ns=>ns[2].links.a='n2',ns=>ns[1].links.gain='n77',
    ns=>ns[1].links.scale='n2',ns=>ns[1].links.other='n2',ns=>ns[1].links.gain='n0',
    ns=>ns[2].id='n1',ns=>ns[0].x=Infinity,ns=>ns[0].values.transmit=2,
    ns=>ns[0].values.color='url(x)',ns=>ns[1].type='constructor',ns=>ns[2].id='x" onclick="x',
    ns=>ns.shift(),ns=>ns.push(makeNode('surface','n3',0,0)),
    ns=>{while(ns.length<=MAX_NODES)ns.push(makeNode('value','n'+ns.length,0,0));},
  ]){
    const finish=template();change(finish.nodes);
    const bead={...sample,finish};
    assert.throws(()=>parseBead(bead));
    assert.throws(()=>parseLibraryItem({kind:'preset',name:'坏配方',bead}));
  }
});
