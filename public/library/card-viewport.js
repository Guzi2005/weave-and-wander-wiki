const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// Compare both orientations at fit scale. The two images meet at the centre
// even when their aspect ratios leave unused space at the outer edges.
export function fitCards(ratios,width,height,gap,caption){
  function layout(column){
    const w=Math.max(1,column?width:(width-gap*(ratios.length-1))/ratios.length);
    const h=Math.max(1,(column?(height-gap)/2:height)-caption);
    // Give a wider print the space its narrower neighbour cannot fill.
    const cards=ratios.map((ratio,i)=>{
      let limitW=w,limitH=h;
      if(ratios.length===2){
        const other=ratios[1-i];
        if(column)limitH+=Math.min(h,w/ratio)-Math.min(h,w/other);
        else limitW+=Math.min(w,h*ratio)-Math.min(w,h*other);
      }
      const scale=Math.min(limitH,limitW/ratio);
      return {w:scale*ratio,h:scale,limitW,limitH};
    });
    return {column,cards,area:cards.reduce((sum,c)=>sum+c.w*c.h,0)};
  }
  const across=layout(false);
  if(ratios.length===1)return across;
  const stacked=layout(true);
  return stacked.area>across.area*1.05?stacked:across;
}

export function viewBounds(fit,zoom,x,y,other,column=false){
  // A zoomed card may use the free margin beside its comparison partner.
  let {limitW,limitH}=fit;
  if(other){
    if(column)limitH+=Math.max(0,other.fit.limitH-other.fit.h*other.zoom);
    else limitW+=Math.max(0,other.fit.limitW-other.fit.w*other.zoom);
  }
  const w=Math.min(limitW,fit.w*zoom),h=Math.min(limitH,fit.h*zoom);
  const maxX=(fit.w*zoom-w)/2,maxY=(fit.h*zoom-h)/2;
  return {w,h,x:maxX?clamp(x,-maxX,maxX):0,y:maxY?clamp(y,-maxY,maxY):0};
}

const ratioOf=media=>{
  const rect=media.viewBox?.baseVal;
  return rect?rect.width/rect.height:media.naturalWidth/media.naturalHeight||2/3;
};

