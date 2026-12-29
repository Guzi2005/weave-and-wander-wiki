import {linePosition} from './region.js';

// Use source pixels for distances. A diagonal on a tall photograph does not
// have the same normal in normalized coordinates.
export function panelCorners({region,line,vertical},width,height){
  const px=([x,y])=>[x*width,y*height];
  const [a,b,c,d]=region.map(px);
  if(!line)return vertical?[a,d,c,b]:[a,b,c,d];
  const [start,end]=line.map(px);
  const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
  const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  const across=(p,side,span)=>[p[0]+side*dy/length*span/2,p[1]-side*dx/length*span/2];
  const first=vertical?distance(a,d):distance(a,b),last=vertical?distance(b,c):distance(d,c);
  return [across(start,-1,first),across(start,1,first),across(end,1,last),across(end,-1,last)];
}

export function panelAt(panels,active,point,width,height){
  const [x,y]=point;
  let nearest=-1,limit=8;
  for(const [i,{line}] of panels.entries()){
    if(!line)continue;
    const t=linePosition(line,point,width,height);
    const [[a,b],[c,d]]=line;
    const distance=Math.hypot((a+(c-a)*t-x)*width,(b+(d-b)*t-y)*height);
    if(distance<limit){nearest=i;limit=distance}
  }
  if(nearest!==-1)return nearest;
  const inside=({region})=>region.every(([a,b],i)=>{
    const [c,d]=region[(i+1)%4];
    return (c-a)*(y-b)>=(d-b)*(x-a);
  });
  if(inside(panels[active]))return active;
  return panels.findIndex(p=>!p.line&&inside(p));
}

// Fill at pixel centres without antialiasing shared edges. Even the narrowest
// neighbouring bands must not let the photograph show through at 100%.
function fillQuad(data,width,height,points,color){
  const start=Math.max(0,Math.ceil(Math.min(...points.map(p=>p[1]))-.5));
  const stop=Math.min(height,Math.ceil(Math.max(...points.map(p=>p[1]))-.5));
  const rgb=parseInt(color.slice(1),16);
  for(let row=start;row<stop;row++){
    const y=row+.5;
    let left=Infinity,right=-Infinity;
    for(let i=0;i<4;i++){
      const a=points[i],b=points[(i+1)%4];
      if((a[1]>y)===(b[1]>y))continue;
      const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
      left=Math.min(left,x);right=Math.max(right,x);
    }
    const end=Math.min(width,Math.ceil(right-.5));
    for(let x=Math.max(0,Math.ceil(left-.5));x<end;x++){
      const offset=(row*width+x)*4;
      data[offset]=rgb>>16;data[offset+1]=(rgb>>8)&255;data[offset+2]=rgb&255;data[offset+3]=255;
    }
  }
}

export function renderOverlay(image,panels){
  const {width,height,data}=image;
  data.fill(0);
  for(const panel of panels){
    const [a,b,c,d]=panelCorners(panel,width,height);
    const total=panel.stripes.reduce((sum,band)=>sum+band.weight,0);
    const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
    let left=a,right=b,pos=0;
    for(const {weight,color} of panel.stripes){
      pos+=weight;
      const nextLeft=lerp(a,d,pos/total),nextRight=lerp(b,c,pos/total);
      fillQuad(data,width,height,[left,right,nextRight,nextLeft],color);
      left=nextLeft;right=nextRight;
    }
  }
}
