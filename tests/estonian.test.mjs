import {imageLibrary} from '../public/library/image-library.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addEstoniaRecords} from '../lib/estonia.mjs';
import {buildPastlad,buildEstonianSkirt,buildKiutkuub,fabrics,estonianOutfit} from '../public/library/estonian-model.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';
import {withResearchPresets} from '../public/library/research-presets.js';

test('爱沙尼亚影像只注入一次，区分上传出处与协会资料',()=>{
 const db={records:[]};addEstoniaRecords(db);addEstoniaRecords(db);
 assert.equal(db.records.length,2);
 const [r]=db.records;
 assert.match(r.source.url,/556476097685607895/);
 assert.equal(r.source.regionHref,'#/region/world-233');
 assert.ok(readFileSync('public'+r.media[0].path).length>10000);
 const gallery=imageLibrary(db,new URLSearchParams('source=pinterest'));
 assert.match(gallery.html,/href="#\/asset\/WW-EST-001"/);
 const nodes=JSON.parse(readFileSync('public/assets/node-styles/manifest.json')).entries;
 assert.deepEqual(nodes.filter(n=>n.record_id===r.id).map(n=>n.id),['pastlad','estonian-skirt','kaised','alussark','kirivoo']);
 for(const id of [r.source.site_id,r.source.website_id]){
   const site=withResearchPresets().find(s=>s.id===id);
   assert.equal(site.regionId,'world-233');
   assert.equal(site.coordinates.lat,59.438691);
 }
 assert.match(readFileSync('cloud/accounts.mjs','utf8'),/'estonianFabric'/);
});
test('五款织纹切换不改变裙形，摆动保留腰头位置，重置恢复',()=>{
 assert.equal(fabrics.length,5);
 const skirt=buildEstonianSkirt(),points=skirt.getObjectByName('EstonianSkirt').geometry.attributes.position;
 const rest=points.array.slice();
 for(const fabric of fabrics){
   const g=buildEstonianSkirt({fabric});
   assert.deepEqual(g.getObjectByName('EstonianSkirt').geometry.attributes.position.array,rest);
 }
 assert.ok(skirt.userData.advance(.025,.1));
 assert.deepEqual(points.array.slice(0,3),rest.slice(0,3));
 assert.notDeepEqual(points.array.slice(-3),rest.slice(-3));
 skirt.userData.advance(.02,0,true);assert.deepEqual(points.array,rest);
 assert.equal(fabrics.filter(f=>f.border.length).length,2);
 assert.equal(fabrics[4].bands.length,6);
});
test('两款裙装转动时腰头固定、下摆外展上抬，压褶张开，停转后回落',()=>{
 for(const [root,name] of [[buildEstonianSkirt(),'EstonianSkirt'],[buildKiutkuub(),'Kiutkuub']]){
   const {position:p,uv}=root.getObjectByName(name).geometry.attributes;
   const rest=p.array.slice(),end=p.count-1;
   let start=end;
   while(uv.getY(start-1)===0)start--;
   const radius=i=>Math.hypot(p.getX(i),p.getZ(i));
   const depth=()=>Math.abs(radius(start)-radius(start+5));
   const r=radius(start),y=p.getY(start),pleat=depth();
   for(let i=0;i<24;i++)root.userData.advance(1/30,5/30);
   assert.deepEqual(p.array.slice(0,3*(end-start+1)),rest.slice(0,3*(end-start+1)));
   assert.ok(radius(start)>r*1.1 && p.getY(start)>y+.01);
   if(name==='Kiutkuub')assert.ok(depth()<pleat*.75);
   for(let i=0;i<120 && root.userData.advance(1/30);i++){}
   assert.deepEqual(p.array,rest);
 }
});
test('每只鞋一根连续鞋带，整套与独立导出均有有效几何',()=>{
 for(const turns of [1,2,4]){
   const shoes=buildPastlad({turns});
   assert.equal(shoes.children.length,2);
   for(const foot of shoes.children)assert.equal(foot.children.filter(m=>m.name==='CrossedThong').length,1);
   assert.equal(new DataView(wearableGLB(shoes,'pastlad')).getUint32(0,true),0x46546c67);
 }
 const outfit=estonianOutfit({top:'estonian',bottom:'estonian',shoes:'pastlad'});
 assert.ok(outfit.getObjectByName('EstonianSleeveR'));
 outfit.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),m.name)});
});

