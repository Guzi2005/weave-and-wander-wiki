import {adjustable,dragCorner,divisions} from './corners.js';
import {chain,ruleSettings,removePoint} from './recipe.js';
import {point,vertex} from './symmetry.js';
import {backgroundTile} from './background.js';
import {layout,tileCanvas,instances} from './render.js';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const round=v=>Math.round(v*1000)/1000;
export function mountStage(canvas,{read,focus,commit,notify,signal,scaleLabel,background}){
  const ctx=canvas.getContext('2d'),pointers=new Map();
  const style=getComputedStyle(canvas),ink=style.getPropertyValue('--ink').trim(),accent=style.getPropertyValue('--indigo').trim();
  let zoom=1,dx=0,dy=0,mode='pan',smooth=true,drag=null,pinch=null,raf=0;
  let spec,tile,cloth,paths=[],w,h,ox,oy,sx,sy;
  function active(recipe){
    return chain(recipe,focus().id).tile;
  }
  function view(recipe){
    return layout(recipe,mode==='pan'?undefined:active(recipe));
  }
  function refresh(rebuild=true){
    if(rebuild)tile=null;
    if(!raf)raf=requestAnimationFrame(paint);
  }
  function paint(){
    raf=0;
    const recipe=read();
    if(!tile){
      spec=view(recipe);
      const resolution=Math.max(2,zoom*1.4);
      const options=background?.();
      tile=backgroundTile(spec,resolution,options);
      cloth=spec.tile.single&&!options?.transparent?tileCanvas(spec,resolution,'ground'):null;
    }
    const ratio=Math.min(2.5,devicePixelRatio||1);
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w||!h)return;
    canvas.width=Math.ceil(w*ratio);canvas.height=Math.ceil(h*ratio);
    ctx.scale(ratio,ratio);
    const {d,stride,width,height,contour}=spec;
    sx=width/stride/(spec.pitchX??1)*zoom;sy=height/(spec.rows||1)/d.h/(spec.pitchY??1)*zoom;
    ox=w/2+dx-d.s[0]*sx;oy=h/2+dy-(d.band?.5:d.s[1])*sy;
    const px=ox-d.s[0]*sx*((spec.pitchX??1)-1),py=oy-d.s[1]*sy*((spec.pitchY??1)-1);
    if(spec.tile.single&&d.id==='p1'&&!cloth){
      ctx.drawImage(tile,px,py,width*zoom,height*zoom);
    }else if(spec.tile.single&&d.id==='p1'){
      const background=ctx.createPattern(cloth,'repeat');
      background.setTransform(new DOMMatrix().translate(px,py).scale(width*zoom/cloth.width,height*zoom/cloth.height));
      ctx.fillStyle=background;ctx.fillRect(0,0,w,h);
      ctx.drawImage(tile,px,py,width*zoom,height*zoom);
    }else{
      const p=ctx.createPattern(tile,'repeat');
      p.setTransform(new DOMMatrix().translate(px,py).scale(width*zoom/tile.width,height*zoom/tile.height));
      ctx.fillStyle=p;
      if(d.band)ctx.fillRect(0,oy,w,height*zoom);
      else ctx.fillRect(0,0,w,h);
    }
    scaleLabel.textContent=Math.round(zoom*100)+'%';
    paths=[];
    if(mode==='pan')return;
    ctx.save();ctx.translate(ox,oy);ctx.scale(sx,sy);
    const path=new Path2D(contour);
    if(mode==='edge'&&!spec.tile.single&&!spec.stagger&&!d.band&&spec.pitchX===1&&spec.pitchY===1){
      ctx.save();ctx.globalAlpha=.38;ctx.strokeStyle=accent;ctx.lineWidth=1.2/sx;
      for(const m of d.group)for(let col=-1;col<=1;col++)for(let row=-1;row<=1;row++){
        ctx.save();ctx.translate(col,(row+col*(d.rise||0)/divisions)*d.h);
        ctx.transform(...m);ctx.stroke(path);ctx.restore();
      }
      ctx.restore();
    }
    ctx.lineWidth=3/sx;ctx.strokeStyle=ink;ctx.stroke(path);
    ctx.lineWidth=1.5/sx;ctx.strokeStyle='white';ctx.stroke(path);ctx.restore();
    function marker(v,kind,data,small=false){
      const x=ox+sx*v[0],y=oy+sy*v[1];
      paths.push({x,y,kind,...data});
      ctx.beginPath();ctx.arc(x,y,small?4:6,0,2*Math.PI);
      ctx.fillStyle=small?accent:'#ffffff';ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=1.7;ctx.stroke();
      if(kind==='new'){
        ctx.fillStyle=accent;ctx.fillRect(x-3,y-.8,6,1.6);ctx.fillRect(x-.8,y-3,1.6,6);
      }
    }
    if(mode==='edge'){
      const tile=active(recipe);
      for(const [start,end] of d.glides||[]){
        const [x,y]=start,[u,v]=end;
        ctx.save();ctx.translate(ox+sx*x,oy+sy*y);
        ctx.rotate(Math.atan2((v-y)*sy,(u-x)*sx));
        const len=Math.hypot((v-y)*sy,(u-x)*sx);
        ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.setLineDash([5,4]);
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(len,0);ctx.stroke();
        ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(len-7,-4);
        ctx.lineTo(len,0);ctx.lineTo(len-7,4);ctx.stroke();ctx.restore();
      }
      if(d.axis){
        ctx.save();ctx.translate(ox,oy);ctx.scale(sx,sy);ctx.clip(path);
        ctx.strokeStyle=accent;ctx.lineWidth=2/sx;ctx.setLineDash([5/sx,4/sx]);
        ctx.stroke(new Path2D('M'+d.axis.join('L')));ctx.restore();
      }
      d.edges.forEach((e,i)=>{
        if(e.locked)return;
        const at=t=>marker(vertex(e,t,0,d.radius),'new',{edge:i,t});
        if(!tile.edges.some(k=>k.edge===i||k.edge===e.pair||e.mates?.some(m=>m.edge===k.edge)))at(e.sym||e.pair===i?.25:.5);
      });
      tile.edges.forEach((k,i)=>{
        const e=d.edges[k.edge];
        const mates=e.mates||(e.pair>=0?[{edge:e.pair,reverse:e.reverse,sign:-1}]:[]);
        for(const mate of mates)marker(vertex(d.edges[mate.edge],mate.reverse?1-k.t:k.t,mate.sign*k.bend,d.radius),'edge',{i,mate},true);
        marker(vertex(e,k.t,k.bend,d.radius),'edge',{i});
      });
      if(adjustable(d))d.edges.forEach(({p},i)=>{
        const x=ox+sx*p[0],y=oy+sy*p[1];
        paths.push({x,y,kind:'corner',i});
        ctx.fillStyle=accent;ctx.fillRect(x-6,y-6,12,12);
        ctx.strokeStyle='white';ctx.lineWidth=2;ctx.strokeRect(x-6,y-6,12,12);
      });
    }else if(mode==='draw'){
      const src=instances(recipe,focus().id).find(a=>a.n.id===focus().id);
      if(!src)return;
      const locate=([x,y])=>{
        const [a,b]=point(src.m,[x*100,y*100]);
        return [d.s[0]+a*d.radius/100,d.s[1]+b*d.radius/100];
      };
      if(src.n.op==='path'){
        const [a,b,c,e]=src.n.points.map(locate).map(([x,y])=>[ox+sx*x,oy+sy*y]);
        ctx.save();ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.beginPath();
        ctx.moveTo(...a);ctx.bezierCurveTo(...b,...c,...e);ctx.stroke();
        ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
        ctx.moveTo(...c);ctx.lineTo(...e);ctx.stroke();ctx.restore();
      }
      for(const key of src.n.combine?['points','inner']:['points']){
        src.n[key].forEach((p,i)=>marker(locate(p),'draw',{i,key,m:src.m},key==='inner'||(src.n.op==='path'&&(i===1||i===2))));
      }
    }else if(mode==='pose'){
      const n=focus();
      const src=instances(recipe,n.id).find(a=>a.n.id===n.id);
      if(!src)return;
      const [a,b]=point(src.m,[n.x,n.y]);
      marker([d.s[0]+a*d.radius/100,d.s[1]+b*d.radius/100],'pose',{m:src.m});
    }
  }
  const xy=e=>{const rect=canvas.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]};
  function zoomAt(z,x=w/2,y=h/2){
    z=clamp(z,.2,10);
    dx=x-w/2+(dx+w/2-x)*z/zoom;dy=y-h/2+(dy+h/2-y)*z/zoom;zoom=z;refresh();
  }
  function fit(edit){
    const {d,tile,period}=view(read());
    dx=dy=0;
    zoom=1;
    if(tile.single&&period){
      zoom=clamp(.74*Math.min(canvas.clientWidth,canvas.clientHeight*100/tile.aspect)/period,.2,10);
    }else if(edit){
      const xs=d.edges.map(e=>Math.abs(e.p[0]-d.s[0]));
      const ys=d.edges.map(e=>Math.abs(e.p[1]-(d.band?.5:d.s[1])));
      const maxX=Math.max(...xs,d.radius*1.6),maxY=Math.max(...ys,d.radius*1.6);
      zoom=clamp(.35*Math.min(canvas.clientWidth/maxX,canvas.clientHeight/maxY*100/tile.aspect)/(period||tile.period),.2,10);
    }
    refresh();
  }
  function project(x,y,e){
    const u=(x-ox)/sx-e.p[0],v=(y-oy)/sy-e.p[1];
    return [(u*e.ny-v*e.nx)/e.length,(e.nx*u+e.ny*v)/spec.d.radius];
  }
  function hit(x,y){
    let hit,nearest=13;
    for(const p of paths){
      const distance=Math.hypot(x-p.x,y-p.y);
      if(distance<=nearest){hit=p;nearest=distance}
    }
    if(hit||mode!=='edge')return hit;
    const {edges,radius}=spec.d;
    for(const [i,e] of edges.entries()){
      const [t,b]=project(x,y,e);
      if(!e.locked&&t>.04&&t<.96&&Math.abs(b)*radius*Math.min(sx,sy)<10)return {kind:'new',edge:i,t};
    }
  }
  function two(){
    const [[x,y],[u,v]]=pointers.values();
    return [Math.hypot(x-u,y-v)||1,(x+u)/2,(y+v)/2];
  }
  function done(){
    if(drag?.before)commit(drag.before);
    drag=null;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button>1||!spec)return;
    const [x,y]=xy(e);
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[x,y]);
    if(pointers.size>1){done();pinch=two();return}
    const target=e.button===0&&hit(x,y);
    if(!target){drag={kind:'pan',x,y,dx,dy};return}
    const before=structuredClone(read());
    drag={...target,before};
    if(target.kind==='corner'){
      const tile=active(read()),unit=tile.period*zoom;
      Object.assign(drag,{x,y,key:spec.d.cornerKey,initial:ruleSettings(tile).corners,unit,vertical:unit*tile.aspect/100});
    }else if(target.kind==='new'){
      const tile=active(read());
      if(tile.edges.length>=32){notify('最多 32 个轮廓点');drag=null;return}
      const {edge,t}=target,e=spec.d.edges[edge];
      const half=e.sym||e.pair===edge,v=half?Math.min(.46,t,1-t):t;
      drag={kind:'edge',before,i:tile.edges.length,mate:half&&t>.5?{edge,reverse:true,sign:e.sym===1?1:-1}:null};
      delete tile.stagger;
      tile.edges.push({edge,t:round(v),bend:0,smooth});refresh();
    }
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    const [x,y]=xy(e);
    if(!pointers.has(e.pointerId)){
      const target=spec&&hit(x,y);
      canvas.style.cursor=target?.kind==='corner'?'move':target?'crosshair':'grab';return;
    }
    pointers.set(e.pointerId,[x,y]);
    if(pointers.size>=2){
      const [r,u,v]=two();
      if(pinch){dx+=u-pinch[1];dy+=v-pinch[2];zoomAt(zoom*r/pinch[0],u,v)}
      pinch=[r,u,v];return;
    }
    if(!drag)return;
    if(drag.kind==='pan'){dx=drag.dx+x-drag.x;dy=drag.dy+y-drag.y;refresh(false);return}
    const {d}=spec;
    if(drag.kind==='corner'){
      const tile=active(read());
      const corners=dragCorner(drag.key,drag.initial,drag.i,(x-drag.x)/drag.unit,(y-drag.y)/drag.vertical);
      if(!corners)return;
      delete tile.stagger;
      tile.settings??={};
      tile.settings[tile.rule]={...ruleSettings(tile),corners};
    }else if(drag.kind==='edge'){
      const k=active(read()).edges[drag.i],e=d.edges[k.edge];
      const [t,b]=project(x,y,drag.mate?d.edges[drag.mate.edge]:e);
      k.t=round(clamp(drag.mate?.reverse?1-t:t,.04,e.sym||e.pair===k.edge?.46:.96));
      k.bend=round(clamp(drag.mate?b*drag.mate.sign:b,e.pair<0?0:-.5,.5));
    }else{
      const u=((x-ox)/sx-d.s[0])/d.radius,v=((y-oy)/sy-d.s[1])/d.radius,n=focus();
      const [a,b,c,f,i,j]=drag.m,det=a*f-b*c,xx=100*u-i,yy=100*v-j;
      const localX=clamp((f*xx-c*yy)/det,-100,100),localY=clamp((a*yy-b*xx)/det,-100,100);
      if(drag.kind==='draw')n[drag.key][drag.i]=[round(localX/100),round(localY/100)];
      else{n.x=Math.round(localX);n.y=Math.round(localY)}
    }
    refresh();
  },{signal});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
    if(!pointers.delete(e.pointerId))return;
    if(pointers.size<2)pinch=null;
    if(!pointers.size)done();
  },{signal});
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoomAt(zoom*Math.exp(-e.deltaY*(e.deltaMode?.05:.0018)),...xy(e));
  },{passive:false,signal});
  canvas.addEventListener('contextmenu',e=>{
    e.preventDefault();
    const p=hit(...xy(e));
    if(p?.kind==='edge'){
      const before=structuredClone(read());active(read()).edges.splice(p.i,1);commit(before);
    }else if(p?.kind==='draw'&&focus().op!=='path'&&focus()[p.key].length>(focus().op==='scatter'?1:3)){
      const before=structuredClone(read());removePoint(focus(),p.key,p.i);commit(before);
    }
  },{signal});
  const observer=new ResizeObserver(()=>refresh(false));observer.observe(canvas);
  signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(raf)},{once:true});
  return {refresh,mode:()=>mode,setMode(next,reset=true){mode=next;if(reset)fit(next!=='pan');else refresh()},
    smooth(v){smooth=v},zoom(factor){if(factor)zoomAt(zoom*factor);else fit(false)}};
}
