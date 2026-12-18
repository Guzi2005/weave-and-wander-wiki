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
