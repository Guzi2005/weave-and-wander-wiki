import * as T from '../vendor/three/build/three.module.js';

const V=T.Vector3, tau=Math.PI*2, clamp=T.MathUtils.clamp;

// Sweep both plies about the same transported frame. A third, finer filament
// spirals round the outside on the bound sections. Reuse buffers while moving.
export function barkTwine(group,name,points,color,{radius=.004,wrap='',pitch=.025,fray=false}={}){
  const length=points.slice(1).reduce((s,p,i)=>s+p.distanceTo(points[i]),0);
  const count=Math.max(points.length-1,Math.ceil(length/pitch*9));
  const centers=Array.from({length:count+1},()=>new V());
  const axis=new V(),normal=new V(),binormal=new V(),v=new V();
  const layers=[];
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  function ply(label,tint,phase,offset,r,turns,steps,sides,loose=0){
    const geo=new T.BufferGeometry(),vertices=(steps+1)*sides;
    const pos=new T.BufferAttribute(new Float32Array(vertices*3),3);
    const colors=new T.BufferAttribute(new Float32Array(vertices*3),3);
    const index=[],base=new T.Color(tint),rings=[];
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      const wound=fray&&t>.82?.82+.014*(1-Math.exp(-70*(t-.82))):t;
      const winding=turns<0;
      const a=phase+tau*turns*wound+.22*Math.sin(31*t+phase)+(winding?.75*Math.sin(95*t):0);
      const strand=offset*(1+.09*Math.sin(2.3*i))+loose*Math.max(0,(t-.83)/.17)**1.3;
      const size=r*(1+.06*Math.sin(i*.93+phase)+.08*Math.cos(38*t))*(fray?1-.55*Math.max(0,(t-.8)/.2):1);
      const x=[],y=[];
      for(let k=0;k<sides;k++){
        const phi=tau*k/sides;
        x.push(strand*Math.cos(a)+size*Math.cos(phi));
        y.push(strand*Math.sin(a)+size*Math.sin(phi));
        const brightness=(winding?.88+.24*Math.cos(79*t):1)*(.74+.26*Math.cos(phi-a)+.15*Math.sin(a+phi)+.16*Math.sin(i*7+k*13))*(1+.17*Math.cos(15*t+phase)+.09*Math.sin(63*t));
        const b=i*sides+k,c=i*sides+(k+1)%sides;
        colors.setXYZ(b,base.r*brightness,base.g*brightness,base.b*brightness);
        if(i)index.push(b-sides,c-sides,b,b,c-sides,c);
      }
      const j=Math.min(count-1,Math.floor(t*count));
      rings.push({j,mix:t*count-j,x,y});
    }
    geo.setAttribute('position',pos);geo.setAttribute('color',colors);geo.setIndex(index);
    const mesh=new T.Mesh(geo,material);mesh.name=label;mesh.frustumCulled=false;group.add(mesh);
    layers.push({pos,rings,sides});
  }
  for(let k=0;k<2;k++){
    const phase=k*Math.PI;
    ply(name+(k?'Ply2':''),color,phase,.46*radius,.56*radius,length/pitch,count,7,fray?.007:0);
    ply(name+'Fibre'+k,new T.Color(color).lerp(new T.Color('#ddb078'),.3),phase+.26,.96*radius,.105*radius,length/pitch,count,4,fray?.012:0);
  }
  if(wrap){
    const turns=length/(radius*.95);
    ply(name+'Binding',wrap,0,1.03*radius,.45*radius,-turns,Math.ceil(turns*11),6);
  }
  const normals=centers.map(()=>new V()),bins=centers.map(()=>new V());
  const x=new V(),y=new V();
  function update(){
    for(let i=0;i<=count;i++){
      const u=i/count*(points.length-1),j=Math.min(points.length-2,Math.floor(u));
      centers[i].lerpVectors(points[j],points[j+1],u-j);
    }
    for(let i=0;i<=count;i++){
      axis.subVectors(centers[Math.min(i+1,count)],centers[Math.max(0,i-1)]).normalize();
      if(!i)normal.set(0,Math.abs(axis.y)>.85?0:1,Math.abs(axis.y)>.85?1:0);
      binormal.crossVectors(axis,normal).normalize();normal.crossVectors(binormal,axis);
      normals[i].copy(normal);bins[i].copy(binormal);
    }
    for(const layer of layers){
      let idx=0;
      for(const ring of layer.rings){
        const {j,mix}=ring;
        v.lerpVectors(centers[j],centers[j+1],mix);
        x.lerpVectors(normals[j],normals[j+1],mix);y.lerpVectors(bins[j],bins[j+1],mix);
        for(let k=0;k<layer.sides;k++){
          const u=ring.x[k],w=ring.y[k];
          layer.pos.setXYZ(idx++,v.x+u*x.x+w*y.x,v.y+u*x.y+w*y.y,v.z+u*x.z+w*y.z);
        }
      }
      layer.pos.needsUpdate=true;
    }
  }
  update();
  return update;
}

