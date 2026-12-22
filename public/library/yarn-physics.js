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

function contacts(parts,across=false){
  for(const p of parts){
    const {a,b,r}=p;
    p.left=Math.min(a.x,b.x)-r;p.right=Math.max(a.x,b.x)+r;
    p.bottom=Math.min(a.y,b.y)-r;p.top=Math.max(a.y,b.y)+r;
    p.back=Math.min(a.z,b.z)-r;p.front=Math.max(a.z,b.z)+r;
  }
  parts.sort(across?(a,b)=>a.left-b.left:(a,b)=>a.bottom-b.bottom);
  for(let i=0;i<parts.length;i++){
    const p=parts[i];
    for(let j=i+1;j<parts.length;j++){
      const q=parts[j];
      if(across?q.left>p.right:q.bottom>p.top)break;
      if(across&&(q.bottom>p.top||p.bottom>q.top))continue;
      if(p.left>q.right||p.right<q.left||p.back>q.front||p.front<q.back)continue;
      if(p.id===q.id&&Math.abs(p.k-q.k)<=p.skip)continue;
      separateYarn(p.a,p.b,q.a,q.b,p.r+q.r,p.k===1,q.k===1);
    }
  }
}

// Only the free portion needs independent degrees of freedom. Two mesh
// rings per link, with more of the length released on the short fan.
function splitEnds(fibres,short,soft,damping){
  const parts=[],tips=[],down=new V(0,-1,0),v=new V(),d=new V();
  for(const f of fibres){
    const {paths,heightSegments:n}=f.mesh.geometry.parameters;
    const count=Math.max(1,Math.round(n*(short ? .3125 : .25)));
    f.split=n-2*count;
    f.frames=f.points.map(()=>new Quaternion());
    f.tips=paths.map((path,index)=>{
      const phase=index*2.4+tips.length*1.37;
      const nodes=[];
      for(let k=0;k<=count;k++){
        const i=f.split+2*k,u=k/count,{x,y,z,radius}=path[i];
        // Loosen the residual twist progressively, with a different set
        // and exposed length for each ply.
        const opening=u*u*soft*(short?2.15:1.8)*(.8+.3*Math.sin(phase));
        const local=new V(x*(1+opening),y+i*f.step,z*(1+opening));
        const node={i,local,p:new V(),prev:new V(),goal:new V(),radius,
          freedom:u*u*(.25+.75*soft),drag:Math.exp(-(damping*(1.45+.23*Math.cos(phase))+13*(1-u))/120)};
        if(k){
          const a=nodes[k-1];
          parts.push({id:tips.length,k,a:a.p,b:node.p,r:(a.radius+radius)*.5,skip:1});
        }
        nodes.push(node);
      }
      tips.push(nodes);
      return nodes;
    });
  }
  let packed=false;
  function solve(steps,reset,contact,rot,shift,swing,settle){
    for(const f of fibres){
      const p=f.points;
      for(let i=1;i<p.length;i++){
        f.frames[i].setFromUnitVectors(down,d.subVectors(p[Math.min(i+1,p.length-1)],p[i-1]).normalize());
      }
      for(const nodes of f.tips)for(const node of nodes){
        const {i,goal,local,p:pos,prev,freedom}=node;
        goal.copy(local).applyQuaternion(f.frames[i]).add(p[i]);
        if(reset||!freedom){pos.copy(goal);prev.copy(pos);continue;}
        v.copy(pos).applyQuaternion(rot).add(shift).sub(pos).clampLength(0,f.step*2).multiplyScalar(unit(swing));
        pos.add(v);prev.add(v);
      }
    }
    if(reset)parts.sort((a,b)=>a.id-b.id||a.k-b.k);
    // Establish the rest offset once with neighbours present. Otherwise
    // each spring continuously fights its contact constraint at rest.
    if(!packed){
      for(let pass=0;pass<10;pass++)contacts(parts,true);
      const inverse=new Quaternion();
      for(const f of fibres)for(const nodes of f.tips)for(let k=1;k<nodes.length;k++){
        const node=nodes[k];
        node.local.subVectors(node.p,f.points[node.i]).applyQuaternion(inverse.copy(f.frames[node.i]).invert());
        node.goal.copy(node.p);
        node.prev.copy(node.p);
        node.length=node.p.distanceTo(nodes[k-1].p);
      }
      packed=true;
    }
    let motion=0;
    for(let step=0;step<(reset?1:steps);step++){
      for(const nodes of tips)for(let k=1;k<nodes.length;k++){
        const {p,prev,goal,freedom,drag,length}=nodes[k];
        v.subVectors(p,prev).multiplyScalar(drag).clampLength(0,.38*length);
        prev.copy(p);
        p.add(v).lerp(goal,.055+.61*(1-freedom)**2);
        if(settle)p.lerp(goal,settle);
        // A fibre can slip sideways but cannot leave its parent bundle
        // behind after a large pose change.
        d.subVectors(p,goal).clampLength(0,length*(.035+.62*freedom));
        p.copy(goal).add(d);
      }
      // Distribute sharp bends without straightening the natural twist.
      for(const nodes of tips)for(let k=1;k<nodes.length-1;k++){
        const a=nodes[k-1],b=nodes[k],c=nodes[k+1];
        d.lerpVectors(a.p,c.p,.5).sub(b.p);
        v.lerpVectors(a.goal,c.goal,.5).sub(b.goal);
        b.p.addScaledVector(d.sub(v),.29);
      }
      for(let pass=0;pass<2;pass++){
        for(const nodes of tips)for(let k=1;k<nodes.length;k++){
          const a=nodes[k-1].p,{p,length}=nodes[k];
          d.subVectors(p,a);
          d.multiplyScalar((1-length/Math.max(1e-10,d.length()))*(k===1?1:.5));
          if(k>1)a.add(d);
          p.sub(d);
        }
        if(pass===1)contacts(parts,true);
      }
      for(const nodes of tips)for(let k=1;k<nodes.length;k++){
        const {p,prev,radius,i}=nodes[k];
        contact?.(p,i/nodes.at(-1).i,radius);
        if(reset)prev.copy(p);
        motion=Math.max(motion,p.distanceToSquared(prev));
      }
    }
    return motion;
  }
  return solve;
}

