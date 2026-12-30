import {Vector3,Matrix4,MathUtils} from '../vendor/three/build/three.module.js';

// Fit the baked strips by centreline. The two returning loops are tethered
// at both ends, while only the first two samples of a tail are sewn in.
export function ribbonPhysics(root){
 const mesh=root.getObjectByName('UkrNeckBow');
 const parts=mesh?.userData.ribbonParts;
 if(!mesh?.isSkinnedMesh||!parts?.length)return;
 const {position}=mesh.geometry.attributes,base=position.array.slice();
 const {bones,boneInverses}=mesh.skeleton,idx=bones.findIndex(b=>b.name==='Spine');
 if(idx<0)return;
 const matrix=new Matrix4(),last=new Matrix4(),local=new Matrix4();
 const gravity=new Vector3(),d=new Vector3(),axis=new Vector3(),w=new Vector3(),edge=new Vector3();
 const anchor=new Vector3(0,1.88,.185);
 const strips=parts.filter(part=>part.kind!=='wrap').map(({kind,start,rows,across,side})=>{
   const tail=kind==='tail';
   const nodes=Array.from({length:rows+1},(_,j)=>{
     const index=start+j*(across+1),rest=new Vector3().fromArray(base,3*(index+across/2));
     const direction=new Vector3().fromArray(base,3*(index+across)).sub(new Vector3().fromArray(base,3*index)).normalize();
     return {index,rest,direction,p:rest.clone(),prev:rest.clone(),target:rest.clone(),weight:tail?MathUtils.smoothstep(j,1,6):Math.sin(Math.PI*j/rows)**2};
   });
   return {tail,nodes,side,across};
 });
 let accumulated=0,first=true;
 const h=1/120;
 function reset(){first=true;accumulated=0;position.array.set(base);position.needsUpdate=true}
 function advance(dt,restart=false){
   if(!mesh.visible){first=true;return false}
   const {length=1,width=1,softness=.7}=mesh.userData.tape||{};
   bones[idx].updateWorldMatrix(true,false);
   matrix.multiplyMatrices(bones[idx].matrixWorld,boneInverses[idx]);
   local.copy(matrix).invert();
   gravity.set(0,-1,0).transformDirection(local).multiplyScalar(9.81*h*h);
   local.multiply(last);
   last.copy(matrix);
   for(const {nodes,tail} of strips)for(const n of nodes){
     n.target.copy(n.rest);
     if(tail)n.target.y=anchor.y+(n.rest.y-anchor.y)*length;
     if(restart||first||!n.weight){n.p.copy(n.target);n.prev.copy(n.target)}
     else{
       n.p.applyMatrix4(local);n.prev.applyMatrix4(local);
     }
   }
   first=false;
   accumulated+=Math.min(dt,.067);
   while(accumulated>=h){
     accumulated-=h;
     for(const {nodes,tail,side} of strips){
       for(const n of nodes){
         if(!n.weight)continue;
         d.subVectors(n.p,n.prev).multiplyScalar(.89+.085*softness).clampLength(0,.014);
         n.prev.copy(n.p);
         n.p.add(d).addScaledVector(gravity,n.weight).lerp(n.target,tail?.003+.018*(1-softness):.105);
       }
       for(let pass=0;pass<6;pass++){
         for(let j=1;j<nodes.length;j++){
           const a=nodes[j-1],b=nodes[j],mass=a.weight+b.weight;
           if(!mass)continue;
           d.subVectors(b.p,a.p);
           const size=d.length();
           if(size>1e-7){
             d.multiplyScalar((size-a.target.distanceTo(b.target))/(size*mass));
             a.p.addScaledVector(d,a.weight);b.p.addScaledVector(d,-b.weight);
           }
           if(tail&&b.weight){
             const q=b.p;
             // The chest is rounded. Stop free ends travelling through the
             // shirt or the opposite side of the knot.
             const z=.174+.046*MathUtils.smoothstep(1.886-q.y,0,.093)-.55*q.x*q.x;
             q.z=Math.max(q.z,z);
             q.x=side*Math.max(.008,side*q.x);
           }
         }
       }
     }
   }
   for(const {nodes,across,tail} of strips)for(let j=0;j<nodes.length;j++){
     const n=nodes[j];
     axis.subVectors(nodes[Math.min(nodes.length-1,j+1)].p,nodes[Math.max(0,j-1)].p).normalize();
     w.copy(n.direction).addScaledVector(axis,-axis.dot(n.direction)).normalize();
     for(let k=0;k<=across;k++){
       const i=n.index+k;
       edge.fromArray(base,3*i).sub(n.rest);
       const lateral=edge.dot(n.direction);
       edge.addScaledVector(n.direction,-lateral).addScaledVector(w,lateral*width).add(n.p);
       position.setXYZ(i,edge.x,edge.y,edge.z);
     }
   }
   position.needsUpdate=true;
   return true;
 }
 return {advance,reset};
}
