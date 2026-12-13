import * as T from '../vendor/three/build/three.module.js';
import {createHatTasselPhysics} from './hat-tassel-physics.js';

const tau=Math.PI*2;
const oval=1.075;
const rings=160;
const ribs=8;
const segments=13;
const sides=5;
export const defaultHat={
  color:'#224572',trim:'#392c2a',cord:'#d42625',metal:'#dfb360',
  height:1,width:1,brim:1,cordLength:1,density:1,stiffness:1
};

function dimensions(p){
  const radius=.324*T.MathUtils.clamp(p.width,.96,1.22);
  const peak=.445+.427*T.MathUtils.clamp(p.height,.85,1.45);
  const brim=T.MathUtils.clamp(p.brim,.65,1.4);
  function crown(y){
    const t=T.MathUtils.clamp((peak-y)/(peak-.403),0,1);
    return radius*t*(1.5-.5*t);
  }
  // The lining follows the nape, with two deeper lobes over the ears.
  function bottom(cosine){
    return .389-brim*(.092*(1-cosine)+.138*Math.exp(-((cosine+.10)**2)/.095));
  }
  const lip=cosine=>.44+brim*(.058*cosine+.022*Math.cos(4*Math.acos(T.MathUtils.clamp(cosine,-1,1))));
  return {radius,peak,brim,crown,bottom,lip};
}

function shell(rows,point){
  const position=[],tint=[],index=[];
  for(let row=0;row<=rows;row++){
    for(let j=0;j<rings;j++){
      const a=tau*j/rings;
      const [radius,y,shade]=point(a,row/rows);
      position.push(radius*Math.sin(a),y,radius*Math.cos(a)*oval);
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
  insert('BuryatCrown',shell(64,(a,t)=>{
    const y=T.MathUtils.lerp(d.bottom(Math.cos(a))+.015,d.peak,t);
    const flute=Math.pow(.5+.5*Math.cos(a*ribs),9);
    const stitch=Math.pow(.5+.5*Math.cos(t*tau*8),14);
    return [d.crown(y)*(1-.013*flute-.002*stitch),y,1-.27*flute-.15*stitch];
  }),p.color);

  // The folded fur has a rounded cross-section and a separate inner return.
  insert('BuryatEarAndNapeFur',shell(30,(a,t)=>{
    const c=Math.cos(a),lower=d.bottom(c),upper=d.lip(c);
    const u=t*tau;
    const y=T.MathUtils.lerp(lower,upper,.5-.5*Math.cos(u));
    const grain=Math.sin(63*a+.85*Math.sin(15*u))+Math.cos(29*a+26*u);
    const inner=Math.max(0,-Math.sin(u));
    const r=d.radius+.011+.023*Math.sin(u)+.002*grain-inner*(d.radius-d.crown(y));
    return [r,y,.85+.10*grain+.12*Math.sin(u)];
  }),p.trim);
  const border=[];
  for(let j=0;j<rings;j++){
    const a=tau*j/rings;
    border.push(new T.Vector3((d.radius+.011)*Math.sin(a),d.lip(Math.cos(a)),(d.radius+.011)*Math.cos(a)*oval));
  }
  insert('BuryatBrimCord',new T.TubeGeometry(new T.CatmullRomCurve3(border,true),rings,.004,6,true),p.metal,.28);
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

// A single indexed draw contains independent locks. The stiffness sets how
// far the binding constrains their roots; all remaining points are free.
function installSilk(group,p,d){
  const count=Math.round(84*T.MathUtils.clamp(p.density,.35,2));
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
  const projected=new T.Vector3();
  const tangent=new T.Vector3(),across=new T.Vector3(),normal=new T.Vector3();
  const axis=new T.Vector3(0,1,0);
  const lockRadius=.0044;
  const stiffness=T.MathUtils.clamp(p.stiffness,.3,2);
  let maxStep=0;
  function contact(point,radius){
    const radial=Math.hypot(point.x,point.z/oval);
    if(point.y>d.peak+.01)return point;
    const cosine=radial>1e-7?point.z/(oval*radial):0;
    const lip=d.lip(cosine);
    let boundary=d.crown(point.y)+radius;
    if(point.y<lip+.02){
      const top=T.MathUtils.smoothstep(point.y,lip-.015,lip+.02);
      boundary=Math.max(boundary,T.MathUtils.lerp(d.radius+.038+radius,boundary,top));
    }
    if(radial>=boundary)return point;
    projected.copy(point);
    // Project along the sloping crown normal. A purely horizontal push
    // stretches a lock taut and suppresses tangential sliding during turns.
    const slope=point.y>lip+.02?(d.crown(point.y-.001)-d.crown(point.y))/.001:0;
    const correction=(boundary-radial)/(1+slope*slope);
    projected.y+=slope*correction;
    if(radial<1e-7)projected.x=correction;
    else{
      projected.x*=1+correction/radial;
      projected.z*=1+correction/radial;
    }
    return projected;
  }
  for(let j=0;j<count;j++){
    const a=tau*(j+.18*Math.sin(j*23))/count;
    const shade=.71+.29*Math.cos(j*13.34)**2;
    const length=.366*T.MathUtils.clamp(p.cordLength,.45,1.7)*(1+.053*Math.cos(17*j));
    const points=[new T.Vector3(.021*Math.sin(a),d.peak+.006,.021*Math.cos(a)*oval)];
    const direction=new T.Vector3();
    for(let i=1;i<=segments;i++){
      const prev=points[i-1];
      const angle=a+.041*Math.sin(i*.45+j);
      const slope=(d.crown(prev.y-.001)-d.crown(prev.y))/.001;
      direction.set(slope*Math.sin(angle),-1,slope*Math.cos(angle)*oval).normalize();
      const next=prev.clone().addScaledVector(direction,length/segments);
      next.copy(contact(next,lockRadius));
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
          const spread=(k-1)*(.002+.0045*fraction);
          const offset=.007*Math.cos(j+2*k)*fraction;
          const tip=center.clone().addScaledVector(across,spread).addScaledVector(tangent,offset);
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
    draw(points);
    solvers.push(createHatTasselPhysics(frame,{
      points,pinnedCount:1+Math.round(2*stiffness),radius:lockRadius,gravity:9.81,damping:3+stiffness,
      collision:contact,onUpdate:draw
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
  const p={...defaultHat,...parameters};
  const group=new T.Group();
  group.name='BuryatTasselHat';
  const d=dimensions(p);
  hatBody(group,p,d);
  installSilk(group,p,d);
  return group;
}
