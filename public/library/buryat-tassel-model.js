import {winterBrim} from './buryat-fur.js';
import * as T from '../vendor/three/build/three.module.js';
import {createHatTasselPhysics} from './hat-tassel-physics.js';

const tau=Math.PI*2;
const oval=1.075;
const rings=160;
const sides=5;
export const winterHat={color:'#154775',trim:'#f8fafb',cord:'#941621',metal:'#b58955',cordLength:1.48,density:1.12};
export const defaultHat={
  color:'#224572',trim:'#392c2a',cord:'#d42625',metal:'#dfb360',
  height:1,width:1,brim:1,furTurn:1,earCut:'arc',earOffset:0,earDepth:1,cordLength:1,density:1,stiffness:1
};

function dimensions(p){
  const white=p.style==='white',down=p.flaps==='down';
  // Round the junction of the cone and the lowered cloth with a matching
  // tangent on both sides. Use the same profile for tassel contact.
  function rise(y){
    const h=y-.485;
    if(!down||h>=.068)return Math.max(0,h);
    return Math.max(0,h+.068)**2/.272;
  }
  const shift=y=>white?-.116*Math.min(1,rise(y)/(peak-.485)):0;
  const radius=.324*T.MathUtils.clamp(p.width,.96,1.22);
  const peak=.445+.427*T.MathUtils.clamp(p.height,.85,1.45);
  const brim=T.MathUtils.clamp(p.brim,.65,1.4);
  function crown(y){
    const t=T.MathUtils.clamp(1-rise(y)/(peak-.485),0,1);
    return radius*t;
  }
  // Photo 19: the brow narrows at the temple, then the fur flares behind
  // the ear. Measure both sides from the front meridian of the same cap.
  const shaped=p.earCut==='lobe';
  const earCenter=1.99+T.MathUtils.degToRad(T.MathUtils.clamp(Number(p.earOffset)||0,-18,18));
  const earDepth=T.MathUtils.clamp(Number(p.earDepth)||1,.5,1.4);
  function lobe(cosine){
    if(!shaped)return 0;
    const delta=Math.acos(T.MathUtils.clamp(cosine,-1,1))-earCenter;
    const distance=Math.abs(delta)/(delta<0?.875:1.42);
    return 1-T.MathUtils.smoothstep(distance,.12,1);
  }
  function bottom(cosine){
    if(down)return .462;
    if(shaped){
      const y=.399-brim*(.094*(1-cosine)+.165*earDepth*lobe(cosine));
      return y>.104?y:.054+.05*Math.exp((y-.104)/.05);
    }
    if(white)return .402-brim*(.117*(1-cosine)+.082*(1-cosine*cosine));
    return .389-brim*(.092*(1-cosine)+.138*Math.exp(-((cosine+.10)**2)/.095));
  }
  function lip(cosine){
    if(shaped)return .45+.079*cosine-.041*(1-cosine*cosine)+.100*lobe(cosine);
    return white?.455+.077*cosine:.44+brim*(.058*cosine+.022*Math.cos(4*Math.acos(T.MathUtils.clamp(cosine,-1,1))));
  }
  const turn=T.MathUtils.clamp(Number.isFinite(+p.furTurn)?+p.furTurn:1,0,2);
  return {radius,peak,brim,crown,bottom,lip,shift,turn,lobe,earDepth,earCenter};
}

