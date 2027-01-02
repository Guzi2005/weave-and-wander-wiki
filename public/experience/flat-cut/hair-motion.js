import {MathUtils,Vector3} from '../../vendor/three/build/three.module.js';

const {smoothstep,clamp,lerp}=MathUtils;
const TAU=2*Math.PI,dt=1/120;
const vector=(...xyz)=>new Vector3(...xyz);

// Head-local guide chains. Use the same two neighbouring guides for every
// layer of a lock, including the fine translucent strips and the inner cap.
export function hairMotion(hair,style,crown,kind,body){
  const tail=style==='tail',loose=style==='shoulder'||style==='bob';
  const sectors=tail?6:12,steps=tail||loose?7:4,stride=steps+1;
  const back=kind==='male'?.166:kind==='child'?.14:.133;
  const root=tail?.079:style==='bob'?.068:loose?.1:.036;
  const end=tail?.273:style==='bob'?.194:loose?.247:.155;
  const freedom=tail?1:style==='shoulder'?.92:style==='bob'?.72:style==='crop'?.15:.07;
  const height=(end-root)/steps;
  const guides=[];
  for(let j=0;j<sectors;j++){
    const angle=j*TAU/sectors;
    for(let i=0;i<=steps;i++){
      const t=i/steps,r=tail?.016:.084+.009*Math.sin(t*3);
      const p=vector(Math.sin(angle)*r,-root-t*(end-root),Math.cos(angle)*r);
      if(tail)p.z-=back-.015*(1-t)**2;
      else p.z-=.024*t;
      guides.push({rest:p,pos:p.clone(),last:p.clone(),
        length:i?p.distanceTo(guides.at(-1).rest):0});
    }
  }
  const pieces=[];
  hair.traverse(mesh=>{
    const g=mesh.geometry,attr=g.attributes.position;
    const tangent=g.attributes.axis||g.attributes.flow;
    const influence=[],coeff=[];
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i)-crown.x,y=attr.getY(i)-crown.y,z=attr.getZ(i)-crown.z;
      const depth=clamp((-y-root)/height,0,steps);
      const weight=tail?smoothstep(-z,back-.056,back-.026):smoothstep(-y,root,root+.04);
      if(depth<=0||weight===0)continue;
      const angle=(Math.atan2(x,z+(tail?back:0))/TAU+1)*sectors%sectors;
      const a=Math.floor(angle),k=Math.min(steps-1,Math.floor(depth)),t=angle-a;
      influence.push(i*3,a*stride+k,((a+1)%sectors)*stride+k);
      coeff.push(depth-k,(1-t)*weight,t*weight);
    }
    pieces.push({attr,tangent,original:attr.array.slice(),direction:tangent?.array.slice(),
      ids:new Uint32Array(influence),weights:new Float32Array(coeff)});
    mesh.frustumCulled=false;
  });
  const displacements=new Float32Array(guides.length*3);
  function update(){
    for(let i=0;i<guides.length;i++){
      const {pos,rest}=guides[i];
      displacements[i*3]=pos.x-rest.x;
      displacements[i*3+1]=pos.y-rest.y;
      displacements[i*3+2]=pos.z-rest.z;
    }
    for(const {attr,tangent,original,direction,ids,weights} of pieces){
      for(let i=0;i<ids.length;i+=3){
        const index=ids[i],a=ids[i+1]*3,b=ids[i+2]*3;
        const t=weights[i],u=weights[i+1],v=weights[i+2];
        for(let k=0;k<3;k++){
          const near=displacements[a+k]*u+displacements[b+k]*v;
          const far=displacements[a+3+k]*u+displacements[b+3+k]*v;
          attr.array[index+k]=original[index+k]+lerp(near,far,t);
          if(tangent)tangent.array[index+k]=direction[index+k]-direction[index+1]*(far-near)/height;
        }
      }
      attr.needsUpdate=true;
      if(tangent)tangent.needsUpdate=true;
    }
  }

  const arms=body.skeleton.bones.filter(b=>b.name.startsWith('UpperArm'));
  const shoulder=arms.map(()=>vector()),head=body.skeleton.bones.find(b=>b.name==='Head');
  const delta=vector(),offset=vector(),velocity=vector();
  function contacts(){
    for(let i=0;i<arms.length;i++){
      arms[i].getWorldPosition(shoulder[i]);
      head.worldToLocal(shoulder[i]).sub(crown);
    }
  }
  function collide(p,rest){
    // Keep the bundle clear of the skull and nape. Only correct new
    // penetrations, preserving the fitted silhouette at the scalp.
    const r=p.y<-.18?.061:.081;
    const min=Math.min(r,Math.hypot(rest.x,rest.z)),d=Math.hypot(p.x,p.z);
    if(d<min&&d>1e-5){p.x*=min/d;p.z*=min/d}
    if(p.y>-.174)return;
    for(const joint of shoulder){
      const u=Math.abs(joint.x)<1e-5?1:clamp(p.x/joint.x,.38,1);
      delta.set(p.x-joint.x*u,p.y-joint.y-.018*(1-u),p.z-joint.z*u);
      const span=delta.length(),pad=kind==='child'?.061:.073;
      if(span<pad&&span>.001)p.addScaledVector(delta,Math.min(.002,(pad-span)*.32)/span);
    }
  }
  function integrate(omega){
    // In the moving frame, air drag opposes the bundle's world speed,
    // including the carrier rotation, even during a constant-speed turn.
    const acceleration=(omega-speed)/dt+omega*6;
    speed=omega;
    for(let j=0;j<sectors;j++){
      const base=j*stride;
      for(let i=1;i<=steps;i++){
        const {pos,last,rest}=guides[base+i],t=i/steps;
        velocity.subVectors(pos,last).multiplyScalar(.908);
        last.copy(pos);
        const amount=freedom*t*dt*dt;
        velocity.x+=(acceleration*pos.z+omega*omega*pos.x)*amount;
        velocity.z+=(-acceleration*pos.x+omega*omega*pos.z)*amount;
        velocity.y-=9.81*amount;
        pos.add(velocity.clampLength(0,.008));
        pos.lerp(rest,.003+.04*(1-freedom)**3+.15*(1-t)**3);
      }
      for(let iter=0;iter<4;iter++)for(let i=1;i<=steps;i++){
        const {pos,rest,length}=guides[base+i],prev=guides[base+i-1];
        // Retain local curvature most strongly near the tie.
        delta.subVectors(pos,prev.pos).sub(rest).add(prev.rest);
        pos.addScaledVector(delta,-.016-.19*(1-i/steps)**2);
        delta.subVectors(pos,prev.pos);
        delta.multiplyScalar(1-length/Math.max(.00001,delta.length()));
        pos.addScaledVector(delta,i===1?-1:-.57);
        if(i>1)prev.pos.addScaledVector(delta,.43);
        offset.subVectors(pos,rest).clampLength(0,freedom*.068*i/steps);
        pos.copy(rest).add(offset);
        if(tail||loose)collide(pos,rest);
      }
    }
  }
  let speed=0,acc=0,remaining=0,pending=0,wake=true;
  function reset(){
    for(const {pos,last,rest} of guides){pos.copy(rest);last.copy(rest)}
    speed=acc=pending=remaining=0;wake=true;
    update();
  }
  function advance(elapsed,yaw,poseChanged=false){
    if(wake||Math.abs(yaw)>.00001||poseChanged){wake=false;pending+=yaw;remaining=150;contacts()}
    if(remaining<=0||!(elapsed>0))return false;
    acc+=Math.min(.05,elapsed);
    const steps=Math.floor(acc/dt);
    if(!steps)return false;
    acc-=steps*dt;
    const omega=clamp(pending/(steps*dt),-7,7);
    pending=0;
    for(let i=0;i<steps;i++)integrate(omega);
    remaining-=steps;
    update();
    return true;
  }
  return {advance,reset};
}
