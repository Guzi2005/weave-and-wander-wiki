// Search a low-resolution silhouette for a continuous strip of land.
// The three parallel samples reserve clearance above and below the baseline.
const angles=[0,-16,16,-32,32,-48,48].map(degrees=>{
  const a=degrees*Math.PI/180;
  return {degrees,c:Math.cos(a),s:Math.sin(a)};
});
export function findLabelBand(width,height,inside,minWidth){
  let best=null;
  const radius=Math.hypot(width,height)/2;
  const step=Math.max(2,radius/165);
  for(const {degrees,c,s} of angles){
    const range=(height*c+width*Math.abs(s))/2;
    for(let y=-range+9;y<range-8;y+=step*1.5){
      const cx=width/2-y*s,cy=height/2+y*c;
      let run=0;
      for(let x=-radius;x<=radius;x+=step){
        const px=cx+x*c,py=cy+x*s;
        if(!inside(px,py)||!inside(px-8*s,py+8*c)||!inside(px+8*s,py-8*c)){
          run=0;
          continue;
        }
        run+=step;
        if(run<minWidth)continue;
        const mid=x-(run-step)/2;
        const score=run*(1-Math.abs(degrees)*.004)-Math.hypot(mid,y)*.50;
        if(!best||score>best.score)best={x:cx+mid*c,y:cy+mid*s,degrees,run,score};
      }
    }
  }
  return best;
}

let serial=0;
export function atlasLettering(svg,node){
  const labels=node('g',{class:'av-lettering','aria-hidden':'true','pointer-events':'none'});
  svg.append(labels);
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const shapes=new WeakMap();
  const prefix='av-name-'+(++serial)+'-';
  let lastScale=0;
  function layout(paths,[x,y,w,h],scale,margin,obstacles){
    lastScale=scale;
    const result=document.createDocumentFragment();
    const taken=[...obstacles];
    for(const path of paths){
      const name=path.dataset.mapLabel||path.dataset.name.split(' · ')[0];
      if(!name)continue;
      const count=Array.from(name).length;
      const minimum=Math.max(36,count*12+7);
      const b=path.getBBox();
      const left=Math.max(margin,(b.x-x)*scale),top=Math.max(5,(b.y-y)*scale);
      const width=Math.min(w*scale-5,(b.x+b.width-x)*scale)-left;
      const height=Math.min(h*scale-5,(b.y+b.height-y)*scale)-top;
      if(width<minimum*.65||height<20||width*height<minimum*35)continue;
      const step=Math.max(2,width/240,height/150);
      canvas.width=Math.ceil(width/step);
      canvas.height=Math.ceil(height/step);
      ctx.setTransform(scale/step,0,0,scale/step,(-x*scale-left)/step,(-y*scale-top)/step);
      if(!shapes.has(path))shapes.set(path,new Path2D(path.getAttribute('d')));
      ctx.fill(shapes.get(path),'evenodd');
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      const stride=canvas.width;
      const inside=(u,v)=>u>=0&&v>=0&&u<width&&v<height&&
        pixels[4*(Math.floor(v/step)*stride+Math.floor(u/step))+3]>190;
      const band=findLabelBand(width,height,inside,minimum);
      if(!band)continue;
      const cx=left+band.x,cy=top+band.y,angle=band.degrees*Math.PI/180;
      const size=Math.min(21,Math.max(12,band.run/(count*2.25)));
      const gap=Math.max(0,Math.min(size*1.1,(band.run*.72-count*size)/Math.max(1,count-1)));
      const span=count*size+(count-1)*gap;
      const dx=(span*Math.cos(angle)+size*Math.abs(Math.sin(angle)))/2+3;
      const dy=(span*Math.abs(Math.sin(angle))+size*Math.cos(angle))/2+4;
      if(taken.some(r=>cx+dx>r.left&&cx-dx<r.right&&cy+dy>r.top&&cy-dy<r.bottom))continue;
      taken.push({left:cx-dx,right:cx+dx,top:cy-dy,bottom:cy+dy});
      const group=node('g',{transform:`translate(${x+cx/scale} ${y+cy/scale}) scale(${1/scale}) rotate(${band.degrees})`});
      const id=prefix+taken.length,half=span/2+gap+4,rise=Math.min(span*.055,8);
      const curve=node('path',{id,fill:'none',stroke:'none',d:`M${-half} ${rise/2} Q0 ${-rise*1.5} ${half} ${rise/2}`});
      const text=node('text',{'text-anchor':'middle','font-size':size,'letter-spacing':gap,dy:size*.36});
      const line=node('textPath',{href:'#'+id,startOffset:half+gap/2});
      line.textContent=name;
      text.append(line);
      group.append(curve,text);result.append(group);
    }
    labels.replaceChildren(result);
  }
  function clear(){
    labels.replaceChildren();
    lastScale=0;
  }
  function limitScale(scale){
    if(lastScale&&(scale>lastScale*1.35||scale<lastScale*.72))clear();
  }
  return {layout,clear,limitScale};
}
