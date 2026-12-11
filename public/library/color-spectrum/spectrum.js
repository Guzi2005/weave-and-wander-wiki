// Adapted from IrisVista/src/pages/ColorSpectrum/ColorSpectrumPage.tsx.
// Original dictionary order (zhongguose.com, zerosoul/chinese-colors and npm:chinese-colors).
import colors from './colors.json' with {type:'json'};

const count=colors.length, step=2*Math.PI/count;
const wrap=i=>((i%count)+count)%count;
const initial=colors.findIndex(c=>c.hex==='#1772B4');
const rgb=colors.map(({hex})=>hex.slice(1).match(/../g).map(c=>parseInt(c,16)));

export function mountSpectrum(dialog,signal){
  const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');
  const name=dialog.querySelector('[data-name]'),hex=dialog.querySelector('[data-hex]');
  const status=dialog.querySelector('[role=status]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  dialog.querySelector('[data-count]').textContent=count;
  dialog.showModal();
  let width,height,frame=0,feedback,drag,spin;
  let position=initial,target=initial,shown=-1;
  const background=rgb[initial].slice();
  function schedule(){
    if(!frame&&!signal.aborted)frame=requestAnimationFrame(paint);
  }
  function resize(){
    const rect=canvas.getBoundingClientRect(),scale=window.devicePixelRatio||1;
    width=rect.width;height=rect.height;
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    schedule();
  }
  function paint(time){
    frame=0;
    if(!width||!height)return;
    if(spin){
      const t=Math.min(1,Math.max(0,(time-spin.start)/spin.duration));
      position=spin.from+(target-spin.from)*(1-(1-t)**3);
      if(t>=1)spin=null;
    }else{
      position+=reduced.matches?target-position:(target-position)*(drag ? .52 : .19);
      if(Math.abs(target-position)<.002)position=target;
    }
    const index=wrap(Math.round(position));
    if(shown!==index){
      shown=index;
      name.textContent=colors[index].name;
      hex.textContent=colors[index].hex;
      status.textContent='';
    }
    let settling=false;
    const channels=background.map((value,k)=>{
      const delta=rgb[index][k]-value;
      if(Math.abs(delta)>.5&&!reduced.matches)settling=true;
      background[k]=value+delta*(reduced.matches?1:spin ? .08 : .27);
      return Math.round(background[k]);
    });
    const [r,g,b]=channels,light=.299*r+.587*g+.114*b>145;
    dialog.classList.toggle('iv-light',light);
    ctx.fillStyle='rgb('+channels.join(',')+')';
    ctx.fillRect(0,0,width,height);
    const x=width/2,y=height*1.55,outer=height*1.45,inner=height*.97;
    // Only draw the arc that can reach the viewport. Position is measured
    // in colour steps, with the pointer resting at the centre of a swatch.
    const half=Math.ceil(Math.atan2(x,y-height)/step)+2;
    ctx.save();
    ctx.translate(x,y);
    ctx.lineWidth=.8;
    for(let i=Math.floor(position)-half;i<=Math.ceil(position)+half;i++){
      const a=-Math.PI/2+(i-position-.5)*step;
      ctx.beginPath();
      ctx.arc(0,0,outer,a,a+step);
      ctx.arc(0,0,inner,a+step,a,true);
      ctx.closePath();
      ctx.fillStyle=colors[wrap(i)].hex;
      ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,.15)';
      ctx.stroke();
    }
    ctx.restore();
    const top=y-outer+4;
    ctx.beginPath();
    ctx.moveTo(x-10,top);ctx.lineTo(x+10,top);ctx.lineTo(x,top+16);ctx.closePath();
    ctx.fillStyle=light?'#111':'#fff';ctx.fill();
    ctx.strokeStyle='rgb('+channels.join(',')+')';ctx.lineWidth=2;ctx.stroke();
    if(spin||position!==target||settling)schedule();
  }
  function stopSpin(){
    if(spin){spin=null;target=Math.round(position);}
  }
  function randomize(){
    const from=position;
    target=Math.floor(Math.random()*count);
    if(!reduced.matches){
      target-=count*(3+Math.floor(Math.random()*4)+Math.ceil((target-from)/count));
      spin={from,start:performance.now(),duration:1800+600*Math.random()};
    }
    schedule();
  }
  function advance(n){
    stopSpin();
    target=Math.round(target)+n;
    schedule();
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    if(!drag)advance(-Math.sign(e.deltaY||e.deltaX));
  },{passive:false,signal});
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    stopSpin();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:position,moved:false};
    canvas.setPointerCapture(e.pointerId);
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved&&Math.hypot(dx,e.clientY-drag.y)<4)return;
    drag.moved=true;
    target=drag.from-dx*.005/step;
    schedule();
  },{signal});
  function release(e){
    if(e.pointerId!==drag?.id)return;
    const tap=!drag.moved&&e.type==='pointerup';
    drag=null;
    if(tap)randomize();else advance(0);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release,{signal});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();advance(e.key==='ArrowRight'?1:-1);
    }else if(e.target===canvas&&(e.key===' '||e.key==='Enter')){
      e.preventDefault();if(!e.repeat)randomize();
    }
  },{signal});
  dialog.addEventListener('cancel',e=>{
    e.preventDefault();location.hash='/assets?type=colors';
  },{signal});
  for(const button of [name,hex])button.addEventListener('click',async()=>{
    const value=button.textContent;
    try{
      await navigator.clipboard.writeText(value);
      if(signal.aborted||value!==button.textContent)return;
      status.textContent='已复制到剪贴板';
    }catch{
      const range=document.createRange();range.selectNodeContents(button);
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
      status.textContent='已选中，请手动复制';
    }
    clearTimeout(feedback);
    feedback=setTimeout(()=>{status.textContent='';},1400);
  },{signal});
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  signal.addEventListener('abort',()=>{
    observer.disconnect();cancelAnimationFrame(frame);clearTimeout(feedback);dialog.close();
  },{once:true});
}
