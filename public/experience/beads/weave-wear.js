import {collarLoop} from './weave-loop.js';
import {tubeSpan,tubeRatio} from './weave-tube.js';
import {backTie,drape,grainGeometry,tieKnot} from './weave-drape.js';
import * as T from '../../vendor/three/build/three.module.js';
import {beadLayout} from './weave-layout.js';
import {accessoryMotion} from '../../library/accessory-motion.js';
import {isRocaille,rocailleMesh} from './rocailles.js';

// Closed lathed sleeve, open bore, local X follows the thread.
function tubeGeometry(){
  const profile=[[.5,-.49],[.5,.49],[.49,.5],[.21,.5],[.2,.49],[.2,-.49],[.21,-.5],[.49,-.5],[.5,-.49]];
  return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20).rotateZ(-Math.PI/2);
}

function wovenGrain(shape){
  const {vertices,faces}=rocailleMesh(shape,16);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices.flat().map(v=>v/18),3));
  geometry.setIndex(faces.flatMap(([a,b,c,d])=>[a,b,c,a,c,d]));
  geometry.computeVertexNormals();
  return geometry;
}

// Local Y points up, Z towards the viewer. The scale changes the fabric
// dimensions while the attachment and minimum contact radius stay fixed.
export function wearable(d,{radius=.105,profile,ar=false}={}){
  const g=beadLayout(d,true),root=new T.Group(),ear=d.kind==='ear',band=d.kind==='band';
  const tight=d.kind==='choker',long=d.kind==='gerdan',size=(d.wearScale??100)/100;
  const width=g.dx*(d.cols-1),height=g.dy*(d.rows-1),turn=Math.PI*2;
  const span=band||tight?turn*d.cols/(d.cols+1):(d.arc??(d.grid==='lace'?226:278))*Math.PI/180;
  const fit=ear?1.45/Math.max(height,width,1):long?Math.min(5/width,7/height):span/width;
  const collar=d.kind==='collar';
  const loop=collar&&!ar&&d.closure==='cord'?collarLoop(d,g,profile,radius,size):null;
  const unit=loop?.unit??radius*fit*size*(collar?1.22:1);
  const items=g.beads.concat(g.insets);
  const top=items.reduce((best,p)=>!best||p.y<best.y||p.y===best.y&&Math.abs(p.x)<Math.abs(best.x)?p:best,null);
  const mesh=new T.InstancedMesh(d.form==='tube'?tubeGeometry():isRocaille(d.form)?wovenGrain(d.form):
    d.form==='square'?new T.BoxGeometry(.89,.89,.89):collar?grainGeometry(d.form==='seed'):new T.SphereGeometry(.5,12,9),
    new T.MeshPhysicalMaterial({clearcoat:d.finish==='glass'?.48:0,roughness:d.finish==='glass'?.26:.52,metalness:d.finish==='metal'?.82:.09}),items.length);
  if(d.form==='cornelian'){
    mesh.material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
        '#include <color_vertex>\nvColor.rgb=mix(vec3(.96),vColor.rgb,smoothstep(.29,.34,length(position.yz)));');
    };
  }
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
    }else if(loop){
      const anchor=loop.anchor(p.x);
      rotation=Math.atan2(anchor.x,anchor.z);
      y=anchor.y-(p.y-top.y)*unit;
      const dist=Math.max((profile?.(rotation,y)??radius)+diam*.6+.004,
        Math.hypot(anchor.x,anchor.z)+(p.lift??0)*unit);
      x=Math.sin(rotation)*dist;z=Math.cos(rotation)*dist;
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
    const loose=p.loop!=null||p.row>=d.fringe;
    return {x,y,z,rotation,diam,p,spring:loose?60:280,
      weight:collar?(p.row===top.row?0:loose?1:.12+.48*weight):weight};
  });
  const index=new Map(items.map((p,i)=>[p,i]));
  const links=g.links.filter(l=>l.tube).map(({a,b})=>[index.get(a),index.get(b)]);
  const tubes=links.length?new T.InstancedMesh(tubeGeometry(),new T.MeshPhysicalMaterial({
    color:d.palette[d.link],roughness:mesh.material.roughness,metalness:d.metallic?.includes(d.link) ? .82 : mesh.material.metalness,
    clearcoat:mesh.material.clearcoat}),links.length):null;
  if(tubes){tubes.name='BugleLinks';tubes.frustumCulled=false;root.add(tubes)}
  const axis=new T.Vector3(1,0,0),delta=new T.Vector3();
  const positions=new T.BufferAttribute(new Float32Array(items.length*3),3);
  // Keep thread segments as constraints only. Include intermediate beads
  // when measuring local spacing after projecting the fabric onto the body.
  const edges=[],spacing=samples.map(()=>[]);
  for(const {a,b,via=[],tube} of g.links){
    let i=index.get(a);
    for(const next of [...via,b]){
      const j=index.get(next),u=samples[i],v=samples[j];
      const rest=Math.hypot(u.x-v.x,u.y-v.y,u.z-v.z);
      edges.push({i,j,rest});
      if(tube){i=j;continue}
      const ratio=2*rest/(u.diam+v.diam);
      spacing[i].push(ratio);spacing[j].push(ratio);
      i=j;
    }
  }
  if(collar)for(const [i,values] of spacing.entries()){
    if(!values.length)continue;
    values.sort((a,b)=>a-b);
    const middle=values[Math.floor(values.length/2)];
    const contact=d.form==='seed'||isRocaille(d.form)?1.12:1.035;
    samples[i].diam*=Math.min(2.25,Math.max(.8,contact*middle));
  }
  for(const n of samples){
    n.clearance=n.diam*.56+.003;
    if(collar&&profile){
      const r=Math.hypot(n.x,n.z),min=profile(n.rotation,n.y)+n.clearance;
      if(r<min){n.x*=min/r;n.z*=min/r}
    }
  }
  const net=collar?drape(samples,edges,profile,radius):null;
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
      if(net)tmp.position.copy(net.pts[i]);
      else if(ear)tmp.position.set(x,y,z);
      else tmp.position.set(x+radius*a,y+radius*lift*weight*.28,z+radius*weight*(lift+.2*Math.abs(a)));
      positions.setXYZ(i,tmp.position.x,tmp.position.y,tmp.position.z);
    });
    if(!net&&!ear&&(angle||lift))constrain();
    samples.forEach(({rotation,diam,p},i)=>{
      tmp.position.fromBufferAttribute(positions,i);
      tmp.rotation.set(0,net?Math.atan2(tmp.position.x,tmp.position.z):rotation,-p.angle,'YXZ');
      tmp.scale.set(d.form==='seed'?(d.aspect??78)/100:1,1,1).multiplyScalar(diam);
      if(d.form==='tube')tmp.scale.set(diam,diam*tubeRatio,diam*tubeRatio);
      tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);
    });
    if(tubes){
      links.forEach(([i,j],k)=>{
        tmp.position.fromBufferAttribute(positions,i);
        delta.fromBufferAttribute(positions,j).sub(tmp.position);
        const dist=delta.length();
        const {length,diameter,offset}=tubeSpan(dist,unit,samples[i].diam,samples[j].diam);
        delta.normalize();
        tmp.position.addScaledVector(delta,dist/2+offset);
        tmp.quaternion.setFromUnitVectors(axis,delta);
        tmp.scale.set(length,diameter,diameter);
        tmp.updateMatrix();tubes.setMatrixAt(k,tmp.matrix);
      });
      tubes.instanceMatrix.needsUpdate=true;
    }
    mesh.instanceMatrix.needsUpdate=true;positions.needsUpdate=true;
  }
  arrange(0,0);
  const cord=new T.MeshBasicMaterial({color:d.metal});
  let tie,knot;
  const ropes=[];
  // Transport each cross section with the cord so it stays round when
  // the free end swings. Both runs share the same moving knot particle.
  const tangent=new T.Vector3(),normal=new T.Vector3(),side=new T.Vector3();
  const ring=Array.from({length:7},(_,i)=>[-Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)]);
  // Even if both centreline samples clear the cloth, a ring can straddle
  // a steep fold or waistband. Keep the actual skin of the tube outside it.
  function guardSurface(position){
    if(!profile||!loop)return;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const r=Math.hypot(x,z),min=profile(Math.atan2(x,z),y)+.0008;
      if(r>0&&r<min)position.setXYZ(i,x*min/r,y,z*min/r);
    }
  }
  function updateTie(){
    knot?.position.copy(tie.pts[tie.knot]);
    for(const {geometry,run} of ropes){
      const {position}=geometry.attributes;
      normal.set(0,0,1);
      for(let j=0;j<run.length;j++){
        const p=run[j];
        tangent.subVectors(run[j+1]??p,run[j-1]??p).normalize();
        if(Math.abs(normal.dot(tangent))>.99)normal.set(1,0,0);
        side.crossVectors(tangent,normal).normalize();
        normal.crossVectors(side,tangent);
        for(let k=0;k<ring.length;k++){
          const [c,s]=ring[k],r=geometry.parameters.radius;
          position.setXYZ(j*ring.length+k,p.x+r*(normal.x*c+side.x*s),
            p.y+r*(normal.y*c+side.y*s),p.z+r*(normal.z*c+side.z*s));
        }
      }
      guardSurface(position);
      position.needsUpdate=true;
    }
  }
  function thread(points){
    const curve=new T.CatmullRomCurve3(points);
    const strand=new T.Mesh(new T.TubeGeometry(curve,32,radius*.019,6),cord);
    root.add(strand);
    return strand;
  }
  if(ear&&top)thread([new T.Vector3(),new T.Vector3(0,-.06*radius,.035*radius),new T.Vector3(0,-.13*radius,0)]);
  if(!ear&&samples.length){
    const row=samples.filter(s=>s.p.row===top.row).sort((a,b)=>a.p.x-b.p.x);
    const ends=long?[-1,1].map(sign=>row.filter(s=>s.x*sign>0).sort((a,b)=>Math.abs(a.x-sign*10*g.dx*unit)-Math.abs(b.x-sign*10*g.dx*unit))[0]):[row[0],row.at(-1)];
    if(ends.every(Boolean)){
      const [a,b]=ends.map(p=>new T.Vector3(p.x,p.y,p.z));
      const y=a.y;
      if(collar&&d.closure==='cord'){
        if(loop){
          // Thread the entire first occupied row, including any gaps in the beadwork.
          const points=[];
          for(let i=0;i<row.length;i++){
            const point=row[i],prev=row[i-1];
            if(prev){
              const count=Math.ceil((point.p.x-prev.p.x)*loop.unit/.005);
              for(let j=1;j<count;j++)points.push(loop.anchor(T.MathUtils.lerp(prev.p.x,point.p.x,j/count)));
            }
            points.push(new T.Vector3(point.x,point.y,point.z));
          }
          const curve=new T.CatmullRomCurve3(points);
          const line=new T.Mesh(new T.TubeGeometry(curve,points.length*2,Math.min(radius*.009,unit*.21),6),cord);
          guardSurface(line.geometry.attributes.position);
          line.name='SyliankaFirstRow';
          root.add(line);
        }
        tie=backTie([a,b],loop?.cordLength??(ar?0:(d.cordLength??15)*radius*size/6),profile,radius,loop);
        if(!ar){knot=tieKnot(tie,radius,cord);root.add(knot)}
        for(const run of tie.runs){
          const curve=new T.CatmullRomCurve3(run);
          const geometry=new T.TubeGeometry(curve,run.length-1,radius*.019,6);
          const rope=new T.Mesh(geometry,cord);
          rope.frustumCulled=false;
          root.add(rope);ropes.push({geometry,run});
        }
        updateTie();
      }else thread(long?[a,new T.Vector3(-radius,y,radius),new T.Vector3(-radius,y,0),new T.Vector3(0,y,-radius),new T.Vector3(radius,y,0),new T.Vector3(radius,y,radius),b]:[a,new T.Vector3(0,y,-radius),b]);
    }
  }
  root.userData.advance=(dt,turnDelta,reset=false)=>{
    if(net){
      const moved=net.advance(dt,turnDelta,reset);
      const tied=tie?.advance(dt,turnDelta,reset);
      if(tied)updateTie();
      if(moved)arrange(0,0);
      return moved||!!tied;
    }
    const state=motion(dt,turnDelta,reset);
    if(!state)return false;
    if(ear)root.rotation.set(-state.lift,0,state.angle);
    else arrange(state.angle,state.lift);
    return true;
  };
  return root;
}
