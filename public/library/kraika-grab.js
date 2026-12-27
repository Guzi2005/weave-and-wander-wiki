import * as T from '../vendor/three/build/three.module.js';

// Intersect in camera space, then pull in the model's rotating frame.
export function bindBand({canvas,camera},panel,getCloth,invalidate,signal,history){
 const ray=new T.Raycaster(),cursor=new T.Vector2(),plane=new T.Plane();
 const hit=new T.Vector3(),n=new T.Vector3(),offset=new T.Vector3();
 let drag=null;
 const opts={capture:true,passive:false,signal};
 function aim(e){
  const box=canvas.getBoundingClientRect();
  cursor.set(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height);
  camera.updateMatrixWorld();ray.setFromCamera(cursor,camera);
 }
 function stop(e){e.preventDefault();e.stopImmediatePropagation()}
 const hold=panel.querySelector('[name=hold]'),clear=panel.querySelector('[data-unpin]');
 function refresh(){clear.disabled=!getCloth()?.pins.size;invalidate()}
 function pull(e){
  aim(e);
  if(ray.ray.intersectPlane(plane,hit)){
   drag.cloth.move(drag.cloth.band.worldToLocal(hit).add(offset));invalidate();
  }
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||drag)return;
  const cloth=getCloth();
  if(!cloth)return;
  aim(e);cloth.band.updateWorldMatrix(true,false);
  const pick=ray.intersectObject(cloth.band,false)[0];
  if(!pick)return;
  plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(n),pick.point);
  const local=cloth.band.worldToLocal(hit.copy(pick.point));
  const indices=[pick.face.a,pick.face.b,pick.face.c].map(cloth.index);
  const i=indices.sort((a,b)=>cloth.x[a].distanceToSquared(local)-cloth.x[b].distanceToSquared(local))[0];
  const note=cloth.checkpoint();
  if(!cloth.start(i))return;
  history.push(note);if(history.length>20)history.shift();
  panel.querySelector("[data-undo]").disabled=false;
  offset.copy(cloth.x[i]).sub(local);
  stop(e);drag={id:e.pointerId,cloth,depth:0};
  canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';invalidate();
 },opts);
 canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  stop(e);pull(e);
 },opts);
 canvas.addEventListener('wheel',e=>{
  if(!drag)return;
  stop(e);
  const depth=T.MathUtils.clamp(drag.depth+Math.sign(e.deltaY)*.035,-.85,.85);
  plane.constant-=depth-drag.depth;drag.depth=depth;pull(e);
 },opts);
 function finish(e){
  if(drag?.id!==e.pointerId)return;
  stop(e);
  drag.cloth.release(e.type==='pointerup'&&(hold.checked||e.shiftKey),e.type==='pointerup');
  drag=null;canvas.style.cursor='';
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  refresh();
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,finish,opts);
 clear.onclick=()=>{getCloth()?.clear();refresh()};
}
