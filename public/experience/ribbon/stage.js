import {thread,cloth,bands,bandFor,ribbonHeight} from './model.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const cm=n=>Number((n/10).toFixed(1))+' cm';

// Only rasterise a single repeat of each visible chart. Length does not allocate a larger canvas.
export function ribbonStage(canvas,read,select,signal){
  const ctx=canvas.getContext('2d'),style=getComputedStyle(canvas);
  const color=key=>style.getPropertyValue('--'+key).trim();
  const paths=new Map(bands.map(b=>[b.id,new Path2D(b.path)]));
  const tiles=new Map();
  let zoom=0,auto=true,dx=0,dy=0,raf=0,view,drag;
  function repeat(b,s){
    const size=clamp(Math.ceil(s*2),2,20);
    const old=tiles.get(b.id);
    if(old?.size===size)return old;
    const c=document.createElement('canvas');
    c.width=b.width*size;c.height=b.height*size;
    const g=c.getContext('2d');
    g.fillStyle=cloth;g.fillRect(0,0,c.width,c.height);
    g.scale(size,size);g.fillStyle=thread;g.fill(paths.get(b.id));
    const tile={size,pattern:ctx.createPattern(c,'repeat')};
    tiles.set(b.id,tile);
    return tile;
  }
  function paint(){
    raf=0;
    const {recipe,index}=read(),{length,rows}=recipe,height=ribbonHeight(recipe);
    const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(3,Math.max(2,devicePixelRatio));
    if(!w||!h)return;
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
    ctx.scale(r,r);
    const fit=Math.min((w-62)/length,(h-86)/height,10);
    // Keep the design legible even for very long belts. Full extent is always available.
    const scale=zoom||Math.max(auto&&length>2*w?Math.min(1.4,(h-86)/height):0,.00001,fit);
    const width=length*scale,tall=height*scale;
    const limX=Math.max(0,(width-w)/2+31),limY=Math.max(0,(tall-h)/2+43);
    if(auto&&!zoom)dx=limX;
    dx=clamp(dx,-limX,limX);dy=clamp(dy,-limY,limY);
    const left=(w-width)/2+dx,top=(h-tall)/2+dy;
    view={left,top,w,h,scale,fit,width,tall};
    const x0=Math.max(left,0),x1=Math.min(w,left+width);
    const tick=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,100000].find(n=>n*scale>=55)||1000000;
    const base=Math.max(34,top-10),end=Math.min(h-6,top+tall+25);
    ctx.font='12px '+color('mono');ctx.textAlign='center';
    ctx.fillStyle=color('line-dark');
    ctx.fillRect(x0,base,x1-x0,1);
    for(let i=Math.ceil((x0-left)/scale/tick*5);i<=Math.floor((x1-left)/scale/tick*5);i++){
      if(i<0)continue;
      const x=left+i*tick/5*scale,large=i%5===0;
      ctx.fillStyle=color('line-dark');ctx.fillRect(x,base,1,large?-8:-4);
      if(large&&x>=14&&x<x1-46){
        ctx.fillStyle=color('ink-soft');ctx.fillText(String(Number((i*tick/50).toFixed(2))),x,base-13);
      }
    }
    ctx.fillStyle=color('ink-soft');ctx.textAlign='right';
    if(left+width<=w)ctx.fillText(cm(length),Math.max(x1,left+42),base-13);
    ctx.save();ctx.beginPath();ctx.rect(0,39,w,h-72);ctx.clip();
    let y=top;
    for(const [i,id] of rows.entries()){
      const b=bandFor(id),rowHeight=b.height*scale;
      if(y+rowHeight>0&&y<h){
        const tile=repeat(b,scale*r);
        const period=scale*b.width;
        tile.pattern.setTransform(new DOMMatrix().translate(left%period,y).scale(scale/tile.size));
        ctx.fillStyle=tile.pattern;
        ctx.fillRect(x0,Math.round(y*r)/r,x1-x0,(Math.round((y+rowHeight)*r)-Math.round(y*r))/r);
        if(i===index&&rows.length>1){
          ctx.fillStyle=color('indigo');
          const mid=y+rowHeight/2;
          ctx.beginPath();ctx.moveTo(x0-4,mid);ctx.lineTo(x0-11,mid-5);ctx.lineTo(x0-11,mid+5);ctx.fill();
        }
      }
      y+=rowHeight;
    }
    ctx.restore();
    ctx.fillStyle=color('ink-soft');ctx.textAlign='center';
    ctx.fillText(cm(length)+' × '+cm(height),w/2,end);
  }
  function draw(reset=false){
    if(reset){auto=true;zoom=dx=dy=0}
    if(!raf)raf=requestAnimationFrame(paint);
  }
  function magnify(factor,x=view?.w/2,y=view?.h/2){
    if(!view)return;
    const s=view.scale;
    zoom=clamp(s*factor,Math.max(.00001,view.fit),25);
    dx=(dx+view.w/2-x)*zoom/s+x-view.w/2;
    dy=(dy+view.h/2-y)*zoom/s+y-view.h/2;
    draw();
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    magnify(Math.exp(-clamp(e.deltaY,-120,120)*.003),e.offsetX,e.offsetY);
  },{signal,passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(!view||!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    if(!zoom)zoom=view.scale;
    drag={x:e.offsetX,y:e.offsetY,dx,dy};
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary)return;
    dx=drag.dx+e.offsetX-drag.x;dy=drag.dy+e.offsetY-drag.y;draw();
  },{signal});
  canvas.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    const click=Math.hypot(e.offsetX-drag.x,e.offsetY-drag.y)<5;
    drag=null;
    const {left,top,width,scale}=view;
    if(!click||e.offsetX<left||e.offsetX>left+width||e.offsetY<top)return;
    let y=top;
    for(const [i,id] of read().recipe.rows.entries()){
      y+=bandFor(id).height*scale;
      if(e.offsetY<y){select(i);return}
    }
  },{signal});
  canvas.addEventListener('pointercancel',()=>{drag=null},{signal});
  const observer=new ResizeObserver(()=>draw(true));
  observer.observe(canvas);
  signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(raf)},{once:true});
  return {draw,magnify,fit(){auto=false;zoom=dx=dy=0;draw()}};
}
