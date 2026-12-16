import * as T from '../vendor/three/build/three.module.js';
import {eyeVertices} from '../experience/aigala/model.js';

const vec=()=>new T.Vector3();
const H=1/120;

// The two paths share particles at the nape and the suspension knot.
export function neckCordMotion(meshes,profile,pivot){
  const sides=meshes.map(mesh=>{
    const {path,tubularSegments,radius,radialSegments}=mesh.geometry.parameters;
    const rings=path.getSpacedPoints(tubularSegments);
    const nodes=path.getSpacedPoints(18).map(rest=>({
      rest,p:rest.clone(),prev:rest.clone(),radius,
      mobility:T.MathUtils.smoothstep(.458-rest.y,0,.15)*.86+.14
    }));
    mesh.frustumCulled=false;
    return {nodes,rings,pos:mesh.geometry.attributes.position,bind:mesh.geometry.attributes.position.array.slice(),stride:radialSegments+1};
  });
  const [left,right]=sides.map(s=>s.nodes);
  right[0]=left[0];
  right[right.length-1]=left.at(-1);
  const nodes=[...left,...right.slice(1,-1)],links=[];
  nodes[0].mobility=0;
  for(const side of sides)for(let i=1;i<side.nodes.length;i++){
    const a=side.nodes[i-1],b=side.nodes[i];
    links.push({a,b,length:a.rest.distanceTo(b.rest)});
  }
  const d=vec(),offset=vec(),delta=vec();
  let omega=0,acc=0,asleep=false,quiet=0;
  function step(dt,turn,reset,obstacles,fit){
    if(reset){for(const n of nodes){n.p.copy(n.rest);n.prev.copy(n.rest);}omega=acc=quiet=0;asleep=false;}
    if(Math.abs(turn)>1e-6||obstacles?.moving||fit?.moving){quiet=0;asleep=false;}
    if(asleep||!(dt>0))return false;
    acc+=Math.min(dt,.08);
    let movement=0;
    while(acc>=H-1e-9){
      acc-=H;
      const change=((reset?0:T.MathUtils.clamp(turn/dt,-9,9))-omega)*(1-Math.exp(-18*H));
      omega+=change;
      for(const n of nodes.slice(1)){
        const {p,prev,rest,mobility:w}=n;
        d.subVectors(p,prev).multiplyScalar(.93);
        prev.copy(p);
        p.add(d).lerp(rest,(75+190*(1-w))*H*H);
        p.x+=w*(-change*H*p.z+omega*omega*H*H*p.x);
        p.z+=w*(change*H*p.x+omega*omega*H*H*p.z);
        p.y-=w*4*H*H;
      }
      for(let k=0;k<9;k++){
        for(const {a,b,length} of links){
          d.subVectors(b.p,a.p);
          const dist=d.length();
          if(dist<1e-8)continue;
          d.multiplyScalar((dist-length)/(dist*(a.mobility+b.mobility)));
          a.p.addScaledVector(d,a.mobility);
          b.p.addScaledVector(d,-b.mobility);
        }
        for(const n of nodes)if(n.mobility){
          if(k===4)obstacles?.yieldInside(n.p,n.radius);
          const {p}=n,r=Math.hypot(p.x,p.z);
          const min=profile(Math.atan2(p.x,p.z),p.y)+n.radius+.002;
          if(r<min&&r>0){p.x*=min/r;p.z*=min/r;}
        }
        if(k===4||k===8)fit?.(left.at(-1).p);
      }
      for(const n of nodes)movement=Math.max(movement,n.p.distanceToSquared(n.prev));
    }
    pivot.position.copy(left.at(-1).p);
    for(const {nodes:path,rings,pos,bind,stride} of sides){
      for(let j=0;j<rings.length;j++){
        const t=j/(rings.length-1)*(path.length-1),i=Math.min(Math.floor(t),path.length-2);
        offset.subVectors(path[i].p,path[i].rest).lerp(delta.subVectors(path[i+1].p,path[i+1].rest),t-i);
        for(let k=j*stride;k<(j+1)*stride;k++)pos.setXYZ(k,bind[3*k]+offset.x,bind[3*k+1]+offset.y,bind[3*k+2]+offset.z);
      }
      pos.needsUpdate=true;
    }
    quiet=movement<1e-11&&Math.abs(omega)<.002?quiet+dt:0;
    asleep=quiet>.25;
    return true;
  }
  return {step,links};
}

