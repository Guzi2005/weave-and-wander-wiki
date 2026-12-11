import test from 'node:test';
import assert from 'node:assert/strict';
import {parseBead,parseLibraryItem} from '../public/experience/beads/recipe.js';
import {boardSpec,movedSamples,presetSamples,sampleLayout,sampleTarget,wellPoint} from '../public/experience/beads/board.js';
import {boardSamples,makePreset,layerViewBox,parseStrand,sampleFrames,sampleProjection,strandDrawing,strandFrames,strandLayout} from '../public/experience/beads/model.js';
import {catalogue} from '../public/experience/beads/library.js';
import {SPRING_PRESETS} from '../public/experience/beads/spring.js';
import {renderPixels} from '../public/experience/beads/render.js';
import {pressedMould} from '../public/experience/beads/pressed-mould.js';
import {dieFor} from '../public/experience/beads/dies.js';
import {boardPoint,rimClip,hiddenCord} from '../public/experience/beads/recess.js';
import {preparePlacement} from '../public/experience/beads/placement.js';

test('槽沿只遮住近侧低处，正反侧视都可见珠顶，空槽的穿绳也受遮挡',()=>{
  const surface={w:101,h:101,k:1,height:new Float32Array(101*101).fill(-11)};
  for(const pitch of [1.36,-1.36]){
    const sign=Math.sign(pitch);
    surface.height.fill(-11);
    const clip=()=>rimClip(surface,pitch,0,0,-11,9,12);
    assert.equal(clip(),'');
    const p={height:2,u:0,v:0};
    assert.equal(hiddenCord(surface,p,pitch),false);
    for(let i=17;i<28;i++)surface.height.fill(-1,(50+i*sign)*101,(51+i*sign)*101);
    assert.match(clip(),/^M.*Z$/);
    assert.equal(hiddenCord(surface,p,pitch),true);
    assert.equal(rimClip(surface,-pitch,0,0,-11,9,12),'');
    assert.equal(rimClip(surface,0,0,0,-11,9,12),'');
  }
});

test('托盘、拖拽和串珠共用毫米尺寸和投影，侧视时不整体消失',()=>{
  const s=makePreset('cat-eye'),spec=boardSpec([s],s.mode,s.board,strandLayout);
  const stock=sampleLayout(spec,presetSamples(spec,s.beads,[],256,()=>.4)),track=spec.tracks[0];
  for(const pitch of [-1.38,.69,1.38]){
    const view={pitch,yaw:.08,track};
    const plan=preparePlacement(s,s.beads[0],0,view);
    const positions=strandLayout(s,view).positions;
    assert.ok(boardSamples(stock,pitch,'flat',true).includes('data-board-sample'));
    for(const [i,p] of positions.entries()){
      const center=boardPoint(p.u,p.v,p.height-11,pitch);
      assert.equal(p.x,center.x);
      assert.equal(p.y,center.y);
      assert.ok(Math.abs(p.scale/center.m-stock[0].scale)<1e-6);
      assert.equal(plan.locate(p,3)?.slot,i);
    }
  }
});

const draw=(bead,pitch=0)=>renderPixels(bead,0,pitch,'studio',101,24);

test('拖动后的分帧精绘与一次绘制一致，投影落在槽底且不会盖住相邻珠子',()=>{
  const strand=makePreset('cat-eye'),pitch=.68;
  const spec=boardSpec([strand],strand.mode,strand.board,strandLayout);
  const samples=sampleLayout(spec,presetSamples(spec,strand.beads,[],256,()=>.4));
  const finish=(frames,count)=>{
    for(let i=0;i<count;i++)assert.equal(frames.next().done,false);
    const last=frames.next();
    assert.equal(last.done,true);
    return last.value;
  };
  for(const environment of ['studio','strong','flat']){
    const view={pitch,environment,interactive:true};
    const ring=finish(strandFrames(strand,view),strand.beads.length);
    assert.equal(ring,strandDrawing(strand,view));
    const markup=finish(sampleFrames(samples,pitch,environment,true),samples.length);
    assert.equal(markup,boardSamples(samples,pitch,environment,true));
    assert.equal(markup.includes('id="well-contact"'),environment!=='flat');
    assert.equal(ring.includes('id="strand-cast"'),environment!=='flat');
    assert.ok(markup.lastIndexOf('fill="url(#well-cast)"')<markup.indexOf('data-board-sample="0"'));
    assert.doesNotMatch(ring+markup,/NaN|Infinity|feGaussianBlur/);
  }
  const sample=samples[0],pose=sampleProjection(sample,pitch);
  const y=transform=>Number(transform.split(' ')[1].split(')')[0]);
  assert.ok(y(pose.shadow)>y(pose.transform));
  const upright=sampleProjection(sample,0);
  assert.equal(y(upright.shadow),y(upright.transform));
});

