import {clamp} from './model.js';

// All gestures are measured on the displayed canvas, including after pan or pinch.
// A tool returns move / end / cancel handlers, or leaves the gesture to the view.
export function canvasView(host,{start,hover,leave,change,double,resize,margin=()=>12}){
  const canvas=host.querySelector('canvas');
  // Keep the bitmap at scan resolution. Only the visible guides need device pixels.
  const overlay=document.createElement('canvas');
  overlay.className='sb-guides';
  overlay.setAttribute('aria-hidden','true');
  host.append(overlay);
  const guides=overlay.getContext('2d');
  const points=new Map();
  let scale=1,left=0,top=0,fit=1,gesture,pinch,focus;
  const size=()=>[host.clientWidth,host.clientHeight];
  function beginGuides(){
    const [w,h]=size(),dpr=window.devicePixelRatio||1;
    const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
    if(overlay.width!==width)overlay.width=width;
    if(overlay.height!==height)overlay.height=height;
    guides.resetTransform();
    guides.clearRect(0,0,width,height);
    guides.scale(width/(w||1),height/(h||1));
    guides.translate(left,top);
    guides.scale(scale,scale);
    guides.lineJoin='round';
    return guides;
  }
  function place(){
    const [w,h]=size();
    if(!w||!h)return;
    const cw=canvas.width*scale,ch=canvas.height*scale;
    left=cw<=w?(w-cw)/2:clamp(left,w-cw-24,24);
    top=ch<=h?(h-ch)/2:clamp(top,h-ch-24,24);
    Object.assign(canvas.style,{width:cw+'px',height:ch+'px',left:left+'px',top:top+'px'});
    change?.(scale,scale/fit);
  }
  function reset(box=focus){
    focus=box;
    const [w,h]=size();
    if(!w||!h)return;
    const gap=margin()*2;
    fit=Math.min((w-gap)/canvas.width,(h-gap)/canvas.height);
    const [x,y,bw,bh]=box||[0,0,canvas.width,canvas.height];
    scale=clamp(Math.min((w-gap)/bw,(h-gap)/bh),fit,fit*16);
    left=w/2-(x+bw/2)*scale;top=h/2-(y+bh/2)*scale;
    place();
  }
  const local=e=>{
    const r=host.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  };
  const coords=([x,y])=>[(x-left)/scale,(y-top)/scale];
  function zoom(factor,center=[host.clientWidth/2,host.clientHeight/2],old=center){
    const [x,y]=coords(old);
    scale=clamp(scale*factor,fit,fit*16);
    left=center[0]-x*scale;top=center[1]-y*scale;
    place();
  }
  function pair(){
    const [[x,y],[a,b]]=points.values();
    return {center:[(x+a)/2,(y+b)/2],distance:Math.max(1,Math.hypot(x-a,y-b))};
  }
  function cancel(){
    gesture?.cancel?.();gesture=null;pinch=null;points.clear();
    host.removeAttribute('data-dragging');
  }
  host.onwheel=e=>{
    e.preventDefault();
    if(!points.size)zoom(Math.exp(-clamp(e.deltaY,-120,120)*.0025),local(e));
  };
  host.onpointerdown=e=>{
    if(e.button>1||points.size>=2)return;
    host.focus({preventScroll:true});
    const origin=local(e);
    host.setPointerCapture(e.pointerId);
    points.set(e.pointerId,origin);
    if(points.size===2){
      gesture?.cancel?.();gesture=null;pinch=pair();return;
    }
    if(!e.button&&!host.hasAttribute('data-pan'))gesture=start?.(coords(origin),e,scale);
    if(!gesture){
      const a=left,b=top;
      gesture={move:(_,event)=>{
        const [x,y]=local(event);
        left=a+x-origin[0];top=b+y-origin[1];place();
      }};
    }
    host.dataset.dragging='true';
  };
  host.onpointermove=e=>{
    const v=local(e);
    if(!points.has(e.pointerId)){
      if(!points.size)hover?.(coords(v),e,scale);
      return;
    }
    points.set(e.pointerId,v);
    if(pinch){
      const next=pair();
      zoom(next.distance/pinch.distance,next.center,pinch.center);pinch=next;
    }else gesture?.move?.(coords(v),e);
  };
  host.onpointerleave=()=>{if(!points.size)leave?.()};
  host.onpointerup=e=>{
    if(!points.delete(e.pointerId))return;
    if(pinch){cancel();return}
    const old=gesture;gesture=null;
    host.removeAttribute('data-dragging');
    old?.end?.(coords(local(e)),e);
  };
  host.onpointercancel=host.onlostpointercapture=e=>{if(points.has(e.pointerId))cancel()};
  host.ondblclick=e=>double?.(coords(local(e)));
  const observer=new ResizeObserver(()=>{resize?.();reset()});
  observer.observe(host);
  // Moving a window between screens can change DPR without resizing the pane.
  let resolution;
  function watchResolution(){
    resolution=matchMedia('(resolution: '+window.devicePixelRatio+'dppx)');
    resolution.addEventListener('change',rescale,{once:true});
  }
  function rescale(){watchResolution();change?.(scale,scale/fit)}
  watchResolution();
  return {host,canvas,guides,beginGuides,reset,zoom,cancel,get active(){return !!gesture||!!pinch},get scale(){return scale},
    destroy(){observer.disconnect();resolution.removeEventListener('change',rescale);overlay.remove()}};
}
