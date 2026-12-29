import {paintPixel} from '../pattern/pixels.js';
import {paintCross,pixelSize} from './stitch.js';
import {layerHeight,selectionHeight,resizeSelection,colorsAt,catalogBands as bands,basics,recipeBand,bandFor,ribbonHeight,resizeRibbon,maxLength,patternScale} from './model.js';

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
  let preview=null;
  let zoom=0,auto=true,dx=0,dy=0,slackX=0,slackY=0,raf=0,view,drag;
  function repeat(b,s,i,colors,cross){
    const [ink,bg,...accents]=colors,palette=colors.join();
    const size=cross?pixelSize*2:clamp(Math.ceil(s)*2,b.chart?12:2,20);
    const old=tiles.get(i);
    if(old?.size===size&&old.cross===cross&&old.id===b.id&&old.gap===b.gap&&old.palette===palette&&old.path===b.path)return old;
    const c=document.createElement('canvas');
    c.width=Math.round(b.width*size);c.height=b.height*size;
    const indexed=b.chart&&!cross&&!b.art;
    const g=c.getContext('2d',{willReadFrequently:!!indexed});
    g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
    g.scale(c.width/b.width,size);
    // Fractional measured columns produce antialiased coverage. Resolve each
    // mask separately so an edge cannot borrow an unrelated palette colour.
    const output=indexed?g.getImageData(0,0,c.width,c.height):null;
    function paint(path,ink){
      if(indexed){
        g.clearRect(0,0,b.width,b.height);
        g.fillStyle=ink;
        g.fill(path);
        const mask=g.getImageData(0,0,c.width,c.height).data;
        const rgb=parseInt(ink.slice(1),16);
        for(let j=0;j<mask.length;j+=4)if(mask[j+3]>=128){
          output.data[j]=rgb>>16;output.data[j+1]=(rgb>>8)&255;output.data[j+2]=rgb&255;
        }
        return;
      }
      if(cross){
        const cell=document.createElement('canvas');
        cell.width=Math.round(size*(1+(b.gap||0)));cell.height=size*b.pitch;
        const brush=cell.getContext('2d');
        brush.translate((cell.width-size)/2,0);
        brush.scale(size/pixelSize,cell.height/pixelSize);
        paintCross(brush,ink);
        const stamp=g.createPattern(cell,'repeat');
        const step=b.chart?.pitchX??1;
        stamp.setTransform(new DOMMatrix().scale(step/cell.width,1/size));
        g.fillStyle=stamp;
      }else g.fillStyle=ink;
      g.fill(path);
    }
    if(b.art){
      if(b.frameClip){g.save();g.clip(new Path2D(b.frameClip))}
      for(const {slot,path,even,pixel} of b.art){if(pixel){paintPixel(g,pixel);continue}g.fillStyle=slot;g.fill(new Path2D(path),even?'evenodd':'nonzero')}
      if(b.frameClip)g.restore();
    }else paint(b.chart?new Path2D(b.path):paths.get(b.id),ink);
    accents.forEach((color,j)=>paint(new Path2D(b.accentPaths[j]),color));
    if(output)g.putImageData(output,0,0);
    const tile={path:b.path,size,xSize:c.width/b.width,cross,id:b.id,gap:b.gap,palette,pattern:ctx.createPattern(c,'repeat')};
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
    const {recipe}=read();
    let current=top;
    for(const [i,id] of recipe.rows.entries()){
      current+=layerHeight(recipe,i)*scale;
      if(y<current){select(i,event);return}
    }
  }
  function paint(){
    raf=0;
    const {recipe,selected}=preview??read(),{length,rows}=recipe,height=ribbonHeight(recipe);
    for(const i of tiles.keys())if(i>=rows.length)tiles.delete(i);
    const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(3,devicePixelRatio||1);
    if(!w||!h)return;
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
    ctx.scale(r,r);
    const fit=Math.min((w-32)/length,Math.max(1,h-86)/height);
    // Keep the design legible even for very long belts. Full extent is always available.
    const reset=preview?.reset;
    const scale=(!reset&&zoom)||Math.max((reset||auto)&&length>2*w?Math.min(1.4,(h-86)/height):0,.00001,fit);
    const width=length*scale,tall=height*scale;
    const limX=Math.max(0,(width-w)/2+16,(w-width)/2-16,slackX);
    const limY=Math.max(0,(tall-h)/2+43,(h-tall)/2-43,slackY);
    const align=reset||(auto&&!zoom);
    const xOffset=align?Math.max(0,(width-w)/2+16):clamp(dx,-limX,limX);
    const yOffset=align?Math.max(0,(tall-h)/2+43):clamp(dy,-limY,limY);
    const left=(w-width)/2+xOffset,top=(h-tall)/2+yOffset;
    // Hit-test the original rows throughout the gesture, even as the new design changes scale.
    if(!preview){
      dx=xOffset;dy=yOffset;
      view={left,top,w,h,scale,fit,width,tall};
    }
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
      const b=recipeBand(recipe,id,i),[sx,sy]=patternScale(recipe,i);
      const tile=repeat(b,scale*r*Math.max(sx,sy),i,colorsAt(recipe,i),recipe.surface==='cross');
      const period=scale*b.width*sx;
      tile.pattern.setTransform(new DOMMatrix().translate(left%period,y).scale(scale*sx/tile.xSize,scale*sy/tile.size));
      ctx.imageSmoothingEnabled=!!b.art&&scale*r*Math.min(sx,sy)<pixelSize;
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
    let y=top;
    for(const [i,id] of rows.entries()){
      const rowHeight=layerHeight(recipe,i)*scale;
      strip(id,y,rowHeight,i,selected.includes(i));
      y+=rowHeight;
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
    if(drag?.type==='box'&&drag.rect){
      ctx.save();ctx.fillStyle='rgba(34,120,125,.16)';ctx.strokeStyle=color('indigo');
      ctx.setLineDash([5,3]);ctx.fillRect(...drag.rect);ctx.strokeRect(...drag.rect);ctx.restore();
    }
  }
  function draw(reset=false){
    if(reset){auto=true;zoom=dx=dy=slackX=slackY=0}
    if(!raf)raf=requestAnimationFrame(paint);
  }
  function magnify(factor,x=view?.w/2,y=view?.h/2){
    if(!view)return;
    const s=view.scale;
    zoom=clamp(s*factor,Math.max(.00001,view.fit),Math.max(64,view.fit*3));
    dx=(dx+view.w/2-x)*zoom/s+x-view.w/2;
    dy=(dy+view.h/2-y)*zoom/s+y-view.h/2;
    draw();
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    if(drag||preview)return;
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
    if(!e.altKey&&(!e.shiftKey||read().recipe.rows.length>1)){
      drag={type:'box',x:e.offsetX,y:e.offsetY};
      canvas.style.cursor='crosshair';return;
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
    if(drag.type==='box'){
      drag.rect=[drag.x,drag.y,e.offsetX-drag.x,e.offsetY-drag.y];draw();return;
    }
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
      const ids=read().selected;
      let length=start.length,width=selectionHeight(start,ids);
      if(edges.right)length=clamp(start.length+Math.round(px/scale),1,maxLength);
      else if(edges.left)length=clamp(start.length-Math.round(px/scale),1,maxLength);
      if(edges.bottom)width=clamp(Math.round(width+py/scale),1,maxLength);
      else if(edges.top)width=clamp(Math.round(width-py/scale),1,maxLength);
      const next=edges.left||edges.right?resizeRibbon(start,{length}):resizeSelection(start,ids,width);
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
    if(current.type==='box'&&Math.hypot(e.offsetX-current.x,e.offsetY-current.y)>=4){
      drag=null;draw();canvas.style.cursor='';
      if(Math.max(current.x,e.offsetX)<view.left||Math.min(current.x,e.offsetX)>view.left+view.width)return;
      const {recipe,selected}=read(),ids=[];
      let y=view.top;
      for(let i=0;i<recipe.rows.length;i++){
        const end=y+layerHeight(recipe,i)*view.scale;
        if(end>Math.min(current.y,e.offsetY)&&y<Math.max(current.y,e.offsetY))ids.push(i);
        y=end;
      }
      if(ids.length)select(ids[0],{box:e.ctrlKey||e.metaKey?[...new Set([...selected,...ids])]:ids});
      return;
    }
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
    const current=drag;drag=null;draw();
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
    const {recipe}=read(),factor=view.scale;
    let top=view.top;
    for(const [from,id] of recipe.rows.entries()){
      const size=layerHeight(recipe,from)*factor;
      if(y<top+size)return {from,id,offset:y-top};
      top+=size;
    }
  }
  function insertion(item,clientY){
    if(!view)return;
    const {recipe}=read(),factor=view.scale;
    const size=(item.from==null?bandFor(item.id).height:layerHeight(recipe,item.from))*factor;
    const group=item.group;
    const lead=group.filter(i=>i<item.from).reduce((sum,i)=>sum+layerHeight(recipe,i)*factor,0);
    const y=clientY-canvas.getBoundingClientRect().top-(item.offset??size/2)-lead;
    let to=0,top=view.top;
    // Compare the dragged leading edge against the centres of the remaining strips.
    for(const [i,id] of recipe.rows.entries()){
      if(group.includes(i))continue;
      const h=layerHeight(recipe,i)*factor;
      if(y+(item.offset==null?size/2:0)<top+h/2)break;
      top+=h;to++;
    }
    return to;
  }
  return {draw,magnify,rowAt,insertion,preview(next){preview=next;draw()},fit(){auto=false;zoom=dx=dy=slackX=slackY=0;draw()}};
}