function shell(rows,point,shift=()=>0){
  const position=[],tint=[],index=[];
  for(let row=0;row<=rows;row++){
    for(let j=0;j<rings;j++){
      const a=tau*j/rings;
      const [radius,y,shade]=point(a,row/rows);
      position.push(radius*Math.sin(a),y,radius*Math.cos(a)*oval+shift(y));
      tint.push(shade,shade,shade);
      if(row){
        const base=(row-1)*rings;
        const i=base+j,k=base+(j+1)%rings;
        index.push(i,k,i+rings,k,k+rings,i+rings);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function hatBody(group,p,d){
  function insert(name,geometry,color,metalness=0){
    const material=new T.MeshStandardMaterial({
      color,vertexColors:!!geometry.attributes.color,side:T.DoubleSide,
      metalness,roughness:metalness?.32:.91
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    group.add(mesh);
    return mesh;
  }
  const white=p.style==='white';
  insert('BuryatCrown',shell(64,(a,t)=>{
    const y=T.MathUtils.lerp(d.bottom(Math.cos(a))+.015,d.peak,t);
    return [d.crown(y),y,1];
  },d.shift),p.color);
  if(white||p.flaps==='down'){
    winterBrim(insert,shell,p,d);
    if(white)return;
  }else{
    // The folded fur has a rounded cross-section and a separate inner return.
    insert('BuryatEarAndNapeFur',shell(30,(a,t)=>{
      const c=Math.cos(a),lower=d.bottom(c),upper=d.lip(c);
      const u=t*tau;
      const y=T.MathUtils.lerp(lower,upper,.5-.5*Math.cos(u));
      const grain=Math.sin(63*a+.85*Math.sin(15*u))+Math.cos(29*a+26*u);
      const inner=Math.max(0,-Math.sin(u));
      const r=d.radius+.011+(.023+.009*(d.turn-1))*Math.sin(u)+.002*grain-inner*(d.radius-d.crown(y));
      return [r,y,.85+.10*grain+.12*Math.sin(u)];
    }),p.trim);
  }
  if(p.flaps!=='down'){
    const border=[];
    for(let j=0;j<rings;j++){
      const a=tau*j/rings;
      border.push(new T.Vector3((d.radius+.011)*Math.sin(a),d.lip(Math.cos(a)),(d.radius+.011)*Math.cos(a)*oval));
    }
    insert('BuryatBrimCord',new T.TubeGeometry(new T.CatmullRomCurve3(border,true),rings,.004,6,true),p.metal,.28);
  }
  for(const [name,y,r,h,color,metal] of [
    ['BuryatTasselBinding',-.002,.039,.024,p.cord,0],
    ['BuryatFinialBase',.016,.032,.014,p.metal,.65],
    ['BuryatFinial',.043,.024,.024,p.cord,.22]
  ]){
    const mesh=insert(name,new T.SphereGeometry(1,32,16),color,metal);
    mesh.position.y=d.peak+y;
    mesh.scale.set(r,h,r);
  }
}

// Cache the actual fur, turned edges and ear panels in elliptical sections.
// A cord sliding down from the apex must stay outside every lip it has passed.
// The running envelope also bridges narrow gaps between individual curls.
function tasselCollider(group,d){
  const sectors=64,step=.008,rows=Math.ceil(d.peak/step)+1;
  const envelope=new Float32Array(rows*sectors);
  const sector=(x,z)=>(Math.atan2(x,z)/tau+.5)*sectors;
  for(const mesh of group.children){
    if(!/Fur|Fleece|BrimCord|EarFlap/.test(mesh.name))continue;
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=(p.getZ(i)-d.shift(y))/oval;
      const r=Math.sqrt(x*x+z*z);
      const band=Math.max(0,Math.min(rows-1,Math.floor((d.peak-y)/step)-1));
      const bin=Math.round(sector(x,z));
      for(let k=-2;k<=2;k++){
        const index=band*sectors+((bin+k+sectors)%sectors);
        envelope[index]=Math.max(envelope[index],r);
      }
    }
  }
  for(let row=0;row<rows;row++){
    const r=d.crown(d.peak-row*step);
    for(let j=0;j<sectors;j++){
      const i=row*sectors+j;
      envelope[i]=Math.max(r,envelope[i],row?envelope[i-sectors]:0);
    }
  }
  // Approach a projecting brim on a slope, so the strands can slide over
  // the roll rather than hit a vertical step and stretch in one frame.
  for(let i=(rows-1)*sectors-1;i>=0;i--){
    envelope[i]=Math.max(envelope[i],envelope[i+sectors]-step*2.7);
  }
  function sample(x,y,z){
    const layer=T.MathUtils.clamp((d.peak-y)/step,0,rows-1);
    const row=Math.min(rows-2,Math.floor(layer)),angle=sector(x,z);
    const bin=Math.floor(angle),k=row*sectors+bin%sectors,l=row*sectors+(bin+1)%sectors;
    const a=T.MathUtils.lerp(envelope[k],envelope[l],angle-bin);
    const b=T.MathUtils.lerp(envelope[k+sectors],envelope[l+sectors],angle-bin);
    slope=(b-a)/step;
    return T.MathUtils.lerp(a,b,layer-row);
  }
  const projected=new T.Vector3();
  let slope=0;
  function project(point,radius,radialOnly=false){
    const {x,y}=point,cz=d.shift(y),z=(point.z-cz)/oval;
    const r=Math.sqrt(x*x+z*z);
    // The cone joins the upright side at y=.485. A chord between two
    // clear samples can still cut that corner, especially at full length.
    const corner=.020*(1-T.MathUtils.smoothstep(Math.abs(y-.485),.012,.050));
    const delta=sample(x,y,z)+radius+corner-r;
    if(delta<=0||y>d.peak+.012)return point;
    const dy=radialOnly?0:delta*slope/(1+slope*slope);
    const push=delta-slope*dy;
    const scale=r<1e-7?1:1+push/r;
    return projected.set(r<1e-7?push:x*scale,y+dy,d.shift(y+dy)+z*scale*oval);
  }
  return project;
}

// A single indexed draw contains independent locks. The stiffness sets how
// far the binding constrains their roots; all remaining points are free.
function installSilk(group,p,d){
  const count=Math.round(84*T.MathUtils.clamp(p.density,.35,2));
  const segments=Math.max(13,Math.ceil(p.cordLength*11));
  const filaments=3;
  const stride=(segments+1)*sides;
  const geometry=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(count*filaments*stride*3),3).setUsage(T.DynamicDrawUsage);
  const normals=new T.BufferAttribute(new Float32Array(count*filaments*stride*3),3).setUsage(T.DynamicDrawUsage);
  const colors=[],indices=[];
  geometry.setAttribute('position',position);
  geometry.setAttribute('normal',normals);
  const silk=new T.Mesh(geometry,new T.MeshStandardMaterial({
    color:p.cord,vertexColors:true,roughness:.48,side:T.DoubleSide
  }));
  silk.name='BuryatRedSilk';
  silk.frustumCulled=false;
  group.add(silk);

  const frame=new T.Object3D();
  frame.matrixAutoUpdate=false;
  const solvers=[];
  const contact=tasselCollider(group,d);
  const tip=new T.Vector3();
  const previous=Array.from({length:filaments},()=>new T.Vector3());
  const middle=new T.Vector3(),correction=new T.Vector3();
  // A lock can clear a projecting curl at both ends but clip it halfway
  // across. Correct adjacent cross-sections together, before rasterization.
  function clearSpan(prev,index,margin){
    middle.lerpVectors(prev,tip,.5);
    const outside=contact(middle,margin,true);
    if(outside===middle)return;
    correction.subVectors(outside,middle);
    tip.add(correction);
    prev.add(correction);
    for(let k=index;k<index+sides;k++){
      position.setXYZ(k,position.getX(k)+correction.x,position.getY(k),position.getZ(k)+correction.z);
    }
  }
  const tangent=new T.Vector3(),across=new T.Vector3(),normal=new T.Vector3();
  const axis=new T.Vector3(0,1,0);
  const white=p.style==='white',lockRadius=white?.00305:.0044;
  const stiffness=T.MathUtils.clamp(p.stiffness,.3,2);
  let maxStep=0;
  for(let j=0;j<count;j++){
    const start=tau*(j+.18*Math.sin(j*23))/count;
    const a=white?start+.32*Math.sin(start)+.087*Math.sin(31*j):start;
    const shade=.71+.29*Math.cos(j*13.34)**2;
    const length=.366*T.MathUtils.clamp(p.cordLength,.45,2.4)*(1+.053*Math.cos(17*j))*(white?.97+.112*Math.sin(j*4)-.37*Math.max(0,Math.cos(a))**4:1);
    const points=[new T.Vector3(.021*Math.sin(a),d.peak+.006,.021*Math.cos(a)*oval+d.shift(d.peak))];
    const direction=new T.Vector3();
    for(let i=1;i<=segments;i++){
      const prev=points[i-1];
      const angle=a+(white?.17:.041)*Math.sin(i*.45+j);
      const slope=(d.crown(prev.y-.001)-d.crown(prev.y))/.001;
      direction.set(slope*Math.sin(angle),-1,slope*Math.cos(angle)*oval+(d.shift(prev.y-.001)-d.shift(prev.y))/.001).normalize();
      const next=prev.clone().addScaledVector(direction,length/segments);
      next.copy(contact(next,lockRadius+.003,true));
      points.push(next);
    }
    for(let k=0;k<filaments;k++)for(let i=0;i<=segments;i++)for(let side=0;side<sides;side++){
      const start=(j*filaments+k)*stride+i*sides;
      const id=start+side,other=start+(side+1)%sides;
      colors.push(shade,shade,shade);
      if(i)indices.push(id-sides,other-sides,id,other-sides,other,id);
    }
    const previousTip=points.at(-1).clone();
    function draw(path){
      maxStep=Math.max(maxStep,previousTip.distanceToSquared(path.at(-1)));
      previousTip.copy(path.at(-1));
      for(let i=0;i<=segments;i++){
        const center=path[i];
        tangent.subVectors(path[Math.min(i+1,segments)],path[Math.max(0,i-1)]).normalize();
        across.set(Math.cos(a),0,-Math.sin(a));
        across.addScaledVector(tangent,-across.dot(tangent)).normalize();
        normal.crossVectors(tangent,across);
        const fraction=i/segments;
        const radius=lockRadius*.62*(1-.45*fraction**5);
        for(let k=0;k<filaments;k++){
          const drift=white?.028*fraction*Math.sin(fraction*5.1+j*7):0;
          const spread=(k-1)*(.002+.0045*fraction)+drift;
          const offset=.007*Math.cos(j+2*k)*fraction;
          tip.copy(center).addScaledVector(across,spread).addScaledVector(tangent,offset);
          // Each yarn has its own spread and drift. Project the final tube
          // as well as the physics spine, allowing for its full cross section.
          const margin=radius*1.7+.004;
          tip.copy(contact(tip,margin,true));
          if(i>1)clearSpan(previous[k],(j*filaments+k)*stride+(i-1)*sides,margin);
          previous[k].copy(tip);
          for(let side=0;side<sides;side++){
            const id=(j*filaments+k)*stride+i*sides+side;
            const c=Math.cos(tau*side/sides),s=Math.sin(tau*side/sides);
            const x=c*across.x+s*normal.x,y=c*across.y+s*normal.y,z=c*across.z+s*normal.z;
            position.setXYZ(id,tip.x+x*radius,tip.y+y*radius,tip.z+z*radius);
            normals.setXYZ(id,x,y,z);
          }
        }
      }
    }
    const sideX=Math.cos(a),sideZ=-Math.sin(a)/oval;
    const force=new T.Vector3();
    function bend(point,rest,t){
      const shift=(rest.x-point.x)*sideX+(rest.z-point.z)*sideZ;
      const hold=1-T.MathUtils.smoothstep(t*length,.36,.66);
      const f=hold*shift*stiffness*46;
      return force.set(f*sideX,0,f*sideZ);
    }
    draw(points);
    solvers.push(createHatTasselPhysics(frame,{
      points,pinnedCount:1+Math.round((white?3.8:2)*stiffness),radius:lockRadius+.003,gravity:9.81,damping:(white?5:3)+stiffness,
      bend:white?bend:null,collision:contact,onUpdate:draw
    }));
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const last=new T.Matrix4();
  let ready=false,quiet=0,angle=0;
  group.userData.ownsClothMotion=true;
  group.userData.advance=(dt,yaw,turn=0,motion={})=>{
    if(motion.paused&&!motion.reset)return false;
    if(group.parent){
      group.updateWorldMatrix(true,false);
      frame.matrix.copy(group.matrixWorld);
    }else{
      angle=Number.isFinite(yaw)?yaw:angle+turn;
      frame.matrix.makeRotationAxis(axis,angle);
    }
    frame.matrixWorldNeedsUpdate=true;
    const moved=!last.equals(frame.matrix);
    if(!moved&&quiet>.25&&!motion.reset)return false;
    last.copy(frame.matrix);
    maxStep=0;
    for(const solver of solvers)solver.update(dt,{reset:!ready||motion.reset});
    ready=true;
    quiet=moved||maxStep>1e-9?0:quiet+Math.min(dt,.08);
    position.needsUpdate=true;
    normals.needsUpdate=true;
    return true;
  };
}

export function buildTasselHat(parameters={}){
  const p={...defaultHat,...(parameters.style==='white'?winterHat:{}),...parameters};
  p.cordLength=T.MathUtils.clamp(Number(p.cordLength)||1,.45,2.4);
  const group=new T.Group();
  group.name='BuryatTasselHat';
  const d=dimensions(p);
  hatBody(group,p,d);
  installSilk(group,p,d);
  return group;
}
