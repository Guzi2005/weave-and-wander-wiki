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

import {start,readGraph,referenceSleeves,bounds,clothRigidity,frontSlit,piece,sew,split,removePiece,simple} from '../public/experience/flat-cut/graph.js';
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

test('平裁 · 镜像与直边分段不产生退化面、悬空点或内部裂边',()=>{
  for(const key of Object.keys(presets))for(const p of start(key).pieces){
    const {edges,tri,samples}=tessellate(p.points,9);
    const uses=new Map();
    const mark=(a,b)=>{const k=[a,b].sort().join(',');uses.set(k,(uses.get(k)||0)+1)};
    assert.equal(new Set(tri).size,samples.length);
    for(let i=0;i<tri.length;i+=3){
      const [a,b,c]=tri.slice(i,i+3);
      const [[x,y],[u,v],[m,n]]=[samples[a],samples[b],samples[c]];
      assert.ok((u-x)*(n-y)-(v-y)*(m-x)>1e-8,key+p.name);
      mark(a,b);mark(b,c);mark(c,a);
    }
    for(const e of edges)for(let j=1;j<e.length;j++)mark(e[j-1],e[j]);
    assert.ok([...uses.values()].every(n=>n===2),key+p.name);
  }
});

test('平裁 · 静止后转动重新带动布料，往复运动保持缝线共点',()=>{
  const g=readGraph({...start('long'),rigidity:0});
  assert.equal(clothRigidity(g),0);
  assert.equal(g.rigidity,0);
  assert.throws(()=>readGraph({...g,rigidity:2}));
  const model=assemble(g);
  const pos=i=>model.children[i].geometry.attributes.position.array;
  const edges=g.pieces.map(p=>tessellate(p.points,9).edges);
  const coords=([i,k])=>edges[i][k].map(j=>Array.from(pos(i).slice(j*3,j*3+3)));
  for(let i=0;i<140;i++)model.userData.advance(1/60,0);
  const before=pos(0).slice();
  assert.ok(model.userData.advance(1/60,.14));
  assert.notDeepEqual(pos(0),before);
  for(let i=0;i<40;i++)model.userData.advance(1/30,Math.sin(i/4)*.12);
  for(const {a,b,flip} of g.seams)assert.deepEqual(coords(a),flip?coords(b).reverse():coords(b));
  for(const {geometry} of model.children){
    assert.ok(geometry.attributes.position.array.every(v=>Math.abs(v)<4));
    assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
  }
});

test('平裁 · 亚麻默认值、领扣与开襟纸样',()=>{
  const g=start('long');
  assert.equal(clothRigidity(g),.18);
  assert.equal(clothRigidity(start('coat')),.5);
  assert.equal(frontSlit(g),true);
  assert.equal(frontSlit(start('coat')),false);
  assert.equal(frontSlit(start('toga')),false);
  assert.equal(readGraph({...g,fastened:true}).fastened,true);
  assert.throws(()=>readGraph({...g,fastened:'false'}));
});
test('平裁 · 参考直袖等宽，腋下配对三角片，穿法只随配方保存',()=>{
  const g=referenceSleeves();
  for(const p of g.pieces.filter(p=>p.name.endsWith('袖'))){
    const {w,h}=bounds(p.points);
    assert.deepEqual([w,h],[60,50]);
    assert.equal(p.points[2][0]-p.points[0][0],p.points[4][0]-p.points[5][0]);
  }
  const inserts=g.pieces.filter(p=>p.name.endsWith('腋片'));
  assert.equal(inserts.length,4);
  for(const p of inserts){
    const {w,h}=bounds(p.points);
    assert.deepEqual([w,h,p.points.length],[15,15,3]);
  }
  const wear={L:80,R:0,spread:32,drop:62};
  assert.deepEqual(readGraph(JSON.parse(JSON.stringify({...g,wear}))),{...g,wear});
  for(const wear of [{R:-1},{L:101},{spread:NaN},{drop:'80'},null,{size:1}])
    assert.throws(()=>readGraph({...g,wear}));
});
