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
  const large=p.heroPattern==='double'?2:1,small=large+1,rows=p.heroPattern==='four'?2:1;
  const size=inner*1.87,a=size/large,b=size/small;
  const margin=.093,length=curve.getLength()-2*margin,count=Math.floor(length/(a+rows*b+(1+rows)*p.heroGap));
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
  for(let i=-2;i<=2;i++){
    const loop=mesh(knot,'缠线',new T.TorusGeometry(.012,.0027,7,22),tie);
    loop.position.y=.004*i;loop.rotation.x=Math.PI/2;
  }
  mesh(knot,'结芯',new T.SphereGeometry(.012,14,10),tie);
  const drop=new T.Group(),up=new V(0,1,0);
  function refresh(){
    const frames=Array.from({length:samples+1},(_,i)=>clothSolve.frame(i/samples));
    const arc=[0];
    for(let i=1;i<frames.length;i++)arc.push(arc[i-1]+frames[i].point.distanceTo(frames[i-1].point));
    let k=1;
    for(const bind of bindings)bind(frames);
    for(const {shell,u,x} of shells){
      const distance=u*arc.at(-1);
      while(k<samples&&arc[k]<distance)k++;
      const f=(distance-arc[k-1])/Math.max(1e-8,arc[k]-arc[k-1]);
      const {point,side,normal}=clothSolve.frame((k-1+f)/samples);
      shell.position.copy(point).addScaledVector(side,x).addScaledVector(normal,.004);
      shell.quaternion.setFromUnitVectors(up,normal);
    }
    knot.position.copy(clothSolve.joint);
    drop.position.copy(knot.position);
  }
  refresh();
  group.userData.fit=model=>{drop.rotation.z=-sign*clothSolve.fit(model);refresh();};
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
  const fringe=new T.Group();fringe.name='穗束';drop.add(fringe);fringe.position.y=-neck;
  if(p.heroFringe==='on'){
    mesh(fringe,'束头',new T.SphereGeometry(.021,18,12),silk).position.y=-.02;
    mesh(fringe,'绕线',new T.CylinderGeometry(.017,.018,.036,20),silk).position.y=-.045;
    for(let i=0;i<44;i++){
      const angle=i*2.4,r=Math.sqrt((i+.5)/44),x=Math.cos(angle)*r,z=Math.sin(angle)*r;
      const path=new T.CatmullRomCurve3([new V(.014*x,-.058,.014*z),new V(.029*x,-.06-p.heroLength*.17,.029*z),new V(.032*x,-.06-p.heroLength*(.98+.02*Math.sin(i)),.032*z)]);
      mesh(fringe,'穗丝',new T.TubeGeometry(path,7,.0055,6),silk);
    }
  }
  let velocity=0,tail=0,spin=0,lateral=0;
  const clamp=T.MathUtils.clamp;
  group.userData.advance=(dt,turn=0,reset=false)=>{
    const moved=advanceBand(dt,turn,reset);
    const minimum=clothSolve.lean;
    if(reset){
      velocity=tail=spin=lateral=drop.rotation.x=fringe.rotation.x=0;
      drop.rotation.z=-sign*minimum;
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
    return moved||Math.abs(velocity)+Math.abs(tail)+Math.abs(lateral)+Math.abs(spin)+Math.abs(drop.rotation.x)+Math.abs(fringe.rotation.x)>.001;
  };
  return group;
}
