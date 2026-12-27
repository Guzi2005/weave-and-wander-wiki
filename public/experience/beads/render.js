import {isMould} from './czech.js';
import {roundness,isCut} from './cuts.js';
import {beadMesh,WIDTHS} from './mesh.js';
import {rocailles,onRocailleFacet} from './rocailles.js';
import {pressedMould} from './pressed-mould.js';
import {materialNodes,pearlPoint,formWarp} from './materials.js';
import {seedPoint} from './seeds.js';
import {makeShader} from './shader.js';
import {slitCentre,slitWidth} from '../../library/cowrie.js';

const norm=([x,y,z])=>{const n=Math.hypot(x,y,z)||1;return [x/n,y/n,z/n];};
const cache=new Map();
function remember(map,k,value,max){
  if(map.size>=max)map.delete(map.keys().next().value);
  map.set(k,value);return value;
}
function ellipsoid(bead,preview){
  const {shape}=bead,width=9*WIDTHS[shape],vertices=[],faces=[];
  const n=preview&&bead.randomForm?20:shape==='baroque'||shape==='cowrie'||shape==='seed'?80:64;
  for(let i=0;i<=n/2;i++){
    const t=Math.PI*(2*i/n-.5),x=Math.sin(t),r=Math.cos(t);
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,y=r*Math.cos(a),z=r*Math.sin(a);
      let p=[x,y,z];
      if(shape==='baroque')p=pearlPoint(bead,x,y,z);
      if(shape==='seed')p=seedPoint(bead,x,y,z);
      if(shape==='cowrie')p=[x,y,z*.78-.12*Math.exp(-(((y-slitCentre(x))/.09)**2))*Math.max(0,z)];
      vertices.push([p[0]*width,p[1]*9,p[2]*9]);
      const k=i*n+j,l=i*n+(j+1)%n;
      if(i)faces.push([k-n,l-n,l,k]);
    }
  }
  return {vertices,faces};
}
// Subdivide the original cut before projecting it towards a sphere. This
// changes both the silhouette and the shading, without jumping at mid-travel.
function roundedStone(shape,material,amount){
  const mesh=beadMesh(shape,material,true);
  if(!amount)return mesh;
  const vertices=mesh.vertices.slice(),width=9*WIDTHS[shape];
  let faces=mesh.faces.flatMap(face=>face.slice(2).map((v,i)=>[face[0],face[i+1],v]));
  for(let pass=0;pass<3;pass++){
    const edges=new Map();
    function mid(i,j){
      const key=Math.min(i,j)*65536+Math.max(i,j);
      if(!edges.has(key))edges.set(key,vertices.push(vertices[i].map((p,k)=>(p+vertices[j][k])/2))-1);
      return edges.get(key);
    }
    faces=faces.flatMap(([a,b,c])=>{
      const u=mid(a,b),v=mid(b,c),w=mid(c,a);
      return [[a,u,w],[u,b,v],[w,v,c],[u,v,w]];
    });
  }
  return {faces,vertices:vertices.map(([x,y,z])=>{
    const k=1-amount+amount/Math.hypot(x/width,y/9,z/9);
    return [x*k,y*k,z*k];
  })};
}
const meshes=new Map(),motionMeshes=new WeakMap();
export function geometry(bead,preview=false){
  const {shape,material,form}=bead,method=bead.czech?.method;
  const amount=method==='fire'?.28+.72*roundness(bead):roundness(bead);
  const key=JSON.stringify([shape,material,form,method,amount,bead.randomForm,preview&&!!bead.randomForm,bead.seed,bead.variation,bead.seedShape]);
  if(preview&&bead.randomForm){
    const hit=motionMeshes.get(bead);
    if(hit?.key===key)return hit.mesh;
  }else if(meshes.has(key))return meshes.get(key);
  const pressed=isMould(shape);
  const organic=shape==='baroque'||shape==='cowrie'||shape==='seed';
  const sphere=['round','oval','facet'].includes(shape);
  const raw=pressed?pressedMould(shape,form,method):organic||sphere&&amount===1?ellipsoid(bead,preview):
    sphere?roundedStone(shape,material,amount):beadMesh(shape,material,false);
  const warp=bead.randomForm&&(bead.variation??.52)>0?formWarp(bead):null;
  const vertices=raw.vertices.map(([x,y,z])=>{
    if(warp){
      const [u,v]=warp(x/(9*WIDTHS[shape]),y/9,z/9);
      y=9*u;z=9*v;
    }
    if(method==='table'&&!pressed&&!organic)z=Math.max(-5.45,Math.min(5.45,z));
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
      const polished=rocailles[shape]?.cut&&[a,b,c].every(index=>onRocailleFacet(raw.vertices[index]));
      triangles.push([a,b,c,polished||amount<1?norm(normal):null,polished]);
    }
  }
  const mesh={vertices,triangles,normals:normals.map(norm),amount,edges:raw.edges};
  if(preview&&bead.randomForm){motionMeshes.set(bead,{key,mesh});return mesh;}
  return remember(meshes,key,mesh,32);
}
const isOval=bead=>(!bead.randomForm||bead.variation===0)&&['round','oval','facet'].includes(bead.shape)&&roundness(bead)===1&&!bead.form?.taper&&bead.czech?.method!=='table';
const supports=new WeakMap();
// Distance from the bore axis to the work surface in units of nominal radius.
// Rolling a flat or asymmetric bead changes which vertex touches the tray.
export function beadSupport(bead){
  const angle=bead.angle??0,known=supports.get(bead);
  if(known?.angle===angle)return known.height;
  const roll=angle*Math.PI/180,s=Math.sin(roll),c=Math.cos(roll);
  let height=0;
  if(isOval(bead))height=Math.hypot(s,c*(bead.form?.depth??1));
  else for(const [,y,z] of geometry(bead,!!bead.randomForm).vertices)height=Math.max(height,-(y*s+z*c)/9);
  supports.set(bead,{angle,height});
  return height;
}
function rotation(angle,pitch,roll,yaw){
  const c=Math.cos(angle),s=Math.sin(angle),p=Math.cos(pitch),q=Math.sin(pitch);
  const r=Math.cos(roll),t=Math.sin(roll),cy=Math.cos(yaw),sy=Math.sin(yaw);
  return ([x,y,z])=>{
    const b=y*r-z*t,h=z*r+y*t,v=x*s+b*c;
    const u=x*c-b*s,w=h*cy-u*sy;
    return [u*cy+h*sy,v*p-w*q,v*q+w*p];
  };
}

