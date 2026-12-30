import {ribbonPhysics} from './ukrainian-ribbon.js';
import {Vector3,Matrix4,MathUtils} from '../vendor/three/build/three.module.js';

const {sin,cos,PI}=Math;
const {clamp,lerp,smoothstep}=MathUtils;
const h=1/120;

// Small material-space sheets drive the high resolution pleats. Distances
// are measured in the dressed rest pose so the six tuck returns survive.
function sheet(cols,rows,sample,closed=true){
  const points=[],links=[],stride=closed?cols:cols+1;
  for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++){
    const [x,y,z,weight]=sample(i/cols,j/rows);
    const rest=new Vector3(x,y,z);
    points.push({rest,x:rest.clone(),prev:rest.clone(),offset:new Vector3(),weight});
  }
  const at=(i,j)=>points[j*stride+(i+stride)%stride];
  function join(a,b,k){
    if(a.weight+b.weight)links.push({a,b,k:k/(a.weight+b.weight),length:a.rest.distanceTo(b.rest)});
  }
  for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++){
    const a=at(i,j);
    if(j)join(a,at(i,j-1),.98);
    if(j>=2)join(a,at(i,j-2),.32);
    if(closed||i>=2)join(a,at(i-2,j),.15);
    if(closed||i){
      join(a,at(i-1,j),.9);
      if(j){
        join(a,at(i-1,j-1),.43);
        join(at(i-1,j),at(i,j-1),.43);
      }
    }
  }
  const d=new Vector3();
  const inertia=new Vector3();
  function step(omega,alpha,rigidity=.45){
    for(const {x,prev,rest,weight} of points){
      if(!weight)continue;
      d.subVectors(x,prev).multiplyScalar(.964);
      prev.copy(x);
      const radial=omega*omega;
      const vx=d.x;
      d.x+=h*h*(radial*x.x-alpha*x.z-2*omega*d.z/h)*weight;
      d.z+=h*h*(radial*x.z+alpha*x.x+2*omega*vx/h)*weight;
      d.y-=9.81*h*h*weight;
      d.addScaledVector(inertia,-weight*h*h);
      // Soft contact with the animated body in bind space.
      x.add(d).lerp(rest,.0011+.002*rigidity+(1-weight)*.06);
    }
    for(let pass=0;pass<4;pass++){
      for(const {a,b,k,length} of links){
        d.subVectors(a.x,b.x);
        const distance=d.length();
        if(distance<1e-7)continue;
        d.multiplyScalar(k*(length-distance)/distance);
        a.x.addScaledVector(d,a.weight);
        b.x.addScaledVector(d,-b.weight);
      }
    }
    for(const p of points){
      d.subVectors(p.x,p.rest).clampLength(0,.13*p.weight);
      p.x.copy(p.rest).add(d);
    }
  }
  function bind(i,u,v,gain){
    const x=u*cols,y=v*rows,a=Math.min(cols-1,Math.floor(x)),b=Math.min(rows-1,Math.floor(y));
    return {i,lt:at(a,b).offset,rt:at(a+1,b).offset,lb:at(a,b+1).offset,rb:at(a+1,b+1).offset,
      s:x-a,t:y-b,gain};
  }
  return {bind,step,points,inertia};
}

// Drive each warp independently. Bind both sides of every sewn edge to
// the same lattice coordinate so neighbouring panels move together.
export function moveGathered(root,surface,rows){
  const field=sheet(56,20,(u,v)=>[...surface(u*2*PI,v),smoothstep(v,0,.32)]);
  const panels=root.children.slice(0,4).map((obj,side)=>{
    const g=obj.geometry,{position,uv}=g.attributes;
    const base=position.array.slice(),links=[];
    for(let i=0;i<position.count;i++){
      const x=uv.getX(i),u=side<2?(x+side-1)/4:(5-side-x)/4;
      const row=Math.round((1-uv.getY(i))*(rows.length-1));
      links.push(field.bind(i,(u+1)%1,rows[row][0],1));
    }
    return {g,base,position,links};
  });
  let rigidity=.45,live=0,omega=0,acc=0,pending=0;
  function reset(){
    for(const p of field.points){
      p.x.copy(p.rest);p.prev.copy(p.rest);p.offset.set(0,0,0);
    }
    for(const {g,position,base} of panels){
      position.array.set(base);position.needsUpdate=true;g.computeVertexNormals();
    }
    live=omega=acc=pending=0;
  }
  function advance(dt=1/60,turn=0){
    if(Math.abs(turn)>1e-6)live=2.8;
    if(!live)return false;
    acc+=Math.min(dt,.06);pending+=turn;
    if(acc<h)return true;
    const target=clamp(pending/acc,-6,6);
    while(acc>=h){
      const prior=omega;
      omega=lerp(omega,target,.16);
      field.step(omega,clamp((omega-prior)/h,-90,90),rigidity);
      acc-=h;live-=h;
    }
    pending=target*acc;
    if(live<=0){reset();return true}
    const fade=smoothstep(live,0,.65);
    for(const p of field.points)p.offset.subVectors(p.x,p.rest).multiplyScalar(fade);
    const a=new Vector3(),b=new Vector3();
    for(const {g,position,base,links} of panels){
      for(const {i,lt,rt,lb,rb,s,t} of links){
        a.lerpVectors(lt,rt,s).lerp(b.lerpVectors(lb,rb,s),t);
        position.setXYZ(i,base[3*i]+a.x,base[3*i+1]+a.y,base[3*i+2]+a.z);
      }
      position.needsUpdate=true;g.computeVertexNormals();
    }
    return true;
  }
  let width=0;
  for(const {base} of panels)for(let i=0;i<base.length;i+=3){
    if(base[i+1]>1.09&&base[i+1]<1.24&&Math.abs(base[i+2])<.12)width=Math.max(width,Math.abs(base[i]));
  }
  const palmLift=clamp((width+.077-.454)*80,0,14);
  Object.assign(root.userData,{palmLift,ownsClothMotion:true,advance,reset,stiffness:n=>{rigidity=clamp(n,0,1)}});
}

