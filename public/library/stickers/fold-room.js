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

export function projectRoom(canvas,image,id,angle,view){
  const src=texture(image);
  const {vertices,uv,faces,height,depth}=roomMesh(foldFor(id),src.width,src.height);
  const yaw=angle*Math.PI/180,pitch=.36,dist=height*3.3;
  const points=vertices.map(([x,y,z],i)=>{
    z-=depth*.5;y-=height*.45;
    const side=x*Math.cos(yaw)+z*Math.sin(yaw),forward=z*Math.cos(yaw)-x*Math.sin(yaw);
    const r=1/(dist-forward*Math.cos(pitch)-y*Math.sin(pitch));
    return {x:side*r,y:(forward*Math.sin(pitch)-y*Math.cos(pitch))*r,r,u:uv[i][0],v:uv[i][1]};
  });
  if(![view.width,view.height,view.x,view.y].every(Number.isFinite)||view.width<760||view.height<940||view.width>4096||view.height>4096)return;
  const scale=Math.min(1.4,1700/view.width,1500/view.height);
  const w=canvas.width=Math.round(view.width*scale),h=canvas.height=Math.round(view.height*scale);
  const ctx=canvas.getContext('2d'),out=ctx.createImageData(w,h);
  const frame=roomFrame(view,id);
  const center=(view.x+380)*scale,base=(view.y+frame.center+425*frame.zoom)*scale;
  const factor=850*frame.zoom*scale/(Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y)));
  const bottom=Math.max(...points.map(p=>p.y));
  const projected=points.map(p=>({...p,x:center+p.x*factor,y:base+(p.y-bottom)*factor}));
  for(const [ids,light] of faces){
    const [a,b,c,d]=ids.map(i=>projected[i]);
    triangle(out,src,[a,b,c],light);
    triangle(out,src,[a,c,d],light);
  }
  ctx.putImageData(out,0,0);
}
