import {Vector3 as V} from '../vendor/three/build/three.module.js';

// Intersect triangles with a plane. A taut web bridges the small valleys
// between folds, so use the supporting polygon of the cut.
function section(triangles,axis,h,accept,indices){
  let points=[];
  const spans=[];
  for(let k=0;k<(indices?.length??triangles.length/3);k++){
    const i=indices?indices[k]:3*k;
    const start=points.length;
    for(let j=0;j<3;j++){
      const a=triangles[i+j],b=triangles[i+(j+1)%3];
      if((a[axis]<h)===(b[axis]<h))continue;
      const p=new V().lerpVectors(a,b,(h-a[axis])/(b[axis]-a[axis]));
      if(accept(p))points.push(p);
    }
    if(axis==='y'&&h<1.51&&points.length===start+2){
      const a=points[start].x,b=points[start+1].x;
      spans.push([Math.min(a,b),Math.max(a,b)]);
    }
  }
  if(spans.length){
    // Ignore detached sleeve runs in combined shirt meshes.
    const runs=[];
    for(const [a,b] of spans.sort((a,b)=>a[0]-b[0])){
      const last=runs.at(-1);
      if(!last||a>last[1]+.005)runs.push([a,b]);
      else last[1]=Math.max(last[1],b);
    }
    const trunk=runs.find(([a,b])=>a<0&&b>0);
    if(trunk)points=points.filter(p=>p.x>=trunk[0]&&p.x<=trunk[1]);
  }
  const u=axis==='y'?'x':'y';
  points.sort((a,b)=>a[u]-b[u]||a.z-b.z);
  const chain=list=>{
    const out=[];
    for(const p of list){
      while(out.length>1){
        const a=out.at(-2),b=out.at(-1);
        if((b[u]-a[u])*(p.z-a.z)>(p[u]-a[u])*(b.z-a.z))break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return chain(points).concat(chain(points.reverse()));
}

function closest(poly,p){
  let best=Infinity;
  const point=new V(),edge=new V(),v=new V(),normal=new V();
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    edge.subVectors(b,a);
    const t=v.subVectors(p,a).dot(edge)/edge.lengthSq();
    v.copy(a).addScaledVector(edge,Math.max(0,Math.min(1,t)));
    const d=p.distanceToSquared(v);
    if(d<best){
      best=d;point.copy(v);normal.set(edge.z,0,-edge.x).normalize();
    }
  }
  return {point,normal};
}

// Unroll each front/back half between the same two anchors. Slide the
// crossing of each horizontal section along its perimeter to minimize
// strip length. Only the knot and shoulder seat are fixed.
export function sashPath(triangles,hipY,seatX,count,indicesAt){
  const sign=Math.sign(seatX),base=1.68,levels=32;
  const cuts=[];
  for(let i=0;i<=levels;i++){
    const y=hipY+(base-hipY)*i/levels;
    const poly=section(triangles,'y',y,p=>Math.abs(p.z)<.65,indicesAt?.(y));
    if(poly.length<3)return null;
    cuts.push(poly);
  }
  const shoulder=section(triangles,'x',seatX,p=>p.y>=base-.035&&p.y<1.955);
  if(shoulder.length<3)return null;
  const crown=shoulder.reduce((a,b)=>a.y>b.y?a:b);
  if(crown.y<base+.06)return null;
  const joint=closest(cuts[0],new V(-sign*.65,hipY,.27)).point;
  function run(face){
    const anchor=new V(seatX,base,face*.7);
    const path=cuts.map((poly,i)=>{
      const f=i/levels;
      const target=joint.clone().lerp(anchor,f);
      target.z+=face*Math.sin(f*Math.PI)*.5;
      return closest(poly,target).point;
    });
    path[0]=joint;
    // The last horizontal cut joins the vertical shoulder section.
    const cap=[];
    for(let j=1;j<shoulder.length;j++){
      const p=shoulder[(shoulder.indexOf(crown)+face*j+shoulder.length)%shoulder.length];
      if(p.y<=base)break;
      cap.unshift(p);
    }
    const seam=cuts[levels],hits=[];
    for(let i=0;i<seam.length;i++){
      const a=seam[i],b=seam[(i+1)%seam.length];
      if((a.x<seatX)!==(b.x<seatX))hits.push(a.clone().lerp(b,(seatX-a.x)/(b.x-a.x)));
    }
    if(hits.length)path[levels]=hits.reduce((a,b)=>face*a.z>face*b.z?a:b);
    for(let k=0;k<100;k++){
      for(let j=1;j<levels;j++){
        const i=k%2?j:levels-j,a=path[i-1],b=path[i+1];
        const p=path[i],da=p.distanceTo(a),db=p.distanceTo(b);
        const target=a.clone().lerp(b,da/(da+db));
        path[i]=closest(cuts[i],target).point;
      }
    }
    return path.concat(cap);
  }
  const raw=[...run(1),crown,...run(-1).reverse()];
  let length=0;
  const arc=raw.map((p,i)=>length+=i?p.distanceTo(raw[i-1]):0);
  let j=1;
  let line=Array.from({length:count+1},(_,i)=>{
    const d=length*i/count;
    while(j<arc.length-1&&arc[j]<d)j++;
    return raw[j-1].clone().lerp(raw[j],(d-arc[j-1])/Math.max(1e-9,arc[j]-arc[j-1]));
  });
  const smooth=(v,i,arr)=>i&&i<count?v.clone().multiplyScalar(.5).addScaledVector(arr[i-1],.25).addScaledVector(arr[i+1],.25):v;
  for(let k=0;k<6;k++)line=line.map(smooth);
  const tangent=(p,i)=>line[Math.min(count,i+1)].clone().sub(line[Math.max(0,i-1)]).normalize();
  const sides=[-.035,.035].map(dx=>section(triangles,'x',seatX+dx,p=>p.y>=base-.06&&p.y<1.955));
  let normals=line.map((p,i)=>{
    if(p.y>base){
      const t=tangent(p,i);
      const n=new V(0,-t.z,t.y).normalize();
      if(sides.every(poly=>poly.length)){
        const [a,b]=sides.map(poly=>Math.max(...poly.map(q=>q.dot(n))));
        n.x=(a-b)/.07;
      }
      return n.normalize();
    }
    const k=Math.max(0,Math.min(levels,Math.round(levels*(p.y-hipY)/(base-hipY))));
    const {normal}=closest(cuts[k],p);
    // Vertical slope from neighboring cuts along the local outward normal.
    const a=closest(cuts[Math.max(0,k-1)],p).point,b=closest(cuts[Math.min(levels,k+1)],p).point;
    normal.y=-b.clone().sub(a).dot(normal)/(b.y-a.y);
    return normal.normalize();
  });
  for(let k=0;k<5;k++)normals=normals.map(smooth);
  // Remove the artificial corner between sections. Allow tangential
  // sliding across the shoulder, preserving the seat at the crest.
  const peak=line.reduce((a,p,i)=>p.y>line[a].y?i:a,0);
  for(let k=0;k<48;k++)line=line.map((p,i,arr)=>{
    if(i===peak||!i||i===count)return p;
    return smooth(p,i,arr).sub(p).projectOnPlane(normals[i]).add(p);
  });
  return line.map((point,i)=>{
    const t=tangent(point,i),normal=normals[i].projectOnPlane(t).normalize();
    return {point,normal,axis:new V().crossVectors(t,normal).normalize()};
  });
}
