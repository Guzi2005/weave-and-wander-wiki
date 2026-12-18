import {Vector3,Matrix3,Matrix4,MathUtils} from '../public/vendor/three/build/three.module.js';
import {poseBlouseArm} from '../public/library/shoulder-motion.js';

// Relax the connected garment in the raised pose. Use the same particles on
// either side of every seam, then unskin the correction for independent arms.
export function raisedSleeves(scene,linen){
  const shirt=scene.getObjectByName('UkrShirt');
  const {vertices,indices}=linen;
  const {skinIndex,skinWeight}=shirt.geometry.attributes;
  for(const side of ['L','R'])poseBlouseArm(scene,side,58);
  scene.updateMatrixWorld(true);
  const {bones,boneInverses}=shirt.skeleton;
  const frames=bones.map((bone,i)=>new Matrix4().multiplyMatrices(bone.matrixWorld,boneInverses[i])
    .premultiply(shirt.bindMatrixInverse).multiply(shirt.bindMatrix));
  const {smoothstep}=MathUtils;
  const nodes=vertices.map(({pos,sign,v},i)=>{
    const transform=new Matrix4().multiplyScalar(0);
    for(let k=0;k<4;k++){
      const w=skinWeight.getComponent(i,k);
      if(!w)continue;
      const bone=frames[skinIndex.getComponent(i,k)].elements;
      for(let j=0;j<16;j++)transform.elements[j]+=bone[j]*w;
    }
    const start=pos.clone().applyMatrix4(transform);
    const free=sign?1-smoothstep(v,.79,1):smoothstep(Math.abs(pos.x),.098,.16)*smoothstep(pos.y,1.55,1.65);
    return {start,p:start.clone(),free,adj:[],inverse:new Matrix3().setFromMatrix4(transform).invert()};
  });
  const edges=[];
  for(let i=0;i<indices.length;i+=3)for(let k=0;k<3;k++){
    const a=indices[i+k],b=indices[i+(k+1)%3];
    if(a>b||!(nodes[a].free||nodes[b].free))continue;
    nodes[a].adj.push(nodes[b]);nodes[b].adj.push(nodes[a]);
    edges.push([nodes[a],nodes[b],vertices[a].pos.distanceTo(vertices[b].pos)]);
  }
  const wrist=scene.getObjectByName('HandR').getWorldPosition(new Vector3()).applyMatrix4(shirt.matrixWorld.clone().invert());
  const active=nodes.filter(n=>n.free),d=new Vector3();
  for(let step=0;step<30;step++){
    for(const {p,start,free} of active){
      // Extra length hangs below the arm. The upper cloth rests on the arm.
      const span=smoothstep(Math.abs(start.x),.13,.47);
      p.y-=.003*free*span;
      p.lerp(start,.027+.55*(1-free));
    }
    for(const [a,b,len] of edges){
      d.subVectors(a.p,b.p);
      const dist=d.length();
      if(dist<1e-8)continue;
      const strength=dist>len?.55:.08;
      d.multiplyScalar(strength*(1-len/dist)/(a.free+b.free));
      a.p.addScaledVector(d,-a.free);
      b.p.addScaledVector(d,b.free);
    }
    // Disperse pressure at the joined underarm and shoulder, retaining cuff gathers.
    for(const {p,adj,free,start} of active){
      d.set(0,0,0);
      for(const other of adj)d.add(other.p);
      p.lerp(d.multiplyScalar(1/adj.length),free*lerpStrength(p.x));
      if(Math.abs(p.x)>.12){
        const dy=p.y-wrist.y,dz=p.z-wrist.z,r=Math.hypot(dy,dz);
        const radius=(.093-.012*smoothstep(Math.abs(start.x),.13,.47))*smoothstep(Math.abs(p.x),.09,.23);
        if(r<radius&&r>0){
          p.y+=dy*(radius/r-1)*free*.35;
          p.z+=dz*(radius/r-1)*free*.35;
        }
      }
    }
  }
  for(const {p,free} of active){
    const x=Math.abs(p.x),dy=p.y-wrist.y,dz=p.z-wrist.z;
    const r=Math.hypot(dy,dz);
    const radius=(.089+.014*(1-smoothstep(x,.26,.41))*smoothstep(-dy,0,.05))
        *smoothstep(x,.11,.206);
    p.y-=.037*free*smoothstep(x,.125,.20)*(1-smoothstep(x,.25,.38))*smoothstep(-dy,.015,.09);
    if(r>0&&r<radius){
      const w=Math.min(1,free*3)*(radius/r-1);
      p.y+=dy*w;p.z+=dz*w;
    }
  }
  function lerpStrength(x){return .37-.31*smoothstep(Math.abs(x),.33,.59)}
  return [-1,1].map(side=>nodes.flatMap(({p,start,inverse,free})=>
    free&&side*start.x>0?p.clone().sub(start).applyMatrix3(inverse).toArray():[0,0,0]));
}
