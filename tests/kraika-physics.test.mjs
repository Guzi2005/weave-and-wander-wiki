import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {contacts} from '../public/library/kraika-cloth.js';
import {uaDress} from '../public/library/ua-dress.js';

test('非相邻带面受压与小步越面后，抓点按前一帧穿压关系退回原侧',()=>{
 const x=Array.from({length:16},(_,i)=>new Vector3(i,1,1));
 x[0].set(-.02,0,-.02);x[1].set(.02,0,-.02);x[2].set(0,0,.02);
 x[15].set(0,.007,0);
 const old=x.map(v=>v.clone()),c=contacts(x,old,5,[[0,1,2]]);
 x[15].y=-.002;
 assert.equal(c.detect(),1);
 const m=x.map((v,i)=>i===15?1:0);
 for(let i=0;i<5;i++)c.project(m);
 assert.ok(x[15].y>.0108);
 assert.equal(x[1].y,0);
});
test('自由带尾在前后方向交叉，换手固定、还原、释放后继续下落',()=>{
 const band=uaDress('kraika',{uaTie:'4'}),c=band.userData.cloth;
 const run=(n)=>{for(let j=0;j<n;j++)band.userData.advance(1/90,0,false)};
 run(24);
 const initial=c.checkpoint();
 assert.ok(c.start(2));
 const target=new Vector3(.28,1.22,.56);
 c.move(target);run(85);c.release(true);run(8);
 assert.ok(c.x[2].distanceTo(target)<.02);
 const held=c.checkpoint(),saved=c.snapshot();
 assert.ok(c.start(c.x.length-3));c.move(new Vector3(-.18,1.1,.46));run(55);c.release(true);
 assert.equal(c.pins.size,2);assert.ok(c.x[2].distanceTo(target)<.02);
 assert.ok(c.restore(JSON.parse(JSON.stringify(held))));assert.equal(c.pins.size,1);
 assert.equal(c.restore({...held,pins:[99999]}),false);
 run(6);assert.ok(c.x[2].distanceTo(target)<.02);
 c.clear();run(35);assert.ok(c.x[2].y<1.15);
 assert.ok(c.restore(saved));assert.ok(c.restore(initial));
 assert.equal(c.restore([Infinity]),false);
});
test('同一终止角度下，急转、刹停和反转产生与静置不同的布带惯性',()=>{
 const a=uaDress('kraika',{uaTie:'4'}),b=uaDress('kraika',{uaTie:'4'});
 for(let j=0;j<80;j++){
  a.userData.advance(1/90,j<40?0:j<55?.04:j<70?-.04:0,false);
  b.userData.advance(1/90,0,false);
 }
 // Sample ten ticks after braking. The tip passes through neutral near the reversal.
 const point=a.userData.cloth.x[2];
 assert.ok(point.distanceTo(b.userData.cloth.x[2])>.02);
 const prev=point.clone();a.userData.advance(1/60,0,false);
 assert.ok(prev.distanceTo(point)>.0001);
 assert.ok(a.userData.cloth.snapshot().every(Number.isFinite));
});

test('腰前松手沿外侧上提、内穿、从下缘引出，撤回能中断引导',()=>{
 const band=uaDress('kraika',{uaTie:'4'}),c=band.userData.cloth;
 const run=n=>{while(n--)band.userData.advance(1/90,0,false)};
 const initial=c.checkpoint();
 function pull(){
  assert.ok(c.start(2));c.move(new Vector3(.08,1.52,.4));run(85);
  assert.match(c.hint(),/松手/);c.release(false);
 }
 pull();run(15);assert.ok(c.restore(initial));assert.equal(c.hint(),'');
 pull();
 const samples=[];
 for(let i=0;i<210;i++){run(1);samples.push(c.x[2].clone())}
 const over=samples.findIndex(v=>v.y>1.64);
 const inside=samples.findIndex((v,i)=>i>over&&v.z<.27&&Math.abs(v.y-1.52)<.025);
 assert.ok(over>0&&inside>over);
 assert.ok(samples.at(-1).y<1.32&&samples.at(-1).z>.31);
 assert.equal(c.pins.size,0);assert.equal(c.hint(),'');
});

test('小人加载时通用服装惯性不替换织腰带的实时顶点',async()=>{
 const {createWearableLag}=await import('../public/library/wearable-lag.js');
 const {Group}=await import('../public/vendor/three/build/three.module.js');
 const root=new Group(),skirt=new Group(),band=uaDress('kraika');
 skirt.name='LongSkirt';root.add(skirt,band);
 const mesh=band.userData.cloth.band,geo=mesh.geometry;
 createWearableLag(root);
 assert.equal(mesh.geometry,geo);
});

test('薄带快速跨过接触层后退回原侧，摩擦抑制切向滑移',()=>{
 function slip(uaFriction){
  const x=Array.from({length:16},(_,i)=>new Vector3(i,1,1));
  x[0].set(-.04,0,-.04);x[1].set(.04,0,-.04);x[2].set(0,0,.04);
  x[15].set(0,.006,0);
  const old=x.map(v=>v.clone()),c=contacts(x,old,5,[[0,1,2]],{uaThickness:.005,uaFriction});
  x[15].set(.006,-.008,0);
  assert.equal(c.detect(),1);
  const m=x.map((v,i)=>i===15?1:0);
  for(let i=0;i<5;i++)c.project(m);
  assert.ok(x[15].y>.0049);
  return x[15].x;
 }
 assert.ok(slip(.85)<slip(.05));
});
test('五种系法正反面间距与带厚一致，折返和急停时保持有限坐标',()=>{
 for(let uaTie=0;uaTie<5;uaTie++){
  const depth=uaTie%2?.005:.016;
  const o=uaDress('kraika',{uaTie,uaThickness:depth,uaWidth:1.22});
  for(let i=0;i<22;i++)o.userData.advance(1/60,i<9?.07:i<16?-.07:0);
  const band=o.children[0],a=band.geometry.attributes.position,b=band.children[0].geometry.attributes.position;
  assert.ok(band.children[1].geometry.attributes.position.array.every(Number.isFinite));
  const v=new Vector3(),w=new Vector3();
  for(let i=0;i<a.count;i++)assert.ok(Math.abs(v.fromBufferAttribute(a,i).distanceTo(w.fromBufferAttribute(b,i))-depth)<1e-5);
 }
});
