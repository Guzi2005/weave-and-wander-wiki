import {sets} from './backdrops.js';

export const foldFor=id=>sets.find(s=>s.id===id)?.fold;
export function nearestFold(id){
  const index=id==='paper'?sets.length:sets.findIndex(s=>s.id===id);
  return sets.filter(s=>s.fold).sort((a,b)=>Math.abs(sets.indexOf(a)-index)-Math.abs(sets.indexOf(b)-index))[0].id;
}

// Coordinates run clockwise from the upper left. Wall feet and floor
// vertices share positions. Glue flaps below the side walls face down.
export function roomMesh(fold,w,h){
  const wrap=Array.isArray(fold);
  const uv=wrap?fold:[[0,0],[0,0],[w,0],[w,0],[0,fold],[0,fold],[w,fold],[w,fold],[0,h],[w,h]];
  const length=(a,b)=>Math.hypot(uv[a][0]-uv[b][0],uv[a][1]-uv[b][1]);
  const back=length(5,6)/2,front=length(8,9)/2,height=(length(1,5)+length(2,6))/2;
  const depth=Math.sqrt(((length(5,8)+length(6,9))/2)**2-(front-back)**2);
  const feet=[[-front,0,depth],[-back,0,0],[back,0,0],[front,0,depth]];
  const vertices=[...feet.map(([x,,z])=>[x,height,z]),...feet,feet[0],feet[3]];
  const faces=[[[1,2,6,5],1],[[5,6,9,8],.95]];
  if(wrap)faces.push([[0,1,5,4],.87],[[2,3,7,6],.92]);
  return {vertices,uv,faces,height,depth};
}

// Keep both back corners visible on portrait screens. Use the same frame
// for the paper figures, pointer picking and stored photographs.
export function roomFrame(view,id){
  const width=view?.width??760,height=view?.height??940;
  const span=Array.isArray(foldFor(id))?1200:875;
  const zoom=Math.min(1,width/span);
  const center=(height/2-(view?.y??0))*(1-zoom)+445*zoom;
  return {zoom,center};
}

const pixels=new WeakMap();
function texture(image){
  if(!pixels.has(image)){
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    c.width=image.naturalWidth;c.height=image.naturalHeight;
    ctx.drawImage(image,0,0);
    pixels.set(image,ctx.getImageData(0,0,c.width,c.height));
  }
  return pixels.get(image);
}

// Perspective-correct interpolation keeps the tiles straight at either end
// of a trapezoid. The two triangles share a diagonal, with no canvas clip seams.
function triangle(out,src,[a,b,c],light){
  const {width:w,height:h,data}=out,tex=src.data;
  const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,area=dx*ey-dy*ex;
  if(area<.001)return;
  const left=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),right=Math.min(w,Math.ceil(Math.max(a.x,b.x,c.x)));
  const top=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),bottom=Math.min(h,Math.ceil(Math.max(a.y,b.y,c.y)));
  for(let y=top;y<bottom;y++){
    for(let x=left;x<right;x++){
      const u=((x-a.x)*ey-(y-a.y)*ex)/area,v=((y-a.y)*dx-(x-a.x)*dy)/area,t=1-u-v;
      if(u<-.00001||v<-.00001||t<-.00001)continue;
      const p=t*a.r,q=u*b.r,r=v*c.r,z=1/(p+q+r);
      const s=Math.min(src.width-1,Math.floor((a.u*p+b.u*q+c.u*r)*z));
      const k=Math.min(src.height-1,Math.floor((a.v*p+b.v*q+c.v*r)*z));
      const start=4*(k*src.width+s),i=4*(y*w+x);
      data[i]=tex[start]*light;data[i+1]=tex[start+1]*light;data[i+2]=tex[start+2]*light;data[i+3]=255;
    }
  }
}

