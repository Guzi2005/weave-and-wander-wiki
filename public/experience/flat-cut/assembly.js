import {assembleToga} from './toga.js';
import * as T from '../../vendor/three/build/three.module.js';
import {bounds} from './graph.js';

// Subdivide every boundary at the same fractions, regardless of edge length.
// Adjacent triangles share samples, paired edges are welded before relaxation.
export function tessellate(points,n){
  // A notch on a straight edge can differ by a few ULPs after resizing.
  // Triangulate the corners first so an almost-flat face cannot unfold into a flap.
  const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
  const corners=points.map((_,i)=>i).filter(i=>Math.abs(area(points[(i+points.length-1)%points.length],
    points[i],points[(i+1)%points.length]))>1e-8);
  const winding=Math.sign(points.reduce((sum,p,i)=>sum+area([0,0],p,points[(i+1)%points.length]),0));
  // Mirror the coordinates, not the vertex order, for matching left/right diagonals.
  const faces=T.ShapeUtils.triangulateShape(corners.map(i=>new T.Vector2(winding*points[i][0],points[i][1])),[])
    .map(face=>face.map(i=>corners[i]));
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
    const key=Math.round(x*1e6)+','+Math.round(y*1e6);
    if(!ids.has(key)){ids.set(key,samples.length);samples.push([x,y])}
    return ids.get(key);
  }
  const edges=points.map(([x,y],k)=>{
    const [u,v]=points[(k+1)%points.length];
    return Array.from({length:n+1},(_,j)=>id((x*(n-j)+u*j)/n,(y*(n-j)+v*j)/n));
  });
  // A rectangular sleeve has two edges at the gathered head, one at
  // the cuff and a notch on each side for the gusset. Follow the warp
  // down the sleeve, merging pairs of columns only at the wrist.
  if(points.length===7){
    const [[x,y],[m,my],[r,ry],[a,t],[b,h],[c,d],[e,f]]=points;
    if(y===my&&y===ry&&x<m&&m<r&&Math.abs(2*m-x-r)<1e-6&&a===r&&b===r&&c===x&&e===x&&t===f&&d===h&&t>y&&h>t){
      let prev=[...edges[0].slice(0,-1),...edges[1]];
      for(let j=1;j<2*n;j++){
        const v=j<=n?y+(t-y)*j/n:t+(h-t)*(j-n)/n;
        const row=prev.map(k=>id(samples[k][0],v));
        for(let i=0;i<2*n;i++){
          const A=prev[i],B=prev[i+1],C=row[i+1],D=row[i];
          if((i+j)%2)tri.push(A,B,C,A,C,D);
          else tri.push(A,B,D,B,C,D);
        }
        prev=row;
      }
      for(let i=0;i<n;i++){
        const left=edges[4][n-i],right=edges[4][n-i-1],k=2*i;
        tri.push(prev[k],prev[k+1],left,left,prev[k+1],right,prev[k+1],prev[k+2],right);
      }
      return {samples,edges,tri,straightSleeve:true};
    }
  }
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
  if(winding<0)for(let i=0;i<tri.length;i+=3)[tri[i],tri[i+1]]=[tri[i+1],tri[i]];
  return {samples,edges,tri};
}
export function assemble(g,initialAvatar){
  if(g.toga)return assembleToga(g.toga,initialAvatar);
  const root=new T.Group(),nodes=[],links=[],panels=[],N=g.pieces.reduce((s,p)=>s+p.points.length,0)>220?4:9;
  const diagonals=new Map(),warp=[];
  for(const [i,p] of g.pieces.entries()){
    const box=bounds(p.points),data=tessellate(p.points,N);
    const sleeve=data.straightSleeve&&['L','R'].includes(p.place)&&!(box.h<=9&&p.y>0);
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
      // Across an interior edge, the opposite vertices resist sharp folding.
      const key=Math.min(a.id,b.id)*1000000+Math.max(a.id,b.id);
      const c=ids[data.tri[j+(k+2)%3]],other=diagonals.get(key);
      if(other){
        links.push({sleeve,a:c,b:other,length:Math.hypot(c.u-other.u,c.v-other.v)/100,bend:true});
        diagonals.delete(key);
      }else{
        diagonals.set(key,c);
        const du=Math.abs(a.u-b.u),dv=Math.abs(a.v-b.v);
        if(sleeve&&du<1e-6)warp.push(a.v<b.v?[a,b]:[b,a]);
        links.push({sleeve,a,b,length:Math.hypot(du,dv)/100,k:(p.cross?du>dv:dv>du)?.43:.31});
      }
    }
  }
  function first(q){return q.parent?q.parent=first(q.parent):q}
  const edge=([i,k])=>panels[i].edges[k];
  for(const {a,b,flip} of g.seams)edge(a).forEach((q,i)=>{
    const x=first(q),y=first(edge(b)[flip?N-i:i]);
    if(x!==y)y.parent=x;
  });
  const particles=nodes.filter(q=>first(q)===q);
  for(const q of particles){
    q.goal=new T.Vector3();q.prev=new T.Vector3();q.target=new T.Vector3();
    q.normal=new T.Vector3();q.count=0;
  }
  for(const q of nodes){q.point=first(q);q.point.count++}
  // Follow the seam shared by front and back from neckline to sleeve.
  // Retain a continuous shoulder slope as the seam moves down the arm.
  const shoulders=[];
  const sleevePoints=new Set();
  for(const panel of panels)if(['L','R'].includes(panel.p.place)){
    for(const q of panel.ids)sleevePoints.add(q.point);
  }
  for(const {a,b} of g.seams){
    const left=panels[a[0]],right=panels[b[0]];
    if(![left,right].every(o=>['front','back'].includes(o.p.place)))continue;
    const row=edge(a);
    if(!row.every(q=>Math.abs(q.v)<1e-5))continue;
    const path=row.map(q=>q.point);
    if(sleevePoints.has(path[0]))path.reverse();
    if(sleevePoints.has(path[N]))shoulders.push(path);
  }
  const d=new T.Vector3(),delta=new T.Vector3();

  const arms=[],motion=new T.Vector3();
  let elapsed=0,pendingTurn=0,idle=0,lastAvatar,initialized=false,rigidity=g.rigidity??.5;
  let form;
  const ringAt=y=>form.profile[T.MathUtils.clamp(Math.round(y/form.H*100),25,85)];
  function fit(avatar,reset=false){
    form=avatar?.userData?.form;
    arms.length=0;
    for(const side of ['L','R']){
      const joints=['UpperArm','Forearm','Hand'].map(name=>avatar?.getObjectByName(name+side)?.getWorldPosition(new T.Vector3()));
      if(joints.some(j=>!j))continue;
      for(let i=0;i<2;i++){
        const axis=joints[i+1].clone().sub(joints[i]);
        arms.push({start:joints[i],axis,length2:axis.lengthSq(),radius:form?form.armRadius*(i?.93:1.13):i?.078:.086});
      }
    }
    const cuffEnds={};
    for(const {p,box} of panels)if(box.h<=9&&p.y>0&&['L','R'].includes(p.place)){
      cuffEnds[p.place]=(p.y+box.h)/100;
    }
    for(const q of particles){q.target.set(0,0,0);q.sleeve=false;q.face=0;q.capture=0;q.guided=false;}
    for(const {ids,p,box} of panels){
      const sign=p.place==='L'?-1:1;
      const bone=name=>avatar?.getObjectByName(name+p.place);
      const arm=['L','R'].includes(p.place);
      const at=(name,fallback)=>arm&&bone(name)?bone(name).getWorldPosition(new T.Vector3()):fallback;
      const shoulder=at('UpperArm',new T.Vector3(sign*.155,1.79,0));
      const hand=at('Hand',new T.Vector3(sign*.3,1.17,.025));
      const elbow=at('Forearm',shoulder.clone().lerp(hand,.5));
      const upper=elbow.clone().sub(shoulder),joint=upper.length();
      const lower=hand.clone().sub(elbow).normalize();
      const length=joint+hand.distanceTo(elbow);
      const cuff=arm&&box.h<=9&&p.y>0;
      const end=cuffEnds[p.place];
      const reach=end&&end>length*.74?Math.min(end+.12,length-(form?.012:.036))/end:1;
      const tangent=new T.Vector3(),normal=new T.Vector3(),across=new T.Vector3();
      upper.normalize();
      for(const {u,v,point} of ids){
        const y=(form?.shoulderY??1.955)-(v+p.y)/100,x=(u+p.x)/100;
        if(arm){
          const a=x/box.w*100*Math.PI*2;
          const run=(v+p.y)/100;
          const skin=form?form.armRadius:.081;
          const distance=run*reach;
          const t=T.MathUtils.smoothstep(distance,0,length);
          const wrist=T.MathUtils.smoothstep(distance,length-.20,length-.097);
          const clearance=Math.max(skin*(1.12-.15*t)+.009,form?0:.114*wrist);
          const slack=Math.max(0,box.w/(200*Math.PI)-clearance);
          const atWrist=T.MathUtils.smoothstep(distance,length*.62,length*.91);
          const drop=Math.max(0,-upper.y),c=Math.cos(a);
          const gather=T.MathUtils.smoothstep(distance,0,length*.54);
          const fullness=slack*(cuff?.15:(.10+.53*gather)*(1-.55*atWrist));
          // Carry the excess under a lifted arm. As the arm lowers, the
          // shoulder seam slides distally, with the armpit below the crest.
          const start=skin*(.74+.82*drop+(1-c)*.28*drop);
          const along=distance+start*(1-T.MathUtils.smoothstep(distance,0,length*.86));
          point.sleeve=true;
          point.capture=Math.max(point.capture,cuff?.84:.036+.514*atWrist);
          tangent.copy(upper).lerp(lower,T.MathUtils.smoothstep(along,joint-.075,joint+.075)).normalize();
          normal.set(-tangent.y*sign,tangent.x*sign,0).normalize();
          across.crossVectors(tangent,normal).multiplyScalar(sign);
          d.copy(shoulder).addScaledVector(upper,Math.min(joint,along)).addScaledVector(lower,Math.max(0,along-joint));
          const hang=fullness*(1-.70*drop);
          // Gathered cloth makes lengthwise flutes. Let them spread between
          // head and cuff; keep the load-bearing top of the sleeve smooth.
          const relief=cuff?0:fullness*(1-c)*.31*Math.cos(5*a+1.4*t);
          d.addScaledVector(normal,(clearance+fullness+relief)*c-hang).addScaledVector(across,-(clearance+fullness*.62+relief)*Math.sin(a));
          if(!cuff){
            point.guided=true;
            (point.guide??=new T.Vector3()).copy(d);
            (point.axis??=new T.Vector3()).copy(tangent);
          }
        }else if(p.place==='flat')d.set(x,y,.32);
        else if(form){
          const row=ringAt(y),side=p.place==='back'?-1:1;
          const r=Math.max(row.rx+.014,Math.min(.29,box.w/157));
          const angle=T.MathUtils.clamp(x/r,-1.57,1.57);
          const shoulder=T.MathUtils.smoothstep(y/form.H,.748,.827);
          const width=Math.min(Math.abs(x)/form.S,1);
          d.set(T.MathUtils.lerp(r*Math.sin(angle),x*.79,shoulder),
            y+(.027-.062*width)*shoulder,
            row.z+side*(row.rz+.025)*Math.cos(angle)*(1-.9*shoulder*width));
        }
        else{
          const hip=1-T.MathUtils.smoothstep(y,1.2,1.67);
          const r=.224+.123*hip-.062*T.MathUtils.smoothstep(y,1.78,1.97);
          const angle=T.MathUtils.clamp(x/Math.max(r,box.w/157),-1.57,1.57);
          d.set(r*Math.sin(angle),y,(p.place==='back'?-1:1)*r*.79*Math.cos(angle));
          if(y>1.72){
            const shoulder=T.MathUtils.smoothstep(y,1.72,1.955);
            d.x+=(x*.66-d.x)*shoulder;
            d.z*=1-.8*shoulder*Math.min(1,Math.abs(x)/.16);
            d.y+=(.023-.103*Math.min(1,Math.abs(x)/.32))*shoulder;
          }
        }
        if(form&&!arm&&p.place!=='flat')point.face+=p.place==='back'?-1:1;
        point.target.add(d);
      }
    }
    idle=0;
    const restart=reset||!initialized||lastAvatar!==avatar;
    lastAvatar=avatar;initialized=true;
    for(const q of particles){
      q.target.divideScalar(q.count);
      // A seam has just one position. Averaging in the flat body-panel
      // placement would pull the sleeve head back towards the neckline.
      if(q.guided)q.target.copy(q.guide);
    }
    for(const row of shoulders){
      const start=row[0].target,end=row[N];
      if(!end.guided)continue;
      for(let i=1;i<N;i++){
        const t=i/N;
        row[i].target.lerpVectors(start,end.target,t);
        row[i].target.y+=Math.max(0,start.y-end.target.y)*.22*4*t*(1-t);
      }
    }
    for(const q of particles){
      // Carry the local sleeve frame with a moving arm before integrating the
      // residual cloth velocity. This also handles one-frame jumps in pose.
      if(!restart&&q.sleeve){
        motion.subVectors(q.target,q.goal);
        if(q.guided&&q.capture<.53){
          // Transport the cross-section on pose changes. Let the cloth
          // travel the remaining distance along the arm under its own weight.
          const slide=delta.subVectors(q.target,q.pos).dot(q.axis);
          const lag=T.MathUtils.clamp(slide,0,.045)*(1-q.capture/.53);
          motion.addScaledVector(q.axis,-Math.min(lag,motion.length()*.21));
        }
        q.pos.add(motion);q.prev.add(motion);q.goal.copy(q.target);
      }
      if(restart){
        q.goal.copy(q.target);q.pos.copy(q.goal);q.prev.copy(q.goal);
      }
    }
    if(restart){
      pendingTurn=elapsed=0;
      for(let i=0;i<10;i++)step(0);
      for(const q of particles)q.prev.copy(q.pos);
      paint();
    }
  }
  // Fixed-step damped Verlet. Pose changes move the supports without erasing velocity.
  function step(turn){
    let speed=0;
    for(const q of particles){
      const p=q.pos;
      motion.subVectors(q.target,q.goal).clampLength(0,.055);
      q.goal.add(motion);
      delta.subVectors(p,q.prev).multiplyScalar(.91).clampLength(0,.036);
      q.prev.copy(p);
      p.add(delta).addScaledVector(motion,.76);
      const lag=turn*(.12+.46*T.MathUtils.smoothstep(1.8-p.y,0,1.4));
      p.x-=lag*p.z;p.z+=lag*p.x;
      p.y-=9.81/3600;
    }
    for(let pass=0;pass<3;pass++){
      for(const q of particles){
        const support=form?T.MathUtils.smoothstep(q.goal.y/form.H,.735,.816):T.MathUtils.smoothstep(q.goal.y,1.72,1.94);
        if(q.guided&&q.capture<.53){
          // Constrain across the arm. Leave the warp free to settle under
          // gravity until the cuff, shoulder fabric or another fold stops it.
          delta.subVectors(q.goal,q.pos);
          const slip=delta.dot(q.axis);
          q.pos.addScaledVector(delta,.23).addScaledVector(q.axis,(q.capture-.23)*slip);
        }else q.pos.lerp(q.goal,q.sleeve?q.capture:.021+.14*support);
      }
      for(const {a,b,length,k,bend,sleeve} of links){
        const x=a.point.pos,y=b.point.pos;
        delta.subVectors(x,y);
        const dist=delta.length();
        if(dist<1e-7)continue;
        // Gathered edges may compress. Enforcing their flat width here
        // buckles the shorter, welded armhole into horizontal ridges.
        if(sleeve&&dist<length)continue;
        const strength=bend ? .009+.065*rigidity : dist>length ? k : .065;
        delta.multiplyScalar((1-length/dist)*strength);
        x.sub(delta);y.add(delta);
      }
      // Resist a row folding back over its neighbour while allowing
      // transverse fullness. Distribute excess over the whole sleeve.
      for(const [u,v] of warp){
        const a=u.point,b=v.point;
        if(!a.guided)continue;
        delta.subVectors(b.pos,a.pos);
        const span=(v.v-u.v)/100;
        const gap=delta.dot(a.axis);
        if(gap<span*.66){
          motion.copy(a.axis).multiplyScalar((span*.66-gap)*.47);
          a.pos.sub(motion);b.pos.add(motion);
        }
      }
      for(const q of particles){
        collide(q.pos,q.goal,q.sleeve,Math.sign(q.face));
        if(q.capture>.53){
          const maxDrift=q.capture>.8?.006:.014;
          delta.subVectors(q.pos,q.goal).clampLength(0,maxDrift);
          q.pos.copy(q.goal).add(delta);
        }
      }
    }
    for(const row of shoulders){
      if(!row[N].guided)continue;
      for(let j=N-1;j>0;j--){
        const p=row[j].pos;
        delta.copy(row[j-1].pos).lerp(row[j+1].pos,.5);
        p.lerp(delta,.72);
      }
    }
    for(const q of particles){
      speed=Math.max(speed,q.pos.distanceToSquared(q.prev),q.goal.distanceToSquared(q.target));
    }
    return speed;
  }
  function collide(q,goal,sleeve,face){
    if(sleeve){
      // Where the armpit closes, separate sideways instead of splitting
      // successive rows onto opposite faces of the chest.
      const row=form?ringAt(q.y):null;
      const rx=row?.rx??.193,rz=row?.rz??.146;
      const side=Math.sign(goal.x),dz=(q.z-(row?.z??0))/rz;
      if(Math.abs(dz)<1&&q.y<(form?.shoulderY??1.81)){
        const rim=rx*Math.sqrt(1-dz*dz);
        if(q.x*side<rim)q.x=side*rim;
      }
    }else if(form){
      const h=q.y/form.H;
      q.y=Math.max(.004,q.y);
      const {rx,rz,z}=ringAt(q.y);
      const cap=T.MathUtils.smoothstep(h,.787,.839);
      const skirt=1-T.MathUtils.smoothstep(h,.46,.55);
      const width=(rx+.016+.012*skirt)*(1-cap)+.066*cap;
      if(h<.665){
        const ratio=(Math.abs(q.x/width)**3+Math.abs((q.z-z)/(rz+.012))**3)**(1/3);
        if(ratio>.0001&&ratio<1){q.x/=ratio;q.z=z+(q.z-z)/ratio}
      }
      const depth=(rz+.012+.028*skirt)*(1-cap)+.064*cap;
      const x=q.x/width;
      if(Math.abs(x)<1){
        const rim=depth*Math.pow(1-Math.abs(x)**2.6,1/2.6);
        const side=face||Math.sign(Math.abs(goal.z-z)>.008?goal.z-z:q.z-z)||1;
        if((q.z-z)*side<rim&&Math.abs(q.z-z)<depth)q.z=z+rim*side;
      }
      if(h>.70&&Math.abs(q.x)<form.S+.087){
        // The shoulder cap bridges the neck ring and the mobile upper arm.
        const lateral=Math.abs(q.x)/form.S;
        const dx=Math.max(0,Math.abs(q.x)-form.S),dz=q.z+.005;
        const top=Math.max(form.shoulderY+.047-.049*Math.min(1,lateral),form.shoulderAt(q.x)+.016);
        // Taper the shoulder bridge into the upper arm. A ribcage-sized
        // cross section here forces the back panel out behind the sleeve.
        const taper=T.MathUtils.smoothstep(lateral,.48,1);
        const radius=.112-.035*taper,depth=.124-.055*taper;
        const dist=1-(dx/(.087-.027*taper))**2;
        if(dist>0){
          const zMax=depth*Math.sqrt(Math.max(0,dist-((q.y-top+radius)/radius)**2));
          if(goal.y>form.shoulderY-.078&&Math.abs(dz)<depth*.76&&lateral>.28&&(!face||face*dz>=0)){
            q.y=Math.max(q.y,top-radius+radius*Math.sqrt(Math.max(0,dist-(dz/depth)**2)));
          }else if(Math.abs(dz)<zMax){
            q.z=-.005+(face||Math.sign(goal.z+.005)||1)*zMax;
          }
        }
      }
    }else{
      const hip=1-T.MathUtils.smoothstep(q.y,1.2,1.67),neck=T.MathUtils.smoothstep(q.y,1.78,1.99);
      const power=2+hip;
      const r=(Math.abs(q.x/(.205+.116*hip-.104*neck))**power+
        Math.abs(q.z/(.158+.061*hip-.064*neck))**power)**(1/power);
      if(r>0&&r<1){q.x/=r;q.z/=r}
      // Rounded shoulder clearance, blending from the neck into the arm root.
      if(q.y>1.68&&q.y<2.04){
        const dx=q.x-T.MathUtils.clamp(q.x,-.136,.136),dy=q.y-1.788;
        // Keep the two faces of a shoulder on their respective sides even
        // when a sudden pose change carries a particle through the centre.
        if(Math.abs(goal.z)>.005&&Math.abs(q.x)<.242){
          const z=.147*Math.sqrt(Math.max(0,1-(dx/.103)**2-(dy/.108)**2));
          if(q.z*Math.sign(goal.z)<z)q.z=Math.sign(goal.z)*z;
        }
        const radius=Math.hypot(dx/.103,dy/.108,q.z/.143);
        if(radius>0&&radius<1){
          const push=1/radius-1;
          q.x+=dx*push;q.y+=dy*push;q.z+=q.z*push;
        }
      }
    }
    for(const arm of arms){
      delta.subVectors(q,arm.start);
      const t=T.MathUtils.clamp(delta.dot(arm.axis)/(arm.length2||1),0,1);
      delta.addScaledVector(arm.axis,-t);
      const len=delta.length();
      if(sleeve&&t>0&&t<1&&len<arm.radius){
        const r=arm.radius;
        motion.subVectors(goal,arm.start);
        motion.addScaledVector(arm.axis,-motion.dot(arm.axis)/arm.length2);
        const length=motion.length();
        if(length>.005&&goal.distanceToSquared(q)<.04){
          motion.divideScalar(length);
          const projection=delta.dot(motion);
          if(projection<r*.9){q.addScaledVector(motion,r-projection);continue}
        }
      }
      if(len<arm.radius&&len>1e-7)q.addScaledVector(delta,arm.radius/len-1);
    }
    // Arm contact must not push the front or back through the ribcage.
    if(form&&!sleeve&&face&&q.y>form.H*.64&&q.y<form.shoulderY-.04){
      const {rx,rz,z}=ringAt(q.y),x=Math.abs(q.x)/(rx+.02);
      if(x<1){
        const depth=(rz+.022)*(1-x**4)**.25;
        if((q.z-z)*face<depth)q.z=z+face*depth;
      }
    }
  }
  const normal=new T.Vector3();
  function paint(){
    for(const q of particles)if(q.count>1)q.normal.set(0,0,0);
    for(const {geometry,ids} of panels){
      const a=geometry.attributes.position;
      ids.forEach(({point:{pos}},i)=>a.setXYZ(i,pos.x,pos.y,pos.z));
      a.needsUpdate=true;geometry.computeVertexNormals();geometry.boundingSphere=null;
      ids.forEach(({point},i)=>{
        if(point.count<2)return;
        normal.fromBufferAttribute(geometry.attributes.normal,i);
        point.normal.addScaledVector(normal,normal.dot(point.normal)<0?-1:1);
      });
    }
    // Share lighting at welded boundaries, including mirrored paper pieces.
    for(const {geometry,ids} of panels){
      const n=geometry.attributes.normal;
      ids.forEach(({point},i)=>{
        if(point.count<2||point.normal.lengthSq()<1e-8)return;
        const avg=point.normal.normalize();
        normal.fromBufferAttribute(n,i);
        const sign=normal.dot(avg)<0?-1:1;
        n.setXYZ(i,sign*avg.x,sign*avg.y,sign*avg.z);
      });
    }
  }
  root.userData.bindCloth=fit;
  root.userData.reset=()=>fit(lastAvatar,true);
  root.userData.stiffness=value=>{rigidity=T.MathUtils.clamp(value,0,1);idle=0};
  root.userData.advance=(dt=1/60,turn=0)=>{
    if(!particles.length)return false;
    if(Math.abs(turn)>.0001)idle=0;
    if(idle>=12)return false;
    pendingTurn+=turn;
    elapsed+=T.MathUtils.clamp(dt,0,.05);
    const count=Math.floor(elapsed*60);
    if(!count)return false;
    elapsed-=count/60;
    for(let i=0;i<count;i++){
      const speed=step(T.MathUtils.clamp(pendingTurn/count,-.16,.16));
      idle=speed<1e-9?idle+1:0;
    }
    pendingTurn=0;paint();return true;
  };
  fit(initialAvatar);return root;
}
