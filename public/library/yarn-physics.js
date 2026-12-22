import {Vector3 as V,Quaternion,MathUtils} from '../vendor/three/build/three.module.js';

const unit=x=>MathUtils.clamp(x,0,1);
const delta=new V(),ab=new V(),cd=new V();
// Closest points on two finite capsules. Distribute the normal correction
// to both endpoints, leaving the knots pinned even at a crossing.
export function separateYarn(a,b,c,d,gap,pinA=false,pinC=false){
  ab.subVectors(b,a);cd.subVectors(d,c);delta.subVectors(a,c);
  const A=ab.lengthSq(),B=ab.dot(cd),C=cd.lengthSq(),D=ab.dot(delta),E=cd.dot(delta);
  if(A<1e-16||C<1e-16)return;
  const det=A*C-B*B;
  let s=det>1e-9*A*C?unit((B*E-C*D)/det):.5;
  const t=unit((B*s+E)/C);
  s=unit((B*t-D)/A);
  delta.addScaledVector(ab,s).addScaledVector(cd,-t);
  const dist2=delta.lengthSq();
  if(dist2>=gap*gap)return;
  const w=pinA?0:1-s,v=pinC?0:1-t,sum=w*w+s*s+v*v+t*t;
  if(sum<1e-6)return;
  const dist=Math.sqrt(dist2);
  if(dist<1e-10){
    delta.crossVectors(ab,cd);
    if(delta.lengthSq()<1e-22)delta.set(-ab.y,ab.x,0);
    if(delta.lengthSq()<1e-22)delta.set(1,0,0);
  }
  delta.setLength(Math.min(gap,(gap-dist)/sum));
  a.addScaledVector(delta,w);b.addScaledVector(delta,s);
  c.addScaledVector(delta,-v);d.addScaledVector(delta,-t);
}

function contacts(parts){
  for(const p of parts){
    const {a,b,r}=p;
    p.left=Math.min(a.x,b.x)-r;p.right=Math.max(a.x,b.x)+r;
    p.bottom=Math.min(a.y,b.y)-r;p.top=Math.max(a.y,b.y)+r;
    p.back=Math.min(a.z,b.z)-r;p.front=Math.max(a.z,b.z)+r;
  }
  parts.sort((a,b)=>a.bottom-b.bottom);
  for(let i=0;i<parts.length;i++){
    const p=parts[i];
    for(let j=i+1;j<parts.length;j++){
      const q=parts[j];
      if(q.bottom>p.top)break;
      if(p.left>q.right||p.right<q.left||p.back>q.front||p.front<q.back)continue;
      if(p.id===q.id&&Math.abs(p.k-q.k)<=p.skip)continue;
      separateYarn(p.a,p.b,q.a,q.b,p.r+q.r,p.k===1,q.k===1);
    }
  }
}

// Rotate each cross-section with the tangent instead of shearing the mesh.
function skin(f){
  const {mesh,rest,points,rings,root}=f,g=mesh.geometry,pos=g.attributes.position;
  const tangent=new V(),q=new Quaternion(),down=new V(0,-1,0),v=new V();
  for(let i=0;i<rings.length;i++){
    if(i)q.setFromUnitVectors(down,tangent.subVectors(points[Math.min(i+1,points.length-1)],points[i-1]).normalize());
    for(const j of rings[i]){
      v.set(rest[j*3],rest[j*3+1]+i*f.step,rest[j*3+2]).applyQuaternion(q).add(points[i]).sub(root);
      pos.setXYZ(j,v.x,v.y,v.z);
    }
  }
  pos.needsUpdate=true;g.boundingSphere=null;g.computeVertexNormals();
}

