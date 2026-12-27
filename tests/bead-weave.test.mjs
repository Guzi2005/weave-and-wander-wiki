import {readingPasses,colorRuns,passTitle} from '../public/experience/beads/weave-read.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {applyPalette,museumIndex,edgeLoops,makeWeave,patterns,parseWeave,resizeWeave,paintSites,trimFringe} from '../public/experience/beads/weave-model.js';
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

test('西良卡 · 对称菱框与内芯分色，回环两端都穿入底边',()=>{
  const d=makeWeave(museumIndex);
  assert.equal(d.closure,'cord');
  assert.equal(d.grid,'net4');
  assert.equal(d.form,'seed');
  assert.throws(()=>parseWeave({...d,aspect:49}));
  assert.match(weaveSvg({...d,aspect:80},false),/rx="0.392"/);
  assert.deepEqual(Array.from({length:6},(_,i)=>d.cells[12*d.cols+77+14*i]),[...'5a647a']);
  assert.deepEqual(Array.from({length:6},(_,i)=>d.cells[12*d.cols+79+14*i]),[...'341356']);
  const g=beadLayout(d),runs=edgeLoops(d);
  assert.equal(runs.length,d.loopColors.length);
  const edges=new Set(g.links.map(({a,b})=>[a.i,b.i].sort().join('/')));
  const connected=(a,b)=>edges.has([a.i,b.i].sort().join('/'));
  const at=(x,y)=>g.sites[y*d.cols+x];
  // Traverse every full diagonal, including the transitions between motifs.
  for(let y=0;y<21;y+=3)for(let x=0;x<154;x++){
    const step=(x+y)%2?1:-1;
    const col=step===1?x:x+1;
    const path=[at(col,y),at(x,y+1),at(x,y+2),at(col+step,y+3)];
    for(let k=1;k<=3;k++){
      assert.ok(connected(path[k-1],path[k]));
      assert.ok(Math.abs(path[k].displayCol-col-k*step/3)<1e-8);
    }
  }
  for(let x=7;x<155;x+=14){
    const center=at(x,12);
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const col=dx===1?x:x-1;
      assert.equal(at(col,12+dy).slot,center.slot);
      assert.equal(at(col,12+2*dy).slot,center.slot);
      assert.notEqual(at(x+dx,12+3*dy).slot,center.slot);
    }
  }
  assert.equal(g.beads.filter(p=>p.bridge).length,76);
  assert.equal(g.beads.filter(p=>p.triangle!==undefined).length,77*5);
  for(let x=1;x<154;x+=2){
    assert.deepEqual([at(x,0),at(x-1,1),at(x,1),at(x-1,2),at(x,2)].map(p=>p.slot),[1,1,1,1,1]);
    if(x<153){
      const bridge=at(x+1,0);
      assert.equal(bridge.slot,0);
      assert.ok(connected(at(x,0),bridge)&&connected(bridge,at(x+2,0)));
    }
  }
  for(const flat of [true,false]){
    const layout=beadLayout(d,flat);
    let radius;
    for(const [i,run] of runs.entries()){
      assert.equal(run.start,i*2);
      assert.equal(run.end,run.start+4);
      const [a,b]=[run.start,run.end].map(x=>layout.sites[run.row*d.cols+x]);
      radius??=Math.hypot(a.x-b.x,a.y-b.y)/2;
      for(const p of layout.beads.filter(p=>p.loop===i)){
        assert.ok(Math.abs(Math.hypot(p.x-(a.x+b.x)/2,p.y-(a.y+b.y)/2)-radius)<1e-8);
      }
    }
  }
  assert.equal(g.beads.length,[...d.cells].filter(c=>c!=='.').length+runs.length*d.loopCount);
  assert.ok(new Set(g.beads.map(p=>p.scale)).size>3);
  for(const [i,run] of runs.entries()){
    const links=g.links.filter(({a,b})=>a.loop===i||b.loop===i);
    assert.equal(links.length,d.loopCount+1);
    assert.equal(links[0].a.col,run.start);
    assert.equal(links.at(-1).b.col,run.end);
    assert.equal(links.at(-1).b.row,d.fringe-1);
  }
  assert.ok(!beadLayout({...d,drops:'off'}).beads.some(p=>p.loop!==undefined));
  const palette=['#00ff00','#ff0044'];
  const recolored=applyPalette(d,palette);
  assert.deepEqual(recolored.palette,palette);
  assert.match(recolored.loopColors,/^[01]+$/);
  assert.throws(()=>parseWeave({...d,loopCount:2000}));
  assert.throws(()=>parseWeave({...d,diameters:[-1]}));
});

test('西良卡 · 试戴宽窄版及拆卸珠环',async()=>{
  const T=await import('../public/vendor/three/build/three.module.js');
  const {createAvatarJewelry}=await import('../public/library/avatar-jewelry.js');
  const model=new T.Group();
  for(const name of ['Head','Spine']){const bone=new T.Group();bone.name=name;model.add(bone)}
  const jewelry=createAvatarJewelry(model,()=>{});
  for(const necklaceWidth of ['narrow','wide']){
    let count=0;
    for(const necklaceFringe of ['on','off']){
      jewelry.update({jewelry:'necklace',necklacePreset:'sylianka',necklaceWidth,necklaceFringe});
      jewelry.advance(.016,0,.05);
      const [cord,beads]=model.getObjectByName('AvatarNecklace').children;
      assert.equal(cord.geometry.type,necklaceWidth==='narrow'?'CylinderGeometry':'TorusGeometry');
      if(necklaceWidth==='narrow'){
        const d=makeWeave(museumIndex);
        if(necklaceFringe==='off')d.drops='off';
        assert.equal(beads.count,beadLayout(d).beads.length);
      }
      assert.ok(beads.instanceMatrix.array.every(Number.isFinite));
      if(count)assert.ok(count>beads.count);
      count=beads.count;
    }
  }
  jewelry.dispose();
  assert.equal(model.getObjectByName('AvatarNecklace'),undefined);
});

test('平铺与展开读图顺序一致，行列核算包含网边补珠、管珠与回环',()=>{
  for(const [i] of patterns.entries()){
    const d=makeWeave(i),flat=beadLayout(d,true),laid=beadLayout(d,false);
    for(const axis of ['row','col']){
      const a=readingPasses(d,flat,axis),b=readingPasses(d,laid,axis);
      const sequence=ps=>ps.map(p=>[p.slot,p.row,p.col,p.loop,p.tube]);
      assert.deepEqual(a.map(sequence),b.map(sequence));
      assert.deepEqual(readingPasses(d,flat,axis,true).map(sequence),a.map(ps=>sequence(ps).reverse()));
      const counts=d.palette.map(()=>0);
      for(const ps of a)for(const r of colorRuns(ps)){
        counts[r.slot]+=r.count;
        assert.ok(ps.slice(r.start,r.start+r.count).every(p=>p.slot===r.slot&&!!p.tube===r.tube));
      }
      assert.deepEqual(counts,flat.counts);
    }
  }
});
test('读图显示实际行号，跳过空行，同色管珠与交点珠分别计数',()=>{
  const d=resizeWeave(makeWeave(),5,3);
  d.grid='loom';d.cells='.....00110.....';
  const groups=readingPasses(d,beadLayout(d,true),'row');
  assert.equal(groups.length,1);
  assert.equal(passTitle(groups[0][0],'row'),'第 2 行');
  assert.deepEqual(colorRuns(groups[0]).map(r=>r.count),[2,2,1]);
  assert.equal(colorRuns([{slot:0},{slot:0,tube:true}]).length,2);
  assert.deepEqual(colorRuns([]),[]);
});