export function ukrainianCloth(root,{preview=false}={}){
  // Part exports keep empty transform nodes for the rest of the rig.
  function mesh(name){
    const node=root.getObjectByName(name);
    return node?.isMesh?node:null;
  }
  const shirt=mesh('UkrShirt'),bow=mesh('UkrNeckBow');
  const skirt=mesh('UkrOverskirtWoven'),apron=mesh('UkrApron');
  if(!shirt?.userData.bodyCount&&!skirt&&!apron)return null;
  // Only the wrist is exposed. Cull the covered upper-arm proxy when
  // dressed, retaining the full collision skeleton and downloadable body.
  if(preview&&shirt?.visible)for(const side of ['L','R']){
    const arm=mesh('PreviewArm'+side);
    if(!arm)continue;
    const g=arm.geometry,{position}=g.attributes,ids=g.index.array,kept=[];
    for(let i=0;i<ids.length;i+=3){
      if(Math.min(position.getY(ids[i]),position.getY(ids[i+1]),position.getY(ids[i+2]))<1.29)
        kept.push(ids[i],ids[i+1],ids[i+2]);
    }
    g.setIndex(kept);
  }
  const ribbon=ribbonPhysics(root);
  const systems=[],pieces=[];
  function add(...args){
    const panel=sheet(...args);
    systems.push(panel);
    return panel;
  }
  // Recover the settled rest surface by cloth coordinates, including
  // the front/back difference in gathering. No re-solve on model load.
  const cols=56,rows=22,samples=[];
  if(skirt){
    const {position,uv}=skirt.geometry.attributes;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i)*cols,v=(1-uv.getY(i))*rows;
      const key=Math.round(u)%cols+Math.round(v)*cols;
      const error=(u-Math.round(u))**2+(v-Math.round(v))**2;
      if(!samples[key]||samples[key].error>error)samples[key]={error,i};
    }
  }
  const field=add(cols,rows,(u,v)=>{
    const sample=samples[Math.round(u*cols)+Math.round(v*rows)*cols];
    if(sample){
      const p=skirt.geometry.attributes.position,i=sample.i;
      return [p.getX(i),p.getY(i),p.getZ(i),smoothstep(v,.04,.36)];
    }
    const a=u*2*PI;
    return [(.207+.414*v**.736)*sin(a),1.5-1.109*v,(.176+.245*v**.736)*cos(a),smoothstep(v,.04,.36)];
  });
  function piece(mesh,bind){
    const {position,uv}=mesh.geometry.attributes;
    const links=[];
    for(let i=0;i<position.count;i++)bind(i,uv.getX(i),1-uv.getY(i),links);
    pieces.push({mesh,position,base:position.array.slice(),links});
  }
  if(skirt)piece(skirt,(i,u,v,list)=>list.push(field.bind(i,u,v,1)));
  if(apron){
    const arc=(u,v)=>(u-.5)*lerp(1.89,1.32,v);
    const bib=add(12,19,(u,v)=>{
      const a=arc(u,v),w=v**.736;
      return [(.246+.39*w)*sin(a),1.5-1.026*v,(.218+.23*w)*cos(a),smoothstep(v,.03,.31)];
    },false);
    // Keep the apron riding the striped skirt but allow its free edge to lag.
    piece(apron,(i,u,v,list)=>list.push(field.bind(i,(1+arc(u,v)/(2*PI))%1,v*.925,.88),bib.bind(i,u,v,.12)));
  }
  // Motion of attachment points relative to the rig. Removing the root
  // transform avoids applying the viewer's rotation twice.
  const tracks=[],inverse=new Matrix4(),diff=new Vector3();
  function track(panel,name){
    const bone=(shirt??skirt??apron).skeleton?.bones.find(b=>b.name===name);
    if(bone)tracks.push({panel,bone,last:null,velocity:new Vector3()});
  }
  track(field,'Hips');
  const body=shirt?.userData.bodyCount;
  const lifts=[];
  for(const side of ['L','R']){
    const index=shirt?.morphTargetDictionary?.['Lift'+side];
    if(index===undefined)continue;
    const bone=shirt.skeleton.bones.find(b=>b.name==='UpperArm'+side);
    const elbow=shirt.skeleton.bones.find(b=>b.name==='Forearm'+side);
    if(bone&&elbow)lifts.push({index,bone,elbow});
  }
  const axis=new Vector3(),origin=new Vector3();
  let loose=false;
  if(body){
    const linen=add(24,30,(u,v)=>{
      const a=u*2*PI;
      return [(.22+.05*v)*sin(a),1.94-1.605*v,.195*cos(a),smoothstep(v,.09,.38)];
    });
    const {position,uv}=shirt.geometry.attributes;
    const perSleeve=(position.count-body)/2;
    const {sleeveRows:rows,sleeveColumns:cols}=shirt.userData;
    const sleeves=[-1,1].map((side,index)=>{
      // Older wardrobe caches have no panel coordinates.
      if(!rows||!cols)return add(10,14,(u,v)=>{
        const a=u*2*PI;
        return [side*(.18+.13*v+.105*sin(a)),1.87-.62*v,.11*cos(a),.55*sin(PI*v)**2];
      });
      // Sample every second weft and warp directly on the draped sleeve.
      // The head and gusset share the body seam. Keep their attachment and
      // the wrist fixed, leaving the pouch above the cuff free to lag.
      const lattice=new Map();
      for(let i=body+index*perSleeve;i<body+(index+1)*perSleeve;i++){
        const col=Math.round(uv.getX(i)*cols),row=Math.round((1-uv.getY(i))*rows);
        const key=row*(cols+1)+col;
        if(!lattice.has(key))lattice.set(key,i);
      }
      return add(cols/2,rows/2,(u,v)=>{
        const row=Math.max(1,Math.round(v*rows)),col=Math.round(u*cols);
        const i=lattice.get(row*(cols+1)+col);
        const mass=.72*smoothstep(v,.1,.55)*(1-smoothstep(v,.72,1));
        return [position.getX(i),position.getY(i),position.getZ(i),mass];
      });
    });
    track(sleeves[0],'HandL');
    track(sleeves[1],'HandR');
    track(linen,'Spine');
    piece(shirt,(i,u,v,list)=>{
      if(i>=body){
        list.push(sleeves[Math.floor((i-body)/perSleeve)].bind(i,u,v,1));
        return;
      }
      const lower=clamp((v*3-1)*.5,0,1);
      const t=v<1/3?v*.84:.28+lower*.72;
      const free=linen.bind(i,u,t,1);
      free.unbelted=true;
      list.push(free);
      const bound=lower>0?field.bind(i,u,lower,1):linen.bind(i,u,t,.35*smoothstep(1/3-v,0,.12));
      bound.unbelted=false;
      list.push(bound);
    });
  }
  const left=new Vector3(),right=new Vector3();
  // Sleeve ease acts around the centre of each weft, not the model origin.
  const centres=new Map(),axisByIndex=[];
  if(body){
    const {uv,position}=shirt.geometry.attributes;
    for(let i=body;i<position.count;i++){
      const side=Math.sign(position.getX(i)),row=Math.round(100*(1-uv.getY(i))),key=side*(1+row);
      if(!centres.has(key))centres.set(key,{x:0,z:0,count:0,weight:smoothstep(row,12,48)*(1-smoothstep(row,74,98))});
      const c=centres.get(key);
      c.x+=position.getX(i);c.z+=position.getZ(i);c.count++;axisByIndex.push(c);
    }
    for(const c of centres.values()){c.x/=c.count;c.z/=c.count}
  }
  let outerLength=0,lastEase=1;
  function draw(){
    for(const {mesh,position,base,links} of pieces){
      if(!mesh.visible)continue;
      const out=position.array;
      out.set(base);
      for(const {i,lt,rt,lb,rb,s,t,gain,unbelted} of links){
        if(unbelted!==undefined&&unbelted!==loose)continue;
        left.lerpVectors(lt,rt,s).lerp(right.lerpVectors(lb,rb,s),t).multiplyScalar(gain);
        out[3*i]+=left.x;out[3*i+1]+=left.y;out[3*i+2]+=left.z;
      }
      if(mesh===shirt&&lastEase!==1){
        for(let i=0;i<axisByIndex.length;i++){
          const c=axisByIndex[i],k=(i+body)*3,amount=(lastEase-1)*c.weight;
          out[k]+=(base[k]-c.x)*amount;
          out[k+2]+=(base[k+2]-c.z)*amount;
        }
      }
      if(outerLength&&mesh===shirt){
        // Gather the long shirt inside the overskirt, keeping the sleeve indices untouched.
        for(let i=0;i<body;i++){
          const j=3*i,t=clamp((1.52-out[j+1])/1.185,0,1);
          if(!t)continue;
          const limit=.214+.232*t+.052*(1-Math.exp(-6*t));
          const fit=Math.min(1,limit/(Math.hypot(out[j],out[j+2]/.82)||1));
          out[j]*=fit;out[j+2]*=fit;
          out[j+1]+=t*Math.max(0,1.185-outerLength+.056);
        }
      }
      position.needsUpdate=true;
    }
  }
  // Subtract the settled gravitational sag already present in the export.
  let acc=0,omega=0,angle=0,idle=0,ready=false;
  let remaining=80;
  function settle(count){
    for(const panel of systems){
      const saved=panel.inertia.clone();
      panel.inertia.set(0,0,0);
      for(let i=0;i<count;i++)panel.step(0,0);
      panel.inertia.copy(saved);
      if(count<remaining)continue;
      for(const p of panel.points){p.quiet=p.x.clone();p.prev.copy(p.x)}
    }
    remaining-=count;
    ready=!remaining;
  }
  function reset(resetRibbon=true){
    if(resetRibbon)ribbon?.reset();
    for(const t of tracks){
      t.last=null;t.velocity.set(0,0,0);t.panel.inertia.set(0,0,0);
    }
    if(!ready)remaining=80;
    for(const panel of systems)for(const p of panel.points){
      p.x.copy(p.quiet??p.rest);p.prev.copy(p.x);p.offset.set(0,0,0);
    }
    acc=omega=angle=idle=0;
    for(const {position,base} of pieces){position.array.set(base);position.needsUpdate=true}
  }
  function advance(dt,turn=0,restart=false,cover=0){
    const refit=outerLength!==cover;
    outerLength=cover;
    const released=!!body&&!skirt?.visible&&!outerLength;
    if(body)shirt.morphTargetInfluences[0]=released?1:0;
    if(body&&bow?.morphTargetDictionary?.Unbelted!==undefined)
      bow.morphTargetInfluences[bow.morphTargetDictionary.Unbelted]=released?1:0;
    if(restart||released!==loose||refit){loose=released;reset();draw()}
    if(!Number.isFinite(dt)||dt<=0||!pieces.some(p=>p.mesh.visible))return false;
    root.updateWorldMatrix(true,false);
    inverse.copy(root.matrixWorld).invert();
    let changed=ribbon?.advance(dt,restart)??false;
    const ease=shirt?.userData.linen?.sleeve??1;
    if(ease!==lastEase){lastEase=ease;draw();changed=true}
    for(const {index,bone,elbow} of lifts){
      bone.getWorldPosition(origin);
      elbow.getWorldPosition(axis).sub(origin).transformDirection(inverse);
      const weight=smoothstep(axis.y,-.79,-.06);
      if(Math.abs(shirt.morphTargetInfluences[index]-weight)>1e-5)changed=true;
      shirt.morphTargetInfluences[index]=weight;
    }
    for(const t of tracks){
      const current=t.bone.getWorldPosition(diff).applyMatrix4(inverse);
      if(!t.last){t.last=current.clone();continue}
      const span=Math.max(1/240,dt);
      current.sub(t.last);
      t.last.add(current);
      current.multiplyScalar(1/span);
      const force=t.panel.inertia;
      force.subVectors(current,t.velocity).multiplyScalar(1/span).clampLength(0,18);
      t.velocity.lerp(current,1-Math.exp(-35*span));
      if(force.lengthSq()>.08)idle=2.6;
    }
    if(Math.abs(turn)>1e-6)idle=2.6;
    if(!ready)settle(idle?remaining:Math.min(4,remaining));
    if(!idle)return changed;
    acc+=Math.min(dt,.08);angle+=turn;
    const speed=clamp(angle/acc,-6,6);
    while(acc+1e-10>=h){
      const prior=omega;
      omega=lerp(prior,speed,.19);
      for(const panel of systems)panel.step(omega,clamp((omega-prior)/h,-95,95),shirt?.userData.linen?.stiffness??.45);
      angle*=1-h/acc;acc-=h;idle-=h;
    }
    if(idle<=0){reset(false);draw()}
    else{
      const fade=smoothstep(idle,0,.6);
      for(const panel of systems)for(const p of panel.points)p.offset.subVectors(p.x,p.quiet).multiplyScalar(fade);
      draw();
    }
    return true;
  }
  return {advance,reset};
}
