import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atayalInfo,atayalColors} from '../public/experience/flat-cut/atayal.js';
import {draft,presets,parseDraft} from '../public/experience/flat-cut/draft.js';
import {assemble,tessellate} from '../public/experience/flat-cut/assembly.js';
import {bounds,findSeam,readGraph,start} from '../public/experience/flat-cut/graph.js';
import {sheet} from '../public/experience/flat-cut/sheet.js';

const indexOf=(g,name)=>g.pieces.findIndex(p=>p.name===name);
const edgeKey=([i,k])=>i+':'+k;
const edgeLength=(g,[i,k])=>{
  const pts=g.pieces[i].points,a=pts[k],b=pts[(k+1)%pts.length];
  return Math.hypot(a[0]-b[0],a[1]-b[1]);
};
const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

test('nmp 平裁 · atayal 预设资料与深链入口',()=>{
  assert.equal(atayalInfo.key,'atayal');
  assert.equal(atayalInfo.name,'北势群女子长衣');
  assert.equal(atayalInfo.collection,'20051700036');
  assert.equal(atayalInfo.maker,'2005年野桐工坊重制婚礼服');
  assert.match(atayalInfo.note,/按馆藏图.*估算/);
  assert.match(atayalInfo.note,/非实测/);
  assert.deepEqual(atayalInfo.ratios,{length:100,chest:60,hem:72,sleeveLength:46,sleeveWidth:54});
  const g=start('atayal');
  assert.equal(g.schema,'ww-flat-cut-2');
  assert.equal(g.name,'北势群女子长衣');
  assert.equal(g.source.collection,'20051700036');
  assert.equal(g.source.maker,'2005年野桐工坊重制婚礼服');
  assert.equal(g.pieces.length,16);
  assert.equal(g.seams.length,34);
  const editor=readFileSync(new URL('../public/experience/flat-cut/editor.js',import.meta.url),'utf8');
  assert.match(editor,/preset==='atayal'/);
  assert.match(editor,/value="atayal"/);
  assert.match(editor,/start\('atayal'\)/);
  assert.match(editor,/g\.source/);
});

test('nmp 平裁 · atayal 比例、前后两幅与领口袖口另制',()=>{
  const g=start('atayal');
  assert.deepEqual(readGraph(JSON.parse(JSON.stringify(g))),readGraph(g));
  const front=[];const back=[];
  for(const [name,list,place] of [['左前幅',front,'front'],['右前幅',front,'front'],['左后幅',back,'back'],['右后幅',back,'back']]){
    const i=indexOf(g,name);
    assert.ok(i>=0,name);
    const p=g.pieces[i],b=bounds(p.points);
    assert.equal(p.place,place);
    assert.equal(p.pattern,'diamond');
    assert.equal(p.color,atayalColors.cloth);
    assert.equal(b.h,100);
    assert.equal(b.w,36);
    const minY=Math.min(...p.points.map(v=>v[1]));
    const upper=p.points.filter(([,y])=>y<=minY+4);
    const span=Math.max(...upper.map(v=>v[0]))-Math.min(...upper.map(v=>v[0]));
    assert.equal(span,30);
    list.push(p);
  }
  assert.equal(front.length,2);
  assert.equal(back.length,2);
  // Upper span 30 + 30 = 60, flared hem span 36 + 36 = 72.
  assert.equal(front[0].points.length,7);
  const shape=front.find(p=>p.place==='front'&&p.points[0][0]<p.points[1][0]);
  assert.ok(shape);
  assert.ok(Math.abs(turn(shape.points[1],shape.points[2],shape.points[3]))>.01,'肩线应略带弧度');
  assert.equal(Math.abs(shape.points[3][1]-shape.points[0][1]),3);

  for(const [name,side] of [['左袖','L'],['右袖','R']]){
    const p=g.pieces[indexOf(g,name)];
    assert.equal(p.place,side);
    assert.equal(p.pattern,'diamond');
    const b=bounds(p.points);
    assert.deepEqual([b.w,b.h],[54,46]);
  }
  const bindings=g.pieces.filter(p=>p.name.includes('包边'));
  assert.equal(bindings.length,4);
  for(const p of bindings){
    assert.equal(p.color,atayalColors.binding);
    assert.equal(p.pattern,undefined);
    assert.deepEqual([bounds(p.points).w,bounds(p.points).h],[10,2.5]);
  }
  for(const [name,side] of [['左袖挑花带','L'],['右袖挑花带','R']]){
    const p=g.pieces[indexOf(g,name)];
    assert.equal(p.place,side);
    assert.equal(p.pattern,'cross');
    assert.equal(p.points.length,4);
    assert.equal(bounds(p.points).w,54);
    assert.ok(bounds(p.points).h>0&&bounds(p.points).h<10);
  }
});