test('Käised 与 Alussärk 单独生成，组合时只穿一件内衫',()=>{
 const blouse=estonianOutfit({top:'estonian'});
 assert.ok(blouse.getObjectByName('EstonianSleeveR'));
 assert.equal(blouse.getObjectByName('Alussark'),undefined);
 const shift=estonianOutfit({top:'alussark'});
 assert.ok(shift.getObjectByName('Alussark'));
 assert.equal(shift.getObjectByName('EstonianSleeveR'),undefined);
 const pair=estonianOutfit({top:'estonian'},{withShift:true});
 assert.equal(pair.children.length,2);
 assert.ok(pair.getObjectByName('Alussark'));
 assert.ok(pair.getObjectByName('EstonianSleeveR'));
});

test('Alussärk 的两侧肩缝共用顶点，仅领口、两袖窿和下摆敞开',()=>{
 const g=estonianOutfit({top:'alussark'}).getObjectByName('Alussark').geometry;
 const edges=new Map(),indices=g.index.array;
 for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
   const a=indices[i+j],b=indices[i+(j+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(',');
   edges.set(key,(edges.get(key)||0)+1);
 }
 const border=new Map();
 for(const [key,n] of edges){
   if(n===2)continue;
   assert.equal(n,1);
   const [a,b]=key.split(',');
   for(const [v,w] of [[a,b],[b,a]])border.set(v,[...(border.get(v)||[]),w]);
 }
 let loops=0;
 for(const v of border.keys()){
   loops++;
   const stack=[v];
   while(stack.length){
     const k=stack.pop(),next=border.get(k);
     if(!next)continue;
     assert.equal(next.length,2);
     border.delete(k);stack.push(...next);
   }
 }
 assert.equal(loops,4);
});

test('Kihelkonna 前片平整、侧面密褶，四件单品可独立导出',async()=>{
 const {buildEstonianBlouse,buildShift,buildKirivoo}=await import('../public/library/estonian-model.js');
 const skirt=buildKiutkuub({stiffness:0,folds:64});
 const p=skirt.getObjectByName('Kiutkuub').geometry.attributes.position;
 const radius=i=>Math.hypot(p.getX(i),p.getZ(i)/.86);
 assert.ok(Math.abs(radius(320)-radius(325))<1e-6);
 assert.ok(radius(480)-radius(485)>.01);
 const rest=p.array.slice();
 skirt.userData.advance(.025,.12);
 assert.notDeepEqual(p.array,rest);
 skirt.userData.advance(.025,0,true);
 assert.deepEqual(p.array,rest);
 for(const [id,model] of Object.entries({kiutkuub:skirt,kaised:buildEstonianBlouse(),alussark:buildShift(),kirivoo:buildKirivoo()})){
   model.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),id)});
   assert.equal(new DataView(wearableGLB(model,id)).getUint32(0,true),0x46546c67);
 }
});
test('四区地方目录与原站交互地图',async()=>{
 const {estonianRegionIndex}=await import('../public/library/estonian-regions.js');
 const html=estonianRegionIndex();
 assert.match(html,/href="https:\/\/rahvaroivad.ee\/"/);
 assert.equal(html.match(/<details/g).length,4);
 assert.equal(new Set([...html.matchAll(/<li><a href="([^"]+)"/g)].map(m=>m[1])).size,109);
});
test('肩颈曲面与头部动画的静止高度一致',()=>{
 const file=readFileSync('public/experience/profile-granddaughter.glb'),end=20+file.readUInt32LE(12);
 const doc=JSON.parse(file.subarray(20,end));
 const neck=doc.nodes.find(n=>n.name==='Neck');
 assert.ok(doc.accessors[doc.meshes[neck.mesh].primitives[0].attributes.POSITION].count>4000);
 const head=doc.nodes.findIndex(n=>n.name==='Head'),height=doc.nodes[head].translation[1];
 assert.ok(Math.abs(height-.464)<1e-6);
 for(const clip of doc.animations)for(const {target,sampler} of clip.channels){
   if(target.node!==head||target.path!=='translation')continue;
   const a=doc.accessors[clip.samplers[sampler].output],v=doc.bufferViews[a.bufferView];
   for(let i=0;i<a.count;i++)assert.equal(file.readFloatLE(end+8+v.byteOffset+(a.byteOffset||0)+i*(v.byteStride||12)+4),height);
 }
});

test('Käised 缝合线共享粒子，转身解算后袖根保持闭合，复位可重复',async()=>{
 const {buildEstonianBlouse}=await import('../public/library/estonian-model.js');
 const blouse=buildEstonianBlouse(),parts=blouse.userData.pattern();
 const get=name=>parts.find(p=>p.name===name);
 const front=get('KaisedLinen'),back=get('KaisedBack');
 const ids=p=>new Set(p.vertices.map(v=>v[2]));
 const shared=(a,b)=>[...ids(a)].filter(id=>ids(b).has(id));
 for(const side of ['L','R']){
   const sleeve=get('EstonianSleeve'+side),gusset=get('EstonianSleeveGusset'+side);
   assert.equal(shared(sleeve,front).length,17);
   assert.equal(shared(sleeve,back).length,17);
   assert.equal(shared(gusset,front).length,5);
   assert.equal(shared(gusset,back).length,5);
   assert.equal(shared(gusset,sleeve).length,9);
   assert.equal(shared(sleeve,get('EstonianSleeveCuff'+side)).length,sleeve.columns-1);
 }
 const pos=name=>blouse.getObjectByName(name).geometry.attributes.position;
 const start=pos(front.name).array.slice();
 for(let i=0;i<10;i++)blouse.userData.advance(1/60,.055);
 assert.notDeepEqual(start,pos(front.name).array);
 const seen=new Map();
 for(const p of parts.filter(p=>/Kaised|Sleeve/.test(p.name))){
   const xyz=pos(p.name);
   assert.ok(xyz.array.every(Number.isFinite));
   p.vertices.forEach(([, ,id],i)=>{
     const point=[xyz.getX(i),xyz.getY(i),xyz.getZ(i)];
     if(seen.has(id))assert.deepEqual(point,seen.get(id));
     seen.set(id,point);
   });
 }
 blouse.userData.advance(1/60,0,true);
 assert.deepEqual(start,pos(front.name).array);
});

test('肩带随上臂方向移动，锁骨等长，左右对称且重复抬臂无漂移',async()=>{
 const {moveShoulder}=await import('../public/library/shoulder-motion.js');
 const {Bone}=await import('../public/vendor/three/build/three.module.js');
 const file=readFileSync('public/experience/profile-granddaughter.glb');
 const glb=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
 for(const sign of [-1,1]){
   const suffix=sign<0?'L':'R';
   const spine=new Bone(),arm=new Bone(),elbow=new Bone(),cap=new Bone();
   cap.name='ShoulderGirdle'+suffix;
   const index=glb.nodes.findIndex(n=>n.name===cap.name);
   assert.ok(glb.skins[0].joints.includes(index));
   arm.position.fromArray(glb.nodes[index].translation);
   elbow.position.fromArray(glb.nodes.find(n=>n.name==='Forearm'+suffix).translation);
   spine.add(arm,cap);arm.add(elbow);
   const rest=arm.position.clone(),hinge=rest.clone();
   hinge.x*=.15;
   for(let cycle=0;cycle<3;cycle++){
     let height=rest.y;
     for(let i=0;i<=60;i++){
       arm.rotation.z=sign*i*.02;
       moveShoulder(arm,elbow);
       assert.ok(arm.position.y>=height&&arm.position.y-height<.003);
       assert.ok(Math.abs(arm.position.distanceTo(hinge)-rest.distanceTo(hinge))<1e-7);
       assert.ok(cap.position.equals(arm.position));
       height=arm.position.y;
     }
     // Near horizontal, both elevation and medial travel must clear the
     // old low shoulder pivot without shortening the clavicle.
     assert.ok(height-rest.y>.07&&height-rest.y<.08);
     const inward=Math.abs(rest.x)-Math.abs(arm.position.x);
     assert.ok(inward>.02&&inward<.028);
     arm.rotation.set(0,0,0);
     moveShoulder(arm,elbow);
     assert.ok(rest.distanceTo(arm.position)<1e-7);
   }
   arm.rotation.x=-1;
   moveShoulder(arm,elbow);
   assert.ok(arm.position.z>rest.z);
 }
});

test('身筒与内衫分离，前衩下端接合，敞口袖不缝腕带',async()=>{
 const {buildEstonianBlouse}=await import('../public/library/estonian-model.js');
 for(const sleeveEnd of ['open','gathered']){
   const shirt=buildEstonianBlouse({sleeveEnd});
   const panels=shirt.userData.pattern(),front=panels.find(p=>p.name==='KaisedLinen');
   const top=front.vertices,mid=front.columns/2-1;
   assert.notEqual(top[mid][2],top[mid+1][2]);
   const base=front.columns*9+mid;
   assert.equal(top[base][2],top[base+1][2]);
   const hem=shirt.getObjectByName('KaisedLinen').geometry.attributes.position;
   assert.ok(hem.getZ(hem.count-front.columns+mid)>.175);
   const collar=shirt.getObjectByName('Collar').geometry.attributes.position;
   assert.ok(collar.getY(collar.count-1)<collar.getY(0));
   for(const side of ['L','R'])assert.equal(!!shirt.getObjectByName('EstonianSleeveCuff'+side),sleeveEnd==='gathered');
 }
});

test('织带各圈上下同围，五款自然裙收窄并延长至踝上',async()=>{
 const {buildKirivoo}=await import('../public/library/estonian-model.js');
 const turns=buildKirivoo({wraps:4,width:1.32}).children;
 assert.equal(turns.length,4);
 for(const mesh of turns){
   const {position:p,uv}=mesh.geometry.attributes;
   let stride=1;
   while(uv.getY(stride)===uv.getY(0))stride++;
   for(let i=stride;i<p.count;i++){
     assert.equal(p.getX(i),p.getX(i%stride));
     assert.equal(p.getZ(i),p.getZ(i%stride));
   }
 }
 const skirt=buildEstonianSkirt().getObjectByName('EstonianSkirt');
 skirt.geometry.computeBoundingBox();
 const {min,max}=skirt.geometry.boundingBox;
 assert.ok(min.y>.27&&min.y<.32);
 assert.ok(max.x-min.x<1.1);
});
test('翻领自领窝上翻再落下，转身后仍连接前后片',async()=>{
 const {buildEstonianBlouse}=await import('../public/library/estonian-model.js');
 for(const width of [.94,1.18]){
   const shirt=buildEstonianBlouse({width,collar:width});
   const pieces=shirt.userData.pattern(),collar=pieces.find(p=>p.name==='Collar');
   const bodyIds=new Set(pieces.filter(p=>p.name.startsWith('Kaised')).flatMap(p=>p.vertices.map(v=>v[2])));
   for(const [, ,id] of collar.vertices.slice(0,collar.columns))assert.ok(bodyIds.has(id));
   const p=shirt.getObjectByName('Collar').geometry.attributes.position;
   for(let frame=0;frame<6;frame++){
     shirt.userData.advance(1/60,.04);
     assert.ok(p.array.every(Number.isFinite));
     for(let i=0;i<collar.columns;i++){
       assert.ok(p.getY(i+2*collar.columns)>p.getY(i));
       assert.ok(p.getY(p.count-collar.columns+i)<p.getY(i));
     }
   }
 }
});

test('Käised 烘焙抬臂与当前缝合网格匹配，支持反拖、插值和坏缓存拒绝',async()=>{
 const {readKaisedBake}=await import('../public/library/kaised-bake.js');
 const {buildEstonianBlouse}=await import('../public/library/estonian-model.js');
 const shirt=buildEstonianBlouse(),cloth=shirt.userData.bakedPose;
 const data=Uint8Array.from(readFileSync('public/assets/node-styles/kaised-lift.bin')).buffer;
 assert.throws(()=>readKaisedBake(data,cloth.count+1));
 assert.throws(()=>readKaisedBake(data.slice(0,-2),cloth.count));
 const sample=readKaisedBake(data,cloth.count);
 const low=sample(0).slice(),high=sample(45).slice();
 assert.ok(low.some((v,i)=>Math.abs(v-high[i])>.2));
 const next=sample(58/15).slice();
 assert.ok(sample(29/15).every((v,i)=>Math.abs(v-(low[i]+next[i])/2)<1e-6));
 cloth.active=true;
 for(const angle of [0,45,38,0]){
   cloth.apply(sample(angle));
   assert.equal(shirt.userData.advance(1/30,.1),false);
   shirt.traverse(m=>{if(m.geometry)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))});
 }
 assert.deepEqual(sample(0),low);
});

