import {beadMesh,WIDTHS} from './mesh.js';
import {pressedMould} from './pressed-mould.js';
import {pearlPoint} from './materials.js';
import {makeShader} from './shader.js';
import {slitCentre,slitWidth} from '../../library/cowrie.js';

const norm=([x,y,z])=>{const n=Math.hypot(x,y,z)||1;return [x/n,y/n,z/n];};
const cache=new Map();
function remember(map,k,value,max){
  if(map.size>=max)map.delete(map.keys().next().value);
  map.set(k,value);return value;
}
function ellipsoid(bead){
  const {shape}=bead,width=9*WIDTHS[shape],vertices=[],faces=[];
  const n=shape==='baroque'||shape==='cowrie'?80:64;
  for(let i=0;i<=n/2;i++){
    const t=Math.PI*(2*i/n-.5),x=Math.sin(t),r=Math.cos(t);
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,y=r*Math.cos(a),z=r*Math.sin(a);
      let p=[x,y,z];
      if(shape==='baroque')p=pearlPoint(bead,x,y,z);
      if(shape==='cowrie')p=[x,y,z*.78-.12*Math.exp(-(((y-slitCentre(x))/.09)**2))*Math.max(0,z)];
      vertices.push([p[0]*width,p[1]*9,p[2]*9]);
      const k=i*n+j,l=i*n+(j+1)%n;
      if(i)faces.push([k-n,l-n,l,k]);
    }
  }
  return {vertices,faces};
}
const meshes=new Map();
function geometry(bead){
  const {shape,material,form}=bead,cut=bead.faceted??(shape==='facet');
  const key=JSON.stringify([shape,material,form,cut,bead.seed,bead.variation]);
  if(meshes.has(key))return meshes.get(key);
  const pressed=shape==='czechFlower'||shape==='czechBird';
  const organic=shape==='baroque'||shape==='cowrie';
  const smooth=organic||(!cut&&['round','oval','facet'].includes(shape));
  const raw=pressed?pressedMould(shape):smooth?ellipsoid(bead):beadMesh(shape,material,cut);
  const vertices=raw.vertices.map(([x,y,z])=>{
    const taper=1+(form?.taper??0)*x/(9*WIDTHS[shape]);
    return [x*(form?.length??1),y*taper,z*taper*(form?.depth??1)];
  });
  const normals=vertices.map(()=>[0,0,0]),triangles=[];
  for(const face of raw.faces??raw.indices.map(t=>t.v)){
    for(let j=2;j<face.length;j++){
      const a=face[0],b=face[j-1],c=face[j];
      const [u,v,w]=vertices[b].map((p,i)=>p-vertices[a][i]);
      const [d,e,f]=vertices[c].map((p,i)=>p-vertices[a][i]);
      const normal=[v*f-w*e,w*d-u*f,u*e-v*d];
      for(const index of [a,b,c])for(let k=0;k<3;k++)normals[index][k]+=normal[k];
      triangles.push([a,b,c,cut&&!organic?norm(normal):null]);
    }
  }
  return remember(meshes,key,{vertices,triangles,normals:normals.map(norm)},64);
}
function rotation(angle,pitch,roll){
  const c=Math.cos(angle),s=Math.sin(angle),p=Math.cos(pitch),q=Math.sin(pitch);
  const r=Math.cos(roll),t=Math.sin(roll);
  return ([x,y,z])=>{
    const b=y*r-z*t,h=z*r+y*t,v=x*s+b*c;
    return [x*c-b*s,v*p-h*q,v*q+h*p];
  };
}