// All coordinates here are in stage units, before the canvas/view translation.
// Keep the projection independent of the texture cache and raster resolution.
export function roomProjection(id,angle=0,view){
  const {fold,foldSize}=sets.find(s=>s.id===id);
  const {vertices,uv,faces,height,depth}=roomMesh(fold,...foldSize);
  const yaw=angle*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw);
  const cp=Math.cos(.36),sp=Math.sin(.36),dist=height*3.3;
  function project([x,y,z]){
    z-=depth*.5;y-=height*.45;
    const side=x*cos+z*sin,forward=z*cos-x*sin;
    const r=1/(dist-forward*cp-y*sp);
    return {x:side*r,y:(forward*sp-y*cp)*r,r};
  }
  const points=vertices.map(project),frame=roomFrame(view,id);
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const xmin=Math.min(...xs),xmax=Math.max(...xs),bottom=Math.max(...ys);
  const left=view?.left??-(view?.x??0),right=view?.right??(view?.width??760)-(view?.x??0);
  const top=-(view?.y??0),limit=view?.floor??top+(view?.height??940);
  const span=bottom-Math.min(...ys);
  const factor=Math.min(850*frame.zoom/span,(right-left)*.97/(xmax-xmin),(limit-top)*.97/span);
  const cx=(left+right-(xmin+xmax)*factor)/2;
  const cy=Math.min(frame.center+span*factor/2,limit)-bottom*factor;
  const screen=p=>({x:cx+p.x*factor,y:cy+p.y*factor,r:p.r});
  const back=vertices[6][0],front=vertices[9][0];
  const half=v=>back+(front-back)*v;
  // Store fractions across the local width and from the wall to the front edge.
  function floorPoint([u,v]){
    return screen(project([(2*u-1)*half(v),0,v*depth]));
  }
  const ground=-height*.45;
  function floorPosition(x,y,inset=0){
    // Slide along the nearest projected edge when dragged outside the floor.
    const end=1-inset;
    const corners=[[inset,inset],[end,inset],[end,end],[inset,end]].map(floorPoint);
    let outside=false,best=Infinity,nearest;
    for(const [i,a] of corners.entries()){
      const b=corners[(i+1)%4],dx=b.x-a.x,dy=b.y-a.y;
      if(dx*(y-a.y)<dy*(x-a.x))outside=true;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
      const u=a.x+dx*t,v=a.y+dy*t,d=(x-u)**2+(y-v)**2;
      if(d<best){best=d;nearest=[u,v]}
    }
    if(outside)[x,y]=nearest;
    // Intersect the clamped camera ray with the ground plane.
    const py=(y-cy)/factor;
    const forward=(py*(dist-ground*sp)+ground*cp)/(sp+py*cp);
    const side=(x-cx)/factor*(dist-forward*cp-ground*sp);
    const clamp=t=>Math.max(inset,Math.min(end,t));
    const v=clamp(.5+(side*sin+forward*cos)/depth);
    return [clamp(.5+(side*cos-forward*sin)/(2*half(v))),v];
  }
  // On the floor, inverse camera distance is affine in screen y.
  const depthSlope=cp/(factor*(dist*sp-ground));
  return {points:points.map(screen),faces,uv,foldSize,floorPoint,floorPosition,factor,height,depthSlope};
}

export function projectRoom(canvas,image,id,angle,view){
  if(![view.width,view.height,view.x,view.y].every(Number.isFinite)||view.width<760||view.height<940||view.width>4096||view.height>4096)return;
  const src=texture(image);
  const {points,faces,uv,foldSize}=roomProjection(id,angle,view);
  const scale=Math.min(1.4,1700/view.width,1500/view.height);
  const w=canvas.width=Math.round(view.width*scale),h=canvas.height=Math.round(view.height*scale);
  const ctx=canvas.getContext('2d'),out=ctx.createImageData(w,h);
  const projected=points.map(({x,y,r},i)=>({x:(view.x+x)*w/view.width,y:(view.y+y)*h/view.height,r,
    u:uv[i][0]*src.width/foldSize[0],v:uv[i][1]*src.height/foldSize[1]}));
  for(const [ids,light] of faces){
    const [a,b,c,d]=ids.map(i=>projected[i]);
    triangle(out,src,[a,b,c],light);
    triangle(out,src,[a,c,d],light);
  }
  ctx.putImageData(out,0,0);
}
