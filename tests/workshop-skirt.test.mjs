import test from 'node:test';
import assert from 'node:assert/strict';
import {profileRadius} from '../public/experience/skirt-model.js';
import {groundProfile} from '../public/experience/skirt-ground.js';
import {parsePalette,defaultSkirt,referenceSkirt,parseSkirt,buildLayerMesh,surfacePoint,exportSkirtSvg} from '../public/experience/skirt-model.js';
test('腰线偏移兼容原图纸，保存后保留且不改变裁片',()=>{
  const d=defaultSkirt();
  delete d.rise;
  assert.equal(parseSkirt(d).rise,0);
  for(const rise of [-12,7.5,15]){
    const saved=parseSkirt({...d,rise});
    assert.equal(saved.rise,rise);
    assert.deepEqual(buildLayerMesh(saved,0).positions,buildLayerMesh(parseSkirt(d),0).positions);
  }
  assert.throws(()=>parseSkirt({...d,rise:16}));
});

test('profile node edits round-trip and preserve waist and hem dimensions',()=>{
  const original=defaultSkirt();
  const edited=parseSkirt({...original,profileOffsets:[-2,6,3]});
  for(const [height,offset] of [[0,0],[.25,-.02],[.5,.06],[.75,.03],[1,0]]){
    assert.ok(Math.abs(profileRadius(edited,height)-profileRadius(original,height)-offset)<1e-8);
  }
  assert.throws(()=>parseSkirt({...original,profileOffsets:[0,99,0]}));
});
test('excess skirt length follows the floor through successive crests and troughs',()=>{
  const cloth={weight:.6,bending:.35},floor=.18;
  for(const angle of [0,1,Math.PI,5]){
    assert.deepEqual(groundProfile(.28,floor,angle,cloth),{y:.28,out:0});
    let previous=floor,rising=false,crests=0;
    for(let excess=0;excess<=.19;excess+=.001){
      const point=groundProfile(floor-excess,floor,angle,cloth);
      assert.ok(point.y>=floor && point.out>0);
      if(rising && point.y<previous)crests++;
      rising=point.y>previous;previous=point.y;
    }
    assert.ok(crests>=1);
  }
});
test('Irisloom ordered RGB ratio palettes retain relative band widths',()=>{
  assert.deepEqual(parsePalette({stripes_data:[{r:32,g:33,b:53,ratio:75},{r:52,g:182,b:204,ratio:25}]}).stripes,[{color:'#202135',weight:75},{color:'#34b6cc',weight:25}]);
  assert.throws(()=>parsePalette([{r:300,g:2,b:3,ratio:4}]));assert.throws(()=>parsePalette([{hex:'#aabbcc',ratio:-2}]));
});
test('coprime pleat counts share identical sampled sewing edges and remain independently editable',()=>{
  const d=defaultSkirt();assert.deepEqual(parseSkirt(JSON.parse(JSON.stringify(d))),d);
  d.layers.forEach((layer,i)=>{layer.pleats=[0,31,47,83][i];});
  const meshes=d.layers.map((_,i)=>buildLayerMesh(d,i));
  for(let i=0;i<meshes.length-1;i++){
    const a=meshes[i],b=meshes[i+1];assert.equal(a.columns,b.columns);
    assert.deepEqual(a.positions.slice(a.rows*(a.columns+1)*3),b.positions.slice(0,(b.columns+1)*3));
  }
  const before=surfacePoint(d,1,.217,.5);d.layers[1].pleats=48;
  assert.notDeepEqual(surfacePoint(d,1,.217,.5),before);
  assert.deepEqual(d.layers.map(l=>l.pleats),[0,48,47,83]);
  for(const m of meshes){assert.ok(m.positions.every(Number.isFinite));assert.ok(m.indices.every(v=>v>=0&&v<m.positions.length/3));}
});
test('a pleated sewing edge retains folds instead of flattening into a hoop',()=>{
  const d=defaultSkirt(),flat=structuredClone(d);flat.layers.forEach(l=>{l.pleats=0;});
  const offsets=Array.from({length:137},(_,i)=>Math.hypot(...surfacePoint(d,1,i/137,1).map((v,j)=>v-surfacePoint(flat,1,i/137,1)[j])));
  assert.ok(Math.max(...offsets)>.003,'pleats must persist at a pleated/pleated seam');
  // Both one-sided tangents approach the same seam without a geometric kink.
  for(const u of [.12,.237,.616]){
    const edge=surfacePoint(d,1,u,1),a=surfacePoint(d,1,u,1-1e-5),b=surfacePoint(d,2,u,1e-5);
    const left=edge.map((v,i)=>(v-a[i])/d.layers[1].height),right=b.map((v,i)=>(v-edge[i])/d.layers[2].height);
    const dot=left.reduce((sum,v,i)=>sum+v*right[i],0)/(Math.hypot(...left)*Math.hypot(...right));
    assert.ok(dot>.999);
  }
});
test('reference presets and existing v1 drawings round-trip without migration loss',()=>{
  for(const name of ['blue','plum','green']){const d=referenceSkirt(name);assert.deepEqual(parseSkirt(d),d);}
  const old=defaultSkirt();old.layers=old.layers.slice(0,3);old.layers.forEach((l,i)=>{l.pleats=[32,64,96][i];});
  assert.deepEqual(parseSkirt(old),old);
  const extreme=defaultSkirt();extreme.layers.forEach((l,i)=>{l.pleats=[0,8,160,9][i];});
  assert.ok(buildLayerMesh(parseSkirt(extreme),2).positions.every(Number.isFinite));
});
test('invalid imported skirt parameters are rejected before rendering',()=>{
  const d=defaultSkirt();d.layers[1].pleats=2**24;assert.throws(()=>parseSkirt(d));d.layers[1].pleats=32;d.layers[0].height=NaN;assert.throws(()=>parseSkirt(d));
});
test('SVG export keeps editable color rectangles and per-layer fold guides',()=>{
  const design=defaultSkirt();design.layers[1].pleats=48;design.layers[1].direction='horizontal';
  const svg=exportSkirtSvg(design);
  assert.equal((svg.match(/<g id="layer-/g)||[]).length,4);
  assert.match(svg,/data-pleats="48"/);assert.match(svg,/<rect[^>]+fill="#128bc6"/);
  assert.doesNotMatch(svg,/<image|base64|NaN|Infinity/);
});

test('角速度裙摆保持腰线固定，转向有滞后，停止后收回',async()=>{
  const {createSkirtRig}=await import('../public/experience/skirt-rig.js');
  const rig=createSkirtRig(defaultSkirt());
  try{
    const bones=rig.skeleton.bones,waist=bones[0],hem=bones.at(-1);
    for(let i=0;i<45;i++)rig.step(1/60,4,1);
    assert.equal(waist.rotation.y,0);
    assert.equal(waist.scale.x,1);
    assert.ok(hem.scale.x>1.01);
    assert.ok(hem.rotation.y<0);
    for(let i=0;i<320;i++)rig.step(1/60,0,1);
    assert.ok(Math.abs(hem.rotation.y)<.001);
    assert.ok(Math.abs(hem.scale.x-1)<.001);
  }finally{rig.dispose();}
});

test('legacy layered designs acquire editable cloth defaults without changing the skirt surface',()=>{
  const design=defaultSkirt(),legacy=structuredClone(design);
  for(const key of ['fabric','thickness_mm','sharpness','hemShape','hemRatio','hemAngle','silhouette'])delete legacy[key];
  const loaded=parseSkirt(legacy);
  assert.deepEqual(loaded,design);
  assert.deepEqual(surfacePoint(legacy,2,.287,.42),surfacePoint(loaded,2,.287,.42));
  const edited={...loaded,fabric:'silk',thickness_mm:.4,sharpness:.15,silhouette:'bell',hemShape:'ellipse',hemRatio:.48,hemAngle:45,drape:{mode:'manual',weight:.8,bending:.29,opening:.15}};
  assert.deepEqual(parseSkirt(JSON.parse(JSON.stringify(edited))),edited);
  for(const edit of [{fabric:'wool'},{thickness_mm:2.3},{sharpness:.25},{silhouette:'trumpet'},{hemShape:'ellipse',hemAngle:35,hemRatio:.45},{drape:edited.drape}]){
    assert.notDeepEqual(surfacePoint({...loaded,...edit},2,.287,.42),surfacePoint(loaded,2,.287,.42));
  }
  for(const invalid of [{fabric:'paper'},{thickness_mm:0},{sharpness:Infinity},{hemRatio:.1},{hemAngle:250},{drape:{mode:'manual',weight:.5}}]){
    assert.throws(()=>parseSkirt({...design,...invalid}));
  }
});
test('manual bending, opening and weight affect spinning motion and preserve the waist',async()=>{
  const {createSkirtRig}=await import('../public/experience/skirt-rig.js');
  const rigA=createSkirtRig(defaultSkirt()),rigB=createSkirtRig({...defaultSkirt(),drape:{mode:'manual',weight:.97,bending:.89,opening:.03}});
  try{
    for(let i=0;i<45;i++){rigA.step(1/60,3,1);rigB.step(1/60,3,1);}
    assert.equal(rigB.skeleton.bones[0].scale.x,1);
    assert.notEqual(rigA.skeleton.bones.at(-1).scale.x,rigB.skeleton.bones.at(-1).scale.x);
    assert.notEqual(rigA.skeleton.bones.at(-1).rotation.y,rigB.skeleton.bones.at(-1).rotation.y);
  }finally{rigA.dispose();rigB.dispose();}
});