// Transport the original cross-sections and normals, interpolating the
// independent displacement between knots without new meshes or draw calls.
function skin(f){
  const {mesh,rest,points,root,frames,tips,split,normals}=f,g=mesh.geometry;
  const {paths,sides}=g.parameters,{position,normal}=g.attributes;
  const v=new V(),centre=new V();
  for(let i=0;i<points.length;i++){
    const q=frames[i],k=(i-split)>>1;
    for(let b=0;b<paths.length;b++){
      const {start,x,y,z}=paths[b][i];
      centre.subVectors(points[i],root);
      if(i>split){
        const nodes=tips[b];
        centre.copy(nodes[k].p);
        if((i-split)%2){
          // Cubic midpoint with a bounded deviation from the capsule.
          const a=nodes[k],b=nodes[k+1];
          centre.lerp(b.p,.5);
          v.addVectors(a.p,b.p).sub(nodes[Math.max(0,k-1)].p).sub(nodes[Math.min(nodes.length-1,k+2)].p);
          centre.add(v.multiplyScalar(1/16).clampLength(0,a.radius*.65));
        }
        centre.sub(root).sub(v.set(x,y+i*f.step,z).applyQuaternion(q));
      }
      for(let j=start;j<start+sides;j++){
        const r=j*3;
        v.set(rest[r],rest[r+1]+i*f.step,rest[r+2]).applyQuaternion(q).add(centre);
        position.setXYZ(j,v.x,v.y,v.z);
        v.fromArray(normals,r).applyQuaternion(q);
        normal.setXYZ(j,v.x,v.y,v.z);
      }
    }
  }
  position.needsUpdate=normal.needsUpdate=true;g.boundingSphere=null;
}
export function yarnBundle(group,strands,{softness=.78,damping=7,swing=1,spread,short=false}){
  const parts=[],h=1/120,soft=unit(softness),stiff=1-soft;
  const fibres=strands.map(({mesh,az,radialWeight:r},id)=>{
    const g=mesh.geometry,n=g.parameters.heightSegments,L=g.parameters.height,step=L/n;
    const rest=g.attributes.position.array.slice(),normals=g.attributes.normal.array.slice();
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
    return {mesh,rest,normals,points,targets,root,directions,dx,dz,r,step,prev:points.map(p=>p.clone()),drag:Math.exp(-h*damping*(1+.09*Math.sin(phase)))};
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
  const solveEnds=splitEnds(fibres,short,soft,damping);
  const inv=new Quaternion(),rot=new Quaternion(),lastQ=new Quaternion(),q=new Quaternion();
  const shift=new V(),last=new V(),origin=new V(),v=new V(),d=new V(),gravity=new V();
  const tolerance=((fibres[0]?.step??.01)*.001)**2;
  function pressed(contact){
    for(const f of fibres){
      for(let i=1;i<f.points.length;i++){
        const p=f.points[i];
        contact(v.copy(p),i/(f.points.length-1),f.mesh.geometry.parameters.radiusBottom);
        if(v.distanceToSquared(p)>tolerance)return true;
      }
      for(const nodes of f.tips)for(let j=1;j<nodes.length;j++){
        const {p,i,radius}=nodes[j];
        contact(v.copy(p),i/(f.points.length-1),radius);
        if(v.distanceToSquared(p)>tolerance)return true;
      }
    }
    return false;
  }
  let acc=0,open=0,rate=0,quiet=0,still=0,idle=0,ready=false;
  function tick(dt,turn=0,reset=false,contact,flare=0){
    group.updateWorldMatrix(true,false);
    group.getWorldPosition(origin);group.getWorldQuaternion(q);
    inv.copy(q).invert();rot.copy(inv).multiply(lastQ);
    shift.subVectors(last,origin).applyQuaternion(inv).divideScalar(group.matrixWorld.getMaxScaleOnAxis()||1);
    const start=reset||!ready;
    const target=unit(Math.max(flare,Math.abs(turn)/Math.max(.001,dt)*.14)*swing);
    if(start||target>.0001||shift.lengthSq()>1e-13||Math.abs(rot.w)<1-1e-11)quiet=still=idle=0;
    else idle+=dt;
    if(quiet>.2){
      if(!contact||!pressed(contact))return false;
      quiet=still=idle=0;
    }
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
    let motion=0,steps=0;
    while(acc>=h-1e-9){
      acc-=h;steps++;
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
    still=motion<tolerance&&target<.0001&&open<.001?still+dt:0;
    const settle=start?0:MathUtils.smoothstep(still,.02,.36);
    motion=Math.max(motion,solveEnds(steps,start,contact,rot,shift,swing,settle));
    for(const f of fibres)skin(f);
    quiet=(motion<tolerance||idle>3)&&target<.0001&&open<.0001?quiet+dt:0;
    return quiet<=.2;
  }
  tick(0,0,true);
  return {group,strands,tick,fibres};
}
