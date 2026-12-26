import {pick} from './paint.js';
import {clamp} from './model.js';

// Work in viewport pixels. Prefer the open margin beside the ink. On a phone
// put the note above or below it, keeping the tap itself clear on tall pieces.
export function bubblePosition(box,w,h,viewport,point){
  const gap=13,{left:l,right:r,top:t,bottom:b}=box;
  const {left,right,top,bottom}=viewport;
  const cx=point?.x??(l+r)/2,cy=point?.y??(t+b)/2;
  const x=clamp(cx-w/2,left,right-w),y=clamp(cy-h/2,top,bottom-h);
  if(Math.max(right-r,l-left)>=w+gap){
    const after=right-r>=w+gap&&(l-left<w+gap||l+r>=left+right);
    return {x:after?r+gap:l-gap-w,y,side:after?'left':'right',tip:clamp(cy-y,16,h-16)};
  }
  const below=bottom-b>=t-top;
  const edge=below?b:t;
  const fit=below?bottom-edge:edge-top;
  const after=fit>=h+gap?below:bottom-cy>=cy-top;
  const end=fit>=h+gap?edge:cy;
  return {x,y:clamp(after?end+gap:end-gap-h,top,bottom-h),side:after?'top':'bottom',tip:clamp(cx-x,16,w-16)};
}

export function plateBubble({scan,info,mark,information,select}){
  const buttons=scan.nextElementSibling;
  let page,current,anchor,hit,pinned=false,restoring=false,timer,events,observer;
  const trigger=p=>buttons.children[page.pieces.indexOf(p)];
  function position(){
    if(!current)return;
    const rect=scan.getBoundingClientRect(),sx=rect.width/page.width,sy=rect.height/page.height;
    const [x,y,w,h]=anchor,screen=window.visualViewport;
    const left=screen?.offsetLeft||0,top=screen?.offsetTop||0;
    const bounds={left:left+9,top:top+9,right:left+(screen?.width||document.documentElement.clientWidth)-9,
      bottom:top+(screen?.height||innerHeight)-9};
    const box={left:rect.left+x*sx,right:rect.left+(x+w)*sx,top:rect.top+y*sy,bottom:rect.top+(y+h)*sy};
    if(box.bottom<bounds.top||box.top>bounds.bottom||box.left>bounds.right||box.right<bounds.left){
      close();return;
    }
    const tip=hit&&{x:rect.left+hit[0]*sx,y:rect.top+hit[1]*sy};
    info.style.maxWidth=(bounds.right-bounds.left)+'px';
    const high=Math.max(box.top-bounds.top,bounds.bottom-box.bottom)-13;
    const vertical=Math.max(bounds.right-box.right,box.left-bounds.left)<info.offsetWidth+13;
    const limit=vertical&&high>=170?high:bounds.bottom-bounds.top;
    info.style.setProperty('--bubble-height',Math.floor(limit)+'px');
    const pos=bubblePosition(box,info.offsetWidth,info.offsetHeight,bounds,tip);
    info.dataset.side=pos.side;
    info.style.left=pos.x+'px';info.style.top=pos.y+'px';
    info.style.setProperty('--tip',pos.tip+'px');
  }
  function close(){
    clearTimeout(timer);
    if(!current)return;
    trigger(current).setAttribute('aria-expanded','false');
    current=null;pinned=false;
    events.abort();observer.disconnect();
    if(info.matches(':popover-open'))info.hidePopover();
    mark(null);
  }
  function dismiss(){
    const back=info.contains(document.activeElement)?trigger(current):null;
    close();
    restoring=true;back?.focus({preventScroll:true});restoring=false;
  }
  function listen(){
    events=new AbortController();
    const {signal}=events;
    const outside=e=>{
      if(!info.contains(e.target)&&e.target!==scan&&!buttons.contains(e.target))close();
    };
    document.addEventListener('pointerdown',outside,{signal});
    document.addEventListener('focusin',outside,{signal});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismiss()}},{signal});
    window.addEventListener('hashchange',close,{signal});
    window.addEventListener('scroll',position,{signal});
    scan.closest('.sb-book').addEventListener('scroll',position,{signal});
    window.addEventListener('resize',position,{signal});
    window.visualViewport?.addEventListener('resize',position,{signal});
    window.visualViewport?.addEventListener('scroll',position,{signal});
    observer=new ResizeObserver(position);
    observer.observe(info);observer.observe(scan);
  }
  function show(p,coords,pin=false){
    clearTimeout(timer);
    if(!p){close();return}
    const note=[p.note,p.instructionNote].find(a=>coords&&a&&coords[0]>=a[0]&&coords[0]<=a[0]+a[2]&&coords[1]>=a[1]&&coords[1]<=a[1]+a[3]);
    if(p===current&&pin&&pinned&&anchor===(note||p.box)){close();return}
    if(p!==current){
      if(current)trigger(current).setAttribute('aria-expanded','false');
      else listen();
      current=p;
      mark(p);information(p);
      info.setAttribute('aria-label',p.name);
      trigger(p).setAttribute('aria-expanded','true');
      if(!info.matches(':popover-open'))info.showPopover();
    }
    hit=coords;anchor=note||p.box;pinned=pin;
    if(pin)select(p);
    position();
  }
  function leave(){
    clearTimeout(timer);
    if(!pinned)timer=setTimeout(()=>{if(!info.contains(document.activeElement))close()},180);
  }
  info.onpointerenter=()=>clearTimeout(timer);
  info.onfocusin=()=>{clearTimeout(timer);pinned=true};
  info.onpointerleave=leave;
  info.onclick=e=>{if(e.target.closest('[data-close]'))dismiss()};
  function at(e){
    const r=scan.getBoundingClientRect();
    const xy=[(e.clientX-r.left)*page.width/r.width,(e.clientY-r.top)*page.height/r.height];
    return [pick(scan.getContext('2d'),page,...xy),xy];
  }
  scan.onclick=e=>show(...at(e),true);
  scan.onpointermove=e=>{
    if(e.pointerType!=='mouse'||pinned||e.buttons)return;
    const [p,xy]=at(e);
    clearTimeout(timer);
    if(!p){leave();return}
    if(current===p)return;
    // Let the pointer cross intervening ink on its way to the bubble.
    if(current)timer=setTimeout(()=>show(p,xy),110);
    else show(p,xy);
  };
  scan.onpointerleave=leave;
  function reveal(p){
    const r=trigger(p).getBoundingClientRect();
    const book=scan.closest('.sb-book').getBoundingClientRect();
    if(r.top<0||r.bottom>innerHeight||r.left<book.left||r.right>book.right)
      trigger(p).scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    show(p,null,true);
  }
  function reset(next){
    close();page=next;mark(null);
    buttons.replaceChildren();
    for(const p of page.pieces){
      // Use real buttons for keyboard navigation and precise ink paths for pointers.
      const b=document.createElement('button'),[x,y,w,h]=p.box;
      b.type='button';b.setAttribute('aria-label',p.name);
      b.setAttribute('aria-expanded','false');b.setAttribute('aria-haspopup','dialog');
      b.style.left=(x+w/2)*100/page.width+'%';b.style.top=(y+h/2)*100/page.height+'%';
      b.onfocus=()=>{if(!restoring&&b.matches(':focus-visible'))show(p,null)};
      b.onclick=()=>{
        if(!pinned||p!==current)reveal(p);
        info.querySelector('button').focus({preventScroll:true});
      };
      buttons.append(b);
    }
  }
  return {reset,reveal,close};
}
