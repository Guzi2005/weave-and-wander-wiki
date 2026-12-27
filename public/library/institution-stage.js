import {contentBox} from './institution-bounds.js';
import {layerOrder,limits,svgNode} from './institution-composition.js';

export function layerGeometry(rect,metrics,mask,transform){
  const full=contentBox(rect,{ratio:metrics.ratio,box:[0,0,1,1]},null,transform);
  const box=contentBox(rect,metrics,mask,transform);
  return {box,full,mask,opaque:metrics.opaque,origin:rect.slice(0,2)};
}

function inside(points,x,y){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,ay]=points[i],[bx,by]=points[j];
    if((ay>y)!==(by>y)&&x<ax+(bx-ax)*(y-ay)/(by-ay))hit=!hit;
  }
  return hit;
}

// SVG <image> receives pointer events throughout its rectangle, including transparent pixels.
export function pickLayer(state,geometry,[x,y]){
  let fallback=-1;
  for(const i of layerOrder(state)){
    const {box,full,mask,opaque}=geometry[i];
    if(!box||x<box[0]||y<box[1]||x>=box[2]||y>=box[3])continue;
    const u=(x-full[0])/(full[2]-full[0]),v=(y-full[1])/(full[3]-full[1]);
    if(mask?.length>=3&&!inside(mask,100*u,100*v))continue;
    if(!opaque||opaque(u,v))return i;
    // The space between letters is still useful for picking an isolated wordmark.
    if(i===0)fallback=i;
  }
  return fallback;
}

export function framedView(geometry){
  const boxes=geometry.map(g=>g.box||g.full);
  const x=Math.min(...boxes.map(b=>b[0])),y=Math.min(...boxes.map(b=>b[1]));
  const w=Math.max(...boxes.map(b=>b[2]))-x,h=Math.max(...boxes.map(b=>b[3]))-y;
  return [x-w*.09,y-h*.09,w*1.18,h*1.18].join(' ');
}

export function scaledLayer(transform,origin,factor,anchor){
  const limit=(v,i)=>Math.round(Math.max(limits[i][0],Math.min(limits[i][1],v))*1000)/1000;
  const percent=limit(transform[2]*factor,2);
  const offset=anchor.map((a,i)=>limit(transform[i]+(a-origin[i]-transform[i])*(1-percent/transform[2]),i));
  return [...offset,percent];
}
export function cornerFactor(start,current,anchor){
  const x=start[0]-anchor[0],y=start[1]-anchor[1];
  return ((current[0]-anchor[0])*x+(current[1]-anchor[1])*y)/(x*x+y*y||1);
}
export function corners([l,t,r,b]){
  return [[l,t],[r,t],[r,b],[l,b]];
}
export function outlineSelection(svg,geometry){
  const [l,t,r,b]=geometry.box||geometry.full;
  const group=svgNode('g',{class:'composition-selection','aria-hidden':'true'});
  group.append(svgNode('rect',{x:l,y:t,width:r-l,height:b-t,'vector-effect':'non-scaling-stroke','data-border':''}));
  const unit=1/svg.getScreenCTM().a;
  corners([l,t,r,b]).forEach(([x,y],i)=>{
    const handle=svgNode('g',{'data-corner':i,transform:'translate('+x+' '+y+') scale('+unit+')'});
    handle.append(svgNode('rect',{x:-11,y:-11,width:22,height:22,fill:'transparent',stroke:'none'}),
      svgNode('rect',{x:-4,y:-4,width:8,height:8,fill:'white',rx:1}));
    group.append(handle);
  });
  svg.append(group);
}