// Intersect a view ray with the ellipsoid in bead space. The gradient of
// the implicit surface gives a seamless normal, even at maximum zoom.
function traceOval(bead,rotate,buffer){
  const {n,span,panX,panY,width,height,perspective,front,back,surface}=buffer;
  const [ax,ay,az]=rotate([1,0,0]),[bx,by,bz]=rotate([0,1,0]),[cx,cy,cz]=rotate([0,0,1]);
  const a=1/(9*WIDTHS[bead.shape]*(bead.form?.length??1))**2,b=1/81,c=1/(9*(bead.form?.depth??1))**2;
  for(let row=0;row<height;row++)for(let col=0;col<width;col++){
    const u=((col-(width-1)/2)/n-panX)*span,v=((row-(height-1)/2)/n-panY)*span;
    const x=ax*u+ay*v,y=bx*u+by*v,z=cx*u+cy*v;
    const dx=az-perspective*x,dy=bz-perspective*y,dz=cz-perspective*z;
    const A=a*dx*dx+b*dy*dy+c*dz*dz,B=a*x*dx+b*y*dy+c*z*dz,C=a*x*x+b*y*y+c*z*z-1;
    const disc=B*B-A*C;
    if(disc<0)continue;
    const d=Math.sqrt(disc),t=(d-B)/A,i=row*width+col,k=i*6;
    front[i]=t;back[i]=(-d-B)/A;
    const X=x+dx*t,Y=y+dy*t,Z=z+dz*t;
    surface[k]=X/9;surface[k+1]=Y/9;surface[k+2]=Z/9;
    const inv=1/Math.sqrt((X*a)**2+(Y*b)**2+(Z*c)**2);
    surface[k+3]=(ax*a*X+bx*b*Y+cx*c*Z)*inv;
    surface[k+4]=(ay*a*X+by*b*Y+cy*c*Z)*inv;
    surface[k+5]=(az*a*X+bz*b*Y+cz*c*Z)*inv;
  }
}

