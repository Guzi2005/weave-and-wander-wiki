import * as T from '../vendor/three/build/three.module.js';

const {clamp,lerp,smoothstep}=T.MathUtils;
const tau=Math.PI*2,oval=1.075,sides=5,filaments=3;

// A cord on the crown can slide tangentially. Integrate that degree of
// freedom in the moving head frame. The normal reaction is enforced by
// laying the resulting centreline back onto the actual, offset frustum.
export function installSilk(group,p,d,initialFold){
  const white=p.style==='white',count=Math.round(84*clamp(p.density,.35,2));
  const segments=Math.max(13,Math.ceil(p.cordLength*11));
  const stride=(segments+1)*sides;
  const geometry=new T.BufferGeometry();
  function buffer(name){
    const attr=new T.BufferAttribute(new Float32Array(count*filaments*stride*3),3);
    geometry.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
    return attr;
  }
  const positions=buffer('position'),normals=buffer('normal');
  const colors=[],indices=[],locks=[];
  const silk=new T.Mesh(geometry,new T.MeshStandardMaterial({
    color:p.cord,vertexColors:true,roughness:.51,side:T.DoubleSide
  }));
  silk.name='BuryatRedSilk';
  silk.material.userData.vertexShade=true;
  silk.frustumCulled=false;
  group.add(silk);

  const stiffness=clamp(p.stiffness,.3,2);
  for(let j=0;j<count;j++){
    const start=tau*(j+.18*Math.sin(j*23))/count;
    const angle=white?start+.39*Math.sin(start)+.115*Math.sin(31*j):start;
    const shade=.71+.29*Math.cos(j*13.34)**2;
    const length=.366*p.cordLength*(1+.053*Math.cos(17*j))*(white?1.06+.103*Math.sin(j*4):1);
    const rate=stiffness*(31+4.8/length)*(1+.11*Math.sin(j*2.7));
    locks.push({angle,length,rate,slip:0,speed:0});
    for(let k=0;k<filaments;k++)for(let i=0;i<=segments;i++)for(let side=0;side<sides;side++){
      const base=(j*filaments+k)*stride+i*sides;
      const id=base+side,other=base+(side+1)%sides;
      colors.push(shade,shade,shade);
      if(i)indices.push(id-sides,other-sides,id,other-sides,other,id);
    }
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);

  const path=Array.from({length:segments+1},()=>new T.Vector3());
  const across=new T.Vector3(),normal=new T.Vector3(),tangent=new T.Vector3();
  const section=Array.from({length:sides},(_,i)=>[Math.cos(tau*i/sides),Math.sin(tau*i/sides)]);
  function draw({angle,length,slip},j,fold){
    // Start at the rim of the cut top. The slant varies substantially
    // from front to back, so a fixed vertical drop gives the wrong length.
    const seed=Math.sin(12.51*j);
    const bend=white?.27*Math.sin(j*4.21):.035*seed;
    // Choose the side of the opening once per lock. Reclassifying
    // every segment can pull neighbours to opposite sides of the cheek.
    // Released yarn fans towards the back. Curve the front locks over
    // the slope before they reach the opening instead of bending all
    // their tips abruptly into a horizontal row at the brow.
    const side=Math.sign(Math.sin(angle));
    const sweep=Math.sin(angle)*(white?.51:.27)*(.92+.28*seed)*Math.min(1.65,length/.52);
    const rearAngle=Math.acos(Math.cos(angle+bend+sweep));
    const forehead=1-smoothstep(rearAngle,1.79,2.15);
    const ledge=.517+.024*seed+.010*Math.sin(5*angle);
    const margin=Math.max(0,rearAngle-1.73);
    const swing=side*slip<0?side*Math.max(-margin,side*slip):slip;
    const deflection=lerp(slip,swing,fold*smoothstep(rearAngle,1.49,1.77));
    for(let k=0;k<filaments;k++){
      const rootAngle=angle+(k-1)*(.026+.007*Math.sin(j));
      const space=.0063+.0012*seed+.001*k;
      const startY=d.cutY(Math.cos(rootAngle),space);
      const drop=startY-.485,dr=d.radius-d.crown(startY);
      const dx=dr*Math.sin(rootAngle),dz=dr*oval*Math.cos(rootAngle)-d.shift(startY);
      const slopeLength=Math.hypot(drop,dx,dz);
      for(let i=0;i<=segments;i++){
        const t=i/segments;
        const along=t*length;
        const s=Math.min(1,along/slopeLength);
        const fly=deflection*smoothstep(t,1/segments,1);
        const wave=white?.092*Math.sin(t*6.4+j*7)*t:.012*t*Math.sin(t*4+j);
        let a=angle+bend*s+fold*sweep*smoothstep(s,0,1)+wave+fly+(k-1)*(.026+.007*Math.sin(j+6*t));
        const freeY=startY-drop*s-Math.max(0,along-slopeLength)+.0018*(1-t);
        // When folded up the yarn rests in the channel, under the fur.
        // Loose length turns along the seam rather than sticking out
        // through the bottom of the ear cover. Unfolding releases it.
        const seam=d.bottom(Math.cos(a))+.051;
        const spare=Math.max(0,seam-freeY);
        a+=(1-fold)*side*.84*spare/d.radius;
        const pocket=Math.max(freeY,d.bottom(Math.cos(a))+.051);
        // Keep the opening clear. Forehead yarn ends on the upper edge
        // while the longer rear locks fall freely over the outside cloth.
        const brow=lerp(startY+.0018,ledge,t);
        const y=lerp(pocket,lerp(freeY,Math.max(freeY,brow),forehead),fold);
        let contact=d.crown(y);
        let clearance=space;
        if(fold&&y<.477){
          let outside=d.panelRadius(a,y);
          if(y<.225){
            const hem=d.hemRadius(a);
            outside=lerp(outside,Math.max(hem,outside),smoothstep(.225-y,0,.110));
          }
          contact=lerp(contact,outside,fold);
          // Leave just enough space for the silk cross-section and the
          // chord between successive sections, including sudden turns.
          const padding=(white?.0038:.0046)+.00035*k+.0018*Math.abs(slip);
          clearance=lerp(clearance,padding,fold*smoothstep(.477-y,0,.08));
        }
        const radius=contact+clearance;
        path[i].set(radius*Math.sin(a),y,d.shift(y)+radius*Math.cos(a)*oval);
      }
      for(let i=0;i<=segments;i++){
        const pt=path[i];
        tangent.subVectors(path[Math.min(i+1,segments)],path[Math.max(0,i-1)]);
        if(tangent.lengthSq()<1e-12)tangent.set(0,-1,0);
        tangent.normalize();
        normal.set(pt.x,0,(pt.z-d.shift(pt.y))/(oval*oval)).normalize();
        across.crossVectors(normal,tangent).normalize();
        normal.crossVectors(tangent,across);
        const width=(white?.00185:.00255)*(1-.42*(i/segments)**5);
        for(let n=0;n<sides;n++){
          const [u,v]=section[n],id=(j*filaments+k)*stride+i*sides+n;
          const x=u*across.x+v*normal.x,y=u*across.y+v*normal.y,z=u*across.z+v*normal.z;
          positions.setXYZ(id,pt.x+x*width,pt.y+y*width,pt.z+z*width);
          normals.setXYZ(id,x,y,z);
        }
      }
    }
  }
  for(let j=0;j<count;j++)draw(locks[j],j,initialFold);

  const current=new T.Quaternion(),last=new T.Quaternion(),inverse=new T.Quaternion();
  const gravity=new T.Vector3(),axis=new T.Vector3(0,1,0);
  let ready=false,lastFold=initialFold,idle=false;
  return (dt,yaw,turn,motion,fold)=>{
    const reset=motion.reset||!ready;
    if(motion.paused&&fold===lastFold&&!reset)return false;
    if(group.parent||group.rotation.x||group.rotation.z||group.rotation.y)group.getWorldQuaternion(current);
    else if(Number.isFinite(yaw))current.setFromAxisAngle(axis,yaw);
    else current.setFromAxisAngle(axis,turn).premultiply(last);
    if(idle&&!reset&&last.equals(current)&&fold===lastFold)return false;
    inverse.copy(current).invert();
    gravity.set(0,-1,0).applyQuaternion(inverse);
    const previousInHead=inverse.multiply(last);
    const lag=reset||motion.paused?0:2*Math.atan2(previousInHead.y*Math.sign(previousInHead.w),Math.abs(previousInHead.w));
    last.copy(current);
    ready=true;
    const elapsed=motion.paused?0:clamp(dt,0,.08);
    const steps=Math.max(1,Math.ceil(elapsed*120)),h=elapsed/steps;
    let active=false;
    for(let j=0;j<count;j++){
      const lock=locks[j];
      const pull=(gravity.x*Math.cos(lock.angle)-gravity.z*Math.sin(lock.angle))*19/lock.length;
      if(reset){lock.slip=0;lock.speed=0;}
      else{
        for(let n=0;n<steps;n++){
          lock.slip+=lag/steps;
          lock.speed+=(pull-lock.rate*lock.slip-(6.2+stiffness)*lock.speed)*h;
          lock.slip=clamp(lock.slip+lock.speed*h,-1.17,1.17);
        }
      }
      active||=Math.abs(lock.speed)>.001||Math.abs(lock.rate*lock.slip-pull)>.008;
      draw(lock,j,fold);
    }
    lastFold=fold;
    idle=!active;
    positions.needsUpdate=normals.needsUpdate=true;
    return true;
  };
}