test('试穿抬到顶点时肩肘腕齐平，往返不改变骨长和初始弯度',async()=>{
 const {GLTFLoader}=await import('../public/vendor/three/addons/loaders/GLTFLoader.js');
 const {poseBlouseArm}=await import('../public/library/shoulder-motion.js');
 const bytes=readFileSync('public/experience/profile-granddaughter.glb');
 const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 for(const side of ['L','R']){
   const bones=['UpperArm','Forearm','Hand'].map(n=>scene.getObjectByName(n+side));
   const lengths=bones.slice(1).map(b=>b.position.length());
   for(const lift of [0,22,58,30,0]){
     poseBlouseArm(scene,side,lift);
     scene.updateMatrixWorld(true);
     const [s,e,w]=bones.map(b=>b.getWorldPosition(b.position.clone()));
     assert.ok(Math.abs(s.distanceTo(e)-lengths[0])<1e-6);
     assert.ok(Math.abs(e.distanceTo(w)-lengths[1])<1e-6);
     if(lift===58)assert.ok(Math.abs(s.y-e.y)+Math.abs(e.y-w.y)+Math.abs(s.z-w.z)<1e-6);
     if(!lift)assert.ok(bones[1].quaternion.w===1&&w.y<e.y);
   }
 }
});

test('Simuna 套装来源、共边围裙及参数化裁片',async()=>{
 const db={records:[]};addEstoniaRecords(db);
 const photo=db.records.find(r=>r.id==='WW-EST-002');
 assert.equal(photo.media.length,4);
 assert.match(photo.source.author,/Sandra Urvak/);
 for(const m of photo.media)assert.ok(readFileSync('public'+m.path).length>5000);
 const nodes=JSON.parse(readFileSync('public/assets/node-styles/manifest.json')).entries.filter(e=>e.record_id===photo.id);
 assert.equal(nodes.length,5);
 const {simunaSpecs}=await import('../public/library/simuna-style.js');
 for(const node of nodes){
   assert.ok(simunaSpecs[node.id]);
   assert.ok(readFileSync('public'+node.image).length>300);
 }
 const {buildSimunaApron}=await import('../public/library/simuna.js');
 const g=buildSimunaApron().children[0].geometry;
 const ids=g.index.array;
 const stitch=g.groups[1].start;
 const tape=new Set(ids.slice(0,stitch));
 assert.equal(new Set(ids.slice(stitch).filter(i=>tape.has(i))).size,113);
 const {buildEstonianBlouse}=await import('../public/library/estonian-model.js');
 const cuts=p=>buildEstonianBlouse(p).userData.pattern();
 const span=(parts,name)=>{
   const xs=parts.find(row=>row.name===name).vertices.map(q=>q[0]);
   return Math.max(...xs)-Math.min(...xs);
 };
 const standard=cuts({}),wide=cuts({hemEase:1.12,fullness:1.16});
 for(const name of ['KaisedLinen','EstonianSleeveR'])assert.ok(span(wide,name)>span(standard,name)*1.1);
});

