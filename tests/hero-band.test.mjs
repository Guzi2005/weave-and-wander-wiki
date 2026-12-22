import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createWearableLag} from '../public/library/wearable-lag.js';
import {Group,Bone,Mesh,BoxGeometry,SkinnedMesh,Skeleton,Uint16BufferAttribute,Float32BufferAttribute} from '../public/vendor/three/build/three.module.js';
import {createProfileModelRig} from '../public/library/profile-wardrobe.js';
import {buildHeroBand,heroOptions} from '../public/library/hero-band.js';
import {normalizePreferences,validateProfile} from '../cloud/accounts.mjs';
import {sourceStyles} from '../public/library/source-styles.js';
import {addHeroBandRecords} from '../lib/hero-band.mjs';

test('英雄带三种排列、两端共绑点与可拆包边和垂饰',()=>{
  for(const [heroPattern,large,small] of [['pair',1,2],['four',1,4],['double',2,3]]){
    const band=buildHeroBand({heroPattern,heroEdge:0,heroFringe:'off',heroBeads:'off'});
    const count=n=>band.children.filter(o=>o.name===n).length;
    assert.ok(count('大片')>0);
    assert.equal(count('大片')*small,count('小片')*large);
    assert.equal(count('包边')+count('胯侧垂饰'),0);
    const a=band.getObjectByName('织带').geometry.attributes.position.array;
    assert.ok(a.every(Number.isFinite));
    assert.ok(a.slice(0,6).every((v,i)=>Math.abs(v-a[a.length-6+i])<.001));
  }
});

test('换装后带面受衣物支撑，珠穗随绑点移动',()=>{
  const model=new Group(),band=buildHeroBand({});
  const coat=new Mesh(new BoxGeometry(.4,.45,.6));
  coat.position.y=1.5;
  model.add(coat,band);
  const pos=band.getObjectByName('织带').geometry.attributes.position;
  const depth=()=>Math.max(...Array.from({length:pos.count},(_,i)=>pos.getZ(i)));
  const before=depth();
  band.userData.fit(model);
  assert.ok(depth()>before+.02);
  const fitted=pos.array.slice();
  band.userData.advance(1/60,.12);
  assert.notDeepEqual(pos.array,fitted);
  const joint=band.getObjectByName('胯侧绑点');
  assert.deepEqual(band.getObjectByName('胯侧垂饰').position,joint.position);
  for(const i of [0,pos.count-2]){
    for(const axis of ['x','y','z']){
      const read='get'+axis.toUpperCase();
      // The two ends share a full seam. Its lower corner carries the cord.
      const lower=pos.getY(i)<pos.getY(i+1)?i:i+1;
      assert.ok(Math.abs(pos[read](lower)-joint.position[axis])<.001);
    }
  }
});

test('英雄带换肩、转身惯性、归位与换装存储',t=>{
  const model=new Group(),spine=new Bone();spine.name='Spine';const head=new Bone();head.name='Head';model.add(spine,head);
  const rig=createProfileModelRig(model);
  t.after(()=>rig.dispose());
  const wardrobe={heroBand:'yi-hero-band',...heroOptions({heroSide:'right',heroGap:.013,heroLength:.51})};
  assert.equal(validateProfile({wardrobe}),'');
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe})[2]),wardrobe);
  assert.match(validateProfile({wardrobe:{heroSide:'both'}}),/英雄带/);
  rig.apply(wardrobe);
  const tail=model.getObjectByName('胯侧垂饰');
  assert.ok(tail.position.x>0);
  rig.tickIdle(1/60,true,.1);
  assert.notEqual(tail.rotation.x,0);
  for(let i=0;i<220;i++)rig.tickIdle(1/60,true,0);
  assert.ok(Math.abs(tail.rotation.x)<.001);
  rig.apply({...wardrobe,heroSide:'left'});
  assert.ok(model.getObjectByName('胯侧垂饰').position.x<0);
  rig.apply({heroBand:'none'});
  assert.equal(model.getObjectByName('YiHeroBand'),undefined);
});