test('nmp 平裁 · atayal 前对襟、后中缝及全部缝边等长配对',()=>{
  const g=start('atayal');
  const fl=indexOf(g,'左前幅'),fr=indexOf(g,'右前幅');
  const bl=indexOf(g,'左后幅'),br=indexOf(g,'右后幅');
  assert.ok(findSeam(g,[fl,6])>=0);
  assert.ok(findSeam(g,[fr,6])>=0);
  const backSeam=findSeam(g,[bl,6]);
  assert.ok(backSeam>=0,'后中缝应缝合');
  const back=g.seams[backSeam];
  assert.deepEqual(new Set([edgeKey(back.a),edgeKey(back.b)]),new Set([bl+':6',br+':6']));

  const used=new Set();
  for(const {a,b} of g.seams){
    for(const e of [a,b]){
      assert.ok(g.pieces[e[0]]?.points[e[1]],'缝边顶点存在');
      assert.ok(!used.has(edgeKey(e)),'每条边只能配对一次 '+edgeKey(e));
      used.add(edgeKey(e));
    }
    assert.ok(Math.abs(edgeLength(g,a)-edgeLength(g,b))<1e-9,'配缝等长 '+edgeKey(a)+' ↔ '+edgeKey(b));
  }
  // 左右肩线、侧缝与后中缝。
  const pair=(name,ae,other,be)=>{
    const seam=g.seams[findSeam(g,[indexOf(g,name),ae])];
    assert.ok(seam,name+' 边 '+ae);
    assert.equal(new Set([edgeKey(seam.a),edgeKey(seam.b)]).has(indexOf(g,other)+':'+be),true);
  };
  pair('左前幅',1,'左后幅',1);pair('左前幅',2,'左后幅',2);
  pair('右前幅',1,'右后幅',1);pair('右前幅',2,'右后幅',2);
  pair('左前幅',4,'左后幅',4);pair('右前幅',4,'右后幅',4);
  // 袖山两半分别接前后袖窿，长边自缝成筒，袖口接挑花带。
  for(const [front,back,sleeve,band] of [['左前幅','左后幅','左袖','左袖挑花带'],['右前幅','右后幅','右袖','右袖挑花带']]){
    pair(front,3,sleeve,0);pair(back,3,sleeve,1);
    pair(sleeve,2,sleeve,4);
    pair(sleeve,3,band,0);
    pair(band,1,band,3);
  }
  for(const [panel,collar] of [['左前幅','左前领黑包边'],['右前幅','右前领黑包边'],['左后幅','左后领黑包边'],['右后幅','右后领黑包边']]){
    pair(panel,0,collar,0);
  }
  // 未缝合的只有前对襟、下摆与包边/挑花带外缘。
  const free=new Set();
  for(const [i,p] of g.pieces.entries())for(let k=0;k<p.points.length;k++){
    const key=i+':'+k;
    if(!used.has(key))free.add(p.name+' '+k);
  }
  for(const name of ['左前幅','右前幅']){
    pair(name,6,name+'里布',6);
    pair(name,5,name+'里布',5);
  }
  assert.throws(()=>readGraph({...g,source:{collection:20051700036}}));
  assert.throws(()=>readGraph({...g,pieces:g.pieces.map((p,i)=>i?p:{...p,pattern:'unknown'})}));
});

test('nmp 平裁 · atayal 裁片可剖分、试穿求解与纸样纹样',()=>{
  const g=start('atayal');
  for(const [i,p] of g.pieces.entries()){
    const {edges,tri,samples}=tessellate(p.points,9);
    const uses=new Map();
    const mark=(a,b)=>{const k=[a,b].sort((x,y)=>x-y).join(',');uses.set(k,(uses.get(k)||0)+1)};
    assert.equal(new Set(tri).size,samples.length,p.name);
    for(let j=0;j<tri.length;j+=3){
      const [a,b,c]=tri.slice(j,j+3);
      const [[x,y],[u,v],[m,n]]=[samples[a],samples[b],samples[c]];
      assert.ok((u-x)*(n-y)-(v-y)*(m-x)>1e-8,p.name+' '+i);
      mark(a,b);mark(b,c);mark(c,a);
    }
    for(const e of edges)for(let j=1;j<e.length;j++)mark(e[j-1],e[j]);
    assert.ok([...uses.values()].every(n=>n===2),p.name);
  }
  const model=assemble(readGraph(JSON.parse(JSON.stringify(g))));
  for(let i=0;i<10;i++)model.userData.advance(1/60,0);
  assert.equal(model.children.length,g.pieces.length);
  for(const mesh of model.children){
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
  }
  const svg=sheet(g);
  assert.doesNotMatch(svg,/NaN|undefined/);
  assert.match(svg,/id="fc-pat-diamond"/);
  assert.match(svg,/id="fc-pat-cross"/);
  assert.match(svg,/url\(#fc-pat-diamond\)/);
  assert.match(svg,/左前幅/);
});

test('nmp 平裁 · 既有配方仍保持旧结构与校验兼容',()=>{
  for(const key of Object.keys(presets)){
    const p=draft(key);
    assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(p))),p);
    const g=readGraph(JSON.parse(JSON.stringify(start(key))));
    assert.deepEqual(Object.keys(g),['schema','name','pieces','seams']);
    assert.deepEqual(g,readGraph(p));
  }
});

test('赛德克通幅保留肩折、背缝和两袖',()=>{
 const g=readGraph(start('seediq'));
 assert.equal(g.pieces.length,4);
 assert.equal(g.seams.length,7);
 for(const {a,b} of g.seams)assert.ok(Math.abs(edgeLength(g,a)-edgeLength(g,b))<1e-7);
 const root=assemble(g);
 for(let j=0;j<12;j++)root.userData.advance(1/60,0);
 for(const mesh of root.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
});