test('共用肩坡随抬臂连续上移内收，肩峰到上臂不折返',async()=>{
 const {GLTFLoader}=await import('../public/vendor/three/addons/loaders/GLTFLoader.js');
 const {Vector3}=await import('../public/vendor/three/build/three.module.js');
 const {poseBlouseArm}=await import('../public/library/shoulder-motion.js');
 const {skinStaticArmMeshesToHost}=await import('../public/library/umbrella-hold.js');
 const {attachSmoothUnderbody}=await import('../public/library/garment-patterns-model.js');
 const bytes=readFileSync('public/experience/profile-granddaughter.glb');
 const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 skinStaticArmMeshesToHost(attachSmoothUnderbody(scene),scene);
 for(const side of ['L','R']){
   const arm=scene.getObjectByName('UpperArm'+side);
   const surface=scene.getObjectByName('PreviewArm'+side);
   let x=.155,y=.25;
   for(let lift=0;lift<=58;lift++){
     poseBlouseArm(scene,side,lift);
     scene.updateMatrixWorld(true);
     assert.ok(Math.abs(arm.position.x)<=x && arm.position.y>=y);
     x=Math.abs(arm.position.x);y=arm.position.y;
     if(!lift)assert.ok(Math.abs(x-.155)<.00001&&Math.abs(y-.25)<.001);
     // Lateral meridian on the 32-segment oblique arm rings.
     let previous;
     for(let row=0;row<8;row++){
       const p=surface.getVertexPosition(row*33+(side==='L'?24:8),new Vector3());
       if(previous){
         assert.ok(Math.abs(p.x)>Math.abs(previous.x));
         assert.ok(p.y<previous.y+.002);
       }
       previous=p;
     }
   }
 }
});

