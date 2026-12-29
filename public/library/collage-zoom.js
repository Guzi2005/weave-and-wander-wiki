import {frameImage} from './website-card.js';
const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
const minScale=.25;
const number=(value,otherwise)=>Number.isFinite(value)?value:otherwise;

export function enableCollageZoom(tile,imageData,editing,onSelect){
  const image=tile.firstElementChild;
  const initial=imageData.view||{};
  const home=editing?{}:initial;
  let scale=limit(number(initial.scale,1),minScale,8);
  let x=number(initial.x,0),y=number(initial.y,0);
  let drag=null,pinch=null,lastTap=null,swallowClick=false;
  tile.style.userSelect='none';
  if(editing){
    tile.setAttribute('aria-label',image.alt||'拼图图片');
    tile.setAttribute('aria-description','拖动换位，滚轮缩放，Shift 拖动平移，双击还原');
  }else{
    tile.title='点击查看大图';
    tile.setAttribute('aria-label',(image.alt?image.alt+' · ':'')+tile.title);
  }

  function draw(store){
    const width=tile.clientWidth,height=tile.clientHeight;
    if(width && height && image.naturalWidth && image.naturalHeight){
      const [l,t,r,b]=imageData.crop||[0,0,1,1];
      const fit=Math.min(width/(image.naturalWidth*(r-l)),height/(image.naturalHeight*(b-t)));
      const xmax=Math.max(0,(fit*image.naturalWidth*(r-l)*scale/width-1)/2);
      const ymax=Math.max(0,(fit*image.naturalHeight*(b-t)*scale/height-1)/2);
      x=limit(x,-xmax,xmax);y=limit(y,-ymax,ymax);
    }
    frameImage(image,{fit:'contain',crop:imageData.crop,zoom:scale,offset:[x,y]});
    tile.style.cursor=editing?'grab':'zoom-in';
    if(store && editing){
      if(scale===1)delete imageData.view;
      else imageData.view={scale,x,y};
      onSelect?.();
      tile.onScaleChange?.();
    }
  }
  function refresh(){
    const view=imageData.view;
    scale=limit(number(view?.scale,1),minScale,8);
    x=number(view?.x,0);y=number(view?.y,0);
    draw(false);
  }
  image.addEventListener('load',refresh,{once:true});
  refresh();
  if(!editing)return refresh;

  tile.style.touchAction='pan-x pan-y';
  function point(clientX,clientY){
    const box=tile.getBoundingClientRect();
    return {x:(clientX-box.left)/box.width-.5,y:(clientY-box.top)/box.height-.5};
  }
  function zoom(from,to,factor){
    const next=limit(scale*factor,minScale,8),ratio=next/scale;
    x=to.x-(from.x-x)*ratio;y=to.y-(from.y-y)*ratio;
    scale=next;draw(true);
  }
  function reset(){
    delete imageData.crop;
    scale=limit(number(home.scale,1),minScale,8);x=number(home.x,0);y=number(home.y,0);draw(true);
  }
  tile.addEventListener('wheel',event=>{
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?tile.clientHeight:1);
    event.preventDefault();
    if(!delta)return;
    const center=point(event.clientX,event.clientY);
    const sensitivity=event.ctrlKey ? .004 : .0008;
    zoom(center,center,Math.exp(limit(-delta*sensitivity,-.28,.28)));
  },{passive:false});
  tile.addEventListener('dblclick',event=>{event.preventDefault();reset();});
  tile.addEventListener('keydown',event=>{
    const center={x:0,y:0};
    if(event.key==='+' || event.key==='=')zoom(center,center,1.06);
    else if(event.key==='-')zoom(center,center,1/1.06);
    else if(event.key==='Home' || event.key==='0')reset();
    else return;
    event.preventDefault();
  });
  let press=null;
  tile.addEventListener('pointerdown',event=>{
    if(!editing && event.isPrimary){press={x:event.clientX,y:event.clientY};swallowClick=false;}
    if(event.pointerType==='touch' || event.button!==0 || scale===1 || (editing&&!event.shiftKey))return;
    event.preventDefault();
    drag={id:event.pointerId,at:point(event.clientX,event.clientY)};
    tile.setPointerCapture(event.pointerId);
  });
  tile.addEventListener('dragstart',event=>{if(drag)event.preventDefault();});
  tile.addEventListener('pointerup',()=>{press=null;});
  tile.addEventListener('pointercancel',()=>{press=null;});
  tile.addEventListener('pointermove',event=>{
    if(press && event.buttons && Math.hypot(event.clientX-press.x,event.clientY-press.y)>6)swallowClick=true;
    if(drag?.id!==event.pointerId)return;
    const next=point(event.clientX,event.clientY);
    if(next.x!==drag.at.x || next.y!==drag.at.y)swallowClick=true;
    zoom(drag.at,next,1);drag.at=next;
  });
  tile.addEventListener('lostpointercapture',()=>{drag=null;});
  tile.addEventListener('click',event=>{
    if(swallowClick && event.detail){event.stopImmediatePropagation();event.preventDefault();swallowClick=false;}
  },true);
  function touchPair(event){
    const list=Array.from(event.touches).filter(t=>tile.contains(t.target));
    if(list.length!==2)return null;
    const [a,b]=list;
    return {center:point((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2),
      distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  tile.addEventListener('touchstart',event=>{
    pinch=touchPair(event);
    if(pinch){lastTap=null;event.preventDefault();}
  },{passive:false});
  tile.addEventListener('touchmove',event=>{
    const next=touchPair(event);
    if(next && pinch){event.preventDefault();zoom(pinch.center,next.center,Math.pow(next.distance/pinch.distance,.7));}
    pinch=next;lastTap=null;
  },{passive:false});
  tile.addEventListener('touchend',event=>{
    if(pinch || event.touches.length){pinch=null;lastTap=null;return;}
    const tap=event.changedTouches[0],now=performance.now();
    if(lastTap && now-lastTap.time<300 && Math.hypot(tap.clientX-lastTap.x,tap.clientY-lastTap.y)<24){
      event.preventDefault();reset();lastTap=null;
    }else lastTap={time:now,x:tap.clientX,y:tap.clientY};
  },{passive:false});
  tile.addEventListener('touchcancel',()=>{pinch=null;lastTap=null;});
  return refresh;
}
