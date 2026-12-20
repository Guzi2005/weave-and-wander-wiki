import {Vector3 as V,Ray,Matrix4,Triangle,MathUtils} from '../vendor/three/build/three.module.js';
import {sashPath} from './hero-section.js';

// Two selvedges. Warp, weft, bias and two-row bending links are solved
// together. Both narrow ends meet the same movable hip attachment.
export function drapeBand(curve,width,ease,group,fringeLength){
  const N=72,rows=[],links=[],delta=new V(),particles=[];
  const link=(a,b,k)=>links.push({a,b,k,length:a.pos.distanceTo(b.pos)});
  function displayFrame(i){
    const u=i/N,c=curve.getPointAt(u),t=curve.getTangentAt(u);
    const normal=new V(c.x*.58,Math.max(0,c.y-1.72)*1.6,c.z).normalize();
    const axis=new V().crossVectors(t,normal).normalize();
    return {point:c,normal,axis};
  }
  const halfWidth=i=>width*.5*Math.min(1,.8+Math.min(i,N-i)*.1);
  for(let i=0;i<=N;i++){
    const {point:c,normal,axis}=displayFrame(i);
    const row=[-1,1].map(s=>{
      const pos=c.clone().addScaledVector(axis,s*halfWidth(i));
      const particle={guide:pos.clone(),follow:new V(),pos,ideal:pos.clone(),prev:pos.clone(),normal,limit:0};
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
  let updateSurface=null,lean=0,omega=0;
  let skirt=[];
  // Interpolate the moving side surface at the height of each fibre knot.
  function skirtLimit(y){
    const d=anchor.y-y;
    if(!skirt.length||d<.06)return -Infinity;
    const f=Math.min(skirt.length-1,(d-.06)/.035),i=Math.floor(f);
    return MathUtils.lerp(skirt[i].surface,skirt[Math.min(i+1,skirt.length-1)].surface,f-i);
  }
  const hipNormal=rows[0][0].normal;
  // A shared centre probe stops a convex seam coming up between the hems.
  function guides(){
    for(const row of rows){
      const mid=row.mid;
      const midDepth=mid.base+mid.motion.dot(row[0].normal);
      // Raise the entire cross-section only by the missing centre clearance.
      // Clamping each hem to the centre independently flattens sloped shoulders.
      let mean=0;
      for(const p of row){
        p.limit=p.probe.base+p.probe.motion.dot(p.normal);
        mean+=p.limit*.5;
      }
      const lift=Math.max(0,midDepth-mean);
      for(const p of row){
        const n=p.normal;
        p.limit+=lift;
        p.follow.lerpVectors(p.probe.motion,mid.motion,.5);
        p.follow.addScaledVector(n,-p.follow.dot(n));
      }
    }
    // Round out small valleys without pushing the band through peaks.
    for(const p of particles)p.clearance=p.limit;
    for(let k=0;k<4;k++)for(let i=1;i<N;i++)for(let j=0;j<2;j++){
      const p=rows[i][j];
      p.clearance=Math.max(p.limit,(rows[i-1][j].clearance+rows[i+1][j].clearance)*.5-.001);
    }
    for(const p of particles)p.guide.copy(p.ideal).add(p.follow).addScaledVector(p.normal,p.clearance);
    anchor.lerpVectors(rows[0][0].guide,rows[N][1].guide,.5);
    const depth=Math.max(...ends.map(p=>p.limit));
    anchor.addScaledVector(hipNormal,depth+.012-delta.subVectors(anchor,ends[0].ideal).dot(hipNormal));
  }
  function constrain(){
    for(const {a,b,length,k} of links){
      delta.subVectors(b.pos,a.pos);
      const dist=delta.length();
      delta.multiplyScalar(.5*k*(dist-length)/Math.max(1e-6,dist));
      a.pos.add(delta);b.pos.sub(delta);
    }
    // Resist sharp local kinks when the strip turns from back to hip.
    for(let i=1;i<N;i++)for(let j=0;j<2;j++){
      const p=rows[i][j],a=rows[i-1][j],b=rows[i+1][j];
      delta.lerpVectors(a.pos,b.pos,.5).sub(p.pos);
      p.pos.addScaledVector(delta,.14);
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
  function advance(dt,turn=0,reset=false){
    if(updateSurface?.())sleep=0;
    if(reset){for(const p of particles)p.prev.copy(p.pos);sleep=omega=0;}
    if(Math.abs(turn)>.00001)sleep=0;
    if(sleep>1.6)return false;
    const duration=MathUtils.clamp(dt,0,.067);
    if(!duration)return false;
    const steps=Math.ceil(duration*120),h=duration/steps;
    const speed=reset?0:MathUtils.clamp(turn/duration,-7,7);
    sleep+=duration;
    for(let step=0;step<steps;step++){
      const accel=(speed-omega)*14;
      omega+=accel*h;
      for(const p of particles){
        delta.subVectors(p.pos,p.prev).multiplyScalar(Math.exp(-11*h)).clampLength(0,.018);
        p.prev.copy(p.pos);
        p.pos.add(delta);
        const {x,z}=p.pos;
        p.pos.y-=9.81*h*h;
        p.pos.z+=(x*accel+z*omega*omega)*h*h*.42;
        p.pos.x+=(x*omega*omega-z*accel)*h*h*.42;
        const friction=MathUtils.smoothstep(p.ideal.y,1.68,1.88);
        p.pos.lerp(p.guide,1-Math.exp(-(360+4500*friction)*h*h));
      }
      for(let j=0;j<7;j++)constrain();
    }
    return true;
  }
  // Cast at both edges and the centre after a clothing change, in avatar
  // coordinates. Store the three support vertices and barycentric weights.
  function fit(model,outer){
    // SkinnedMesh refreshes bindMatrixInverse in updateMatrixWorld.
    // Updating only the world transforms applies the camera turn twice.
    function syncSpace(){
      model.parent?.updateWorldMatrix(true,false);
      model.updateMatrixWorld(true);
    }
    syncSpace();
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
      const vertices=Array.from({length:g.attributes.position.count},(_,i)=>{
        const vertex=o.getVertexPosition(i,new V()).applyMatrix4(transform);
        vertex.index=i;vertex.mesh=o;
        return vertex;
      });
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
    const probes=[],sources=new Map(),tracked=new Map();
    function track(vertex){
      if(!tracked.has(vertex)){
        const mesh=vertex.mesh;
        if(!sources.has(mesh))sources.set(mesh,new Matrix4());
        tracked.set(vertex,{mesh,index:vertex.index,matrix:sources.get(mesh),current:vertex.clone()});
      }
      return tracked.get(vertex).current;
    }
    function contact(pos,n){
      ray.origin.copy(pos).addScaledVector(n,.24);
      ray.direction.copy(n).negate();
      const low=bin(Math.min(ray.origin.y,pos.y-.18*n.y));
      const high=bin(Math.max(ray.origin.y,pos.y-.18*n.y));
      let dist=-Infinity,best=-1;
      for(let i=low;i<=high;i++)for(const j of bins[i]){
        const a=triangles[j],b=triangles[j+1],c=triangles[j+2];
        if(!ray.intersectTriangle(a,b,c,false,hit)||hit.y>1.975)continue;
        const gap=hit.sub(pos).dot(n);
        if(gap>dist){best=j;dist=gap;}
      }
      const covered=best>=0&&outer?.has(triangles[best].mesh);
      const offset=covered?-.025:padding;
      const probe={motion:new V(),base:dist<-.18?-.024:Math.max(-.094,dist+offset)};
      if(best!==-1&&dist>=-.18){
        const v=triangles.slice(best,best+3);
        const origin=pos.clone().addScaledVector(n,dist);
        const weights=Triangle.getBarycoord(origin,...v,new V());
        if(weights)probes.push({...probe,weights,origin,vertices:v.map(track)});
      }
      return probe;
    }
    const hip=curve.getPointAt(0);
    const route=sashPath(triangles,hip.y,-Math.sign(hip.x)*.16,N,y=>bins[bin(y)]);
    const padding=route?.length ? .006+ease*.4 : .012+ease*.55;
    for(const [i,row] of rows.entries()){
      const [a,b]=row;
      const {point:c,normal,axis}=route?.[i]??displayFrame(i);
      a.normal.copy(normal);
      a.ideal.copy(c).addScaledVector(axis,-halfWidth(i));
      b.ideal.copy(c).addScaledVector(axis,halfWidth(i));
      row.mid=contact(point.lerpVectors(a.ideal,b.ideal,.5),a.normal);
      for(const p of row)p.probe=contact(p.ideal,p.normal);
    }
    guides();
    // The pattern is sized once to this outfit. Holding the length of the
    // unfitted display curve would buckle the return run on a narrow hip.
    for(const link of links){
      const start=ends.includes(link.a)?anchor:link.a.guide;
      const end=ends.includes(link.b)?anchor:link.b.guide;
      link.length=start.distanceTo(end);
    }
    const side=new V(Math.sign(anchor.x),0,0),samples=[];
    for(let y=.06;y<.2+fringeLength;y+=.035){
      const sample=anchor.clone();sample.y-=y;
      samples.push({y,probe:contact(sample,side),x:anchor.x});
    }
    skirt=samples;
    function clearance(){
      lean=0;
      for(const sample of samples){
        const {y,probe,x}=sample;
        sample.surface=probe.base+(probe.motion.x+x)*side.x;
        if(y>.21)continue;
        const gap=sample.surface-anchor.x*side.x+(y<.17 ? .02 : .024);
        lean=Math.max(lean,Math.atan2(gap,y));
      }
      lean=Math.min(.72,lean);
    }
    const sampleSurface=()=>{
      syncSpace();
      inv.copy(model.matrixWorld).invert();
      for(const [mesh,matrix] of sources)matrix.multiplyMatrices(inv,mesh.matrixWorld);
      for(const {mesh,index,matrix,current} of tracked.values())mesh.getVertexPosition(index,current).applyMatrix4(matrix);
      let moved=false;
      for(const {weights:w,vertices:[a,b,c],motion,origin} of probes){
        delta.copy(a).multiplyScalar(w.x).addScaledVector(b,w.y).addScaledVector(c,w.z).sub(origin);
        if(delta.distanceToSquared(motion)>1e-8){motion.copy(delta);moved=true;}
      }
      if(moved){guides();clearance();}
      return moved;
    };
    clearance();
    for(const p of particles){p.pos.copy(p.guide);p.prev.copy(p.guide);}
    sleep=omega=0;
    updateSurface=null;
    for(let j=0;j<20;j++)advance(1/60);
    updateSurface=sampleSurface;
    return lean;
  }
  for(let j=0;j<20;j++)advance(1/60,0,false);
  function frame(u){
    const f=u*N,i=Math.min(N-1,Math.floor(f)),t=f-i;
    const edge=j=>{
      const a=rows[Math.max(0,i-1)][j].pos,b=rows[i][j].pos,c=rows[i+1][j].pos,d=rows[Math.min(N,i+2)][j].pos;
      const t2=t*t,t3=t2*t;
      return new V().addScaledVector(a,(-t+2*t2-t3)*.5).addScaledVector(b,1-2.5*t2+1.5*t3)
        .addScaledVector(c,(t+4*t2-3*t3)*.5).addScaledVector(d,(t3-t2)*.5);
    };
    const a=edge(0),b=edge(1),side=b.clone().sub(a).divideScalar(width);
    const normal=new V().lerpVectors(rows[i][0].normal,rows[i+1][0].normal,t).normalize();
    const tangent=delta.set(0,0,0);
    for(const j of [0,1]){
      const a=rows[Math.max(0,i-1)][j].pos,b=rows[i][j].pos,c=rows[i+1][j].pos,d=rows[Math.min(N,i+2)][j].pos;
      tangent.addScaledVector(a,t-1).addScaledVector(b,-t).addScaledVector(c,1-t).addScaledVector(d,t);
    }
    if(side.lengthSq()>.01)normal.crossVectors(side,tangent).normalize();
    return {point:a.lerp(b,.5),side,normal};
  }
  return {frame,fit,advance,joint,skirtLimit,get lean(){return lean;}};
}