test('三张英雄带照片关联发布者、原帖、彝族与节点，配方与模型齐全',()=>{
  const db={records:[]};
  addHeroBandRecords(db);addHeroBandRecords(db);
  assert.equal(db.records.length,3);
  const {entries}=JSON.parse(readFileSync('public/assets/node-styles/manifest.json'));
  for(const r of db.records){
    assert.ok(r.source.publisher);
    assert.match(r.source.url,/^https:\/\/www\.xiaohongshu\.com\/explore\/[a-f0-9]{24}$/);
    assert.ok(r.ethnicities.includes('ethnic-07'));
    assert.ok(readFileSync('public'+r.media[0].path).length>10000);
    assert.equal(sourceStyles(entries,r.id)[0].href,'#/asset/node-yi-hero-band');
  }
  const entry=entries.find(e=>e.id==='yi-hero-band');
  assert.deepEqual(JSON.parse(readFileSync('public'+entry.recipe)).parameters,heroOptions());
  assert.equal(readFileSync('public/assets/models/'+entry.model+'.glb').toString('ascii',0,4),'glTF');
});

test('通用转身动画不得复制英雄带的活动网格',()=>{
  const model=new Group(),band=buildHeroBand();
  const shirt=new Mesh(new BoxGeometry(.4,.45,.42));
  shirt.name='TailoredShell';
  model.add(shirt,band);
  const strip=band.getObjectByName('织带'),original=strip.geometry;
  createWearableLag(model);
  assert.equal(strip.geometry,original);
  const start=original.attributes.position.array.slice();
  band.userData.advance(1/60,.1);
  assert.notDeepEqual(strip.geometry.attributes.position.array,start);
});

test('衣面跟随骨骼位移，旋转整个模特不会二次旋转绑点和接触面',()=>{
  const pivot=new Group(),model=new Group(),bone=new Bone(),band=buildHeroBand();
  const geometry=new BoxGeometry(.4,.48,.54);
  const count=geometry.attributes.position.count;
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(new Uint16Array(count*4),4));
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(Array.from({length:count*4},(_,i)=>i%4?0:1),4));
  geometry.translate(0,1.5,0);
  const coat=new SkinnedMesh(geometry);
  coat.add(bone);coat.bind(new Skeleton([bone]));
  model.add(coat,band);pivot.add(model);
  band.userData.fit(model);
  const pos=band.getObjectByName('织带').geometry.attributes.position;
  const depth=()=>Math.max(...Array.from({length:pos.count},(_,i)=>pos.getZ(i)));
  const run=()=>{for(let i=0;i<108;i++)band.userData.advance(1/60,0);};
  run();
  const before=depth();
  pivot.rotation.y=Math.PI*.75;run();
  assert.ok(Math.abs(depth()-before)<.001);
  bone.position.z=.054;run();
  assert.ok(depth()>before+.035);
  bone.position.z=0;run();
  assert.ok(Math.abs(depth()-before)<.003);
});

test('斜披路径按衣面切片分前后，宽胯改变挂点，离身袖片不改变路径',async()=>{
  const {sashPath}=await import('../public/library/hero-section.js');
  const {SphereGeometry,Vector3}=await import('../public/vendor/three/build/three.module.js');
  function solve(rx,seat=.16,sleeve=false){
    const g=new SphereGeometry(1,48,36).scale(rx,.73,.24).translate(0,1.21,0).toNonIndexed();
    const pts=[];
    const append=geometry=>{
      const attr=geometry.attributes.position;
      for(let i=0;i<attr.count;i++)pts.push(new Vector3().fromBufferAttribute(attr,i));
    };
    append(g);
    if(sleeve)append(new BoxGeometry(.15,.4,.22).translate(-.52,1.28,0).toNonIndexed());
    return sashPath(pts,1.05,seat,72);
  }
  const thin=solve(.29),wide=solve(.4),right=solve(.29,-.16);
  assert.deepEqual(solve(.29,.16,true),thin);
  assert.ok(wide[0].point.x<thin[0].point.x-.08);
  assert.ok(thin[0].point.distanceTo(thin.at(-1).point)<1e-6);
  for(const [i,{point,normal,axis}] of thin.entries()){
    assert.ok(Math.abs(point.x+right[i].point.x)<.002);
    assert.ok(Math.abs(axis.dot(normal))<1e-6&&axis.length()>.99);
    if(i>0)assert.ok(axis.dot(thin[i-1].axis)>.75);
    if(i>10&&i<26)assert.ok(point.z>0&&normal.z>0);
    if(i>47&&i<61)assert.ok(point.z<0&&normal.z<0);
  }
});