// Orthographic z-buffer shared by the live turntable, the string and its exports.
// Texture coordinates are interpolated in bead space, so veins follow a turned bead.
export function renderPixels(bead,angle,pitch,environment,n,span){
  const mesh=geometry(bead),rotate=rotation(angle,pitch,(bead.angle??0)*Math.PI/180);
  const points=mesh.vertices.map(p=>{
    const [x,y,z]=rotate(p);return [n*(x/span+.5)-.5,n*(y/span+.5)-.5,z];
  });
  const normals=mesh.normals.map(rotate);
  const front=new Float32Array(n*n).fill(-Infinity),back=new Float32Array(n*n).fill(Infinity);
  const surface=new Float32Array(n*n*6);
  for(const [a,b,c,flat] of mesh.triangles){
    const [x,y,z]=points[a],[bx,by,bz]=points[b],[cx,cy,cz]=points[c];
    const u=bx-x,v=by-y,w=cx-x,h=cy-y,det=u*h-v*w;
    if(Math.abs(det)<1e-8)continue;
    const normal=flat&&rotate(flat);
    const x1=Math.max(0,Math.ceil(Math.min(x,bx,cx))),x2=Math.min(n-1,Math.max(x,bx,cx));
    const y1=Math.max(0,Math.ceil(Math.min(y,by,cy))),y2=Math.min(n-1,Math.max(y,by,cy));
    for(let row=y1;row<=y2;row++)for(let col=x1;col<=x2;col++){
      const j=((col-x)*h-(row-y)*w)/det,k=((row-y)*u-(col-x)*v)/det,i=1-j-k;
      if(i<-.00001||j<-.00001||k<-.00001)continue;
      const depth=i*z+j*bz+k*cz,idx=row*n+col;
      back[idx]=Math.min(back[idx],depth);
      if(depth<=front[idx])continue;
      front[idx]=depth;
      for(let l=0;l<3;l++){
        surface[6*idx+l]=(i*mesh.vertices[a][l]+j*mesh.vertices[b][l]+k*mesh.vertices[c][l])/9;
        surface[6*idx+3+l]=normal?normal[l]:i*normals[a][l]+j*normals[b][l]+k*normals[c][l];
      }
    }
  }
  const pixels=new Uint8ClampedArray(n*n*4),shade=makeShader(bead,environment);
  // Convert the connected height field to a tangent-plane normal. Derivatives
  // use bead units (not pixels), and never cross a silhouette or a deep seam.
  const heights=shade.height?new Float32Array(n*n):null;
  if(heights)for(let i=0;i<n*n;i++){
    if(front[i]===-Infinity)continue;
    const k=i*6;
    heights[i]=shade.height(surface[k],surface[k+1],surface[k+2],surface[k+3]);
  }
  const delta=(i,j)=>Math.abs(front[i]-front[j])<4*span/n?heights[j]-heights[i]:0;
  for(let i=0;i<n*n;i++){
    if(front[i]===-Infinity)continue;
    const k=i*6,x=surface[k],y=surface[k+1],z=surface[k+2];
    let nx=surface[k+3],ny=surface[k+4],nz=surface[k+5];
    if(heights){
      const slope=.68*n/span*(nz<0?-1:1);
      const dx=(delta(i,i+1)-delta(i,i-1))*slope,dy=(delta(i,i+n)-delta(i,i-n))*slope;
      const dot=(dx*nx+dy*ny)/(nx*nx+ny*ny+nz*nz||1);
      nx+=dot*nx-dx;ny+=dot*ny-dy;nz+=dot*nz;
    }
    const scale=(nz<0?-1:1)/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    shade(pixels,i*4,x,y,z,nx*scale,ny*scale,nz*scale,(front[i]-back[i])/18);
    if(bead.shape==='cowrie'&&z>0){
      const t=x/(WIDTHS.cowrie*(bead.form?.length??1));
      if(Math.abs(y-slitCentre(t))<slitWidth(t)*(.84+.21*Math.cos(60*t)))
        for(let j=0;j<3;j++)pixels[i*4+j]*=.32;
    }
  }
  return pixels;
}
export function drawMaterial(canvas,bead,angle,pitch,environment,n,span){
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  ctx.putImageData(new ImageData(renderPixels(bead,angle,pitch,environment,n,span),n,n),0,0);
}
export function renderStamp(bead,angle,pitch,environment,id){
  if(typeof document==='undefined')return '';
  const span=Math.max(30,20*WIDTHS[bead.shape]*(bead.form?.length??1),22*(bead.form?.depth??1));
  const n=id.startsWith('focus-')?640:id.startsWith('moving-')?64:
    id.startsWith('export-')||id==='stone'?224:id.startsWith('bead-ring')?168:104;
  const key=JSON.stringify([bead,angle.toFixed(3),pitch.toFixed(3),environment,n]);
  if(cache.has(key))return cache.get(key);
  const canvas=document.createElement('canvas');
  drawMaterial(canvas,bead,angle,pitch,environment,n,span);
  return remember(cache,key,'<image pointer-events="none" x="'+(-span/2)+'" y="'+(-span/2)+'" width="'+span+'" height="'+span+'" href="'+canvas.toDataURL()+'"/>',180);
}