test('倾斜时可把自由珠放进两个样珠槽并随图纸保存，串长和串内珠不变',()=>{
  const strand=makePreset('clover'),pitch=.72;
  const spec=boardSpec([strand],strand.mode,strand.board,strandLayout);
  const boardBeads=spec.wells.map(({x,y},well)=>{
    const m=1/(1-.18*y*Math.sin(pitch)/150);
    const pos=wellPoint(spec,pitch,{x:x*m,y:(y*Math.cos(pitch)+9*Math.sin(pitch))*m});
    assert.equal(pos.well,well);
    assert.ok(Math.abs(pos.v)<1e-6);
    return {...pos,bead:makePreset('cat-eye').beads[well]};
  });
  const saved=parseStrand({...strand,boardBeads});
  assert.deepEqual(saved,{...strand,boardBeads});
  const samples=sampleLayout(spec,saved.boardBeads);
  assert.deepEqual(samples.filter(p=>p.custom).map(p=>p.bead),boardBeads.map(p=>p.bead));
  assert.equal(wellPoint(spec,pitch,{x:300,y:0}),null);
  assert.throws(()=>parseStrand({...strand,boardBeads:[{...boardBeads[0],u:2}]}));
});

test('拖动已入槽和预设样珠保留相邻位置，倾斜时按珠心投影，保存后不增加副本',()=>{
  const s=makePreset('cat-eye'),spec=boardSpec([s],s.mode,s.board,strandLayout),pitch=.84;
  const project=({x,y,radius})=>{
    const m=1/(1-.18*y*Math.sin(pitch)/150);
    return {x:x*m,y:(y*Math.cos(pitch)+(9-radius)*Math.sin(pitch))*m};
  };
  for(const custom of [true,false]){
    const entries=[{well:0,u:0,v:0,bead:s.beads[0],...(!custom?{copy:1}:{})},
      {well:0,u:.58,v:0,bead:s.beads[1],copy:0}];
    const samples=sampleLayout(spec,entries),sample=samples[0];
    const y=custom?-24:75;
    const target=sampleTarget(spec,pitch,project({...sample,x:0,y}),samples,sample);
    assert.ok(target&&Math.abs(target.y-y)<1e-6);
    assert.equal(sampleTarget(spec,pitch,project(samples[1]),samples,sample),null);
    assert.equal(sampleTarget(spec,pitch,{x:600,y:0},samples,sample),null);
    const boardBeads=movedSamples(entries,samples,sample,target);
    const saved=parseStrand(JSON.parse(JSON.stringify({...s,boardBeads})));
    const after=sampleLayout(spec,saved.boardBeads);
    assert.equal(after.length,samples.length);
    assert.equal(after.filter(p=>p.custom).length,Number(custom));
    for(const [i,p] of after.entries()){
      const old=i?samples[i]:target;
      assert.ok(Math.hypot(p.x-old.x,p.y-old.y)<1e-6);
    }
    assert.throws(()=>parseStrand({...s,boardBeads:[{...boardBeads[0],copy:3}]}));
  }
});

