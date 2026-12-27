import * as T from '../vendor/three/build/three.module.js';

export const aduFields=[
  ['aduHeight','帽高',.28,.61,.001,.406],
  ['aduBase','帽口半径',.275,.34,.001,.299],
  ['aduFlare','顶圈半径',.435,.78,.005,.655],
  ['aduTilt','后仰角',0,28,.01,16],
  ['aduEase','包布余量',0,1,.01,.63],
  ['aduFolds','每片褶数',3,14,1,8],
  ['aduScallop','弧缝深度',0,.46,.01,.08],
  ['aduVelvet','绒面光泽',0,1,.01,.57],
  ['aduCurve','帽壁弧度',-.09,.12,.001,.026],
  ['aduCordLength','绳尾长度',.06,.25,.005,.125],
];
export function aduOptions(state={}){
  const smooth=state.aduSurface==='smooth';

  const result={aduSurface:smooth?'smooth':'wrapped',aduCord:state.aduCord==='on'?'on':'off',
    hatColor:/^#[a-f0-9]{6}$/i.test(state.hatColor)?state.hatColor:'#191920'};
  for(const [key,,min,max,,fallback] of aduFields){
    const n=Number(state[key]??fallback);
    result[key]=Number.isFinite(n)?T.MathUtils.clamp(n,min,max):fallback;
  }
  result.aduFolds=Math.round(result.aduFolds);
  return result;
}
const tau=2*Math.PI;
const vec=(...p)=>new T.Vector3(...p);
const basic=color=>new T.MeshStandardMaterial({color,roughness:.91,side:T.DoubleSide});
function add(parent,name,g,m){
  const mesh=new T.Mesh(g,m);mesh.name=name;parent.add(mesh);return mesh;
}
function pipe(parent,name,points,radius,mat,closed=false){
  const path=new T.CatmullRomCurve3(points,closed);
  return add(parent,name,new T.TubeGeometry(path,Math.max(18,points.length),radius,7,closed),mat);
}
function surface(cols,rows,sample,cap=false){
  const pos=[],idx=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const k=pos.length/3,n=k+cols+1;
    pos.push(...sample(i/cols,j/rows).toArray());
    if(i<cols&&j<rows){
      idx.push(k,k+1,n);
      if(j<rows-1||!cap)idx.push(n,k+1,n+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
export const aduRadius=(p,t)=>T.MathUtils.lerp(p.aduBase,p.aduFlare,t)+p.aduCurve*Math.sin(Math.PI*t);
export function buildAduHat(input={}){
  const p=aduOptions(input),root=new T.Group(),hat=new T.Group();
  root.name='AduHat';root.userData.ownsClothMotion=true;
  root.userData.parameters=p;root.add(hat);hat.name='AduCrown';
  hat.position.set(0,.379,-.008);hat.rotation.x=-p.aduTilt*Math.PI/180;
  const smooth=p.aduSurface==='smooth',height=p.aduHeight,r=p.aduBase,R=p.aduFlare;
  const velvet=new T.MeshPhysicalMaterial({color:p.hatColor,roughness:.94,side:T.DoubleSide,
    sheen:smooth?0:p.aduVelvet,sheenColor:0x555463,sheenRoughness:.79});
  const trim=basic(new T.Color(p.hatColor).multiplyScalar(.62)),bamboo=basic(0xa27748);
  const seam=a=>1-p.aduScallop*(1-Math.pow(Math.abs(Math.sin(2*a)),.55));
  function wall(a,t,depth=0,cloth=false){
    const belly=Math.sin(Math.PI*t);
    const w=aduRadius(p,t);
    const z=T.MathUtils.lerp(r+.008,R*.86,t)+p.aduCurve*.846*belly;
    let fold=0;
    if(cloth&&!smooth){
      const phase=a*p.aduFolds*8+.32*Math.sin(8*a)+.28*belly*Math.sin(16*a);
      const gathers=Math.sin(phase)+.24*Math.sin(phase*2)+.37*Math.sin(phase*.5);
      fold=p.aduEase*(.005+.009*t)*gathers*T.MathUtils.smoothstep(t,0,.08)
        *(1-T.MathUtils.smoothstep(t,seam(a)-.07,seam(a)+.02));
    }
    return vec((w+depth+fold)*Math.sin(a),t*height,(z+depth+fold)*Math.cos(a));
  }
  const loop=(name,fn,radius,m,count=144)=>pipe(hat,name,Array.from({length:count},(_,i)=>fn(tau*i/count)),radius,m,true);
  if(!smooth){
    for(let i=0;i<16;i++){
      const a=tau*i/16;
      pipe(hat,'BambooRib'+i,[0,.25,.5,.75,1].map(t=>wall(a,t,-.019)),.004,bamboo);
    }
    for(const t of [.04,.48,.95])loop('BambooHoop'+t,a=>wall(a,t,-.019),.004,bamboo);
    add(hat,'Lining',surface(128,14,(u,t)=>wall(tau*u,t,-.027)),trim);
  }
  else add(hat,'SmoothLining',surface(128,32,(u,t)=>wall(tau*u,t,-.004)),trim);
  // Eight radial sectors, each continuing over the rim to the top centre.
  for(let i=0;i<8;i++){
    const angle=u=>tau*(i+u)/8;
    add(hat,'ClothPanel'+i,surface(smooth?16:p.aduFolds*12,smooth?32:38,(u,t)=>wall(angle(u),t,0,true)),velvet);
    const top=surface(32,9,(u,t)=>{
      const pt=wall(angle(u),1);
      pt.x*=1-t;pt.z*=1-t;pt.y+=.023*t*(2-t);
      return pt;
    },true);
    add(hat,'TopPanel'+i,top,velvet);
    if(!smooth)pipe(hat,'PanelSeam'+i,Array.from({length:41},(_,k)=>wall(angle(0),k/40,.001,true)),.0016,trim);
  }
  loop('HatOpening',a=>wall(a,0,smooth?0:-.013),smooth ? .005:.017,trim);
  loop('Rim',a=>wall(a,1),smooth ? .004:.009,velvet);
  if(!smooth&&p.aduScallop>0)loop('ScallopSeam',a=>wall(a,seam(a),.002),.003,trim,320);
  if(p.aduCord==='on')tie(root,hat,wall,p.aduCordLength);
  return root;
}

function tie(root,hat,wall,length){
  const silk=basic(0xa12329);
  hat.updateMatrix();
  const knot=vec(0,-.018,.159);
  for(const side of [-1,1]){
    const anchor=wall(side*1.48,1).applyMatrix4(hat.matrix);
    pipe(root,'ChinCord'+side,[anchor,vec(side*.32,.265,.016),vec(side*.289,.152,.063),
      vec(side*.18,.069,.141),vec(side*.091,.016,.162),knot],.005,silk);
  }
  add(root,'TieKnot',new T.SphereGeometry(.014,14,10),silk).position.copy(knot);
  // Two chains pinned at the chin. Rotate the previous positions into the
  // moving frame as well, so stopping the head doesn't stop the free ends.
  const n=10,step=length/n,down=vec(0,-1,0),world=new T.Quaternion(),prev=world.clone(),relative=world.clone();
  const up=vec(0,1,0),gravity=vec(),delta=vec(),axis=vec(),tmp=vec();
  const tails=[-1,1].map(side=>{
    const points=Array.from({length:n+1},()=>knot.clone());
    const parts=points.slice(1).map((_,i)=>add(root,i===n-1?'CordTail'+side:'CordLink'+side+'_'+i,
      new T.CylinderGeometry(.0046,.0046,step+.0016,9),silk));
    const tip=add(root,'SilkEnd'+side,new T.SphereGeometry(.005,10,8),silk);
    return {side,points,history:points.map(p=>p.clone()),parts,tip};
  });
  let ready=false,quiet=0;
  root.userData.advance=(dt,_time,turn=0,{reset=false}={})=>{
    root.getWorldQuaternion(world);
    relative.copy(world).invert().multiply(prev);
    // The preview also reports pivot yaw. Only use it when not already
    // included in the world transform (isolated accessory preview).
    if(Math.abs(relative.w)>1-1e-12&&turn)relative.setFromAxisAngle(up,-turn);
    prev.copy(world);
    const angle=2*Math.acos(Math.min(1,Math.abs(relative.w)));
    reset=reset||!ready||angle>1.2;ready=true;
    const span=T.MathUtils.clamp(dt,1/240,.064),steps=Math.ceil(span*120),h=span/steps;
    gravity.copy(down).applyQuaternion(world.invert()).multiplyScalar(9.81*h*h);
    if(!reset&&quiet>.35&&angle<1e-6)return false;
    let speed=0;
    for(const {side,points,history,parts,tip} of tails){
      for(let i=1;i<=n;i++){
        if(reset){
          points[i].copy(knot).addScaledVector(axis.set(side*.13,-1,.3).normalize(),i*step);
          history[i].copy(points[i]);
        }else{
          points[i].applyQuaternion(relative);history[i].applyQuaternion(relative);
        }
      }
      for(let s=0;s<steps;s++){
        for(let i=1;i<=n;i++){
          const p=points[i],old=history[i];
          delta.subVectors(p,old).multiplyScalar(Math.exp(-h*5)).clampLength(0,h*2);
          old.copy(p);p.add(delta).add(gravity);
          p.x+=side*h*h*(i<3?2:.44);
        }
        for(let pass=0;pass<14;pass++)for(let j=1;j<=n;j++){
          const i=pass%2?n+1-j:j,a=points[i-1],b=points[i];
          delta.subVectors(b,a);delta.multiplyScalar(1-step/Math.max(1e-8,delta.length()));
          if(i>1)a.addScaledVector(delta,.5);
          b.addScaledVector(delta,i===1?-1:-.5);
          // Keep cords forward of the neck, separated below the knot.
          b.z=Math.max(b.z,knot.z+.32*i*step);
          b.x=side*Math.max(side*b.x,Math.min(.005,i*step*.38));
        }
      }
      parts.forEach((m,i)=>{
        const a=points[i],b=points[i+1];
        m.position.lerpVectors(a,b,.5);
        m.quaternion.setFromUnitVectors(down,tmp.subVectors(b,a).normalize());
        m.scale.y=(a.distanceTo(b)+.0016)/(step+.0016);
        speed=Math.max(speed,b.distanceTo(history[i+1])/h);
      });
      tip.position.copy(points[n]);
    }
    quiet=angle<1e-6&&speed<.002?quiet+span:0;
    return true;
  };
  root.userData.advance(.016,0,0,{reset:true});
}