// Return of studio light from a polished pavilion. The reflected direction
// samples a broad sky, a dark horizon and two narrow studio lights.
function pavilionLight([x,y,z]){
  const rx=2*x*z,ry=2*y*z,rz=2*z*z-1;
  return .35*ry+.23*rz+.57*Math.tanh(7*(rx+.42*ry-.16))+
    .7*Math.exp(-65*(ry-.35*rx+.29)**2)-.5*Math.exp(-52*(ry+.45*rx-.34)**2);
}
function rasterize(mesh,rotate,buffer){
  const {n,span,panX,panY,width,height,perspective,front,back,surface,rear,rim}=buffer;
  const points=mesh.vertices.map(p=>{
    const [x,y,z]=rotate(p),w=1/(1-z*perspective);
    return [n*(x*w/span+panX)+(width-1)/2,n*(y*w/span+panY)+(height-1)/2,z,w];
  });
  const normals=mesh.normals.map(rotate);
  for(const [a,b,c,flat,polished] of mesh.triangles){
    const [x,y,z]=points[a],[bx,by,bz]=points[b],[cx,cy,cz]=points[c];
    const u=bx-x,v=by-y,w=cx-x,h=cy-y,det=u*h-v*w;
    if(Math.abs(det)<1e-8)continue;
    const normal=flat&&rotate(flat);
    const bounce=rear&&normal?pavilionLight(normal)*(1-mesh.amount):0;
    const x1=Math.max(0,Math.ceil(Math.min(x,bx,cx))),x2=Math.min(width-1,Math.max(x,bx,cx));
    const y1=Math.max(0,Math.ceil(Math.min(y,by,cy))),y2=Math.min(height-1,Math.max(y,by,cy));
    for(let row=y1;row<=y2;row++)for(let col=x1;col<=x2;col++){
      let j=((col-x)*h-(row-y)*w)/det,k=((row-y)*u-(col-x)*v)/det,i=1-j-k;
      if(i<-.00001||j<-.00001||k<-.00001)continue;
      if(perspective){
        i*=points[a][3];j*=points[b][3];k*=points[c][3];
        const sum=i+j+k;i/=sum;j/=sum;k/=sum;
      }
      const depth=i*z+j*bz+k*cz,idx=row*width+col;
      if(depth<back[idx]){
        back[idx]=depth;
        if(rear)rear[idx]=bounce;
      }
      if(depth<=front[idx])continue;
      front[idx]=depth;
      if(rim)rim[idx]=i*mesh.edges[a]+j*mesh.edges[b]+k*mesh.edges[c];
      for(let l=0;l<3;l++){
        surface[6*idx+l]=(i*mesh.vertices[a][l]+j*mesh.vertices[b][l]+k*mesh.vertices[c][l])/9;
        const smooth=i*normals[a][l]+j*normals[b][l]+k*normals[c][l];
        surface[6*idx+3+l]=polished?normal[l]:normal?normal[l]+mesh.amount*(smooth-normal[l]):smooth;
      }
    }
  }
}
export const coreFit=bead=>Math.min(1,WIDTHS[bead.shape]*(bead.form?.length??1),bead.form?.depth??1);