test('预设优先摆入各配方的首颗样珠，落在凹槽内，不计入作品',()=>{
  for(const id of ['clover','cat-eye','frosted']){
    const s=makePreset(id),before=structuredClone(s);
    const spec=boardSpec([s],s.mode,'flock',strandLayout);
    const loose=sampleLayout(spec,presetSamples(spec,s.beads,[],256,()=>.92));
    assert.deepEqual(s,before);
    if(id==='cat-eye')assert.equal(loose.length,9);
    const colors=new Set(loose.map(p=>p.bead.color));
    if(id!=='frosted')assert.deepEqual(colors,new Set(s.beads.map(b=>b.color)));
    else assert.ok(colors.size>=10,'大珠优先展示不同配方，放不下时减少副本');
    for(const [i,p] of loose.entries()){
      assert.equal(p.scale,p.bead.size*spec.pixelsPerMm/18);
      assert.ok(spec.wells.some(w=>Math.abs(p.x)+p.radius<w.w&&Math.abs(p.y-w.y)+p.radius<w.h));
      for(const q of loose.slice(0,i))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>p.radius+q.radius);
    }
  }
});
test('底座可选、保存与旧版兼容，切换底座不改变串线和珠位',()=>{
  assert.equal(parseStrand(makePreset(0)).board,undefined);
  for(const [key,material] of [['clover','flock'],['cat-eye','walnut']]){
    const strand=makePreset(key);
    assert.equal(strand.board,material);
    assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(strand))),strand);
    const spec=boardSpec([strand],strand.mode,material,strandLayout);
    assert.equal(spec.tracks[0].radius,strandLayout(strand).radius);
    assert.equal(spec.tracks[0].dy,0);
    for(const board of ['none','flock','walnut']){
      const loaded=parseStrand({...strand,board});
      assert.equal(loaded.board,board);
      assert.deepEqual(strandLayout(loaded),strandLayout(strand));
      assert.equal(layerViewBox([strand],0,strand.mode,board),layerViewBox([strand],-1,strand.mode,board));
    }
    for(const board of ['oak','__proto__',null,{}])assert.throws(()=>parseStrand({...strand,board}),/底座/);
    const pair=[strand,{length:strand.length/2,beads:[]}];
    const {tracks}=boardSpec(pair,strand.mode,material,strandLayout);
    assert.equal(tracks[1].dy,-tracks[0].dy);
    assert.ok(tracks[1].radius<tracks[0].radius);
  }
});

test('四叶草有四片圆瓣、穿孔和侧壁，可独立换材质，样珠可入库',()=>{
  for(const {id,...item} of SPRING_PRESETS){
    assert.deepEqual(parseLibraryItem(item),item);
    assert.ok(catalogue().presets.some(row=>row.id===id));
  }
  const {bead}=SPRING_PRESETS[0];
  assert.equal(bead.shape,'clover');
  const mesh=pressedMould('clover',bead.form);
  assert.deepEqual(new Set(mesh.indices.map(f=>f.kind)),new Set(['die','bore','rim']));
  const z=mesh.vertices.map(p=>p[2]),peak=Math.max(...z);
  assert.equal(Math.min(...z),-peak);
  assert.ok(peak>2.6&&peak<3);
  const center=Math.max(...mesh.vertices.filter(([x,y])=>Math.hypot(x,y)<.4).map(p=>p[2]));
  assert.ok(peak-center<.15);
  assert.ok(pressedMould('clover').vertices.some(p=>p[2]>3.5));
  const necklace=makePreset('clover').beads.filter(b=>b.shape==='clover');
  assert.equal(necklace.length,5);
  for(const sample of necklace)assert.deepEqual(sample,bead);
  const pixels=draw(bead);
  const alpha=(x,y)=>pixels[((50+y)*101+50+x)*4+3];
  for(const s of [-1,1]){
    assert.ok(alpha(0,29*s)>150&&alpha(29*s,0)>150);
    assert.equal(alpha(0,32*s),0);assert.equal(alpha(32*s,0),0);
    assert.ok(alpha(24*s,24)>150&&alpha(24*s,-24)>150);
  }
  assert.notDeepEqual(draw(bead,.97),pixels);
  assert.equal(parseBead({...bead,material:'stone'}).shape,'clover');
});
test('猫眼光带与珠子转向联动，方向、宽度、强度可独立调节',()=>{
  const {bead}=SPRING_PRESETS[1],pixels=draw(bead);
  const rotate=b=>({...b,angle:86});
  assert.notDeepEqual(pixels,draw(rotate(bead)));
  for(const [field,v] of Object.entries({direction:.22,width:.85,gain:0})){
    const next=structuredClone(bead);
    next.finish.nodes[0].values[field]=v;
    assert.notDeepEqual(pixels,draw(parseBead(next)));
    if(field==='gain'){
      const base=structuredClone(next);
      delete base.finish.nodes[2].links.color;
      assert.deepEqual(draw(rotate(next)),draw(rotate(base)));
    }
  }
});
test('新压纹保留小鸟的眼、羽端间隙与海马的卷尾、空心鳞格',()=>{
  const bird=dieFor('birdCoin'),sea=dieFor('seahorse');
  assert.ok(bird.mark(-4.04,-2.80)>.8);
  assert.ok(bird.mark(0,3)<.1&&bird.mark(-.5,3)>.5&&bird.mark(1.5,3)>.8);
  const gold=(x,y)=>sea.mark((x-358)/24,(y-310)/24);
  assert.ok(gold(488,366)>.9&&gold(482,351)<.1);
  assert.ok(gold(384,288)>.8&&gold(396,271)<.1);
});