// A new gesture or a page change always interrupts the previous glide.
function motion(reduced){
  let frame;
  const stop=()=>cancelAnimationFrame(frame);
  function run(tick){
    stop();
    let last=performance.now();
    function draw(now){
      const ms=clamp(now-last,1,48);
      last=now;
      if(tick(ms))frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }
  function settle(draw){
    if(reduced.matches){stop();draw(1);return;}
    let elapsed=0;
    run(ms=>{
      elapsed+=ms;
      const t=Math.min(1,elapsed/260);
      draw(1-(1-t)**4);
      return t<1;
    });
  }
  function coast(vx,vy,move){
    if(reduced.matches)return;
    run(ms=>{
      const decay=Math.exp(-ms/155);
      move(vx*155*(1-decay),vy*155*(1-decay));
      vx*=decay;vy*=decay;
      return Math.hypot(vx,vy)>.025;
    });
  }
  return {stop,settle,coast};
}

export function cardViewport(dialog,signal,step,turn){
  const pair=dialog.querySelector('.deck-pair'),reel=dialog.querySelector('.deck-reel');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const strip=motion(reduced),pan=motion(reduced);
  const states=new WeakMap();
  let thumb,drag,blocked,stripTarget,zoomTarget;
  function state(button){
    if(!states.has(button))states.set(button,{zoom:1,x:0,y:0});
    return states.get(button);
  }
  function render(button,zoom,x,y){
    const s=state(button);
    if(!s.fit)return;
    const resized=zoom!==s.zoom;
    Object.assign(s,{zoom,x,y});
    paint(button);
    if(resized&&s.partner)paint(s.partner);
  }
  function paint(button){
    const s=state(button),{zoom}=s;
    const view=viewBounds(s.fit,zoom,s.x,s.y,s.partner&&state(s.partner),s.column);
    s.x=view.x;s.y=view.y;
    const figure=button.closest('figure');
    figure.style.width=view.w+'px';
    figure.style.height=(view.h+s.caption)+'px';
    if(button.classList.contains('is-enlarged')!==(zoom>1)){
      button.classList.toggle('is-enlarged',zoom>1);
      button.setAttribute('aria-label',zoom>1?'还原'+button.dataset.title:button.dataset.tap||'放大'+button.dataset.title);
    }
    button.style.setProperty('--card-transform',`translate3d(${s.x}px,${s.y}px,0) scale(${zoom})`);
  }
  function layout(){
    if(!dialog.open||!pair.clientWidth||!pair.clientHeight)return;
    const buttons=[...pair.querySelectorAll('.deck-main')];
    const style=getComputedStyle(pair);
    const caption=parseFloat(style.getPropertyValue('--caption'));
    const {column,cards}=fitCards(buttons.map(b=>ratioOf(b.firstElementChild)),pair.clientWidth,pair.clientHeight,parseFloat(style.gap),caption);
    pair.classList.toggle('is-stacked',column);
    buttons.forEach((button,i)=>{
      const s=state(button);
      Object.assign(s,{fit:cards[i],caption,column,partner:buttons[1-i]});
      button.style.setProperty('--card-w',s.fit.w+'px');
      button.style.setProperty('--card-h',s.fit.h+'px');
    });
    buttons.forEach(paint);
  }
  function zoom(button,to,event){
    const {zoom:from,x,y}=state(button),rect=button.getBoundingClientRect();
    const px=event.type==='click'&&!event.detail?0:event.clientX-rect.left-rect.width/2;
    const py=event.type==='click'&&!event.detail?0:event.clientY-rect.top-rect.height/2;
    zoomTarget={button,to};
    pan.settle(t=>{
      const z=from+(to-from)*t;
      render(button,z,px+(x-px)*z/from,py+(y-py)*z/from);
      if(t===1)zoomTarget=null;
    });
  }
  function slide(left,animate){
    const from=reel.scrollLeft,to=clamp(left,0,Math.max(0,reel.scrollWidth-reel.clientWidth));
    strip.stop();stripTarget=null;
    if(!animate){reel.scrollLeft=to;return;}
    stripTarget=to;
    strip.settle(t=>{
      reel.scrollLeft=from+(to-from)*t;
      if(t===1)stripTarget=null;
    });
  }
  function centre(animate=false){
    if(thumb&&dialog.open&&reel.clientWidth)slide(thumb.offsetLeft-(reel.clientWidth-thumb.offsetWidth)/2,animate);
  }
  const observer=new ResizeObserver(entries=>{
    for(const {target} of entries)if(target===reel)centre();else layout();
  });
  observer.observe(pair);observer.observe(reel);
  function sizeThumb(item){
    item.style.setProperty('--ratio',ratioOf(item.firstElementChild));
  }
  for(const item of reel.children)sizeThumb(item);
  function resized(el){
    if(el.matches('[data-thumb]')){sizeThumb(el);centre();}
    if(el.matches('.deck-main'))layout();
  }
  // Recompute dimensions after a saved edit swaps a scan for an image or back.
  const changes=new MutationObserver(records=>{
    for(const r of records)resized(r.target);
  });
  changes.observe(reel,{childList:true,subtree:true});
  changes.observe(pair,{childList:true,subtree:true});
  dialog.addEventListener('load',e=>{
    if(e.target.matches('img')&&e.target.parentElement)resized(e.target.parentElement);
  },{capture:true,signal});

  dialog.addEventListener('keydown',e=>{
    const button=e.target.closest('.deck-main.is-enlarged');
    if(!button||!e.key.startsWith('Arrow'))return;
    const dx=Number(e.key==='ArrowLeft')-Number(e.key==='ArrowRight');
    const dy=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown');
    if(dx&&!e.shiftKey)return;
    e.preventDefault();
    pan.stop();zoomTarget=null;
    const s=state(button);
    render(button,s.zoom,s.x+dx*48,s.y+dy*48);
  },{signal});
  dialog.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||drag)return;
    const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?16:1);
    if(!delta)return;
    if(reel.contains(e.target)){
      e.preventDefault();
      slide((stripTarget??reel.scrollLeft)+delta,true);
    }else{
      const button=e.target.closest('.deck-main');
      if(!button)return;
      e.preventDefault();
      const from=zoomTarget?.button===button?zoomTarget.to:state(button).zoom;
      zoom(button,clamp(from*Math.exp(-delta*.0025),1,6),e);
    }
  },{signal,passive:false});
  dialog.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    blocked=null;
    const button=e.target.closest('.deck-main'),film=reel.contains(e.target);
    if(!button&&!film)return;
    pan.stop();strip.stop();stripTarget=zoomTarget=null;
    const el=button||reel;
    drag={id:e.pointerId,el,film,x:e.clientX,y:e.clientY,t:e.timeStamp,vx:0,vy:0,
      left:reel.scrollLeft,start:button?{...state(button)}:null};
  },{signal});
  dialog.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {el,film,start}=drag;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved){
      if(Math.hypot(dx,dy)<4)return;
      drag.moved=true;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-moving');
    }
    const dt=Math.max(8,e.timeStamp-drag.t);
    drag.vx=clamp(.3*drag.vx+.7*(dx-(drag.dx||0))/dt,-3,3);
    drag.vy=clamp(.3*drag.vy+.7*(dy-(drag.dy||0))/dt,-3,3);
    Object.assign(drag,{dx,dy,t:e.timeStamp});
    if(film)reel.scrollLeft=drag.left-dx;
    else if(start.zoom>1)render(el,start.zoom,start.x+dx,start.y+dy);
    else if(el.closest('.deck-focus')&&!reduced.matches)el.style.translate=clamp(dx*.28,-42,42)+'px 0';
  },{signal});
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(e.type==='lostpointercapture'&&e.target!==drag.el)return;
    const {el,film,start,vx,vy,dx,dy,t,moved}=drag;
    drag=null;
    if(!moved)return;
    el.classList.remove('is-moving');el.style.translate='';
    blocked=el;
    if(e.type!=='pointerup')return;
    const fresh=e.timeStamp-t<90;
    if(film){
      if(fresh)strip.coast(vx,0,d=>{reel.scrollLeft-=d;});
    }else if(start.zoom>1){
      if(fresh)pan.coast(vx,vy,(x,y)=>{
        const s=state(el);render(el,s.zoom,s.x+x,s.y+y);
      });
    }else if(el.closest('.deck-focus')&&Math.abs(dx)>Math.abs(dy)*1.4&&(Math.abs(dx)>48||fresh&&Math.abs(vx)>.55&&Math.abs(dx)>16)){
      step(dx<0?1:-1);
    }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])dialog.addEventListener(type,release,{signal});
  dialog.addEventListener('click',e=>{
    if(e.detail&&blocked?.contains(e.target)){e.stopPropagation();blocked=null;return;}
    const lens=e.target.closest('[data-zoom]');
    const button=lens?lens.closest('.deck-stage').querySelector('.deck-main'):e.target.closest('.deck-main');
    if(!button)return;
    const enlarged=state(button).zoom>1;
    if(!lens&&!enlarged&&turn(button.parentElement,e.pointerType))return;
    zoom(button,enlarged?1:2.25,lens?{type:'click',detail:0}:e);
  },{capture:true,signal});

  function stop(){
    if(drag){
      drag.el.classList.remove('is-moving');
      drag.el.style.translate='';
    }
    pan.stop();strip.stop();drag=stripTarget=zoomTarget=null;
  }
  function select(button,item,direction){
    stop();
    states.delete(button);
    thumb=item;
    layout();centre(Boolean(direction));
    if(direction&&!reduced.matches){
      button.animate([{opacity:.35,translate:direction*30+'px 0'},{opacity:1,translate:'0 0'}],
        {duration:290,easing:'cubic-bezier(.18,.85,.25,1)'});
    }
  }
  signal.addEventListener('abort',()=>{stop();observer.disconnect();changes.disconnect();},{once:true});
  function reset(button){
    pan.stop();zoomTarget=null;
    states.delete(button);
    layout();
  }
  return {select,layout,stop,reset};
}
