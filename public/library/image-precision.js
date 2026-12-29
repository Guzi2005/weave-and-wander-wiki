// Delay a track jump until release or motion. Holding still starts a relative
// scrub from the old value, including when pressing away from the thumb.
export const holdDelay=350;
export function wheelStep(e){
  if(!e.deltaY||e.ctrlKey||e.metaKey)return 0;
  return -Math.sign(e.deltaY)*(e.shiftKey?10:1);
}
// One continuous roll on the same control is a single undo step.
export function wheelGroup(){
  let part,time,token;
  return (id,now)=>{
    if(part!==id||now-time>300)token={};
    part=id;time=now;
    return token;
  };
}
export function bindPrecision(panel){
  const help='滚轮微调，按住片刻后左右拖动。Shift 加快';
  const wheel=wheelGroup();
  for(const el of panel.querySelectorAll('input[type=number],input[type=range]')){
    const range=el.type==='range';
    const target=(range||el.dataset.box)?el:el.nextElementSibling;
    const step=Number(target.step)||1;
    el.title=help;
    function set(value,gesture=drag){
      const n=Math.min(Number(target.max),Math.max(Number(target.min),value));
      const next=Number(n.toFixed(6));
      if(!Number.isFinite(next)||target.valueAsNumber===next)return;
      target.value=String(next);
      if(target.dataset.box)target.onchange(gesture);
      else target.oninput(gesture);
    }
    function done(){
      if(target.type==='range')target.onchange();
    }
    el.addEventListener('wheel',e=>{
      const delta=wheelStep(e);
      if(!delta)return;
      e.preventDefault();
      set(target.valueAsNumber+delta*step,wheel(target,e.timeStamp));done();
    },{passive:false});

    let drag;
    el.addEventListener('pointerdown',e=>{
      if(e.button||!e.isPrimary)return;
      if(range){
        e.preventDefault();
        el.focus({preventScroll:true});
      }
      const start=target.valueAsNumber;
      if(!Number.isFinite(start))return;
      drag={id:e.pointerId,start,x:e.clientX,y:e.clientY,rect:el.getBoundingClientRect()};
      if(range)el.setPointerCapture(e.pointerId);
      drag.timer=setTimeout(()=>{
        if(!el.isConnected||!drag)return;
        drag.fine=true;
        el.classList.add('it-fine');
        el.setPointerCapture(drag.id);
      },holdDelay);
    });
    function track(x){
      const t=Math.min(1,Math.max(0,(x-drag.rect.left-3)/Math.max(1,drag.rect.width-6)));
      set(+target.min+Math.round(t*(target.max-target.min)/step)*step);
    }
    el.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(drag.fine){
        e.preventDefault();
        set(drag.start+Math.trunc((Math.abs(dx)>=Math.abs(dy)?dx:-dy)/6)*step*(e.shiftKey?10:1));
      }else if(drag.tracking||Math.hypot(dx,dy)>4){
        clearTimeout(drag.timer);
        drag.tracking=true;
        if(range)track(e.clientX);
      }
    });
    function end(e){
      if(!drag||e.pointerId!==drag.id)return;
      clearTimeout(drag.timer);
      if(range&&!drag.fine&&e.type==='pointerup')track(e.clientX);
      if(range||drag.fine)done();
      drag=null;
      el.classList.remove('it-fine');
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture','pointerleave']){
      el.addEventListener(type,e=>{
        if(type!=='pointerleave'||!el.hasPointerCapture(e.pointerId))end(e);
      });
    }
    el.addEventListener('contextmenu',e=>{if(drag)e.preventDefault();});
  }
}
