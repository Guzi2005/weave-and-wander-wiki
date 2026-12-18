import * as T from '../vendor/three/build/three.module.js';

const floor=-.015;
const directions=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
const axis=new T.Vector3(0,1,0);

// Horizontal convex sections keep sleeves, legs and shoes separate from the
// skirt. Edge intersections capture flared hems even on sparse triangle meshes.
export function buildRibbonColliders(model,{frame=model,accept}={}){
  model.updateWorldMatrix(true,true);
  const inverse=frame.matrixWorld.clone().invert(),parts=[];
  model.traverseVisible(mesh=>{
    if(!mesh.isMesh||(accept&&!accept(mesh))||!(/Head2|HairCap|ScalpHair|Neck|Torso|Mannequin|TailoredShell|AoqunTop|QipaoBody|ChaobuBody|Collar|PreviewThigh|Calf|Mitten|Skirt|Apron|Blouse|Cuff|Sash|Shirt|Trouser|Shoe|Sole|Sleeve/i.test(mesh.name)))return;
    const matrix=inverse.clone().multiply(mesh.matrixWorld),g=mesh.geometry;
    const points=Array.from({length:g.attributes.position.count},(_,i)=>mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(matrix));
    const box=new T.Box3().setFromPoints(points),height=box.max.y-box.min.y;
    if(height<.002)return;
    const count=Math.max(2,Math.ceil(height/.045)),step=height/count;
    const layers=Array.from({length:count+1},()=>new Float32Array(16).fill(-Infinity));
    function sample(layer,x,z){
      const values=layers[layer];
      for(let i=0;i<16;i++)values[i]=Math.max(values[i],directions[i][0]*x+directions[i][1]*z);
    }
    const indices=g.index?.array,total=indices?.length??points.length;
    for(let tri=0;tri<total;tri+=3)for(let edge=0;edge<3;edge++){
      const ia=tri+edge,ib=tri+(edge+1)%3;
      let a=points[indices?indices[ia]:ia],b=points[indices?indices[ib]:ib];
      if(a.y>b.y)[a,b]=[b,a];
      for(let layer=Math.max(0,Math.ceil((a.y-box.min.y)/step-1e-6));layer<=Math.min(count,Math.floor((b.y-box.min.y)/step+1e-6));layer++){
        const t=T.MathUtils.clamp((box.min.y+layer*step-a.y)/(b.y-a.y||1),0,1);
        sample(layer,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t);
      }
    }
    parts.push({box,layers,step,twists:/^Ukr(?:Underskirt|Overskirt|Apron)/.test(mesh.name)});
  });
  return {floor,project(p,pad,twist=0){
    if(frame===model)p.y=Math.max(p.y,floor+pad);
    for(const {box,layers,step,twists} of parts){
      if(p.y<box.min.y-pad||p.y>box.max.y+pad)continue;
      const angle=twists?twist*(1-T.MathUtils.smoothstep(p.y,.28,1.42)):0;
      if(angle)p.applyAxisAngle(axis,-angle);
      if(p.x>=box.min.x-pad&&p.x<=box.max.x+pad&&p.z>=box.min.z-pad&&p.z<=box.max.z+pad){
        const row=T.MathUtils.clamp((p.y-box.min.y)/step,0,layers.length-1);
        const k=Math.min(Math.floor(row),layers.length-2),t=row-k;
        let best=Infinity,side=0;
        for(let i=0;i<16;i++){
          const limit=T.MathUtils.lerp(layers[k][i],layers[k+1][i],t);
          const depth=limit+pad-directions[i][0]*p.x-directions[i][1]*p.z;
          if(depth<best){best=depth;side=i;}
        }
        if(Number.isFinite(best)&&best>0){p.x+=directions[side][0]*best;p.z+=directions[side][1]*best;}
      }
      if(angle)p.applyAxisAngle(axis,angle);
    }
  }};
}

// Work in mannequin space. Retain the preceding floor contact in world yaw
// so that the foot of the ribbon trails the rotating mannequin.
export function contactRibbon(strip,targets,transform,environment,dt,turn,twist,pad){
  const inverse=transform.clone().invert(),points=targets.map(p=>p.clone().applyMatrix4(transform));
  const history=strip.contactPoints,delta=new T.Vector3();
  const restSteps=points.slice(1).map((p,i)=>p.clone().sub(points[i]));
  for(let i=1;i<points.length;i++){
    const prev=points[i-1],p=points[i],length=strip.centers[i].distanceTo(strip.centers[i-1]);
    const outward=new T.Vector3(prev.x,0,prev.z);
    if(outward.lengthSq()<.0001)outward.set(0,0,1);
    outward.normalize();
    p.copy(prev).add(restSteps[i-1]);
    if(history){
      const old=history[i].clone().applyAxisAngle(axis,-turn);
      const friction=old.y<=environment.floor+pad+.012?2:14;
      const retained=Math.exp(-friction*dt);
      p.x=T.MathUtils.lerp(p.x,old.x,retained);
      p.z=T.MathUtils.lerp(p.z,old.z,retained);
    }
    for(let pass=0;pass<6;pass++){
      delta.subVectors(p,prev).clampLength(length,length);
      p.copy(prev).add(delta);
      if(p.y<environment.floor+pad){
        const dy=environment.floor+pad-prev.y;
        delta.y=0;
        if(delta.lengthSq()<.00001)delta.copy(outward);
        delta.setLength(Math.sqrt(Math.max(0,length*length-dy*dy)));
        p.copy(prev).add(delta);p.y=environment.floor+pad;
      }
      environment.project(p,pad,twist);
    }
  }
  strip.contactPoints=points;
  return points.map(p=>p.clone().applyMatrix4(inverse));
}
