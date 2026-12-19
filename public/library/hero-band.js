import * as T from '../vendor/three/build/three.module.js';

import {heroFields,heroChoices,heroColors} from './hero-settings.js';
export function heroOptions(d={}){
  const p={};
  for(const [k,,min,max,,v] of heroFields)p[k]=Number.isFinite(d[k])?T.MathUtils.clamp(d[k],min,max):v;
  for(const [k,,options] of heroChoices)p[k]=options.some(([v])=>v===d[k])?d[k]:options[0][0];
  for(const [k,v] of Object.entries(heroColors))p[k]=/^#[0-9a-f]{6}$/i.test(d[k])?d[k]:v;
  return p;
}
const V=T.Vector3;
function mesh(parent,name,g,m){
  const obj=new T.Mesh(g,m);obj.name=name;parent.add(obj);return obj;
}
function strip(parent,name,frame,start,end,offset,material){
  const positions=[],indices=[],n=192;
  for(let i=0;i<=n;i++){
    const {point,side,normal}=frame(i/n);
    for(const x of [start,end])positions.push(...point.clone().addScaledVector(side,x).addScaledVector(normal,offset).toArray());
    const j=i*2;
    if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
  mesh(parent,name,g,material);
}
export function buildHeroBand(options={}){
  const p=heroOptions(options),group=new T.Group();
  group.name='YiHeroBand';
  const mat=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
  const cloth=mat(p.heroCloth),red=mat(p.heroTrim),pearl=mat(p.heroShell,.31),silk=mat(p.heroSilk,.65);
  pearl.emissive.set(p.heroShell);pearl.emissiveIntensity=.23;
  const sign=p.heroSide==='left'?1:-1,w=p.heroWidth,e=p.heroEase,d=p.heroDrop;
  // Coordinates in the common avatar's wardrobe space. The outer run
  // turns over the shoulder and returns around the opposite hip.
  const points=[
    [-.274-e,1.14-d,.141+e],[-.207,1.27,.178+e],[-.078,1.49,.203+e],
    [.045,1.68,(sign<0 ? .235 : .202)+e],[.122,1.8,.15+e],[.151,1.862,.083+e*.5],
    [.157,1.902,0],[.145,1.854,-.09-e*.5],[.056,1.694,-.18-e],
    [-.092,1.46,-.184-e],[-.215,1.246,-.163-e],[-.289-e,1.161-d,-.111-e],
    [-.321-e,1.115-d,0],[-.317-e,1.096-d,.095+e]
  ];
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V(sign*x,y,z)),true);
  curve.arcLengthDivisions=720;
  function frame(u){
    const point=curve.getPointAt(u),t=curve.getTangentAt(u);
    const outward=new V(point.x*.58,Math.max(0,point.y-1.72)*1.6,point.z);
    const side=new V().crossVectors(t,outward).normalize();
    const normal=new V().crossVectors(side,t).normalize();
    return {point,side,normal};
  }
  strip(group,'织带',frame,-w/2,w/2,0,cloth);
  const inner=w*(.5-p.heroEdge);
  if(p.heroEdge)for(const s of [-1,1])strip(group,'包边',frame,s*inner,s*w/2,.001,red);
  const large=p.heroPattern==='double'?2:1,small=large+1,rows=p.heroPattern==='four'?2:1;
  const size=inner*1.87,a=size/large,b=size/small;
  const length=curve.getLength(),count=Math.floor(length/(a+rows*b+(1+rows)*p.heroGap));
  const spacing=(length/count-a-rows*b)/(1+rows);
  const disk=new T.LatheGeometry([[0,-.09],[.92,-.09],[1,-.03],[1,.055],[.91,.13],[.57,.17],[0,.19]].map(v=>new T.Vector2(...v)),24);
  function row(distance,n,diameter){
    const {point,side,normal}=frame(distance/length);
    for(let j=0;j<n;j++){
      const shell=mesh(group,n===large?'大片':'小片',disk,pearl);
      shell.position.copy(point).addScaledVector(side,(j-(n-1)/2)*diameter).addScaledVector(normal,.0035);
      shell.scale.setScalar(diameter*.48);
      shell.quaternion.setFromUnitVectors(new V(0,1,0),normal);
    }
  }
  for(let i=0;i<count;i++){
    const start=i*length/count;
    row(start+a/2,large,a);
    for(let j=0;j<rows;j++)row(start+a+spacing+b/2+j*(b+spacing),small,b);
  }
  if(p.heroBeads==='off'&&p.heroFringe==='off')return group;
  const drop=new T.Group();drop.name='胯侧垂饰';group.add(drop);
  drop.position.copy(curve.getPoint(13/points.length));
  drop.position.y-=w*.36;
  drop.rotation.z=-sign*.052;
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
  let velocity=0,tail=0;
  group.userData.advance=(dt,turn=0,reset=false)=>{
    if(reset){velocity=tail=drop.rotation.x=fringe.rotation.x=0;return false;}
    const h=Math.min(dt,.05)/6;
    velocity+=T.MathUtils.clamp(turn,-.25,.25)*sign*5;
    for(let i=0;i<6;i++){
      velocity-=h*(42*drop.rotation.x+7*velocity);
      drop.rotation.x=T.MathUtils.clamp(drop.rotation.x+h*velocity,-.45,.32);
      tail+=h*((27/p.heroLength)*(drop.rotation.x-fringe.rotation.x)-8*tail);
      fringe.rotation.x+=h*tail;
    }
    return Math.abs(velocity)+Math.abs(tail)+Math.abs(drop.rotation.x)+Math.abs(fringe.rotation.x)>.001;
  };
  return group;
}