export function yarnBundle(group,strands,{softness=.78,damping=7,swing=1,spread,short=false}){
  const parts=[],h=1/120,soft=unit(softness),stiff=1-soft;
  const fibres=strands.map(({mesh,az,radialWeight:r},id)=>{
    const g=mesh.geometry,n=g.parameters.heightSegments,L=g.parameters.height,step=L/n;
    const rest=g.attributes.position.array.slice(),rings=Array.from({length:n+1},()=>[]);
    for(let j=0;j<rest.length/3;j++)rings[MathUtils.clamp(Math.round(-rest[3*j+1]/step),0,n)].push(j);
    const root=mesh.position.clone(),points=[root.clone()],targets=[root.clone()],directions=[];
    const dx=Math.cos(az),dz=Math.sin(az),phase=id*2.4;
    for(let k=1;k<=n;k++){
      const u=(k-.5)/n;
      // Bound yarn compresses inside the cap, then recovers its loft.
      const radius=MathUtils.lerp(g.parameters.radiusTop,g.parameters.radiusBottom,u);
      const angle=spread*r*(short?.38:.03)*(1.64-1.28*u);
      const curl=soft*(short?.068:.014)*Math.sin(phase+u*8);
      const dir=new V(dx*angle-dz*curl,-1,dz*angle+dx*curl).setLength(step);
      directions.push(dir);
      points.push(points[k-1].clone().add(dir));targets.push(points[k].clone());
      parts.push({id,k,a:points[k-1],b:points[k],r:Math.min(radius,(short?.0036:.016)*.79/Math.sqrt(strands.length)+u*radius),skip:Math.ceil(2*radius/step)});
    }
    return {mesh,rest,rings,points,targets,root,directions,dx,dz,r,step,prev:points.map(p=>p.clone()),drag:Math.exp(-h*damping*(1+.09*Math.sin(phase)))};
  });
  // Fit the packed bundle once. The free shape then includes the pressure
  // of neighbours instead of repeatedly springing back into occupied space.
  for(let pass=0;pass<12;pass++){
    contacts(parts);
    for(const {points,step,directions} of fibres){
      for(let i=1;i<points.length;i++){
        const dir=directions[i-1].subVectors(points[i],points[i-1]).setLength(step);
        points[i].copy(points[i-1]).add(dir);
      }
    }
  }
  const inv=new Quaternion(),rot=new Quaternion(),lastQ=new Quaternion(),q=new Quaternion();
  const shift=new V(),last=new V(),origin=new V(),v=new V(),d=new V(),gravity=new V();
  let acc=0,open=0,rate=0,quiet=0,ready=false;
  function tick(dt,turn=0,reset=false,contact,flare=0){
    group.updateWorldMatrix(true,false);
    group.getWorldPosition(origin);group.getWorldQuaternion(q);
    inv.copy(q).invert();rot.copy(inv).multiply(lastQ);
    shift.subVectors(last,origin).applyQuaternion(inv).divideScalar(group.matrixWorld.getMaxScaleOnAxis()||1);
    const start=reset||!ready;
    const target=unit(Math.max(flare,Math.abs(turn)/Math.max(.001,dt)*.14)*swing);
    if(start||target>.0001||shift.lengthSq()>1e-13||Math.abs(rot.w)<1-1e-11)quiet=0;
    if(quiet>.2&&!contact)return false;
    last.copy(origin);lastQ.copy(q);ready=true;
    if(start)open=rate=acc=0;
    // The resting shape already carries the vertical load. Integrate the
    // change of gravity in the cap frame, plus the pendulum restoring term.
    gravity.set(0,-9.81,0).applyQuaternion(inv);
    gravity.y+=9.81;
    for(const f of fibres){
      for(let i=1;i<f.points.length;i++){
        const p=f.points[i],prev=f.prev[i];
        if(start){p.copy(f.points[i-1]).add(f.directions[i-1]);f.targets[i].copy(p);prev.copy(p);continue;}
        const gain=unit(i/4)*Math.min(1,swing);
        v.copy(p).applyQuaternion(rot).add(shift).sub(p).clampLength(0,f.step*1.8).multiplyScalar(gain);
        p.add(v);prev.add(v);
      }
    }
    acc+=start?0:Math.min(.05,dt);
    if(!start&&acc<h-1e-9)return true;
    let motion=0;
    while(acc>=h-1e-9){
      acc-=h;
      rate+=h*(48*(target-open)-10*rate);open=unit(open+h*rate);
      for(const f of fibres){
        const {points:p,targets:t,prev,step,directions,dx,dz,r}=f;
        for(let i=1;i<p.length;i++){
          const u=i/(p.length-1),flareAngle=open*spread*r*(short?1.45:.14)*(1.55-u);
          d.copy(directions[i-1]);d.x+=dx*step*flareAngle;d.z+=dz*step*flareAngle;
          t[i].copy(t[i-1]).add(d.setLength(step));
          v.subVectors(p[i],prev[i]).multiplyScalar(f.drag).clampLength(0,step*.65);
          prev[i].copy(p[i]);
          p[i].add(v).addScaledVector(gravity,h*h);
          // Root memory and inter-ring bending are independent of air drag.
          p[i].lerp(t[i],(1-u)*.012+.004+.045*stiff+h*h*9.81/(step*i));
          // The first turns are held under the winding. Farther down, a
          // softer strand can unbend freely under its own weight.
          const hold=.38*stiff*stiff+.68*Math.exp(-i*.85);
          d.subVectors(t[i],t[i-1]).add(p[i-1]);
          p[i].lerp(d,hold);
        }
        for(let i=1;i<p.length-1;i++){
          d.lerpVectors(p[i-1],p[i+1],.5).sub(p[i]);
          v.lerpVectors(t[i-1],t[i+1],.5).sub(t[i]);
          p[i].addScaledVector(d.sub(v),.035+.72*stiff);
        }
      }
      for(let pass=0;pass<5;pass++){
        for(const f of fibres){
          const p=f.points;
          for(let i=1;i<p.length;i++){
            const a=p[i-1],b=p[i];
            d.subVectors(b,a).multiplyScalar((1-f.step/Math.max(1e-10,d.length()))*(i===1?1:.5));
            if(i>1)a.add(d);
            b.sub(d);
          }
        }
        if(pass===2||pass===4)contacts(parts);
      }
      for(const {points:p,prev,step,mesh} of fibres){
        for(let i=1;i<p.length;i++){
          d.subVectors(p[i],p[i-1]).setLength(step);
          p[i].copy(p[i-1]).add(d);
          contact?.(p[i],i/(p.length-1),mesh.geometry.parameters.radiusBottom);
          motion=Math.max(motion,p[i].distanceToSquared(prev[i]));
        }
      }
    }
    if(start){
      parts.sort((a,b)=>a.id-b.id||a.k-b.k);
      for(let i=0;i<4;i++)contacts(parts);
      for(const f of fibres)for(let i=1;i<f.points.length;i++){
        contact?.(f.points[i],i/(f.points.length-1),f.mesh.geometry.parameters.radiusBottom);
        f.prev[i].copy(f.points[i]);
      }
    }
    for(const f of fibres)skin(f);
    quiet=motion<1e-12&&target<.0001&&open<.0001?quiet+dt:0;
    return quiet<=.2;
  }
  tick(0,0,true);
  return {group,strands,tick,fibres};
}
