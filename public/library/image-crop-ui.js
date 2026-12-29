import {cropBox,cropField,dragBox,hitBox,maxRadius,reuseCrop,sameBox} from './image-crop.js';
import {holdDelay,wheelGroup,wheelStep} from './image-precision.js';

const edges={nw:'左上角',n:'上边',ne:'右上角',e:'右边',se:'右下角',s:'下边',sw:'左下角',w:'左边'};
const key='wiki.image-tools.crop.v1';
function previous(){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
export function rememberCrop(settings){
  if(settings)try{localStorage.setItem(key,JSON.stringify(settings));}catch{/* Storage is optional. */}
}

export function cropControls(dialog,canvas,read,change){
  const $=s=>dialog.querySelector(s),stage=canvas.parentElement;
  const overlay=document.createElement('div');
  overlay.className='it-overlay';
  overlay.innerHTML='<div class="it-shade"><div class="it-outline"></div></div>'+
    Object.entries(edges).map(([id,label])=>`<button type="button" data-edge="${id}" aria-label="调整${label}" title="${label}，方向键或滚轮微调"></button>`).join('')+
    '<div class="it-lens" hidden><canvas width="120" height="120"></canvas></div>';
  stage.append(overlay);
  const handles=Array.from(overlay.querySelectorAll('[data-edge]'));
  const lens=overlay.querySelector('.it-lens'),magnifier=lens.firstChild;
  const inputs=Array.from(dialog.querySelectorAll('[data-box]'));
  const radius=$('[data-key=radius]'),recent=$('[data-recent]');
  const active=()=>dialog.dataset.tool==='crop';
  const wheel=wheelGroup();
  let drag,last=previous();
  function present(){
    if(!active()||!dialog.open)return;
    const {frame,box}=read();
    const rect=canvas.getBoundingClientRect(),area=stage.getBoundingClientRect();
    const kx=rect.width/frame.w,ky=rect.height/frame.h;
    const left=(box.x-frame.x)*kx,top=(box.y-frame.y)*ky,w=box.w*kx,h=box.h*ky;
    Object.assign(overlay.style,{left:rect.left-area.left+stage.scrollLeft+'px',top:rect.top-area.top+stage.scrollTop+'px',
      width:rect.width+'px',height:rect.height+'px'});
    Object.assign(overlay.querySelector('.it-outline').style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px',
      borderRadius:(box.radius||0)*kx+'px / '+(box.radius||0)*ky+'px'});
    for(const el of handles){
      const edge=el.dataset.edge;
      el.style.left=left+(edge.includes('w')?0:edge.includes('e')?w:w/2)+'px';
      el.style.top=top+(edge.includes('n')?0:edge.includes('s')?h:h/2)+'px';
      el.hidden=(w<48&&edge.length===1&&!edge.match(/[ew]/))||(h<48&&edge.length===1&&!edge.match(/[ns]/));
    }
    for(const input of inputs){
      const k=input.dataset.box;
      input.value=box[k]-(k==='x'||k==='y'?frame[k]:0);
      input.max={x:frame.w-1,y:frame.h-1,w:frame.w+frame.x-box.x,h:frame.h+frame.y-box.y}[k];
    }
    const number=radius.previousElementSibling;
    number.max=radius.max=maxRadius(box);
    number.value=radius.value=box.radius||0;
    const restore=reuseCrop(frame,last);
    recent.disabled=!restore||sameBox(restore,box);
    recent.textContent=restore?'套用上次\n'+restore.w+' × '+restore.h+'　圆角 '+restore.radius:'暂无上次裁剪';
    $('[data-uncrop]').disabled=sameBox(frame,box);
    $('[data-crop]').disabled=sameBox(frame,box);
  }
  function edit(k,v,gesture){
    const {frame,box}=read();
    change(cropField(frame,box,k,v),gesture);
    present();
  }
  for(const input of inputs){
    input.onchange=gesture=>edit(input.dataset.box,input.valueAsNumber,gesture);
    input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
  }
  $('[data-uncrop]').onclick=()=>change(read().frame);
  recent.onclick=()=>{
    const box=reuseCrop(read().frame,last);
    if(box)change(box);
  };
  function locate(e){
    const {frame,box}=read();
    const rect=canvas.getBoundingClientRect(),kx=frame.w/rect.width,ky=frame.h/rect.height;
    const x=frame.x+(e.clientX-rect.left)*kx,y=frame.y+(e.clientY-rect.top)*ky;
    const slop=e.pointerType==='touch'?15:8;
    const part=e.target.dataset.edge||hitBox(box,x,y,slop*kx,slop*ky);
    return {x,y,kx,ky,part,frame,box};
  }
  function loupe(box){
    const {part,frame,kx,ky}=drag;
    if(part==='move'||part==='draw')return;
    const x=(part.includes('w')?box.x:part.includes('e')?box.x+box.w:drag.x);
    const y=(part.includes('n')?box.y:part.includes('s')?box.y+box.h:drag.y);
    const px=(x-frame.x)/kx,py=(y-frame.y)/ky;
    const rect=overlay.getBoundingClientRect(),area=stage.getBoundingClientRect();
    const cx=rect.left+px,cy=rect.top+py;
    const left=(cx+144>area.right?cx-140:cx+20)-rect.left;
    lens.style.left=left+'px';
    lens.style.top=Math.max(area.top+4,Math.min(area.bottom-124,cy-60))-rect.top+'px';
    lens.hidden=false;
    const ctx=magnifier.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    ctx.clearRect(0,0,120,120);
    ctx.drawImage(canvas,-px*4+60,-py*4+60,rect.width*4,rect.height*4);
  }
  function cursor(part){
    canvas.style.cursor=part==='draw'?'crosshair':part==='move'?'move':part+'-resize';
  }
  stage.addEventListener('pointerdown',e=>{
    if(!active()||e.button||!e.isPrimary||drag||!(e.target===canvas||e.target.dataset.edge))return;
    const hit=locate(e);
    if(hit.part==='move'&&sameBox(hit.frame,hit.box))hit.part='draw';
    drag={...hit,id:e.pointerId,cx:e.clientX,cy:e.clientY};
    canvas.focus({preventScroll:true});
    stage.setPointerCapture(e.pointerId);
    drag.timer=setTimeout(()=>{
      drag.fine=true;overlay.classList.add('it-fine');
      loupe(drag.box);
    },holdDelay);
  });
  stage.addEventListener('pointermove',e=>{
    if(!active()||!e.isPrimary)return;
    if(!drag){
      if(e.target===canvas){
        const {part,frame,box}=locate(e);
        cursor(part==='move'&&sameBox(frame,box)?'draw':part);
      }
      return;
    }
    if(drag.id!==e.pointerId)return;
    const {x,y,kx,ky,frame,box,part}=drag;
    const tx=e.clientX-drag.cx,ty=e.clientY-drag.cy;
    if(!drag.fine&&!drag.moved&&Math.hypot(tx,ty)<3)return;
    clearTimeout(drag.timer);
    drag.moved=true;
    const dx=tx*(drag.fine?Math.min(kx/4,.2):kx),dy=ty*(drag.fine?Math.min(ky/4,.2):ky);
    let next;
    if(part==='draw'){
      const u=Math.min(frame.x+frame.w,Math.max(frame.x,x+dx)),v=Math.min(frame.y+frame.h,Math.max(frame.y,y+dy));
      next=cropBox(frame,{x:Math.min(x,u),y:Math.min(y,v),w:Math.abs(x-u),h:Math.abs(y-v),radius:box.radius});
    }else next=dragBox(frame,box,part,dx,dy);
    change(next,drag);
    loupe(next);
  });
  function finish(e){
    if(!drag||drag.id!==e.pointerId)return;
    clearTimeout(drag.timer);
    if(e.type==='pointercancel')change(drag.box,drag);
    drag=null;
    overlay.classList.remove('it-fine');lens.hidden=true;
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,finish);
  stage.addEventListener('contextmenu',e=>{if(active())e.preventDefault();});
  stage.addEventListener('wheel',e=>{
    const delta=wheelStep(e);
    if(!active()||!delta||drag||!(e.target===canvas||e.target.dataset.edge))return;
    e.preventDefault();
    const {frame,box,part}=locate(e);
    const gesture=wheel(part,e.timeStamp);
    if(part==='draw'||part==='move'){
      const d=Math.min(delta,Math.floor((Math.min(box.w,box.h)-1)/2));
      change(dragBox(frame,dragBox(frame,box,'nw',d,d),'se',-d,-d),gesture);
    }else change(dragBox(frame,box,part,part.includes('w')?delta:-delta,part.includes('n')?delta:-delta),gesture);
  },{passive:false});
  stage.addEventListener('keydown',e=>{
    if(!active()||!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const {frame,box}=read(),step=e.shiftKey?10:1;
    change(dragBox(frame,box,e.target.dataset.edge||'move',
      (Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*step,
      (Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*step));
  });
  const observer=new ResizeObserver(present);
  observer.observe(canvas);observer.observe(stage);
  dialog.addEventListener('close',()=>{observer.disconnect();clearTimeout(drag?.timer);});
  return {present,edit,save(settings){last=settings;rememberCrop(last);}};
}
