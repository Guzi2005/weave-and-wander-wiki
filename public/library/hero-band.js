import {longTassel} from './tassel-model.js';
import {drapeBand} from './hero-drape.js';
import * as T from '../vendor/three/build/three.module.js';

import {heroFields,heroChoices,heroColors} from './hero-settings.js';
export function heroOptions(d={}){
  const p={};
  for(const [k,,min,max,,v] of heroFields)p[k]=Number.isFinite(d[k])?T.MathUtils.clamp(d[k],min,max):v;
  for(const [k,,options] of heroChoices)p[k]=options.some(([v])=>v===d[k])?d[k]:options[0][0];
  for(const [k,v] of Object.entries(heroColors))p[k]=/^#[0-9a-f]{6}$/i.test(d[k])?d[k]:v;
  return p;
}
const V=T.Vector3,samples=144;
function mesh(parent,name,g,m){
  const obj=new T.Mesh(g,m);obj.name=name;parent.add(obj);return obj;
}
function strip(parent,name,bindings,start,end,offset,material){
  const indices=[],n=samples;
  for(let j=2;j<=2*n;j+=2)indices.push(j-2,j-1,j,j,j-1,j+1);
  const g=new T.BufferGeometry();
  const attr=new T.Float32BufferAttribute(new Float32Array((n+1)*6),3);
  g.setAttribute('position',attr);g.setIndex(indices);
  const v=new V();
  bindings.push(frames=>{
    frames.forEach(({point,side,normal},i)=>{
      for(const [j,x] of [start,end].entries()){
        v.copy(point).addScaledVector(side,x).addScaledVector(normal,offset);
        if(offset){
          const outer=Math.max(Math.abs(start),Math.abs(end));
          const inset=outer-Math.abs(x);
          v.addScaledVector(side,Math.sign(x)*inset*(1-1/Math.max(.01,side.length())));
        }
        attr.setXYZ(i*2+j,v.x,v.y,v.z);
      }
    });
    attr.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  });
  mesh(parent,name,g,material);
}
export function buildHeroBand(options={}){
  const p=heroOptions(options),group=new T.Group();
  group.name='YiHeroBand';
  // The generic turn lag clones vertex buffers, separating the strip from its discs.
  group.userData.ownsClothMotion=true;
  const mat=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
  const cloth=mat(p.heroCloth),red=mat(p.heroTrim),pearl=mat(p.heroShell,.31),silk=mat(p.heroSilk,.65);
  pearl.emissive.set(p.heroShell);pearl.emissiveIntensity=.23;
  const sign=p.heroSide==='left'?1:-1,w=p.heroWidth,e=p.heroEase,d=p.heroDrop;
  // Coordinates in the common avatar's wardrobe space. The outer run
  // turns over the shoulder and returns around the opposite hip.
  const points=[
    [-.313-e,1.087-d,.119+e],[-.275-e,1.185-d,.154+e],[-.207,1.27,.178+e],[-.078,1.49,.203+e],
    [.045,1.68,(sign<0 ? .235 : .202)+e],[.122,1.8,.15+e],[.151,1.862,.083+e*.5],
    [.157,1.902,0],[.145,1.854,-.09-e*.5],[.056,1.694,-.18-e],
    [-.092,1.46,-.184-e],[-.215,1.246,-.163-e],[-.276-e,1.203-d,-.123-e],
    [-.326-e,1.162-d,-.042],[-.333-e,1.125-d,.052],[-.313-e,1.087-d,.119+e]
  ];
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V(sign*x,y,z)),false);
  curve.arcLengthDivisions=720;
  const clothSolve=drapeBand(curve,w,e,group,p.heroFringe==='on'?p.heroLength:0),bindings=[],shells=[];
  strip(group,'织带',bindings,-w/2,w/2,0,cloth);
  const inner=w*(.5-p.heroEdge);
  if(p.heroEdge)for(const s of [-1,1])strip(group,'包边',bindings,s*inner,s*w/2,.001,red);
  const large=p.heroPattern==='double'?2:1,small=large+1,rows=p.heroPattern==='large'?0:p.heroPattern==='four'?2:1;
  const size=inner*1.87,a=size/large,b=size/small;
  const margin=.066,length=curve.getLength()-2*margin,count=Math.floor(length/(a+rows*b+(1+rows)*p.heroGap));
  const spacing=(length/count-a-rows*b)/(1+rows);
  const disk=new T.LatheGeometry([[0,-.09],[.92,-.09],[1,-.03],[1,.055],[.91,.13],[.57,.17],[0,.19]].map(v=>new T.Vector2(...v)),24);
  function row(distance,n,diameter){
    const u=(distance+margin)/curve.getLength();
    for(let j=0;j<n;j++){
      const shell=mesh(group,n===large?'大片':'小片',disk,pearl);
      shells.push({shell,u,x:(j-(n-1)/2)*diameter});
      shell.scale.setScalar(diameter*.48);

    }
  }
  for(let i=0;i<count;i++){
    const start=i*length/count;
    row(start+a/2,large,a);
    for(let j=0;j<rows;j++)row(start+a+spacing+b/2+j*(b+spacing),small,b);
  }
  const knot=new T.Group();knot.name='胯侧绑点';group.add(knot);
  const tie=p.heroEdge?red:cloth;
  mesh(knot,'结芯',new T.SphereGeometry(.006,12,8),tie);
  const piping=p.heroEdge?mesh(group,'接缝包边',new T.CylinderGeometry(w*p.heroEdge*.5,w*p.heroEdge*.5,1,10),red):null;
  const drop=new T.Group(),up=new V(0,1,0);
  function refresh(){
    const frames=Array.from({length:samples+1},(_,i)=>clothSolve.frame(i/samples));
    // Both ends lie against one short shared seam. The inside corner is
    // above the suspension point, and the two outer corners meet below it.
    const joint=clothSolve.joint.clone();
    const n=frames[3].normal.clone().add(frames[samples-3].normal).normalize();
    const seam=up.clone().projectOnPlane(n).normalize().multiplyScalar(w*1.08);
    joint.addScaledVector(seam,-.34).addScaledVector(n,.009);
    const across=frames[5].side.dot(seam)>0?1:-1;
    if(piping){
      piping.position.copy(joint).addScaledVector(seam,.5).addScaledVector(n,.001);
      piping.scale.y=seam.length();
      piping.quaternion.setFromUnitVectors(up,seam.clone().normalize());
    }
    for(const i of [0,samples]){
      const end=frames[i?i-5:5];
      for(let j=0;j<5;j++){
        const f=frames[i?i-j:j],s=j/5;
        f.point.copy(joint).addScaledVector(seam,.5).lerp(end.point,s);
        f.side.copy(seam).multiplyScalar(across/w).lerp(end.side,s);
        f.normal.copy(n).lerp(end.normal,s).normalize();
      }
    }
    const arc=[0];
    for(let i=1;i<frames.length;i++)arc.push(arc[i-1]+frames[i].point.distanceTo(frames[i-1].point));
    let k=1;
    for(const bind of bindings)bind(frames);
    for(const {shell,u,x} of shells){
      const distance=u*arc.at(-1);
      while(k<samples&&arc[k]<distance)k++;
      const f=(distance-arc[k-1])/Math.max(1e-8,arc[k]-arc[k-1]);
      const a=frames[k-1],b=frames[k];
      const point=a.point.clone().lerp(b.point,f),side=a.side.clone().lerp(b.side,f);
      const normal=a.normal.clone().lerp(b.normal,f).normalize();
      shell.position.copy(point).addScaledVector(side,x).addScaledVector(normal,.004);
      shell.quaternion.setFromUnitVectors(up,normal);
    }
    knot.position.copy(joint);
    drop.position.copy(knot.position);
  }
  refresh();
  group.userData.fit=(model,outer)=>{drop.rotation.z=-sign*clothSolve.fit(model,outer);refresh();};
  function advanceBand(dt,turn=0,reset=false){
    const changed=clothSolve.advance(dt,turn,reset);
    if(changed)refresh();
    return changed;
  }
  group.userData.advance=advanceBand;
  if(p.heroBeads==='off'&&p.heroFringe==='off')return group;
  drop.name='胯侧垂饰';group.add(drop);
  const beads=p.heroBeads==='on',neck=beads ? .115 : .028;
  mesh(drop,'系线',new T.CylinderGeometry(.004,.004,neck,8),silk).position.y=-neck/2;
  if(beads)for(const [y,r,m] of [[.025,.012,pearl],[.065,.03,mat('#e16927',.28)],[.104,.012,pearl]]){
    mesh(drop,'坠珠',new T.SphereGeometry(r,20,12),m).position.y=-y;
  }
  const tuft=p.heroFringe==='on'?longTassel(p.heroLength,p.heroSilk,p.heroSpread,p.heroSwing,{softness:p.heroSoftness,damping:p.heroDamping}):null;
  const fringe=tuft?.group||new T.Group();fringe.name='穗束';drop.add(fringe);fringe.position.y=-neck;
  const local=new T.Matrix4(),back=new T.Matrix4(),world=new V();
  function slide(point,u,radius){
    world.copy(point);
    world.applyMatrix4(local);
    const limit=clothSolve.skirtLimit(world.y)+.002+radius;
    if(-sign*world.x>=limit)return;
    world.x=-sign*limit;
    point.copy(world).applyMatrix4(back);

  }
  let velocity=0,tail=0,spin=0,lateral=0;
  const clamp=T.MathUtils.clamp;
  group.userData.advance=(dt,turn=0,reset=false)=>{
    const moved=advanceBand(dt,turn,reset);
    const minimum=clothSolve.lean;
    if(reset){
      velocity=tail=spin=lateral=drop.rotation.x=fringe.rotation.x=0;
      drop.rotation.z=-sign*minimum;
      updateFrame();
      tuft?.tick(0,0,true,slide);
      return true;
    }
    const duration=clamp(dt,0,.067),h=duration/8;
    const speed=clamp(turn/Math.max(duration,.001),-7,7);
    const length=neck+(p.heroFringe==='on'?p.heroLength*.36:0);
    let angle=-sign*drop.rotation.z;
    for(let i=0;i<8;i++){
      const accel=(speed-spin)*12;
      spin+=h*accel;
      // Tangential acceleration drives the swing. Centrifugal force lifts
      // the cord outwards, while the skirt sets the inward contact limit.
      const radius=Math.abs(drop.position.x);
      velocity+=h*((sign*radius*accel*.52-9.81*Math.sin(drop.rotation.x))/length-5.2*velocity);
      drop.rotation.x=clamp(drop.rotation.x+h*velocity,-.56,.56);
      lateral+=h*((radius*spin*spin*.3-9.81*Math.sin(angle))/length-6*lateral);
      angle=clamp(angle+h*lateral,minimum,.76);
      if(angle===minimum&&lateral<0||angle===.76&&lateral>0)lateral=0;
      tail+=h*(-(19.62/p.heroLength)*Math.sin(drop.rotation.x+fringe.rotation.x)-6*tail-velocity*3);
      fringe.rotation.x=clamp(fringe.rotation.x+h*tail,-.35,.35);
    }
    drop.rotation.z=-sign*angle;
    if(tuft)updateFrame();
    function updateFrame(){
      drop.updateMatrix();fringe.updateMatrix();
      local.multiplyMatrices(drop.matrix,fringe.matrix);
      back.copy(local).invert();
    }
    return tuft?.tick(duration,turn,false,slide)||moved||Math.abs(velocity)+Math.abs(tail)+Math.abs(lateral)+Math.abs(spin)+Math.abs(drop.rotation.x)+Math.abs(fringe.rotation.x)>.001;
  };
  return group;
}
