import test from 'node:test';
import assert from 'node:assert/strict';
import {draft,parseDraft,presets,specs} from '../public/experience/flat-cut/draft.js';
import {paper} from '../public/experience/flat-cut/paper.js';
import {linenPanels} from '../public/experience/flat-cut/panels.js';
import {drape} from '../public/experience/flat-cut/preview.js';

for(const key of Object.keys(presets))test('平裁配缝与开口 · '+key,()=>{
  const p=draft(key);
  assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(p))),p);
  const {W,H,A,G,S,arms,front,back,root}=linenPanels({pattern:p});
  assert.equal(front.at(W/2,H)===front.at(W/2,H,true),!p.open);
  for(const {sign,sleeve,gusset} of arms){
    const c=sign<0?0:W;
    assert.equal(front.at(c,H)===back.at(c,H),!p.vent);
    for(let i=0;i<=A;i++){
      assert.equal(front.at(c,i),sleeve.at(A-i,0));
      assert.equal(back.at(c,i),sleeve.at(A+i,0));
    }
    for(let i=0;i<=G;i++){
      assert.equal(gusset.at(i,0),front.at(c,A+i));
      assert.equal(gusset.at(G,i),back.at(c,A+G-i));
      assert.equal(gusset.at(0,i),sleeve.at(0,i));
      assert.equal(gusset.at(i,G),sleeve.at(2*A,G-i));
    }
    assert.equal(sleeve.at(0,S),sleeve.at(2*A,S));
  }
  assert.equal(root.children.filter(m=>m.name.startsWith('Cuff')).length,p.closed?2:0);
  const svg=paper(p,'',true);
  assert.doesNotMatch(svg,/data-grip|NaN|undefined/);
  assert.equal(svg.includes('袖口 × 2'),p.closed);
});
test('平裁尺寸边界和经向变化能稳定求解',()=>{
  for(const side of [1,2]){
    const p=draft('long');
    for(const [key,range] of Object.entries(Object.assign({},...Object.values(specs))))p[key]=range[side];
    p.cross=['body','sleeve'];
    const garment=drape(parseDraft(p));
    for(let i=0;i<8;i++)garment.userData.advance(1/60,.03);
    assert.ok(garment.userData.clothSample().positions.every(Number.isFinite));
    const sleeve=garment.userData.pattern().find(x=>x.name==='LinenSleeveR');
    assert.equal(sleeve.vertices.at(-1)[0],p.width/100);
    assert.equal(sleeve.vertices.at(-1)[1],p.length/100);
  }
});
test('平裁配方拒绝异常尺寸和不合法布色',()=>{
  for(const bad of [{color:'<svg>'},{cross:['invalid']},{join:Infinity},{height:0},{key:'constructor'}])
    assert.throws(()=>parseDraft({...draft(),...bad}));
});

import {start,readGraph,piece,sew,split,removePiece,simple} from '../public/experience/flat-cut/graph.js';
import {assemble,tessellate} from '../public/experience/flat-cut/assembly.js';
import {sheet} from '../public/experience/flat-cut/sheet.js';

for(const key of Object.keys(presets))test('通用起版可回读、拆线、重缝 · '+key,()=>{
  const g=readGraph(JSON.parse(JSON.stringify(start(key))));
  assert.deepEqual(g,readGraph(draft(key)));
  assert.deepEqual(Object.keys(g),['schema','name','pieces','seams']);
  const {a,b,flip}=g.seams.pop();
  sew(g,a,b,!flip);
  assert.throws(()=>sew(g,a,b));
  const model=assemble(g);
  for(let i=0;i<30;i++)model.userData.advance();
  assert.equal(model.children.length,g.pieces.length);
  for(const mesh of model.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
});

test('任意裁片 · 凹角、插点、同片缝合、不同长度缝边焊接及索引维护',()=>{
  const g=start('blank');
  const outline=[[0,0],[23,0],[23,16],[12,10],[0,16]];
  g.pieces.push(piece(outline,'<测试>'),piece([[50,0],[85,0],[60,35]]));
  sew(g,[0,3],[1,0]);sew(g,[0,1],[0,4],false);
  split(g,[0,0]);
  assert.deepEqual(g.seams[0].a,[0,4]);
  assert.throws(()=>split(g,[0,4]));
  const model=assemble(g);
  const edges=g.pieces.map(p=>tessellate(p.points,9).edges);
  for(const {a,b,flip} of g.seams){
    const coords=([i,k])=>edges[i][k].map(id=>Array.from(model.children[i].geometry.attributes.position.array.slice(id*3,id*3+3)));
    assert.deepEqual(coords(a),flip?coords(b).reverse():coords(b));
  }
  assert.match(sheet(g),/&#60;测试&#62;/);
  removePiece(g,1);
  assert.equal(readGraph(g).seams.length,1);
  assert.equal(simple([[0,0],[4,3],[4,0],[0,6]]),false);
  g.seams[0].a[1]=90;
  assert.throws(()=>readGraph(g));
});
