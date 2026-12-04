const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
const number=(value,otherwise)=>Number.isFinite(value)?value:otherwise;

export function enableCollageZoom(tile,imageData,editing){
  const image=tile.firstElementChild;
  const initial=imageData.view||{};
  const home=editing?{}:initial;
  let scale=limit(number(initial.scale,1),1,8);
  let x=number(initial.x,0),y=number(initial.y,0);
  let drag=null,pinch=null,lastTap=null,swallowClick=false;
  const title=editing?'滚轮缩放，Shift 拖动平移，双击还原':'滚轮或双指缩放，双击还原';
  tile.title=editing?'拖动换位；'+title:title;
  tile.style.touchAction='pan-x pan-y';
  tile.style.userSelect='none';
  if(!editing){tile.setAttribute('aria-label',image.alt+' · '+title);}

  function draw(store){
    const width=tile.clientWidth,height=tile.clientHeight;
    if(width && height && image.naturalWidth && image.naturalHeight){
      const fit=Math.min(width/image.naturalWidth,height/image.naturalHeight);
      const xmax=Math.max(0,(fit*image.naturalWidth*scale/width-1)/2);
      const ymax=Math.max(0,(fit*image.naturalHeight*scale/height-1)/2);
      x=limit(x,-xmax,xmax);y=limit(y,-ymax,ymax);
    }
    image.style.transform=scale===1?'none':`translate(${x*100}%,${y*100}%) scale(${scale})`;
    tile.style.cursor=editing || scale>1?'grab':'zoom-in';
    if(store && editing){
      if(scale===1)delete imageData.view;
      else imageData.view={scale,x,y};
    }
  }
  function point(clientX,clientY){
    const box=tile.getBoundingClientRect();
    return {x:(clientX-box.left)/box.width-.5,y:(clientY-box.top)/box.height-.5};
  }
  function zoom(from,to,factor){
    const next=limit(scale*factor,1,8),ratio=next/scale;
    x=to.x-(from.x-x)*ratio;y=to.y-(from.y-y)*ratio;
    scale=next;draw(true);
  }
  function reset(){
    scale=limit(number(home.scale,1),1,8);x=number(home.x,0);y=number(home.y,0);draw(true);
  }
  image.addEventListener('load',()=>draw(false),{once:true});
  draw(false);
  tile.addEventListener('wheel',event=>{
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?tile.clientHeight:1);
    if(!delta || (!event.ctrlKey && ((delta>0 && scale===1)||(delta<0 && scale===8))))return;
    event.preventDefault();
    const center=point(event.clientX,event.clientY);
    const sensitivity=event.ctrlKey ? .012 : .0025;
    zoom(center,center,Math.exp(limit(-delta*sensitivity,-2,2)));
  },{passive:false});
  tile.addEventListener('dblclick',event=>{event.preventDefault();reset();});
  tile.addEventListener('keydown',event=>{
    const center={x:0,y:0};
    if(event.key==='+' || event.key==='=')zoom(center,center,1.25);
    else if(event.key==='-')zoom(center,center,.8);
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
    if(next && pinch){event.preventDefault();zoom(pinch.center,next.center,next.distance/pinch.distance);}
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
}