test('Pastlad 鞋楦保留原脚长，包裹度联动鞋口、袜面和鞋带',()=>{
 const shoe=buildPastlad().children[0].getObjectByName('GatheredHide').geometry;
 shoe.computeBoundingBox();
 const {max,min}=shoe.boundingBox;
 assert.ok(max.z-min.z>.43&&max.x-min.x>.27);
 const make=instep=>estonianOutfit({shoes:'pastlad',pastlad_instep:instep});
 const low=make(0),high=make(1);
 for(const name of ['Stocking','RolledEdge','CrossedThong']){
   const pos=g=>g.getObjectByName(name).geometry.attributes.position;
   const front=g=>Math.max(...Array.from({length:pos(g).count},(_,i)=>pos(g).getZ(i)));
   assert.ok(front(low)>front(high),name);
 }
});

test('Pastlad 两款走线各自连续封端，绳尾随转身下垂和复位',()=>{
 const photos=['low','high'].map(tie=>{
   const g=estonianOutfit({shoes:'pastlad',pastladTie:tie});
   const lace=g.getObjectByName('CrossedThong').geometry;
   const pos=lace.attributes.position.array,base=pos.slice();
   assert.equal(lace.index.count,(pos.length/3-2)*6);
   for(let i=0;i<10;i++)g.userData.advance(1/60,.08);
   assert.notDeepEqual(pos.slice(0,27),base.slice(0,27));
   assert.deepEqual(pos.slice(360,-360),base.slice(360,-360));
   for(let i=0;i<240;i++)g.userData.advance(1/60,0);
   assert.ok(!g.userData.advance(1/60,0));
   assert.ok(pos.every(Number.isFinite));
   g.userData.advance(0,0,true);
   assert.deepEqual(pos,base);
   return Math.max(...base.filter((_,i)=>i%3===1));
 });
 assert.ok(photos[0]+.03<photos[1]);
});
test('Pastlad 鞋面受收褶余量和包裹度影响，鞋底固定',()=>{
 const make=options=>buildPastlad(options).getObjectByName('GatheredHide').geometry.attributes.position;
 const a=make({instep:0}),b=make({instep:1}),c=make({instep:1,pleatDepth:0});
 const row=a.count/21;
 assert.deepEqual(a.array.slice(0,row*3),b.array.slice(0,row*3));
 assert.notDeepEqual(b.array,c.array);
 for(const column of [0,36,72,108]){
   const i=15*row+column;
   assert.ok(Math.abs(a.getY(i)-b.getY(i))>.003);
 }
});

