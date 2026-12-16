import {layout,tileCanvas} from './render.js';
import {ruleSettings} from './recipe.js';

// The widget and stage sample the same tile. Hold the magnification fixed
// throughout a drag so the handles follow the pointer one to one.
export function mountSpacing(host,read,signal,tune){
  let drag,frame,metrics;
  const control=key=>host.querySelector(`.ss-rule-options input[type=range][data-key="${key}"]`);
  function draw(){
    frame=0;
    const canvas=host.querySelector('canvas[data-spacing]');
    if(!canvas)return;
    const recipe=read(),tile=recipe.nodes.find(n=>n.id===canvas.dataset.spacing);
    const spec=layout(recipe,tile),{d,pitchX,pitchY}=spec;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const ctx=canvas.getContext('2d');
    ctx.scale(ratio,ratio);
    const aspect=d.h*tile.aspect/100;
    const unit=Math.min((w-52)/2.5,(h-36)/aspect/(d.band?1:2.5));
    const dx=unit*pitchX,dy=unit*aspect*pitchY;
    const x=(w-2.5*unit)/2,y=d.band?h/2:(h-2.5*unit*aspect)/2;
    metrics={canvas,x,y,dx,dy,unit,aspect,band:d.band};
    const bitmap=tileCanvas(spec,Math.min(1.5,unit*ratio/spec.period));
    const pat=ctx.createPattern(bitmap,'repeat');
    pat.setTransform(new DOMMatrix().translate(x-d.s[0]*dx,y-(d.band?.5:d.s[1])*dy)
      .scale(dx*spec.stride/bitmap.width,dy*spec.rows/bitmap.height));
    ctx.fillStyle=pat;ctx.fillRect(0,d.band?y-dy/2:0,w,d.band?dy:h);
    const accent=getComputedStyle(canvas).getPropertyValue('--indigo').trim();
    ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(x+dx,y);ctx.lineTo(x,y);
    if(!d.band)ctx.lineTo(x,y+dy);
    ctx.lineWidth=4;ctx.strokeStyle='white';ctx.stroke();
    ctx.lineWidth=1.6;ctx.strokeStyle=accent;ctx.stroke();
    if(!d.band){
      ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(x+dx,y);
      ctx.lineTo(x+dx,y+dy);ctx.lineTo(x,y+dy);
      ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
      ctx.strokeStyle=accent;ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);
    }
    function handle(u,v,glyph){
      ctx.fillStyle=accent;ctx.strokeStyle='white';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(u,v,glyph?10:4,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='white';ctx.font='bold 14px sans-serif';ctx.textAlign='center';
      ctx.textBaseline='middle';ctx.fillText(glyph,u,v);
    }
    handle(x,y,'');handle(x+dx,y,'↔');
    if(!d.band){handle(x,y+dy,'↕');handle(x+dx,y+dy,'⤢')}
  }
  function refresh(){
    if(!frame)frame=requestAnimationFrame(draw);
  }
  const observer=new ResizeObserver(refresh);
  observer.observe(host);
  signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(frame)},{once:true});
  host.addEventListener('pointerdown',e=>{
    if(!metrics||e.target!==metrics.canvas||drag||e.button!==0)return;
    const {canvas,x,y,dx,dy,band}=metrics,rect=canvas.getBoundingClientRect();
    const u=e.clientX-rect.left,v=e.clientY-rect.top;
    const dist=(a,b)=>Math.hypot(u-a,v-b);
    const right=dist(x+dx,y),below=dist(x,y+dy),both=dist(x+dx,y+dy);
    const axis=band?'X':Math.min(right,below)>=Math.min(20,both)?'XY':right<=below?'X':'Y';
    const tile=read().nodes.find(n=>n.id===canvas.dataset.spacing);
    drag={...metrics,axis,id:e.pointerId,u:e.clientX,v:e.clientY,initial:ruleSettings(tile)};
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  },{signal});
  host.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id||!drag.canvas.isConnected)return;
    for(const axis of drag.axis){
      const key='gap'+axis,input=control(key);
      const delta=axis==='X'?e.clientX-drag.u:(e.clientY-drag.v)/drag.aspect;
      const next=Math.round(drag.initial[key]+delta*100/drag.unit);
      const previous=input.value;
      input.value=String(next);
      if(input.value!==previous){tune(input,false);drag.changed=input}
    }
  },{signal});
  function finish(e){
    if(e.pointerId!==drag?.id)return;
    const {changed}=drag;drag=null;
    if(changed?.isConnected)tune(changed,true);
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(event,finish,{signal});
  return refresh;
}