// Inextensible tails, fixed at the knot. Inertia is applied in the local
// rotating frame, with gravity transformed back from world space.
export function hangingCord(group,root,sign,parameters,profile){
  const neck=parameters.wear==='necklace',n=16;
  const length=(sign===1?.325:.26)*(neck?.79:1),ds=length/n;
  const nodes=Array.from({length:n+1},(_,i)=>root.clone().add(new V(sign*.016*i/n,-ds*i,-.012*i/n)));
  const last=nodes.map(p=>p.clone()),gravity=new V(0,-1,0),velocity=new V(),q=new T.Quaternion();
  const draw=barkTwine(group,'Tail'+sign,nodes,parameters.cordColor,{radius:.0038,fray:true});
  function contact(p,i){
    const t=i/n;
    const r=neck?profile(Math.PI,p.y)+.018:.334*Math.sqrt(Math.max(0,1-((p.y-.28)/.37)**2))+.018;
    p.z=Math.min(p.z,-Math.sqrt(Math.max(0,r*r-p.x*p.x))-.003);
    // Separate the two exits, leaving both free ends able to cross the midline.
    if(i<=2)p.x=sign*Math.max(sign*p.x,.007*Math.min(1,t*8));
  }
  function step(dt,omega){
    for(let i=1;i<=n;i++){
      const p=nodes[i],prior=last[i];
      velocity.subVectors(p,prior).multiplyScalar(Math.exp(-5*dt));
      prior.copy(p);
      p.add(velocity).addScaledVector(gravity,12*dt*dt);
      p.x+=(-omega*root.z*4+sign*.43)*dt*dt;
      p.z-=(omega*omega*.11+(neck?-.55:.28))*dt*dt;
    }
    for(let k=0;k<10;k++){
      for(let i=1;i<=n;i++){
        const p=nodes[i],parent=nodes[i-1];
        velocity.subVectors(p,parent);
        const correction=(1-ds/Math.max(1e-8,velocity.length()))*(i===1?1:.5);
        p.addScaledVector(velocity,-correction);
        if(i>1)parent.addScaledVector(velocity,correction);
        contact(p,i);
      }
    }
  }
  let remaining=0,awake=0,impulse=0;
  function advance(delta,turn,reset){
    group.getWorldQuaternion(q);
    velocity.set(0,-1,0).applyQuaternion(q.invert());
    if(velocity.distanceToSquared(gravity)>1e-7||Math.abs(turn)>1e-5)awake=2.2;
    gravity.copy(velocity);
    if(reset){
      nodes.forEach((p,i)=>{p.copy(root).addScaledVector(gravity,ds*i);last[i].copy(p)});
      for(let j=0;j<288;j++)step(1/120,0);
      remaining=awake=impulse=0;draw();return true;
    }
    if(awake<=0)return false;
    impulse+=turn;
    remaining+=Math.min(.08,delta);awake-=delta;
    if(remaining<1/120)return false;
    const omega=clamp(impulse/remaining,-7,7);
    while(remaining>=1/120){step(1/120,omega);remaining-=1/120}
    impulse=omega*remaining;
    draw();return true;
  }
  advance(0,0,true);
  return advance;
}