// Collision sites on the woven face move rigidly with the knot. Tail sites
// stay in spine coordinates and follow the independently simulated branches.
function eyeSites(rig,scale){
  const {eyeCenterY,design,activeCorners}=rig.layout;
  const outline=eyeVertices(design.eye);
  const sites=[];
  const add=(x,y,r)=>sites.push({local:new T.Vector3(x*.01,eyeCenterY+y*.01,0),radius:r});
  for(const [i,[x,y]] of outline.entries()){
    if(activeCorners.has(i))add(x,y,design.pompoms.radius*.01*scale);
    const [bx,by]=outline[(i+1)%outline.length];
    const rows=Math.max(2,Math.ceil(Math.hypot(x,y)*.01*scale/.015));
    for(let j=1;j<=rows;j++)for(let k=0;k<j;k++)add((x*(j-k)+bx*k)/rows,(y*(j-k)+by*k)/rows,.012);
  }
  add(0,0,.012);
  return sites;
}
export function pendantContacts(cord,rig,scale,mesh,tails){
  const sites=rig.sites??eyeSites(rig,scale),matrix=new T.Matrix4(),p=vec();
  // Correct the shared knot, so the two cords follow the rigid woven
  // face when it rides over a button, embroidery or a projecting hem.
  function fit(knot,profile){
    mesh.updateMatrix();
    matrix.makeRotationFromQuaternion(mesh.parent.quaternion).multiply(mesh.matrix);
    let lift=0;
    for(const {local,radius} of sites){
      p.copy(local).applyMatrix4(matrix).add(knot);
      const angle=Math.atan2(p.x,p.z);
      const hull=profile(angle,p.y)+radius+.006;
      lift=Math.max(lift,Math.sqrt(Math.max(0,hull*hull-p.x*p.x))-p.z);
    }
    knot.z+=lift;
  }
  function collect(field){
    mesh.updateMatrix();mesh.parent.updateMatrix();
    matrix.multiplyMatrices(mesh.parent.matrix,mesh.matrix);
    for(const s of sites)field.add(p.copy(s.local).applyMatrix4(matrix),s.radius);
    for(const {a,b} of cord.links)field.segment(a,b);
    for(const chain of tails.chains)for(let i=1;i<chain.length;i++)field.segment(chain[i-1],chain[i]);
  }
  collect.fit=fit;
  return collect;
}

// Index sphere proxies by height. Keep the long strand on the outside at a
// crossing so two cords cannot exchange sides during a fast turn.
export class StrandContacts{
  bins=new Map();
  clear(){this.bins.clear();}
  add(p,r){
    const s={x:p.x,y:p.y,z:p.z,r};
    for(let k=Math.floor((p.y-r)/.05);k<=Math.floor((p.y+r)/.05);k++){
      if(!this.bins.has(k))this.bins.set(k,[]);
      this.bins.get(k).push(s);
    }
  }
  segment(a,b){
    const count=Math.max(1,Math.ceil(a.p.distanceTo(b.p)/.012));
    for(let i=0;i<=count;i++)this.add(vec().lerpVectors(a.p,b.p,i/count),T.MathUtils.lerp(a.radius,b.radius,i/count));
  }
  displacement(p,r,inner=false){
    const base=Math.hypot(p.x,p.z);
    if(base<1e-7)return 0;
    const x=p.x/base,z=p.z/base;
    let shift=0;
    for(let k=Math.floor((p.y-r)/.05);k<=Math.floor((p.y+r)/.05);k++)for(const s of this.bins.get(k)??[]){
      const projected=x*s.x+z*s.z;
      if(projected<0||Math.abs(projected-base)>s.r+r+.055)continue;
      const chord=(s.r+r+.001)**2-(p.y-s.y)**2-(z*s.x-x*s.z)**2;
      if(chord<=0)continue;
      const distance=inner?base-projected+Math.sqrt(chord):projected-base+Math.sqrt(chord);
      shift=Math.max(shift,distance);
    }
    return shift;
  }
  yieldInside(p,r){
    const radius=Math.hypot(p.x,p.z);
    const shift=Math.min(.002,this.displacement(p,r,true)*.25);
    if(shift&&radius>shift){p.x*=1-shift/radius;p.z*=1-shift/radius;}
  }
}