// Refract a camera ray at the outside surface, then intersect the inner
// sphere in view space. The scattering footprint grows with the distance
// travelled through the shell. No screen-space blur or fixed sprite.
function traceCore(bead,rotate,buffer){
  const {front,back,surface,width,height,n,span,perspective,panX,panY}=buffer;
  const {radius,offset,haze,blur}=bead.frosted;
  const fit=coreFit(bead);
  const r=fit*radius,[cx,cy,cz]=rotate([offset*(fit-r)*.94,0,0]);
  const eta=.82,mask=new Float32Array(width*height),light=new Float32Array(width*height);
  const pixel=span/(9*n);
  for(let i=0;i<front.length;i++){
    if(front[i]===-Infinity)continue;
    const k=i*6,px=(i%width-(width-1)*.5-n*panX)*pixel,py=(Math.floor(i/width)-(height-1)*.5-n*panY)*pixel;
    const d=1-front[i]*perspective;
    const x=px*d-cx,y=py*d-cy,z=front[i]/9-cz;
    const ax=px*9*perspective,ay=py*9*perspective,inv=1/Math.sqrt(1+ax*ax+ay*ay);
    const nx=surface[k+3],ny=surface[k+4],nz=surface[k+5];
    const norm=(nz<0?-1:1)/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    const cosine=Math.max(0,(nz-nx*ax-ny*ay)*norm*inv);
    const bend=norm*(eta*cosine-Math.sqrt(1-eta*eta*(1-cosine*cosine)));
    const dx=eta*ax*inv+bend*nx,dy=eta*ay*inv+bend*ny,dz=-eta*inv+bend*nz;
    const t=-(x*dx+y*dy+z*dz),dist2=Math.max(0,x*x+y*y+z*z-t*t);
    const cap=Math.sqrt(Math.max(0,r*r-dist2)),entry=t-cap;
    const thickness=(front[i]-back[i])/9;
    if(t+cap<=0||thickness<=0)continue;
    const spread=pixel*.58+fit*blur*(.07+.54*haze)*(.43+.76*Math.max(0,entry));
    const a=Math.max(0,Math.min(1,.5+(r-Math.sqrt(dist2))/(2*spread)));
    const clearance=Math.max(0,Math.min(1,.5+(thickness-entry)/(2*spread)));
    mask[i]=a*a*(3-2*a)*Math.min(1,r/(spread*1.1))*clearance*clearance*(3-2*clearance);
    const key=(-.54*(x+entry*dx)-.66*(y+entry*dy)+.52*(z+entry*dz))/r;
    light[i]=.84+.22*Math.min(1,Math.max(0,key))+.06*cap/r;
  }
  return {mask,light};
}
export function renderPixels(bead,angle,pitch,environment,n,span,{yaw=0,panX=0,panY=0,perspective=0,width=n,height=n,capture,preview=false}={}){
  const rotate=rotation(angle,pitch,(bead.angle??0)*Math.PI/180,yaw);
  const front=new Float32Array(width*height).fill(-Infinity),back=new Float32Array(width*height).fill(Infinity);
  const surface=new Float32Array(width*height*6);
  const rear=isCut(bead.shape)?new Float32Array(width*height):null;
  const rim=isMould(bead.shape)&&bead.czech?new Float32Array(width*height):null;
  const buffer={n,span,panX,panY,width,height,perspective,front,back,surface,rear,rim};
  if(isOval(bead))traceOval(bead,rotate,buffer);
  else rasterize(geometry(bead,preview),rotate,buffer);
  if(capture)capture.front=front;
  const core=bead.frosted?.radius?traceCore(bead,rotate,buffer):null;
  const pixels=new Uint8ClampedArray(width*height*4),shade=makeShader(bead,environment,rotate);
  // Convert the connected height field to a tangent-plane normal. Derivatives
  // use bead units (not pixels), and never cross a silhouette or a deep seam.
  const heights=shade.height?new Float32Array(width*height):null;
  if(heights)for(let i=0;i<width*height;i++){
    if(front[i]===-Infinity)continue;
    const k=i*6;
    heights[i]=shade.height(surface[k],surface[k+1],surface[k+2],surface[k+3],core?.mask[i]??0);
  }
  const delta=(i,j)=>Math.abs(front[i]-front[j])<4*span/n?heights[j]-heights[i]:0;
  for(let i=0;i<width*height;i++){
    if(front[i]===-Infinity)continue;
    const k=i*6,x=surface[k],y=surface[k+1],z=surface[k+2];
    let nx=surface[k+3],ny=surface[k+4],nz=surface[k+5];
    if(heights){
      const slope=.68*n/span*(nz<0?-1:1);
      const dx=((i%width===width-1?0:delta(i,i+1))-(i%width?delta(i,i-1):0))*slope;
      const dy=(delta(i,i+width)-delta(i,i-width))*slope;
      const dot=(dx*nx+dy*ny)/(nx*nx+ny*ny+nz*nz||1);
      nx+=dot*nx-dx;ny+=dot*ny-dy;nz+=dot*nz;
    }
    const scale=(nz<0?-1:1)/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    shade(pixels,i*4,x,y,z,nx*scale,ny*scale,nz*scale,(front[i]-back[i])/18,rear?.[i]??0,rim?.[i],core?.mask[i]??0,core?.light[i]??1);
    if(bead.shape==='cowrie'&&z>0){
      const t=x/(WIDTHS.cowrie*(bead.form?.length??1));
      if(Math.abs(y-slitCentre(t))<slitWidth(t)*(.84+.21*Math.cos(60*t)))
        for(let j=0;j<3;j++)pixels[i*4+j]*=.32;
    }
  }
  return pixels;
}
export function drawMaterial(canvas,bead,angle,pitch,environment,n,span,camera){
  canvas.width=camera?.width??n;canvas.height=camera?.height??n;
  const ctx=canvas.getContext('2d');
  ctx.putImageData(new ImageData(renderPixels(bead,angle,pitch,environment,n,span,camera),canvas.width,canvas.height),0,0);
}
export function renderStamp(bead,angle,pitch,environment,id){
  if(typeof document==='undefined')return '';
  const span=Math.max(30,20*WIDTHS[bead.shape]*(bead.form?.length??1),22*(bead.form?.depth??1));
  // A uniformly dyed sphere has no orientation-dependent features. Reuse
  // the full-resolution stamp instead of repainting it on every orbit.
  const invariant=!bead.randomForm&&bead.shape==='round'&&roundness(bead)===1&&!bead.form&&!bead.czech&&
    !bead.frosted?.offset&&(!bead.frosted?.grain||environment==='flat')&&materialNodes(bead).layers?.length===0;
  if(invariant){angle=0;pitch=0;}
  const n=id.startsWith('thumb-')?48:id.startsWith('focus-')?768:id.startsWith('zoom-')?352:
    invariant&&/^(moving-|small-|sample-)/.test(id)?216:
    id.startsWith('moving-')?112:id.startsWith('small-')?80:
    id.startsWith('export-')||id==='stone'?256:/^(bead-ring|stack-|bead-in-hand|bead-rolling|sample-)/.test(id)?216:104;
  // Physical diameter is applied by the SVG pose, not by the material shader.
  const {size,...appearance}=bead;
  const key=JSON.stringify([appearance,angle.toFixed(3),pitch.toFixed(3),environment,n]);
  if(cache.has(key))return cache.get(key);
  const canvas=document.createElement('canvas');
  drawMaterial(canvas,bead,angle,pitch,environment,n,span);
  // Resolve subpixel coverage in premultiplied alpha before SVG transforms.
  // A fractional silhouette stays smooth even as the image crosses pixel centres.
  const stamp=document.createElement('canvas');
  stamp.width=stamp.height=Math.round(n*(n>=168 ? .875 : .8));
  const ctx=stamp.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(canvas,0,0,stamp.width,stamp.height);
  return remember(cache,key,'<image pointer-events="none" x="'+(-span/2)+'" y="'+(-span/2)+'" width="'+span+'" height="'+span+'" href="'+stamp.toDataURL()+'"/>',180);
}
