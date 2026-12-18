import * as T from '../../vendor/three/build/three.module.js';
import {bounds} from './graph.js';

// Subdivide every boundary at the same fractions, regardless of edge length.
// Adjacent triangles share samples, paired edges are welded before relaxation.
export function tessellate(points,n){
  const faces=T.ShapeUtils.triangulateShape(points.map(([x,y])=>new T.Vector2(x,y)),[]);
  // Earcut may omit a collinear notch. Split its enclosing edge explicitly.
  for(let i=0;i<points.length;i++){
    if(faces.some(f=>f.includes(i)))continue;
    for(const f of faces){
      const k=f.findIndex((a,j)=>{
        const b=f[(j+1)%3],d=(u,v)=>Math.hypot(...points[u].map((x,t)=>x-points[v][t]));
        return Math.abs(d(a,i)+d(i,b)-d(a,b))<1e-7;
      });
      if(k<0)continue;
      const c=f[(k+2)%3];
      faces.push([i,f[(k+1)%3],c]);f[(k+1)%3]=i;break;
    }
  }
  const samples=[],ids=new Map(),tri=[];
  function id(x,y){
    const key=x.toFixed(6)+','+y.toFixed(6);
    if(!ids.has(key)){ids.set(key,samples.length);samples.push([x,y])}
    return ids.get(key);
  }
  const edges=points.map(([x,y],k)=>{
    const [u,v]=points[(k+1)%points.length];
    return Array.from({length:n+1},(_,j)=>id((x*(n-j)+u*j)/n,(y*(n-j)+v*j)/n));
  });
  for(const face of faces){
    const [a,b,c]=face.map(i=>points[i]);
    function at(i,j){
      const coord=k=>(a[k]*(n-i-j)+b[k]*i+c[k]*j)/n;
      return id(coord(0),coord(1));
    }
    for(let i=0;i<n;i++)for(let j=0;i+j<n;j++){
      tri.push(at(i,j),at(i+1,j),at(i,j+1));
      if(i+j<n-1)tri.push(at(i+1,j),at(i+1,j+1),at(i,j+1));
    }
  }
  return {samples,edges,tri};
}
export function assemble(g){
  const root=new T.Group(),nodes=[],links=[],panels=[],N=g.pieces.reduce((s,p)=>s+p.points.length,0)>220?4:9;
  for(const [i,p] of g.pieces.entries()){
    const box=bounds(p.points),data=tessellate(p.points,N);
    const ids=data.samples.map(([x,y])=>{
      const q={pos:new T.Vector3(),id:nodes.length,u:x-box.x-box.w/2,v:y-box.y};
      nodes.push(q);return q;
    });
    const geometry=new T.BufferGeometry();
    geometry.setIndex(data.tri);
    geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(ids.length*3),3));
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:p.color,side:T.DoubleSide,roughness:.95}));
    mesh.userData.index=i;mesh.frustumCulled=false;root.add(mesh);
    panels.push({ids,box,p,geometry,edges:data.edges.map(row=>row.map(j=>ids[j]))});
    for(let j=0;j<data.tri.length;j+=3)for(let k=0;k<3;k++){
      const a=ids[data.tri[j+k]],b=ids[data.tri[j+(k+1)%3]];
      const du=Math.abs(a.u-b.u),dv=Math.abs(a.v-b.v);
      links.push({a,b,length:Math.hypot(du,dv)/100,k:(p.cross?du>dv:dv>du)?.52:.25});
    }
  }
  function first(q){return q.parent?q.parent=first(q.parent):q}
  const edge=([i,k])=>panels[i].edges[k];
  for(const {a,b,flip} of g.seams)edge(a).forEach((q,i)=>{
    const x=first(q),y=first(edge(b)[flip?N-i:i]);
    if(x!==y)y.parent=x;
  });
  const particles=nodes.filter(q=>first(q)===q);
  for(const q of particles){q.goal=new T.Vector3();q.count=0}
  for(const q of nodes){q.point=first(q);q.point.count++}
  const d=new T.Vector3(),delta=new T.Vector3();
  let age=0;
  function fit(avatar){
    for(const q of particles)q.goal.set(0,0,0);
    for(const {ids,p,box} of panels){
      const sign=p.place==='L'?-1:1;
      const bone=name=>avatar?.getObjectByName(name+p.place);
      const arm=['L','R'].includes(p.place);
      const at=(name,fallback)=>arm&&bone(name)?bone(name).getWorldPosition(new T.Vector3()):fallback;
      const shoulder=at('UpperArm',new T.Vector3(sign*.155,1.79,0));
      const hand=at('Hand',new T.Vector3(sign*.3,1.17,.025));
      const axis=hand.sub(shoulder).normalize(),outer=new T.Vector3(-axis.y*sign,axis.x*sign,0).normalize();
      for(const {u,v,point} of ids){
        const y=1.955-(v+p.y)/100,x=(u+p.x)/100;
        if(arm){
          const a=x/box.w*100*Math.PI*2,r=box.w/628;
          d.copy(shoulder).addScaledVector(axis,(v+p.y)/100).addScaledVector(outer,r*Math.cos(a));
          d.z-=r*Math.sin(a);
        }else if(p.place==='flat')d.set(x,y,.32);
        else{
          const hip=1-T.MathUtils.smoothstep(y,1.2,1.67);
          const r=.224+.123*hip-.062*T.MathUtils.smoothstep(y,1.78,1.97);
          const angle=T.MathUtils.clamp(x/r,-1.57,1.57);
          d.set(r*Math.sin(angle),y,(p.place==='back'?-1:1)*r*.79*Math.cos(angle));
          if(y>1.72){
            const shoulder=T.MathUtils.smoothstep(y,1.72,1.955);
            d.x+=(x*.66-d.x)*shoulder;
            d.z*=1-.8*shoulder*Math.min(1,Math.abs(x)/.16);
            d.y+=(.045-.056*Math.min(1,Math.abs(x)/.32))*shoulder;
          }
        }
        point.goal.add(d);
      }
    }
    for(const q of particles)q.pos.copy(q.goal.divideScalar(q.count));
    age=0;
    for(let i=0;i<15;i++)relax();
    paint();
  }
  function relax(){
    for(const q of particles){
      q.pos.y-=.002;
      q.pos.lerp(q.goal,q.goal.y>1.82?.32:.065);
    }
    for(const {a,b,length,k} of links){
      const x=a.point.pos,y=b.point.pos;
      delta.subVectors(x,y);
      const dist=delta.length();
      if(dist<1e-7)continue;
      delta.multiplyScalar((1-length/dist)*(dist>length?k:.06));
      x.sub(delta);y.add(delta);
    }
    for(const {pos:q} of particles){
      const hip=1-T.MathUtils.smoothstep(q.y,1.2,1.67),neck=T.MathUtils.smoothstep(q.y,1.78,1.99);
      const r=Math.hypot(q.x/(.205+.127*hip-.104*neck),q.z/(.158+.07*hip-.064*neck));
      if(r>0&&r<1){q.x/=r;q.z/=r}
      // Rounded shoulder clearance, blending from the neck into the arm root.
      if(q.y>1.68&&q.y<2.04){
        const dx=q.x-T.MathUtils.clamp(q.x,-.192,.192),dy=q.y-1.841;
        const radius=Math.hypot(dx/.113,dy/.108,q.z/.132);
        if(radius>0&&radius<1){
          const push=1/radius-1;
          q.x+=dx*push;q.y+=dy*push;q.z+=q.z*push;
        }
      }
    }
  }
  function paint(){
    for(const {geometry,ids} of panels){
      const a=geometry.attributes.position;
      ids.forEach(({point:{pos}},i)=>a.setXYZ(i,pos.x,pos.y,pos.z));
      a.needsUpdate=true;geometry.computeVertexNormals();geometry.boundingSphere=null;
    }
  }
  root.userData.bindCloth=fit;
  root.userData.advance=()=>{
    if(age++>24)return false;
    relax();paint();return true;
  };
  fit();return root;
}