test('Simuna uses the historical parish layer and independent image attribution',async()=>{
 const {mapEditions}=await import('../public/library/map-editions.js');
 const {simunaHref,estonianTags,estonianLocator}=await import('../public/library/estonian-locality.js');
 const layer=mapEditions('estonia').parishes;
 const {features}=JSON.parse(readFileSync('public/library/'+layer.file+'.geo.json'));
 assert.equal(new Set(features.map(f=>f.properties.id)).size,106);
 const db={records:[]};addEstoniaRecords(db);
 const {source}=db.records.find(r=>r.id==='WW-EST-002');
 assert.equal(source.site_id,'rahvaroivas');
 assert.equal(features.find(f=>f.properties.id===source.parish).properties.nativeName,'Simuna kihelkond');
 assert.equal(simunaHref,'#/region/world-233-parish-simuna');
 const {parishArticle}=await import('../public/library/estonian-article.js');
 const nodes=JSON.parse(readFileSync('public/assets/node-styles/manifest.json')).entries;
 const page=key=>parishArticle(features.find(f=>f.properties.id===key).properties,db.records,nodes);
 const html=page('simuna');
 assert.match(html,/data-parish="simuna"/);
 assert.equal(new Set(features.map(f=>f.properties.governorate)).size,2);
 assert.equal(new Set(features.map(f=>f.properties.county)).size,10);
 assert.match(html,/Eestimaa.*Viru/);
 assert.match(page('ansekula'),/Liivimaa.*Saare/);
 assert.match(html,/WW-EST-002/);
 assert.match(html,/href="#\/asset\/node-simuna"/);
 assert.equal(html.match(/class="ethnic-part"/g).length,7);
 assert.doesNotMatch(page('iisaku'),/WW-EST-002|node-simuna/);
 assert.equal(estonianTags(true).match(/data-primary-tag/g).length,2);
 assert.match(estonianLocator(true),/estonia-parishes.svg#simuna/);
 assert.doesNotMatch(readFileSync('public/library/estonian-page.js','utf8'),/simuna-damask.png|WW-EST-002/);
});
