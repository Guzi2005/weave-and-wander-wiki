import * as T from '../vendor/three/build/three.module.js';
import {rearPresets,rearApron} from './rear-apron.js';
import {layerMeshes} from './wear-fit.js';

export const apronId='plain-apron';
export const fabrics={linen:['亚麻',.42,.975,.91],cotton:['棉布',.18,.96,.94],silk:['丝绸',.045,.92,.965]};
export function apronSettings(d={}){
  const ref=Object.hasOwn(rearPresets,d.apronStyle)?rearPresets[d.apronStyle]:null;
  const num=(k,lo,hi)=>T.MathUtils.clamp(Number(d[k])||1,lo,hi);
  return {...(ref?{apronStyle:d.apronStyle,flat:d.flat===true}:{}),apronLength:num('apronLength',.45,1.17),apronWidth:num('apronWidth',.55,1.45),
    apronFabric:Object.hasOwn(fabrics,d.apronFabric)?d.apronFabric:ref?.fabric??'cotton',
    apronColor:/^#[a-f0-9]{6}$/i.test(d.apronColor)?d.apronColor:ref?.color??'#8e5067'};
}

// Depth samples in the wearer's coordinates. Fill the space between samples
// with a conservative neighbourhood so narrow pleat crests also support cloth.
function support(root,scale,waist,rear=false){
  const n=80,depth=new Float32Array(n*n),p=new T.Vector3(),matrix=new T.Matrix4();
  let layers=[],reference;
  const cache=new WeakMap();
  // Scan-convert the front projection. Coarse skirts have long triangles
  // spanning several cells between the waistband and hem.
  function fill(v,a,b,c){
    const x=v[a],y=v[a+1],z=v[a+2];
    const dx=v[b]-x,dy=v[b+1]-y,ex=v[c]-x,ey=v[c+1]-y;
    const det=dx*ey-dy*ex;
    if(Math.abs(det)<1e-7)return;
    const left=Math.max(0,Math.ceil(Math.min(x,v[b],v[c]))),right=Math.min(n-1,Math.floor(Math.max(x,v[b],v[c])));
    const bottom=Math.min(n-1,Math.floor(Math.max(y,v[b+1],v[c+1])));
    for(let j=Math.max(0,Math.ceil(Math.min(y,v[b+1],v[c+1])));j<=bottom;j++)
      for(let i=left;i<=right;i++){
        const u=((i-x)*ey-(j-y)*ex)/det,w=((j-y)*dx-(i-x)*dy)/det;
        if(u>=0&&w>=0&&u+w<=1)depth[j*n+i]=Math.max(depth[j*n+i],z+u*(v[b+2]-z)+w*(v[c+2]-z));
      }
  }
  const ix=x=>Math.floor(n*(.5+x/(1.3*scale)));
  const iy=y=>Math.floor(n*(waist+.12*scale-y)/(1.55*scale));
  function scan(){
    depth.fill(-1);
    reference?.updateWorldMatrix(true,false);
    const inv=(reference||root).matrixWorld.clone().invert();
    for(const m of layerMeshes(layers)){
      if(m.isInstancedMesh||/UkrApron|Tassel|Sash|RibbonTie/.test(m.name))continue;
      m.updateWorldMatrix(true,false);
      matrix.multiplyMatrices(inv,m.matrixWorld);
      const a=m.geometry.attributes.position;
      if(cache.get(m)?.length!==a.count*3)cache.set(m,new Float32Array(a.count*3));
      const v=cache.get(m);
      for(let i=0;i<a.count;i++){
        if(m.isSkinnedMesh||m.morphTargetInfluences)m.getVertexPosition(i,p);else p.fromBufferAttribute(a,i);
        p.applyMatrix4(matrix);if(rear)p.z*=-1;
        v[3*i]=n*(.5+p.x/(1.3*scale))-.5;
        v[3*i+1]=n*(waist+.12*scale-p.y)/(1.55*scale)-.5;
        v[3*i+2]=p.z;
        const x=ix(p.x),y=iy(p.y);
        if(x>=0&&x<n&&y>=0&&y<n)depth[y*n+x]=Math.max(depth[y*n+x],p.z);
      }
      const indices=m.geometry.index?.array;
      if(indices)for(let i=0;i+2<indices.length;i+=3)fill(v,3*indices[i],3*indices[i+1],3*indices[i+2]);
      else for(let i=0;i+8<v.length;i+=9)fill(v,i,i+3,i+6);
    }
  }
  function front(x,y){
    const u=ix(x),v=iy(y);
    let z=-1;
    for(let j=Math.max(0,v-1);j<=Math.min(n-1,v+1);j++)
      for(let i=Math.max(0,u-1);i<=Math.min(n-1,u+1);i++)z=Math.max(z,depth[j*n+i]);
    return z;
  }
  return {scan,front,set(parts,space){layers=parts.flat();reference=space}};
}

export function plainApron(settings={},form){
  const opt=apronSettings(settings),[,bend,stretch,damping]=fabrics[opt.apronFabric];
  const root=new T.Group(),cols=28,rows=40,stride=cols+1;
  root.name=apronId;
  const scale=form?form.H/2.4:1,waist=form?(form.waistY??form.H*.611):1.52;
  if(opt.apronStyle)return rearApron(root,opt,form,support(root,scale,waist,true),waist);
  const W=.75*scale*opt.apronWidth,L=.98*scale*opt.apronLength;
  let cover;
  const supportMap=support(root,scale,waist),geo=new T.PlaneGeometry(W,L,cols,rows);
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:opt.apronColor,roughness:opt.apronFabric==='silk'?.43:.91,side:T.DoubleSide}));
  mesh.frustumCulled=false;root.add(mesh);
  const a=geo.attributes.position,points=[],links=[];
  const dx=W/cols,dy=L/rows;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const k=points.length;
    points.push({x:new T.Vector3(),old:new T.Vector3(),w:j?1:0});
    const link=(b,d,s)=>links.push([points[k],points[b],d,s]);
    if(i)link(k-1,dx,stretch);
    if(j)link(k-stride,dy,stretch);
    if(j&&i)link(k-stride-1,Math.hypot(dx,dy),.38);
    if(j&&i<cols)link(k-stride+1,Math.hypot(dx,dy),.38);
    if(i>1)link(k-2,2*dx,bend);
    if(j>1)link(k-stride*2,2*dy,bend);
  }
  function floor(x,y){
    const t=(waist-y)/scale;
    const row=form?.profile[Math.max(0,Math.min(62,Math.round(y/form.H*100)))];
    const r=row?.rx??.215+.092*T.MathUtils.smoothstep(t,0,.24);
    const b=(row?.z??0)+(row?.rz??.17)*Math.sqrt(Math.max(0,1-(x/r)**2));
    return Math.max(b,supportMap.front(x,y))+.009*scale;
  }
  const diff=new T.Vector3(),vel=new T.Vector3();
  let omega=0,remaining=0,acc=0;
  function step(speed){
    const h=1/90,alpha=T.MathUtils.clamp((speed-omega)*18,-48,48);
    omega+=alpha*h;
    for(const {x,old,w} of points)if(w){
      vel.subVectors(x,old).multiplyScalar(damping).clampLength(0,.035*scale);
      old.copy(x);x.add(vel);
      x.y-=9.81*h*h;
      x.x+=h*h*(omega*omega*x.x-alpha*x.z);
      x.z+=h*h*(omega*omega*x.z+alpha*x.x);
    }
    for(let iter=0;iter<6;iter++){
      for(let i=0;i<links.length;i++){
        const [u,v,d,s]=links[iter%2?links.length-1-i:i];
        if(!u.w&&!v.w)continue;
        diff.subVectors(v.x,u.x);
        diff.multiplyScalar((1-d/(diff.length()||1))*s/(u.w+v.w));
        if(u.w)u.x.add(diff);
        if(v.w)v.x.sub(diff);
      }
      for(const {x,old,w} of points){
        const z=floor(x.x,x.y);
        if(!w)x.z=z;
        else if(x.z<z){x.z=z;old.z=z;old.x+=.18*(x.x-old.x)}
      }
    }
  }
  function paint(){
    // A pressed waist gradually releases into the simulated cloth.
    points.forEach(({x},i)=>{
      const t=Math.floor(i/stride)/rows,u=i%stride/cols-.5;
      const r=T.MathUtils.smoothstep(t,.025,.16);
      if(r===1){a.setXYZ(i,x.x,x.y,x.z);return}
      const px=T.MathUtils.lerp(u*W*(.5+.72*t),x.x,r);
      const py=T.MathUtils.lerp(waist-L*t,x.y,r);
      const z=floor(px,py);
      a.setXYZ(i,px,py,Math.max(z,T.MathUtils.lerp(z,x.z,r)));
    });
    if(cover){
      // Keep the bib inside the next garment without shortening the whole
      // pattern or changing free hem rows beyond the outer garment.
      for(let i=0;i<a.count;i++){
        const z=cover.front(a.getX(i),a.getY(i));
        if(z>0)a.setZ(i,Math.min(a.getZ(i),z-.028*scale));
      }
    }
    a.needsUpdate=true;geo.computeVertexNormals();geo.boundingSphere=null;geo.boundingBox=null;
  }
  function reset(){
    root.updateWorldMatrix(true,false);supportMap.scan();cover?.scan();
    omega=acc=0;
    points.forEach(({x,old},k)=>{
      const u=k%stride/cols-.5,t=Math.floor(k/stride)/rows;
      const px=u*W*(.5+.48*(1-Math.exp(-6*t))),y=waist-L*t*.96;
      x.set(px,y,floor(px,y)+.015*scale*(1+Math.sin(u*26))*t);old.copy(x);
    });
    for(let i=0;i<26;i++)step(0);
    remaining=1.2;paint();
  }
  function advance(dt,turn=0,restart=false){
    if(restart)reset();
    if(Math.abs(turn)>.00001)remaining=2;
    if(remaining<=0||!(dt>0))return !!restart;
    supportMap.scan();cover?.scan();acc+=Math.min(dt,.055);remaining-=dt;
    while(acc>=1/90){step(T.MathUtils.clamp(turn/dt,-6,6));acc-=1/90}
    paint();return true;
  }
  Object.assign(root.userData,{advance,reset,bindCloth(){},stiffness(){},support(parts,space,outer){
    supportMap.set(parts,space);
    cover=outer?support(root,scale,waist):null;
    cover?.set([outer],space);
    reset();
  },wake(){remaining=Math.max(remaining,.25)}});
  reset();return root;
}
