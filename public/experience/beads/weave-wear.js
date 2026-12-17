import * as T from '../../vendor/three/build/three.module.js';
import {beadLayout} from './weave-layout.js';
import {accessoryMotion} from '../../library/accessory-motion.js';

// Local Y points up, Z towards the viewer. The scale changes the fabric
// dimensions while the attachment and minimum contact radius stay fixed.
export function wearable(d,{radius=.105,profile,ar=false}={}){
  const g=beadLayout(d,true),root=new T.Group(),ear=d.kind==='ear',band=d.kind==='band';
  const tight=d.kind==='choker',long=d.kind==='gerdan',size=(d.wearScale??100)/100;
  const width=g.dx*(d.cols-1),height=g.dy*(d.rows-1),turn=Math.PI*2;
  const span=band||tight?turn*d.cols/(d.cols+1):(d.arc??(d.grid==='lace'?226:278))*Math.PI/180;
  const fit=ear?1.45/Math.max(height,width,1):long?Math.min(5/width,7/height):span/width;
  const collar=d.kind==='collar';
  const unit=radius*fit*size*(collar?1.22:1);
  const items=g.beads.concat(g.insets);
  for(const link of g.links)if(link.tube){
    const {a,b}=link;
    link.via=[{x:(a.x+b.x)/2,y:(a.y+b.y)/2,scale:.52,slot:d.link,angle:0}];
    items.push(...link.via);
  }
  const top=items.reduce((best,p)=>!best||p.y<best.y||p.y===best.y&&Math.abs(p.x)<Math.abs(best.x)?p:best,null);
  const mesh=new T.InstancedMesh(d.form==='square'?new T.BoxGeometry(.89,.89,.89):new T.SphereGeometry(.5,12,9),
    new T.MeshStandardMaterial({roughness:d.finish==='glass'?.26:.52,metalness:d.finish==='metal'?.82:.09}),items.length);
  if(band&&!ar)root.position.set(-.007,-.008,.005);
  root.name='Woven-'+d.kind;mesh.frustumCulled=false;root.add(mesh);
  const palette=d.palette.map(c=>new T.Color(c)),tmp=new T.Object3D();
  const samples=items.map((p,i)=>{
    mesh.setColorAt(i,palette[p.slot]);
    const a=p.x/width*span,front=Math.max(0,Math.cos(a)),r=radius*(1+.12*Math.max(0,size-1));
    const diam=unit*(p.scale??1)*(d.grid==='lace'?1.45:1),depth=p.y*unit;
    let x,y,z,rotation=a;
    if(ear){
      x=(p.x-top.x)*unit;y=-(p.y-top.y)*unit-radius*.13;z=0;rotation=0;
    }else if(band){
      x=Math.sin(a)*r;y=(height*.5-p.y)*unit;z=Math.cos(a)*r*.94;
    }else{
      const lift=ar?0:.457;
      if(long){
        const taper=Math.max(0,1-depth/(radius*2.3));
        x=p.x*unit*(1-.24*taper);y=lift-depth-radius*.25;rotation=Math.atan2(x,r*2.5);
        const surface=profile?Math.max(profile(rotation,y),profile(0,y)):radius*(1+Math.min(1,depth/radius));
        z=Math.max(radius,surface*(1-.1*Math.abs(Math.sin(rotation))))+diam*.56;
      }else{
        const drop=tight?.08:1.25*size;
        y=lift-depth-radius*(drop*front**1.7+.08);
        const floor=profile?profile(a,y):r+(tight?0:front*(.42*r+depth*.36));
        const dist=(profile?floor:Math.max(r,floor))+diam*.57+(p.lift??0)*unit;
        x=Math.sin(a)*dist;z=Math.cos(a)*dist;
      }
    }
    const weight=ear?1:band?.05:tight?.035:long?Math.min(1,depth/(height*unit)):front*(.08+.92*p.y/Math.max(height,1));
    return {x,y,z,rotation,weight,diam,p};
  });
  const index=new Map(items.map((p,i)=>[p,i]));
  const positions=new T.BufferAttribute(new Float32Array(items.length*3),3);
  // Keep thread segments as constraints only. Include intermediate beads
  // when measuring local spacing after projecting the fabric onto the body.
  const edges=[],spacing=samples.map(()=>[]);
  for(const {a,b,via=[]} of g.links){
    let i=index.get(a);
    for(const next of [...via,b]){
      const j=index.get(next),u=samples[i],v=samples[j];
      const rest=Math.hypot(u.x-v.x,u.y-v.y,u.z-v.z);
      edges.push({i,j,rest});
      const ratio=2*rest/(u.diam+v.diam);
      spacing[i].push(ratio);spacing[j].push(ratio);
      i=j;
    }
  }
  if(collar)for(const [i,values] of spacing.entries()){
    if(!values.length)continue;
    values.sort((a,b)=>a-b);
    const middle=values[Math.floor(values.length/2)];
    const contact=d.form==='seed'?1.12:1.035;
    samples[i].diam*=Math.min(2.25,Math.max(.8,contact*middle));
  }
  function constrain(){
    const pos=positions.array;
    for(let pass=0;pass<3;pass++)for(const {i,j,rest} of edges){
      const a=3*i,b=3*j,x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
      const length=Math.hypot(x,y,z);
      if(length<1e-7||length<=rest*1.015)continue;
      const wa=samples[i].weight,wb=samples[j].weight;
      const k=(length-rest)/length/(wa+wb||1);
      pos[a]+=k*wa*x;pos[a+1]+=k*wa*y;pos[a+2]+=k*wa*z;
      pos[b]-=k*wb*x;pos[b+1]-=k*wb*y;pos[b+2]-=k*wb*z;
    }
  }
  const motion=accessoryMotion({length:ear?.14*size:.34*size,arm:ear?.22:.14,damping:ear?5:8,limit:ear?.58:.24});
  function arrange(angle,lift){
    samples.forEach(({x,y,z,weight},i)=>{
      const a=angle*weight;
      if(ear)tmp.position.set(x,y,z);
      else tmp.position.set(x+radius*a,y+radius*lift*weight*.28,z+radius*weight*(lift+.2*Math.abs(a)));
      positions.setXYZ(i,tmp.position.x,tmp.position.y,tmp.position.z);
    });
    if(!ear&&(angle||lift))constrain();
    samples.forEach(({rotation,diam,p},i)=>{
      tmp.position.fromBufferAttribute(positions,i);
      tmp.rotation.set(0,rotation,-p.angle,'YXZ');
      tmp.scale.set(d.form==='seed'?(d.aspect??78)/100:1,1,1).multiplyScalar(diam);
      tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;positions.needsUpdate=true;
  }
  arrange(0,0);
  const cord=new T.MeshBasicMaterial({color:d.metal});
  const tails=[];
  function thread(points){
    const curve=new T.CatmullRomCurve3(points);
    const strand=new T.Mesh(new T.TubeGeometry(curve,32,radius*.019,6),cord);
    root.add(strand);
    return strand;
  }
  if(ear&&top)thread([new T.Vector3(),new T.Vector3(0,-.06*radius,.035*radius),new T.Vector3(0,-.13*radius,0)]);
  if(!ear&&samples.length){
    const row=samples.filter(s=>s.p.row===top.row).sort((a,b)=>a.x-b.x);
    const ends=long?[-1,1].map(sign=>row.filter(s=>s.x*sign>0).sort((a,b)=>Math.abs(a.x-sign*10*g.dx*unit)-Math.abs(b.x-sign*10*g.dx*unit))[0]):[row[0],row.at(-1)];
    if(ends.every(Boolean)){
      const [a,b]=ends.map(p=>new T.Vector3(p.x,p.y,p.z));
      const y=a.y;
      if(collar&&d.closure==='cord'){
        const back=(phase,h)=>profile?profile(phase,h)+.004:radius*1.02;
        const knot=new T.Vector3(0,y,-back(Math.PI,y));
        for(const [side,start] of [[-1,a],[1,b]]){
          const phase=Math.atan2(start.x,start.z);
          const bridge=Array.from({length:17},(_,i)=>{
            const angle=T.MathUtils.lerp(phase,side*Math.PI,i/16);
            const r=back(angle,y);
            return new T.Vector3(Math.sin(angle)*r,y,Math.cos(angle)*r);
          });
          bridge[0]=start;bridge[16]=knot;
          const path=thread(bridge).geometry.parameters.path;
          if(ar)continue; // Free ends are occluded by the wearer's back.
          const free=Math.max(0,(d.cordLength??15)*radius*size/6-path.getLength());
          if(free<.002)continue;
          // Spend the remaining length down the back surface, including
          // the slope over the collar, rather than extending out into air.
          const points=[new T.Vector3()];
          let remaining=free;
          for(let i=1;i<=96;i++){
            const t=i/96,h=y-free*t,angle=Math.PI+side*(.12*Math.sin(5*t)+.24*t);
            const r=back(angle,h)+Math.min(.01,free*t*.3);
            const target=new T.Vector3(Math.sin(angle)*r,h,Math.cos(angle)*r).sub(knot);
            const prev=points.at(-1),segment=target.distanceTo(prev);
            if(segment>=remaining){
              points.push(prev.clone().lerp(target,remaining/segment));
              break;
            }
            points.push(target);remaining-=segment;
          }
          const tail=thread(points);
          tail.position.copy(knot);tails.push(tail);
        }
      }else thread(long?[a,new T.Vector3(-radius,y,radius),new T.Vector3(-radius,y,0),new T.Vector3(0,y,-radius),new T.Vector3(radius,y,0),new T.Vector3(radius,y,radius),b]:[a,new T.Vector3(0,y,-radius),b]);
    }
  }
  root.userData.advance=(dt,turnDelta,reset=false)=>{
    const state=motion(dt,turnDelta,reset);
    if(!state)return false;
    for(const tail of tails)tail.rotation.z=state.angle;
    if(ear)root.rotation.set(-state.lift,0,state.angle);
    else arrange(state.angle,state.lift);
    return true;
  };
  return root;
}
