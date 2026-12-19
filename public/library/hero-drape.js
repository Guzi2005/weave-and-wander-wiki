import {Vector3 as V,Ray,Matrix4} from '../vendor/three/build/three.module.js';

// Two selvedges. Warp, weft, bias and two-row bending links are solved
// together. Both narrow ends meet the same movable hip attachment.
export function drapeBand(curve,width,ease,group,fringeLength){
  const N=56,rows=[],links=[],delta=new V(),particles=[];
  const link=(a,b,k)=>links.push({a,b,k,length:a.pos.distanceTo(b.pos)});
  for(let i=0;i<=N;i++){
    const u=i/N,c=curve.getPointAt(u),t=curve.getTangentAt(u);
    const normal=new V(c.x*.58,Math.max(0,c.y-1.72)*1.6,c.z).normalize();
    const axis=new V().crossVectors(t,normal).normalize();
    const span=width*Math.min(1,.15+Math.min(i,N-i)*.42);
    const row=[-1,1].map(s=>{
      const pos=c.clone().addScaledVector(axis,s*span*.5);
      const particle={pos,ideal:pos.clone(),prev:pos.clone(),normal,limit:0};
      particles.push(particle);
      return particle;
    });
    rows.push(row);
    link(...row,1);
    for(let j=0;j<2;j++){
      if(i)link(row[j],rows[i-1][j],.9);
      if(i)link(row[j],rows[i-1][1-j],.5);
      if(i>1)link(row[j],rows[i-2][j],.28);
    }
  }
  const joint=curve.getPointAt(0);
  const anchor=joint.clone();
  const point=new V();
  function constrain(){
    for(const {a,b,length,k} of links){
      delta.subVectors(b.pos,a.pos);
      const dist=delta.length();
      delta.multiplyScalar(.5*k*(dist-length)/Math.max(1e-6,dist));
      a.pos.add(delta);b.pos.sub(delta);
    }
    for(const p of particles){
      const depth=p.limit-delta.subVectors(p.pos,p.ideal).dot(p.normal);
      if(depth>0)p.pos.addScaledVector(p.normal,depth);
    }
    point.set(0,0,0);
    for(const p of ends)point.addScaledVector(p.pos,.25);
    joint.copy(point).lerp(anchor,.83);
    for(const p of ends)p.pos.copy(joint);
  }
  const ends=[...rows[0],...rows[N]];
  let sleep=0;
  function advance(dt,turn,reset){
    if(reset){for(const p of particles)p.prev.copy(p.pos);sleep=0;}
    if(Math.abs(turn)>.00001)sleep=0;
    if(sleep>1.6)return false;
    const h=Math.min(dt,1/30);
    sleep+=h;
    for(const p of particles){
      delta.subVectors(p.pos,p.prev).multiplyScalar(Math.exp(-9*h));
      p.prev.copy(p.pos);
      p.pos.add(delta);
      p.pos.y-=4*h*h;
      p.pos.z+=p.pos.x*turn*.19;
      p.pos.x-=p.pos.z*turn*.19;
      // Static friction on the shoulder keeps the fold from sliding off.
      const friction=p.ideal.y>1.83 ? .55 : .042;
      p.pos.lerp(p.ideal,friction);
      p.pos.addScaledVector(p.normal,p.limit*friction);
    }
    for(let j=0;j<8;j++)constrain();
    return true;
  }
  // Cast at both edges and the centre after a clothing change, in avatar
  // coordinates. Reuse the resulting local contact planes during motion.
  function fit(model){
    model.updateWorldMatrix(true,true);
    const triangles=[],bins=Array.from({length:40},()=>[]);
    const bin=y=>Math.max(0,Math.min(39,Math.floor(y*20)));
    const inv=model.matrixWorld.clone().invert();
    const transform=new Matrix4();
    model.traverseVisible(o=>{
      if(!o.isMesh||/hair|bun|MeshInstance3D|face|earring|neck$|hand|mitten|arm|sleeve|cuff|head|braid|eye|necklace|shoe|sock/i.test(o.name))return;
      for(let node=o;node;node=node.parent)if(node===group)return;
      o.skeleton?.update();
      // Skin each vertex once per garment swap, not once per ray.
      const g=o.geometry;
      if(!g?.attributes.position||o.isInstancedMesh)return;
      transform.multiplyMatrices(inv,o.matrixWorld);
      const vertices=Array.from({length:g.attributes.position.count},(_,i)=>o.getVertexPosition(i,new V()).applyMatrix4(transform));
      const idx=g.index?.array;
      for(let i=0;i<(idx?.length||vertices.length);i+=3){
        const a=vertices[idx?idx[i]:i],b=vertices[idx?idx[i+1]:i+1],c=vertices[idx?idx[i+2]:i+2];
        const bottom=Math.min(a.y,b.y,c.y),top=Math.max(a.y,b.y,c.y);
        if(bottom>1.98||top<.14)continue;
        const index=triangles.length;
        triangles.push(a,b,c);
        for(let j=bin(bottom);j<=bin(top);j++)bins[j].push(index);
      }
    });
    const ray=new Ray(),hit=new V();
    function contact(pos,n){
      ray.origin.copy(pos).addScaledVector(n,.24);
      ray.direction.copy(n).negate();
      const low=bin(Math.min(ray.origin.y,pos.y-.18*n.y));
      const high=bin(Math.max(ray.origin.y,pos.y-.18*n.y));
      let dist=-Infinity;
      for(let i=low;i<=high;i++)for(const j of bins[i]){
        const a=triangles[j],b=triangles[j+1],c=triangles[j+2];
        if(!ray.intersectTriangle(a,b,c,false,hit)||hit.y>1.975)continue;
        dist=Math.max(dist,hit.sub(pos).dot(n));
      }
      if(dist<-.18)return -.032;
      return Math.max(-.094,dist+.013+ease*.55);
    }
    for(const [a,b] of rows){
      const mid=contact(point.lerpVectors(a.ideal,b.ideal,.5),a.normal);
      for(const p of [a,b]){
        p.limit=Math.max(mid-.008,contact(p.ideal,p.normal));
        p.pos.copy(p.ideal).addScaledVector(p.normal,p.limit);
        p.prev.copy(p.pos);
      }
    }
    anchor.copy(ends[0].ideal);
    anchor.addScaledVector(ends[0].normal,Math.max(-.065,...ends.map(p=>p.limit))+.014);
    sleep=0;
    for(let j=0;j<24;j++)advance(1/60,0,false);
    // Estimate the minimum outward lean that clears the widening skirt.
    let lean=0;
    const side=new V(Math.sign(anchor.x),0,0);
    for(let y=.09;y<.19+fringeLength;y+=.045){
      const sample=anchor.clone();sample.y-=y;
      lean=Math.max(lean,Math.atan2(contact(sample,side)+.032,y));
    }
    return Math.min(.64,lean);
  }
  for(let j=0;j<20;j++)advance(1/60,0,false);
  function frame(u){
    const f=u*N,i=Math.min(N-1,Math.floor(f)),t=f-i;
    const edge=j=>new V().lerpVectors(rows[i][j].pos,rows[i+1][j].pos,t);
    const a=edge(0),b=edge(1),side=b.clone().sub(a).divideScalar(width);
    const normal=new V().lerpVectors(rows[i][0].normal,rows[i+1][0].normal,t).normalize();
    const tangent=delta.subVectors(rows[i+1][0].pos,rows[i][0].pos).add(rows[i+1][1].pos).sub(rows[i][1].pos);
    if(side.lengthSq()>.01)normal.crossVectors(side,tangent).normalize();
    return {point:a.lerp(b,.5),side,normal};
  }
  return {frame,fit,advance,joint};
}
