import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWeave,patterns,parseWeave,resizeWeave,paintSites,trimFringe} from '../public/experience/beads/weave-model.js';
import {beadLayout} from '../public/experience/beads/weave-layout.js';
import {weaveSvg} from '../public/experience/beads/weave-art.js';
import {packRecipe,unpackRecipe} from '../public/experience/recipe-node.js';

test('珠织起步款可带着色卡往返，成品与图纸计数一致',()=>{
  assert.ok(patterns.length>=15);
  patterns.forEach(({name},i)=>{
    const d=makeWeave(i);
    const row=unpackRecipe(JSON.parse(JSON.stringify(packRecipe({name,payload:d}))));
    assert.deepEqual(row.payload,d);
    const g=beadLayout(d);
    assert.deepEqual(g.counts,beadLayout(d,true).counts);
    assert.equal(g.beads.length+g.insets.length+g.links.filter(t=>t.tube).length,g.counts.reduce((a,b)=>a+b));
    assert.ok(g.beads.length>0&&g.hardware.length);
    assert.equal(new Set(g.links.map(({a,b})=>[a.i,b.i].sort().join('-'))).size,g.links.length);
    for(const flat of [true,false])assert.doesNotMatch(weaveSvg(d,flat),/NaN|undefined|Infinity/);
  });
});
test('镜像、间隔、同色连通与整片替换',()=>{
  const d=resizeWeave(makeWeave(),7,2);
  d.cells='00100000010000';
  assert.equal(paintSites(d,0,'fill',{ink:'2'}),'22100002210000');
  assert.equal(paintSites(d,0,'replace',{ink:'2'}),'22122222212222');
  assert.equal(paintSites(d,0,'erase',{mirrorX:true,mirrorY:true}),'.01000..01000.');
  assert.equal(paintSites(d,0,'brush',{ink:'3',repeat:3}),'30130030010000');
  const net=resizeWeave(makeWeave(11),8,4);
  const a=paintSites(net,0,'erase',{mirrorX:true});
  assert.equal(a[6],'.');
});
test('剪流苏保留主体和已有颜色，延长时补珠',()=>{
  const d=makeWeave(6),old=d.cells;
  d.cells=trimFringe(d,1,13,'4',true);
  assert.equal(d.cells.slice(0,d.fringe*d.cols),old.slice(0,d.fringe*d.cols));
  assert.equal(d.cells[14*d.cols+9],'.');
  assert.equal(trimFringe(d,1,17,'4')[15*d.cols+1],'4');
});
test('拒绝越界、非法色号、异常珠位和 SVG 注入',()=>{
  const d=makeWeave();
  for(const patch of [{cols:161},{fringe:0},{link:16},{cells:'0'},{palette:['#000000','<svg>']},{form:'constructor'},{metal:'url(#x)'}])
    assert.throws(()=>parseWeave({...d,...patch}));
});

test('西良卡三款珠领的网边跟随端点，展开后网珠归属保持一致',()=>{
  const collars=patterns.map((_,i)=>makeWeave(i)).filter(d=>d.grid==='lace');
  assert.equal(collars.length,3);
  for(const d of collars){
    assert.equal(d.kind,'collar');
    const g=beadLayout(d),flat=beadLayout(d,true);
    assert.ok(g.insets.length>0 && flat.hardware.length===0);
    assert.deepEqual(g.insets.map(p=>p.parent.i),flat.insets.map(p=>p.parent.i));
    const i=g.insets[0].parent.i;
    d.cells=paintSites(d,i,'erase',{});
    assert.ok(beadLayout(d).insets.every(p=>p.parent.i!==i));
  }
});

test('珠织相机旋转保留正交坐标，缩放和选珠可逆',async()=>{
  const {camera}=await import('../public/experience/beads/weave-scene.js');
  for(const pitch of [-1.32,0,.25,1.32])for(const yaw of [-1.32,0,.6,1.32]){
    const {a,b,d,zx,zy}=camera(pitch,yaw);
    assert.ok(Math.abs(Math.hypot(a,b,zx)-1)<1e-10);
    assert.ok(Math.abs(Math.hypot(d,zy)-1)<1e-10);
    assert.ok(Math.abs(b*d+zx*zy)<1e-10);
    assert.ok(a*d>0);
  }
});
test('珠织材质可往返，并使用珠串的实体渲染器',async()=>{
  const {beadAppearance}=await import('../public/experience/beads/weave-scene.js');
  const {renderPixels}=await import('../public/experience/beads/render.js');
  const {finishes,forms}=await import('../public/experience/beads/weave-model.js');
  const d=makeWeave(0);
  for(const finish of Object.keys(finishes))for(const form of Object.keys(forms)){
    const data=parseWeave({...d,form,finish});
    const bead=beadAppearance(data,data.palette[0]);
    const rgba=renderPixels(bead,0,.3,'studio',32,30);
    assert.ok(rgba.some((v,i)=>i%4===3&&v>100));
    assert.equal(rgba[3],0);
  }
});

test('珠织矢量图使用原色，材质光照只在立体渲染中生效',()=>{
  for(const i of [0,6,11,15]){
    const d=makeWeave(i);
    const svg=weaveSvg(d);
    assert.equal(svg,weaveSvg({...d,finish:'metal'}));
    assert.doesNotMatch(svg,/Gradient|stop-color|stroke="white"|<filter/);
    assert.ok(svg.includes('stroke="'+d.metal+'"'));
    assert.ok(svg.includes('fill="'+d.palette[d.link]+'"'));
  }
});