test('全大片英雄带的接缝两端等宽包边，穗丝受惯性弯曲',()=>{
  const d={heroPattern:'large',heroSpread:1.25,heroSwing:1.3,agSpread:.43,agLength:5,agSwing:.85,agColor:'#134567'};
  assert.equal(validateProfile({wardrobe:d}),'');
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe:d})[2]),d);
  const band=buildHeroBand(d);
  assert.ok(band.getObjectByName('大片'));
  assert.ok(!band.getObjectByName('小片'));
  for(const edge of band.children.filter(o=>o.name==='包边')){
    const {position:v}=edge.geometry.attributes;
    for(let i=0;i<v.count;i+=2){
      const w=Math.hypot(v.getX(i)-v.getX(i+1),v.getY(i)-v.getY(i+1),v.getZ(i)-v.getZ(i+1));
      assert.ok(Math.abs(w-.0086)<1e-5);
    }
  }
  const a=band.getObjectByName('穗丝').geometry.attributes.position;
  const before=a.array.slice();
  for(let i=0;i<9;i++)band.userData.advance(1/60,.09);
  assert.ok(a.array.every(Number.isFinite));
  assert.equal(a.getZ(0),before[2]);
  assert.ok(Math.abs(a.getZ(56)-before[170])>.001);
  band.userData.advance(1/60,0,true);
  assert.deepEqual(a.array,before);
});

test('两款流苏的独立配方、母件与静态模型同步',async()=>{
  const {tasselSpecs,tasselDefaults,buildTuft}=await import('../public/library/tassel-page.js');
  const {entries}=JSON.parse(readFileSync('public/assets/node-styles/manifest.json'));
  for(const spec of tasselSpecs){
    const entry=entries.find(e=>e.id===spec.id);
    assert.equal(entry.parent_style,spec.host);
    assert.deepEqual(JSON.parse(readFileSync('public'+entry.recipe)).parameters,tasselDefaults(spec));
    assert.ok(buildTuft(spec).group.children.length>10);
    assert.equal(readFileSync('public/assets/models/'+entry.model+'.glb').toString('ascii',0,4),'glTF');
  }
});

test('独立流苏引用母件，转动后穗丝滞后再回落，束头圈数可调',async()=>{
  const {buildTuft,tasselSpecs,tasselEditors}=await import('../public/library/tassel-page.js');
  for(const s of tasselSpecs){
    const html=tasselEditors.get(s.id).page();
    assert.ok(html.includes('data-source-site')&&html.includes('#/asset/node-'+s.host));
    assert.ok(!html.includes('轻摇')&&html.includes('aria-label="还原"'));
    const {group,tick}=buildTuft(s,{strands:30,wraps:20});
    const threads=group.children.filter(m=>m.name==='穗丝'||m.name.startsWith('TasselStrand_'));
    assert.equal(threads.length,30);
    if(s.id==='hero-tassel')assert.equal(group.getObjectByName('缠丝').geometry.parameters.tubularSegments,480);
    const pos=threads[0].geometry.attributes.position.array;
    const rest=pos.slice();
    for(let i=0;i<14;i++)tick(1/60,.1,false);
    const diff=()=>pos.reduce((n,x,i)=>Math.max(n,Math.abs(x-rest[i])),0);
    const moving=diff();
    assert.ok(moving>.0001);
    tick(1/60,0,false);
    assert.ok(diff()>.5*moving);
    for(let i=0;i<160;i++)tick(1/60,0,false);
    assert.ok(diff()<moving*.03);
  }
});
