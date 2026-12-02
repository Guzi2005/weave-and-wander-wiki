import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from '../public/vendor/three/build/three.module.js';
import {createHatTasselPhysics} from '../public/library/hat-tassel-physics.js';

function rope(count=7,spacing=.1,y=2){
 return Array.from({length:count},(_,i)=>new Vector3(i*spacing,y,0));
}

function copy(points){
 return points.map(point=>point.clone());
}

function distances(points){
 const result=[];
 for(let i=0;i<points.length-1;i++)result.push(points[i].distanceTo(points[i+1]));
 return result;
}

function assertFinite(points){
 for(const point of points){
  assert.ok(Number.isFinite(point.x),`non-finite x: ${point.x}`);
  assert.ok(Number.isFinite(point.y),`non-finite y: ${point.y}`);
  assert.ok(Number.isFinite(point.z),`non-finite z: ${point.z}`);
 }
}

function step(handle,seconds,delta=1/60){
 const count=Math.ceil(seconds/delta);
 for(let i=0;i<count;i++)handle.update(delta);
}

test('gravity makes a horizontal tassel droop and hang below its root anchor',()=>{
 const root=new Group();
 const points=rope();
 let current=null;
 const handle=createHatTasselPhysics(root,{
  points,radius:.008,gravity:9.81,damping:3,
  onUpdate(localPoints){current=copy(localPoints);},
 });
 step(handle,3);
 assert.ok(current,'onUpdate should run every frame, even with a still root');
 assertFinite(current);
 const tip=current.at(-1);
 assert.ok(tip.y<1.75,`tip should sag well below its initial y=2, got ${tip.y}`);
 assert.ok(tip.y>1.15,`tip should not stretch past the rope length, got ${tip.y}`);
 assert.ok(Math.hypot(tip.x,tip.z)<.12,`a settled tassel should hang under the anchor, got ${tip.x}, ${tip.z}`);
 assert.ok(current[0].distanceTo(points[0])<1e-9,'the first point must remain the fixed local anchor');
 handle.dispose();
});

test('distance constraints approximately conserve every segment length',()=>{
 const root=new Group();
 const points=rope(9,.07);
 const rest=distances(points);
 let current=null;
 const handle=createHatTasselPhysics(root,{
  points,radius:.006,gravity:9.81,damping:.06,
  onUpdate(localPoints){current=copy(localPoints);},
 });
 step(handle,3.5);
 for(const [i,distance] of distances(current).entries()){
  assert.ok(Math.abs(distance-rest[i])<=rest[i]*.03+1e-4,
   `segment ${i} length ${distance} drifted from rest ${rest[i]}`);
 }
 handle.dispose();
});

test('rotating the root produces a finite inertial response different from a still root',()=>{
 const staticRoot=new Group();
 const rotatingRoot=new Group();
 const points=rope(9,.07);
 let still=null,swinging=null;
 const stillHandle=createHatTasselPhysics(staticRoot,{
  points,radius:.006,gravity:9.81,damping:3,
  onUpdate(localPoints){still=copy(localPoints);},
 });
 const swingingHandle=createHatTasselPhysics(rotatingRoot,{
  points,radius:.006,gravity:9.81,damping:3,
  onUpdate(localPoints){swinging=copy(localPoints);},
 });
 step(stillHandle,1.5);
 step(swingingHandle,1.5);
 for(let i=0;i<48;i++){
  rotatingRoot.rotation.z+=.05;
  stillHandle.update(1/60);
  swingingHandle.update(1/60);
 }
 assertFinite(still);
 assertFinite(swinging);
 let difference=0;
 for(let i=0;i<points.length;i++)difference=Math.max(difference,still[i].distanceTo(swinging[i]));
 assert.ok(difference>.05,`root rotation should leave an inertial lag, max local difference ${difference}`);
 for(const point of swinging)assert.ok(point.length()<10,'inertial response should stay bounded');
 assert.ok(swinging[0].distanceTo(points[0])<1e-9,'rotating root anchor must stay pinned in local space');
 stillHandle.dispose();
 swingingHandle.dispose();
});

test('reset restores the configured local pose under the current root transform',()=>{
 const root=new Group();
 root.position.set(.2,.3,0);
 root.rotation.z=.27;
 const points=rope();
 let current=null;
 const handle=createHatTasselPhysics(root,{
  points,radius:.008,gravity:9.81,damping:3,
  onUpdate(localPoints){current=copy(localPoints);},
 });
 step(handle,1.5);
 root.rotation.z+=.6;
 handle.update(1/60);
 assert.ok(current[2].distanceTo(points[2])>.02,'the tassel should have moved before resetting');
 handle.update(1/60,{reset:true});
 for(let i=0;i<points.length;i++){
  assert.ok(current[i].distanceTo(points[i])<1e-9,
   `reset should restore point ${i}, got ${current[i].toArray()} vs ${points[i].toArray()}`);
 }
 handle.update(1/60);
 assertFinite(current);
 handle.dispose();
});

test('collision projections stay in local space and keep the tassel outside the obstacle',()=>{
 const root=new Group();
 const points=rope(9,.08);
 const center=new Vector3(0,1.65,0);
 const obstacleRadius=.18;
 let current=null,seenRadius=null;
 const handle=createHatTasselPhysics(root,{
  points,radius:.01,gravity:9.81,damping:3,
  collision(localPoint,radius){
   seenRadius=radius;
   const dx=localPoint.x-center.x,dy=localPoint.y-center.y,dz=localPoint.z-center.z;
   const distance=Math.hypot(dx,dy,dz),minimum=obstacleRadius+radius;
   if(distance>=minimum)return localPoint.clone();
   if(distance<1e-9)return center.clone().add(new Vector3(minimum,0,0));
   return center.clone().add(new Vector3(dx,dy,dz).multiplyScalar(minimum/distance));
  },
  onUpdate(localPoints){current=copy(localPoints);},
 });
 step(handle,3);
 assert.equal(seenRadius,.01,'collision should receive the configured node radius');
 for(let i=1;i<current.length;i++){
  assert.ok(current[i].distanceTo(center)>=obstacleRadius+.01-.002,
   `point ${i} penetrated the local obstacle`);
 }
 handle.dispose();
});

test('dispose stops updates and callbacks, and a huge delta stays finite',()=>{
 const root=new Group();
 const points=rope();
 let calls=0,collisionCalls=0,current=null;
 const handle=createHatTasselPhysics(root,{
  points,radius:.008,gravity:9.81,damping:3,
  collision(localPoint){collisionCalls++;return localPoint.clone();},
  onUpdate(localPoints){calls++;current=copy(localPoints);},
 });
 handle.update(60);
 assertFinite(current);
 handle.update(1/60);
 const beforeDispose=calls;
 const collisionsBeforeDispose=collisionCalls;
 handle.dispose();
 handle.update(1/60);
 handle.update(1/60,{reset:true});
 assert.equal(calls,beforeDispose,'onUpdate must not run after dispose');
 assert.equal(collisionCalls,collisionsBeforeDispose,'collision must not run after dispose');
});
