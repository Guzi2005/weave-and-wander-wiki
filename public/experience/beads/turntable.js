import {guardPreview} from '../../library/preview-input.js';
// Pan offsets are fractions of the viewport's short side. Keep the point
// under the wheel or pinch centroid fixed as magnification changes.
export function zoomAt(camera,zoom,x=0,y=0,dx=0,dy=0){
  const next=Math.max(1,Math.min(12,zoom)),ratio=next/camera.zoom;
  const limit=(next-1)*.39+(camera.freePan ? .45 : 0);
  const offset=(pan,anchor,delta)=>Math.max(-limit,Math.min(limit,anchor+(pan-anchor)*ratio+delta));
  camera.panX=offset(camera.panX,x,dx);
  camera.panY=offset(camera.panY,y,dy);
  camera.zoom=next;
}
export function mountTurntable(stage,signal,render){
  const canvas=stage.querySelector('canvas'),pointers=new Map();
  guardPreview(canvas,{signal});
  const camera={zoom:1,panX:0,panY:0,yaw:0,pitch:.13,perspective:.018,freePan:true};
  const update=quick=>{
    stage.querySelector('[data-zoom=reset]').textContent=Number(camera.zoom.toFixed(2))+'×';
    stage.querySelector('[data-zoom=out]').disabled=camera.zoom===1;
    stage.querySelector('[data-zoom=in]').disabled=camera.zoom===12;
    render(quick);
  };
  function reset(){
    camera.panX=camera.panY=0;zoomAt(camera,1);camera.yaw=0;camera.pitch=.13;update(false);
  }
  const side=()=>Math.max(1,Math.min(canvas.clientWidth,canvas.clientHeight));
  const point=e=>{
    const rect=canvas.getBoundingClientRect(),s=side();
    return {x:(e.clientX-rect.left-rect.width/2)/s,y:(e.clientY-rect.top-rect.height/2)/s};
  };
  stage.addEventListener('wheel',e=>{
    e.preventDefault();
    const {x,y}=point(e),delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?side():1);
    zoomAt(camera,camera.zoom*Math.exp(-delta*(e.ctrlKey?.008:.0019)),x,y);
    update(true);
  },{signal,passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(e.button>1||pointers.size>=2)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);
    if(!old)return;
    const p=point(e),dx=p.x-old.x,dy=p.y-old.y;
    pointers.set(e.pointerId,p);
    if(pointers.size===2){
      const other=[...pointers.values()].find(v=>v!==p);
      const distance=q=>Math.max(.01,Math.hypot(other.x-q.x,other.y-q.y));
      zoomAt(camera,camera.zoom*distance(p)/distance(old),(old.x+other.x)/2,(old.y+other.y)/2,dx/2,dy/2);
    }else if(stage.classList.contains('panning')||e.shiftKey||e.buttons===4)zoomAt(camera,camera.zoom,0,0,dx,dy);
    else{
      camera.yaw+=dx*3.4/camera.zoom;
      camera.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,camera.pitch-dy*3.4/camera.zoom));
    }
    update(true);
  },{signal});
  const release=e=>{if(pointers.delete(e.pointerId)&&!pointers.size)update(false);};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release,{signal});
  canvas.addEventListener('dblclick',reset,{signal});
  stage.addEventListener('click',e=>{
    const view=e.target.closest('[data-view]')?.dataset.view;
    if(view==='pan'){
      e.target.setAttribute('aria-pressed',String(stage.classList.toggle('panning')));return;
    }
    if(view){
      camera.yaw=view==='side'?Math.PI/2:0;
      camera.pitch=view==='top'?Math.PI/2:0;
      update(false);return;
    }
    const op=e.target.closest('[data-zoom]')?.dataset.zoom;
    if(!op)return;
    if(op==='reset')return reset();
    zoomAt(camera,camera.zoom*(op==='in'?1.4:1/1.4));update(true);
  },{signal});
  return camera;
}
