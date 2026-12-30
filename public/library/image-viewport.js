// View transforms live entirely outside image state, undo history and export.
// The canvas stays centred by the grid. All tools read its transformed DOMRect.
export function bindImageViewport(dialog,canvas,positionCrop,detail){
  const stage=canvas.parentElement,fit=stage.querySelector('[data-fit]');
  const proof=dialog.querySelector('[data-zoom]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let scale=1,x=0,y=0,goal=1,tx=0,ty=0,frame=0,last=0,pan,timer;
  const bound=(size,extent)=>Math.max(size/2,(size+extent)/2-32);
  function draw(){
    // Leave enough of each edge in reach even on very narrow panoramas.
    const w=stage.clientWidth,h=stage.clientHeight;
    const limitX=bound(w,canvas.offsetWidth*scale),limitY=bound(h,canvas.offsetHeight*scale);
    x=Math.max(-limitX,Math.min(limitX,x));
    y=Math.max(-limitY,Math.min(limitY,y));
    canvas.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    const home=scale===1&&!x&&!y;
    const label='视图 '+Math.round(scale*100)+'%';
    if(fit.textContent!==label)fit.textContent=label;
    if(fit.disabled!==home){
      fit.disabled=home;
      if(proof)proof.textContent=home?'放大齿孔':'适应窗口';
    }
    positionCrop();
  }
  function settle(){
    cancelAnimationFrame(frame);frame=0;
    goal=scale;tx=x;ty=y;
    clearTimeout(timer);
    timer=setTimeout(()=>detail(scale>1.05),100);
  }
  function animate(now){
    const mix=reduced.matches?1:1-Math.exp(-Math.max(1,now-last)/45);
    last=now;
    const done=mix===1||Math.abs(goal-scale)<.0005&&Math.hypot(tx-x,ty-y)<.15;
    scale=done?goal:scale+(goal-scale)*mix;
    x=done?tx:x+(tx-x)*mix;
    y=done?ty:y+(ty-y)*mix;
    draw();
    if(done)settle();
    else frame=requestAnimationFrame(animate);
  }
  function zoom(next,dx=0,dy=0){
    const ratio=next/goal;
    // Keep the image point under the cursor fixed, including after a pan.
    tx=dx+(tx-dx)*ratio;
    ty=dy+(ty-dy)*ratio;
    goal=next;
    clearTimeout(timer);
    if(!frame){
      last=performance.now();
      frame=requestAnimationFrame(animate);
    }
  }
  function reset(){
    scale=1;x=y=0;
    settle();draw();
  }
  fit.onclick=reset;
  if(proof)proof.onclick=()=>fit.disabled?zoom(3):reset();
  stage.addEventListener('wheel',e=>{
    if(e.defaultPrevented)return;
    e.preventDefault();e.stopPropagation();
    if(!e.deltaY||e.buttons||pan)return;
    const area=stage.getBoundingClientRect();
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?area.height:1);
    const factor=Math.exp(Math.max(-.5,Math.min(.5,-pixels*(e.ctrlKey ? .01 : .002))));
    zoom(Math.min(32,Math.max(.25,goal*factor)),
      e.clientX-area.left-area.width/2,e.clientY-area.top-area.height/2);
  },{passive:false});
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    // Do not move the preview underneath a new brush stroke or crop gesture.
    if(frame)settle();
    if(e.button!==2)return;
    e.preventDefault();e.stopImmediatePropagation();
    stage.setPointerCapture(e.pointerId);
    pan={id:e.pointerId,dx:e.clientX-x,dy:e.clientY-y};
    stage.classList.add('it-panning');
  },true);
  function release(e){
    if(!pan||pan.id!==e.pointerId)return;
    pan=null;
    stage.classList.remove('it-panning');
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
  }
  stage.addEventListener('pointermove',e=>{
    if(pan?.id!==e.pointerId)return;
    e.stopImmediatePropagation();
    if(!(e.buttons&2)){release(e);return;}
    x=e.clientX-pan.dx;y=e.clientY-pan.dy;
    draw();tx=x;ty=y;
  },true);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,release);
  const resize=new ResizeObserver(()=>{
    if(!dialog.open)return;
    draw();
    if(!frame){tx=x;ty=y;}
  });
  resize.observe(stage);
  resize.observe(canvas);
  dialog.addEventListener('close',()=>{
    resize.disconnect();clearTimeout(timer);cancelAnimationFrame(frame);
  },{once:true});
  draw();
  return {reset};
}
