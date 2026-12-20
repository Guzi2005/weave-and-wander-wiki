import {stitchSwatch} from './stitch.js';
import {colorsAt,bands,basics,bandFor,ribbonHeight,ribbonNaturalHeight,resizeRibbon,maxLength,patternScale} from './model.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const cm=n=>Number((n/10).toFixed(1))+' cm';
const sameSize=(a,b)=>a.length===b.length&&ribbonHeight(a)===ribbonHeight(b);
const cursorFor=edges=>{
  if(!edges)return '';
  const x=edges.left||edges.right,y=edges.top||edges.bottom;
  if(x&&y)return 'crosshair';
  return x?'ew-resize':'ns-resize';
};

// Only rasterise a single repeat of each visible chart. Length does not allocate a larger canvas.
export function ribbonStage(canvas,read,select,signal,onResize){
  const ctx=canvas.getContext('2d'),style=getComputedStyle(canvas);
  const color=key=>style.getPropertyValue('--'+key).trim();
  const font=()=>style.fontFamily||'sans-serif';
  const paths=new Map([...bands,...basics].map(b=>[b.id,new Path2D(b.path)]));
  const tiles=new Map();
  let sort=null;
  const positions=new Map();
  const motion=matchMedia('(prefers-reduced-motion: no-preference)');
  let zoom=0,auto=true,dx=0,dy=0,slackX=0,slackY=0,raf=0,view,drag;
  const swatches=new Map();
  function swatch(ink,bg){
    const key=ink+bg;
    let image=swatches.get(key);
    if(!image){
      image=new Image();
      image.onload=()=>{if(!signal.aborted)draw()};
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stitchSwatch(ink,bg));
      if(swatches.size>=32)swatches.delete(swatches.keys().next().value);
      swatches.set(key,image);
    }
    return image.complete&&image.naturalWidth?image:null;
  }
  function repeat(b,s,i,ink,bg,cross){
    const image=cross?swatch(ink,bg):null;
    const limit=2*Math.floor(Math.sqrt(2000000/(b.width*b.height))/2);
    const size=image?clamp(2*Math.ceil(s/2),6,Math.min(96,limit)):clamp(Math.ceil(s*2),2,20);
    const old=tiles.get(i);
    if(old?.size===size&&old.image===image&&old.id===b.id&&old.ink===ink&&old.bg===bg)return old;
    const c=document.createElement('canvas');
    c.width=b.width*size;c.height=b.height*size;
    const g=c.getContext('2d');
    if(image){
      const cell=document.createElement('canvas');
      cell.width=size;cell.height=size*b.pitch;
      const brush=cell.getContext('2d');
      brush.imageSmoothingQuality='high';
      for(const offset of [0,96]){
        brush.drawImage(image,offset,0,96,96,0,0,cell.width,cell.height);
        g.fillStyle=g.createPattern(cell,'repeat');
        if(!offset)g.fillRect(0,0,c.width,c.height);
        else{
          const mask=new Path2D();
          mask.addPath(paths.get(b.id),new DOMMatrix().scale(size));
          g.fill(mask);
        }
      }
    }else{
      g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
      g.scale(size,size);g.fillStyle=ink;g.fill(paths.get(b.id));
    }
    const tile={size,image,id:b.id,ink,bg,pattern:ctx.createPattern(c,'repeat')};
    tiles.set(i,tile);
    return tile;
  }
  function edgesAt(x,y){
    if(!view)return null;
    const {left,top,width,tall}=view,hit=Math.min(9,Math.max(3,tall/5));
    if(x<left-hit||x>left+width+hit||y<top-hit||y>top+tall+hit)return null;
    const onLeft=Math.abs(x-left)<=hit&&y>=top-hit&&y<=top+tall+hit;
    const onRight=Math.abs(x-(left+width))<=hit&&y>=top-hit&&y<=top+tall+hit;
    const onTop=Math.abs(y-top)<=hit&&x>=left-hit&&x<=left+width+hit;
    const onBottom=Math.abs(y-(top+tall))<=hit&&x>=left-hit&&x<=left+width+hit;
    const horizontal=onLeft&&onRight?(Math.abs(x-left)<=Math.abs(x-(left+width))?'left':'right'):onLeft?'left':onRight?'right':null;
    const vertical=onTop&&onBottom?(Math.abs(y-top)<=Math.abs(y-(top+tall))?'top':'bottom'):onTop?'top':onBottom?'bottom':null;
    if(!horizontal&&!vertical)return null;
    return {left:horizontal==='left',right:horizontal==='right',top:vertical==='top',bottom:vertical==='bottom'};
  }
  function pick(x,y,event){
    if(!view)return;
    const {left,top,width,tall,scale}=view;
    if(x<left||x>left+width||y<top||y>top+tall)return;
    const {recipe}=read(),k=ribbonHeight(recipe)/ribbonNaturalHeight(recipe);
    let current=top;
    for(const [i,id] of recipe.rows.entries()){
      current+=bandFor(id).height*k*scale;
      if(y<current){select(i,event);return}
    }
  }
  function paint(){
    raf=0;
    const {recipe,selected}=read(),{length,rows}=recipe,height=ribbonHeight(recipe),natural=ribbonNaturalHeight(recipe),ratio=height/natural;
    for(const i of tiles.keys())if(i>=rows.length)tiles.delete(i);
    const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(3,Math.max(2,devicePixelRatio));
    if(!w||!h)return;
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
    ctx.scale(r,r);
    const fit=Math.min((w-62)/length,(h-86)/height,10);
    // Keep the design legible even for very long belts. Full extent is always available.
    const scale=zoom||Math.max(auto&&length>2*w?Math.min(1.4,(h-86)/height):0,.00001,fit);
    const width=length*scale,tall=height*scale;
    const limX=Math.max(0,(width-w)/2+31,(w-width)/2-31,slackX);
    const limY=Math.max(0,(tall-h)/2+43,(h-tall)/2-43,slackY);
    if(auto&&!zoom){dx=Math.max(0,(width-w)/2+31);dy=Math.max(0,(tall-h)/2+43);}
    dx=clamp(dx,-limX,limX);dy=clamp(dy,-limY,limY);
    const left=(w-width)/2+dx,top=(h-tall)/2+dy;
    view={left,top,w,h,scale,fit,width,tall};
    const x0=Math.max(left,0),x1=Math.min(w,left+width);
    const tick=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,100000].find(n=>n*scale>=55)||1000000;
    const base=Math.max(34,top-10),end=Math.min(h-6,top+tall+25);
    ctx.font='12px '+font();ctx.textAlign='center';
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
    function strip(id,y,rowHeight,i,active){
      if(y+rowHeight<0||y>h)return;
      const b=bandFor(id),[sx,sy]=patternScale(recipe);
      const tile=repeat(b,scale*r*Math.max(sx,sy),i,...colorsAt(recipe,i),recipe.surface==='cross');
      const period=scale*b.width*sx;
      tile.pattern.setTransform(new DOMMatrix().translate(left%period,y).scale(scale*sx/tile.size,scale*sy/tile.size));
      ctx.fillStyle=tile.pattern;
      ctx.fillRect(x0,Math.round(y*r)/r,x1-x0,(Math.round((y+rowHeight)*r)-Math.round(y*r))/r);
      if(active&&rows.length>1){
        ctx.fillStyle=color('indigo');
        ctx.strokeStyle=color('indigo');ctx.lineWidth=1.5;
        ctx.strokeRect(x0+1,y+1,x1-x0-2,Math.max(1,rowHeight-2));
        const mid=y+rowHeight/2;
        ctx.beginPath();ctx.moveTo(x0-4,mid);ctx.lineTo(x0-11,mid-5);ctx.lineTo(x0-11,mid+5);ctx.fill();
      }
    }
    const order=rows.map((id,i)=>({id,i}));
    if(sort){
      for(const i of [...sort.group].reverse())order.splice(i,1);
      order.splice(sort.to,0,...sort.items.map(item=>({...item,gap:true})));
    }
    let y=top;
    for(const {i,id,gap} of order){
      const rowHeight=bandFor(id).height*ratio*scale;
      if(gap){
        ctx.save();ctx.fillStyle=color('indigo');ctx.globalAlpha=.13;
        ctx.fillRect(x0,y,x1-x0,rowHeight);
        ctx.restore();
      }else{
        const previous=positions.get(i)??y;
        const moving=sort&&motion.matches&&Math.abs(previous-y)>.5;
        const at=moving?previous+(y-previous)*.32:y;
        positions.set(i,at);
        strip(id,at,rowHeight,i,!sort&&selected.includes(i));
        if(moving)draw();
      }
      y+=rowHeight;
    }
    if(sort?.floating){
      let at=sort.y;
      ctx.save();ctx.globalAlpha=.9;
      for(const {i,id} of sort.items){
        const height=bandFor(id).height*ratio*scale;
        strip(id,at,height,i,false);
        at+=height;
      }
      ctx.strokeStyle=color('indigo');ctx.strokeRect(x0,sort.y,x1-x0,at-sort.y);
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle=color('indigo');ctx.fillStyle=color('indigo');
    ctx.save();
    ctx.globalAlpha=drag?.type==='resize'||drag?.type==='edge'?1:.5;
    ctx.lineWidth=1;
    ctx.strokeRect(left+.5,top+.5,Math.max(0,width-1),Math.max(0,tall-1));
    if(width>0&&tall>0){
      const s=4;
      if(width>42)for(const y of [top,top+tall])ctx.fillRect(left+width/2-10,y-3,20,6);
      if(tall>42)for(const x of [left,left+width])ctx.fillRect(x-3,top+tall/2-10,6,20);
      for(const [hx,hy] of [[left,top],[left+width,top],[left,top+tall],[left+width,top+tall]])
        ctx.fillRect(hx-s,hy-s,s*2,s*2);
    }
    ctx.restore();
    ctx.fillStyle=color('ink-soft');ctx.textAlign='center';
    ctx.fillText('长 '+cm(length)+' · 宽 '+cm(height),w/2,end);
  }
  function draw(reset=false){
    if(reset){auto=true;zoom=dx=dy=slackX=slackY=0}
    if(!raf)raf=requestAnimationFrame(paint);
  }
  function magnify(factor,x=view?.w/2,y=view?.h/2){
    if(!view)return;
    const s=view.scale;
    zoom=clamp(s*factor,Math.max(.00001,view.fit),64);
    dx=(dx+view.w/2-x)*zoom/s+x-view.w/2;
    dy=(dy+view.h/2-y)*zoom/s+y-view.h/2;
    draw();
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    if(drag||sort)return;
    magnify(Math.exp(-clamp(e.deltaY,-120,120)*.003),e.offsetX,e.offsetY);
  },{signal,passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(!view||!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    const edges=edgesAt(e.offsetX,e.offsetY);
    if(edges){
      const {recipe,index}=read();
      drag={type:'edge',edges,x:e.offsetX,y:e.offsetY,recipe,index,prev:{zoom,auto,dx,dy,slackX,slackY}};
      canvas.style.cursor=cursorFor(edges);
      return;
    }
    if(!zoom)zoom=view.scale;
    drag={type:'pan',x:e.offsetX,y:e.offsetY,dx,dy};
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(!drag){
      canvas.style.cursor=cursorFor(edgesAt(e.offsetX,e.offsetY));
      return;
    }
    if(!e.isPrimary)return;
    if(drag.type==='edge'){
      if(Math.hypot(e.offsetX-drag.x,e.offsetY-drag.y)<3)return;
      // At a corner lock to the dominant axis once, until pointer release.
      const e0=drag.edges;
      if((e0.left||e0.right)&&(e0.top||e0.bottom)){
        drag.edges=Math.abs(e.offsetX-drag.x)>=Math.abs(e.offsetY-drag.y)
          ?{left:e0.left,right:e0.right}:{top:e0.top,bottom:e0.bottom};
      }
      auto=false;zoom=view.scale;
      drag={...drag,type:'resize',scale:view.scale,startRecipe:drag.recipe,
        base:{left:view.left,top:view.top,width:view.width,tall:view.tall,w:view.w,h:view.h},
        last:drag.recipe,changed:false};
      canvas.style.cursor=cursorFor(drag.edges);
    }
    if(drag.type==='resize'){
      const {edges,recipe:start,scale,base}=drag,px=e.offsetX-drag.x,py=e.offsetY-drag.y;
      let length=start.length,width=ribbonHeight(start);
      if(edges.right)length=clamp(start.length+Math.round(px/scale),1,maxLength);
      else if(edges.left)length=clamp(start.length-Math.round(px/scale),1,maxLength);
      if(edges.bottom)width=clamp(Math.round(width+py/scale),1,maxLength);
      else if(edges.top)width=clamp(Math.round(width-py/scale),1,maxLength);
      const next=resizeRibbon(start,edges.left||edges.right?{length}:{width});
      if(sameSize(next,drag.last))return;
      drag.last=next;drag.changed=true;
      const targetW=next.length*scale,targetH=ribbonHeight(next)*scale;
      const desiredLeft=edges.left?base.left+base.width-targetW:base.left;
      const desiredTop=edges.top?base.top+base.tall-targetH:base.top;
      dx=desiredLeft-(base.w-targetW)/2;
      dy=desiredTop-(base.h-targetH)/2;
      slackX=Math.max(slackX,Math.abs(dx));slackY=Math.max(slackY,Math.abs(dy));
      onResize?.(next,'move',start);
      draw();
      return;
    }
    if(drag.type==='pan'){
      dx=drag.dx+e.offsetX-drag.x;dy=drag.dy+e.offsetY-drag.y;
      canvas.style.cursor='grabbing';
      draw();
    }
  },{signal});
  canvas.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    const current=drag;
    if(current.type==='edge'){
      drag=null;
      if(Math.hypot(e.offsetX-current.x,e.offsetY-current.y)<5)pick(e.offsetX,e.offsetY,e);
      canvas.style.cursor=cursorFor(edgesAt(e.offsetX,e.offsetY));
      return;
    }
    if(current.type==='resize'){
      drag=null;
      if(current.changed&&!sameSize(current.startRecipe,current.last))
        onResize?.(current.last,'end',current.startRecipe);
      else if(current.changed){
        slackX=current.prev.slackX;slackY=current.prev.slackY;
        onResize?.(current.startRecipe,'cancel',current.startRecipe);
      }
      else if(Math.hypot(e.offsetX-current.x,e.offsetY-current.y)<5)
        pick(e.offsetX,e.offsetY,e);
      draw();
      canvas.style.cursor=cursorFor(edgesAt(e.offsetX,e.offsetY));
      return;
    }
    drag=null;
    const click=Math.hypot(e.offsetX-current.x,e.offsetY-current.y)<5;
    canvas.style.cursor=cursorFor(edgesAt(e.offsetX,e.offsetY));
    if(click)pick(e.offsetX,e.offsetY,e);
  },{signal});
  canvas.addEventListener('pointercancel',()=>{
    if(!drag)return;
    const current=drag;drag=null;
    if(current.type==='resize'){
      onResize?.(current.startRecipe,'cancel',current.startRecipe);
      zoom=current.prev.zoom;auto=current.prev.auto;dx=current.prev.dx;dy=current.prev.dy;
      slackX=current.prev.slackX;slackY=current.prev.slackY;
      draw();
    }
    canvas.style.cursor='';
  },{signal});
  canvas.addEventListener('pointerleave',()=>{if(!drag)canvas.style.cursor=''},{signal});
  const observer=new ResizeObserver(()=>draw(true));
  observer.observe(canvas);
  signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(raf)},{once:true});
  function rowAt(clientX,clientY){
    if(!view||read().recipe.rows.length<2)return;
    const rect=canvas.getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top;
    if(edgesAt(x,y)||x<view.left||x>view.left+view.width||y<view.top)return;
    const {recipe}=read(),factor=view.tall/ribbonNaturalHeight(recipe);
    let top=view.top;
    for(const [from,id] of recipe.rows.entries()){
      const size=bandFor(id).height*factor;
      if(y<top+size)return {from,id,offset:y-top};
      top+=size;
    }
  }
  function insertion(item,clientY){
    if(!item||!view){sort=null;draw();return}
    const {recipe}=read(),factor=view.tall/ribbonNaturalHeight(recipe);
    const size=bandFor(item.id).height*factor;
    const group=item.group;
    const items=group.length?group.map(i=>({i,id:recipe.rows[i]})):[{id:item.id}];
    const lead=group.filter(i=>i<item.from).reduce((sum,i)=>sum+bandFor(recipe.rows[i]).height*factor,0);
    const y=clientY-canvas.getBoundingClientRect().top-(item.offset??size/2)-lead;
    let to=0,top=view.top;
    // Compare the dragged leading edge against the centres of the remaining strips.
    for(const [i,id] of recipe.rows.entries()){
      if(group.includes(i))continue;
      const h=bandFor(id).height*factor;
      if(y+(item.offset==null?size/2:0)<top+h/2)break;
      top+=h;to++;
    }
    sort={items,group,to,y,floating:item.offset!=null};
    draw();return to;
  }
  return {draw,magnify,detail(){if(view)magnify(24/(view.scale*Math.min(...patternScale(read().recipe))))},rowAt,insertion,fit(){auto=false;zoom=dx=dy=slackX=slackY=0;draw()}};
}
