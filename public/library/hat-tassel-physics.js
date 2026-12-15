import {Matrix4,Vector3} from '../vendor/three/build/three.module.js';

// Fixed step keeps the simulation identical no matter how often the viewer
// paints. The cap prevents a backgrounded tab from trying to catch up a huge
// frame delta in one go.
const STEP=1/120;
const MAX_SUBSTEPS=8;
const ITERATIONS=10;
const MAX_SPEED=25;
const EPSILON=1e-9;

function toVector(value){
 if(value?.isVector3)return value.clone();
 if(Array.isArray(value)&&value.length>=3)return new Vector3(Number(value[0]),Number(value[1]),Number(value[2]));
 if(value&&Number.isFinite(value.x)&&Number.isFinite(value.y)&&Number.isFinite(value.z))return new Vector3(value.x,value.y,value.z);
 throw new TypeError('hat tassel points must be THREE.Vector3-compatible values');
}

function numberOr(value,fallback){
 const number=Number(value);
 return Number.isFinite(number)?number:fallback;
}

// World-space Verlet integration with the anchor pinned to a moving object.
// The secured cord segment follows the root transform; free nodes keep their
// world-space momentum, so rotating or translating the hat produces real
// inertia instead of a scripted sine wave.
export function createHatTasselPhysics(root,config={}){
 if(!root||typeof root.updateWorldMatrix!=='function'||!root.matrixWorld)throw new TypeError('hat tassel physics needs a THREE.Object3D root');
 const source=config.points;
 if(!Array.isArray(source)||source.length<2)throw new TypeError('hat tassel physics needs at least two points');
 const initialLocal=source.map(toVector);
 const count=initialLocal.length;
 const pinnedCount=Math.max(1,Math.min(count-1,Math.floor(numberOr(config.pinnedCount,1))));
 const radius=Math.max(0,numberOr(config.radius,.01));
 // Optional transverse bend resistance of a lock laid against a tilted
 // crown. Free ends still fall under gravity and trail the moving root.
 const bend=typeof config.bend==='function'?config.bend:null;
 const gravity=-Math.abs(numberOr(config.gravity,9.81));
 const damping=Math.max(0,numberOr(config.damping,3));
 const collision=typeof config.collision==='function'?config.collision:null;
 let onUpdate=typeof config.onUpdate==='function'?config.onUpdate:null;

 const world=initialLocal.map(()=>new Vector3());
 const previous=initialLocal.map(()=>new Vector3());
 const restLength=new Float64Array(count-1);
 const anchorWorld=new Vector3();
 const inverseRoot=new Matrix4();
 const probe=new Vector3();
 const correction=new Vector3();
 let accumulator=0;
 let disposed=false;

 root.updateWorldMatrix(true,false);
 for(let i=0;i<count;i++){
  world[i].copy(initialLocal[i]).applyMatrix4(root.matrixWorld);
  previous[i].copy(world[i]);
 }
 for(let i=0;i<count-1;i++)restLength[i]=world[i].distanceTo(world[i+1]);

 function syncAnchor(){
  for(let i=0;i<pinnedCount;i++){
   anchorWorld.copy(initialLocal[i]).applyMatrix4(root.matrixWorld);
   world[i].copy(anchorWorld);previous[i].copy(anchorWorld);
  }
 }

 function resetState(){
  for(let i=0;i<count;i++){
   world[i].copy(initialLocal[i]).applyMatrix4(root.matrixWorld);
   previous[i].copy(world[i]);
  }
  accumulator=0;
 }

 function solveDistances(reverse){
  for(let step=0;step<count-1;step++){
   const i=reverse?count-2-step:step;
   if(i<pinnedCount-1)continue;
   const a=world[i],b=world[i+1];
   const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
   const distance=Math.hypot(dx,dy,dz);
   if(distance<EPSILON)continue;
   const difference=(distance-restLength[i])/distance;
   if(i===pinnedCount-1){
    // The last secured node is pinned to the hat and must not move.
    b.x-=dx*difference;b.y-=dy*difference;b.z-=dz*difference;
   }else{
    const half=difference*.5;
    a.x+=dx*half;a.y+=dy*half;a.z+=dz*half;
    b.x-=dx*half;b.y-=dy*half;b.z-=dz*half;
   }
  }
 }

 function projectCollisions(){
  if(!collision)return;
  const matrix=root.matrixWorld.elements;
  for(let i=pinnedCount;i<count;i++){
   probe.copy(world[i]).applyMatrix4(inverseRoot);
   const fix=collision(probe,radius);
   if(!fix||!Number.isFinite(fix.x)||!Number.isFinite(fix.y)||!Number.isFinite(fix.z))continue;
   // The callback works in root-local space; rotate/scale the correction
   // back into world space without applying the root translation again.
   correction.set(
    matrix[0]*(fix.x-probe.x)+matrix[4]*(fix.y-probe.y)+matrix[8]*(fix.z-probe.z),
    matrix[1]*(fix.x-probe.x)+matrix[5]*(fix.y-probe.y)+matrix[9]*(fix.z-probe.z),
    matrix[2]*(fix.x-probe.x)+matrix[6]*(fix.y-probe.y)+matrix[10]*(fix.z-probe.z),
   );
   world[i].add(correction);
  }
 }

 function substep(h){
  const drag=Math.exp(-damping*h);
  const gravityStep=gravity*h*h;
  const maxDisplacement=MAX_SPEED*h;
  for(let i=pinnedCount;i<count;i++){
   const point=world[i],last=previous[i];
   let vx=(point.x-last.x)*drag;
   let vy=(point.y-last.y)*drag;
   let vz=(point.z-last.z)*drag;
   last.copy(point);
   let dx=vx,dy=vy+gravityStep,dz=vz;
   if(bend){
    probe.copy(point).applyMatrix4(inverseRoot);
    const force=bend(probe,initialLocal[i],i/(count-1));
    const m=root.matrixWorld.elements;
    dx+=h*h*(m[0]*force.x+m[4]*force.y+m[8]*force.z);
    dy+=h*h*(m[1]*force.x+m[5]*force.y+m[9]*force.z);
    dz+=h*h*(m[2]*force.x+m[6]*force.y+m[10]*force.z);
   }
   const displacement=Math.hypot(dx,dy,dz);
   if(displacement>maxDisplacement){
    const scale=maxDisplacement/displacement;
    dx*=scale;dy*=scale;dz*=scale;
   }
   point.set(last.x+dx,last.y+dy,last.z+dz);
  }
  // Interleave length and collision projections. The last projection is a
  // collision, so a tassel can never finish a substep inside the hat.
  for(let iteration=0;iteration<ITERATIONS;iteration++){
   solveDistances(iteration%2===1);
   projectCollisions();
  }
 }

 function emit(){
  if(disposed||!onUpdate)return;
  inverseRoot.copy(root.matrixWorld).invert();
  const localPoints=new Array(count);
  for(let i=0;i<count;i++)localPoints[i]=world[i].clone().applyMatrix4(inverseRoot);
  onUpdate(localPoints);
 }

 function update(delta,options={}){
  if(disposed)return;
  root.updateWorldMatrix(true,false);
  inverseRoot.copy(root.matrixWorld).invert();
  if(options?.reset===true){
   resetState();
   emit();
   return;
  }
  syncAnchor();
  let seconds=Number(delta);
  if(!Number.isFinite(seconds)||seconds<=0){
   emit();
   return;
  }
  // A stale tab may hand us seconds instead of milliseconds. Simulate at most
  // eight fixed steps and drop the rest instead of building a catch-up spiral.
  seconds=Math.min(seconds,STEP*MAX_SUBSTEPS);
  accumulator+=seconds;
  let steps=0;
  while(accumulator>=STEP-EPSILON&&steps<MAX_SUBSTEPS){
   substep(STEP);
   accumulator-=STEP;
   steps++;
  }
  if(steps===MAX_SUBSTEPS||accumulator<0)accumulator=0;
  emit();
 }

 function dispose(){
  disposed=true;
  onUpdate=null;
 }

 return {update,dispose};
}
