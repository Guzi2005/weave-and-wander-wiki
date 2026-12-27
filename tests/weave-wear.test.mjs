import {weaveArt} from '../public/experience/beads/weave-art.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateProfile} from '../cloud/accounts.mjs';
import {parseWeave,makeWeave,patterns,museumIndex,weaveSlot} from '../public/experience/beads/weave-model.js';
import {beadLayout} from '../public/experience/beads/weave-layout.js';
import {wearable} from '../public/experience/beads/weave-wear.js';
import {readLook} from '../public/library/workshop-look.js';
import {wordGloss,weaveTitleHTML} from '../public/library/word-gloss.js';
import {readingPasses} from '../public/experience/beads/weave-read.js';
import {earPose} from '../public/experience/beads/try-on/weave-ar.js';

test('双语标注保留原文、英文和转义',()=>{
  assert.equal(weaveTitleHTML().match(/<ruby /g).length,2);
  assert.ok(!wordGloss('<b>','<script>').includes('<script>'));
});
test('横行纵列、奇偶起点可独立切换，读图不漏珠',()=>{
  for(const offsetAxis of ['row','column'])for(const parity of [0,1]){
    const d=parseWeave({...makeWeave(2),offsetAxis,parity});
    const g=beadLayout(d,true);
    const a=g.sites[0],b=g.sites[d.cols+1];
    assert.ok(Math.abs((offsetAxis==='row'?(b.x-a.x)/g.dx:(b.y-a.y)/g.dy)-(.5+parity))<1e-6);
  }
  const d=makeWeave(museumIndex),g=beadLayout(d,true);
  for(const axis of ['row','col']){
    const all=readingPasses(d,g,axis).flat();
    assert.equal(all.length,g.beads.length);
    assert.equal(new Set(all).size,g.beads.length);
  }
});
test('珠织试戴挂点、比例持久化与运动复位',()=>{
  for(const kind of ['ear','band','collar','choker','gerdan']){
    const payload=parseWeave({...makeWeave(patterns.findIndex(p=>p.kind===kind)),wearScale:125});
    const slot=weaveSlot(payload),item={id:'a',name:'试戴',payload};
    const workshopLook={[slot]:item};
    assert.equal(validateProfile({workshopLook}),'');
    assert.ok(validateProfile({workshopLook:{[slot==='necklace'?'bracelet':'necklace']:item}}));
    assert.equal(readLook(workshopLook)[slot].payload.wearScale,125);
    const root=wearable(payload),mesh=root.children[0],matrix=mesh.instanceMatrix.array;
    assert.ok(matrix.every(Number.isFinite));
    const before=matrix.slice();
    root.userData.advance(.03,.2);
    if(kind==='ear')assert.notEqual(root.rotation.z,0);
    else assert.notDeepEqual(matrix,before);
    root.userData.advance(.03,0,true);
    assert.deepEqual(matrix,before);
    assert.throws(()=>parseWeave({...payload,wearScale:181}));
  }
});
test('耳饰 AR 丢失双耳便隐藏，保留单耳可见性',()=>{
  const p=[];
  assert.equal(earPose(p,640,480,640,480),null);
  p[7]={x:.25,y:.5,visibility:1};p[8]={x:.75,y:.5,visibility:.2};
  const pose=earPose(p,640,480,640,480);
  assert.equal(pose.anchors[0].x,160);
  assert.equal(pose.anchors[1].visible,false);
  p[7].visibility=0;
  assert.equal(earPose(p,640,480,640,480),null);
});

test('绞绳只影响成品和试戴，图纸保留线迹，珠数不变',()=>{
  const designs=[10,25].map(cordLength=>parseWeave({...makeWeave(museumIndex),cordLength}));
  const [a,b]=designs.map(d=>beadLayout(d));
  assert.deepEqual(a.counts,b.counts);
  assert.notEqual(a.hardware[0].s,b.hardware[0].s);
  assert.throws(()=>parseWeave({...designs[0],cordLength:41}));
  const [short,long]=designs.map(d=>wearable(d));
  for(const root of [short,long])assert.ok(!root.children.some(o=>o.isLineSegments));
  assert.ok(short.children.at(-1).geometry.parameters.path.getLength()<long.children.at(-1).geometry.parameters.path.getLength());
  assert.doesNotMatch(weaveArt(designs[0],a,{underlay:true}),/#65503c/);
  assert.match(weaveArt(designs[0],beadLayout(designs[0],true)),/#65503c/);
  assert.match(weaveArt(designs[0],a,{guide:true}),/#c03932/);
});

test('逐行错位保留原图的珠位、配色和相邻行',()=>{
  const d=makeWeave(2),normal=beadLayout(d,true);
  const moved=beadLayout(parseWeave({...d,rowShifts:[1]}),true);
  assert.deepEqual(moved.counts,normal.counts);
  assert.ok(Math.abs(moved.sites[0].x-normal.sites[0].x-normal.dx*.5)<1e-6);
  assert.equal(moved.sites[d.cols].x,normal.sites[d.cols].x);
  assert.throws(()=>parseWeave({...d,rowShifts:[2]}));
});

test('管珠网以中空长管连接交点，转动后仍沿两珠之间的直线',()=>{
  const d=parseWeave({...makeWeave(0),grid:'net'}),g=beadLayout(d,true);
  const links=g.links.filter(l=>l.tube);
  assert.ok(links.length);
  const root=wearable(d),nodes=root.children[0],tubes=root.getObjectByName('BugleLinks');
  assert.equal(nodes.count,g.beads.length+g.insets.length);
  assert.equal(tubes.count,links.length);
  assert.equal(tubes.geometry.type,'LatheGeometry');
  const pos=tubes.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)assert.ok(Math.hypot(pos.getY(i),pos.getZ(i))>.19);
  for(const dt of [0,.03]){
    if(dt)root.userData.advance(dt,.18);
    const v=tubes.instanceMatrix.array,m=nodes.instanceMatrix.array;
    const indices=new Map(g.beads.map((p,i)=>[p,i]));
    for(const [k,{a,b}] of links.entries()){
      const i=indices.get(a)*16,j=indices.get(b)*16,n=k*16;
      const dir=[0,1,2].map(t=>m[j+12+t]-m[i+12+t]);
      const length=Math.hypot(...v.slice(n,n+3));
      assert.ok(length>3.5*Math.hypot(...v.slice(n+4,n+7)));
      for(let t=0;t<3;t++)assert.ok(Math.abs(dir[t]/Math.hypot(...dir)-v[n+t]/length)<1e-4);
    }
  }
  const all=parseWeave({...d,form:'tube'});
  assert.equal(wearable(all).children[0].geometry.type,'LatheGeometry');
  assert.doesNotMatch(weaveArt(all,g),/<circle|<ellipse|NaN|Infinity/);
});
