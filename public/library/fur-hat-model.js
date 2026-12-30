import * as T from '../vendor/three/build/three.module.js';
import {SCALP_CENTER} from './scalp-surface.js';
import {furParameters} from './fur-hat-settings.js';

const {sin,cos,PI,min,max,sqrt,exp}=Math,turn=PI*2;
const v3=(...xyz)=>new T.Vector3(...xyz);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
const hue=(a,b,t,g)=>[min(1,mix(a.r,b.r,t)*g),min(1,mix(a.g,b.g,t)*g),min(1,mix(a.b,b.b,t)*g)];
const seed=()=>{let n=3402065;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)};
const tuft=(x,y,z)=>sin(740*x+sin(300*z))*cos(604*y+462*z)+.45*sin(1510*z-1190*y+310*x);

// The cross-section runs up the wall, around the shoulder, then to the centre.
// All measurements are expressed in metres after converting the controls.
function profile(p){
  const e=p.furOval,a=p.furSize*.01/(PI*(3*(1+e)-sqrt((3+e)*(1+3*e))));
  const height=p.furHeight*.01,point=p.furCrown!=='round',fold=p.furCrown==='fold'?p.furFold:0;
  const rounding=min(a*p.furFlare*.73,p.furShoulder*.01,height*.43);
  const rim=(u)=>p.furArch*.01*(max(0,cos(u))**1.18-.08);
  function wall(u,v){
    return [a*(1+(p.furFlare-1)*smooth(v))+.004+.0019*sin(PI*v),mix(rim(u),height-rounding,v)];
  }
  function surface(u,t,inner=false){
    let r,y,shift=0;
    const top=a*p.furFlare+.004;
    if(t<.55)[r,y]=wall(u,t/.55);
    else if(!point){
      if(t<.78){
        const q=PI/2*(t-.55)/.23;
        r=top-rounding*(1-cos(q));y=height-rounding*(1-sin(q));
      }else{
        const f=(1-t)/.22;
        r=(top-rounding)*f;
        y=height+p.furDome*.01*(1-f*f)**2;
      }
    }else{
      const v=(t-.55)/.45,theta=v*PI*.5;
      const lift=rounding+.01*p.furPeak;
      r=top*cos(theta)**1.48;
      y=height-rounding+lift*(.37*sin(theta)+.63*v);
      // A bent crown forms a deep inner crease and a taut outer curve.
      const bend=fold*smooth((v-.16)/.84)*2.36;
      shift=sin(.5*bend)*v*(lift*.94+top*.64);
      y-=fold*lift*1.13*v**2.5+r*sin(u)*sin(bend)*.62;
      r*=1-.17*fold*cos(13*v)*sin(PI*v);
      // Give the folded tip a round cross-section as it turns down.
      r+=fold*.21*top*sin(PI*v**3)**.65;
    }
    const irregular=1+(.008*sin(7*u+3*t)+.005*cos(11*u-2*t))*sin(PI*t);
    if(inner){
      r*=a/(a+.004);
      // The lining narrows into the turn, where vertical offsets would
      // push the lining through the underside of the folded tip.
      y-=.004*smooth(t/.6)*(1-smooth(fold*4)*smooth((t-.55)/.17));
    }
    return v3(shift+r*sin(u)*irregular,y,r*e*cos(u)*irregular);
  }
  function cuff(u,t){
    const h=min(.01*p.furCuff,(height-rounding)*.83),v=h*t/(height-rounding);
    const [r,y]=wall(u,v),b=.003+.006*sin(PI*t)**.36;
    return v3((r+b)*sin(u),y-.003*(1-t),(r*e+b)*cos(u));
  }
  return {surface,cuff,cuffEnd:min(.01*p.furCuff/(height-rounding),.83)*.55};
}

function grid(at,nu,nv,inside=false){
  const pos=[],idx=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){
    const v=j/nv;
    pos.push(...at(i*turn/nu,v).toArray());
    if(j===nv)continue;
    const a=j*nu+i,b=j*nu+(i+1)%nu;
    if(inside)idx.push(a,a+nu,b,b,a+nu,b+nu);
    else idx.push(a,b,a+nu,b,b+nu,a+nu);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
}

function groom(g,p,root,tip,lite,band=false){
  // Sample triangle area, not parameter space, to keep the pile even through
  // the top and rolled edge. Share the local direction within each lock.
  const rng=seed(),{position,normal}=g.attributes,idx=g.index.array;
  const areas=new Float64Array(idx.length/3),a=v3(),b=v3(),c=v3();
  let area=0;
  for(let i=0;i<areas.length;i++){
    a.fromBufferAttribute(position,idx[3*i]);b.fromBufferAttribute(position,idx[3*i+1]);c.fromBufferAttribute(position,idx[3*i+2]);
    area+=b.sub(a).cross(c.sub(a)).length()/2;areas[i]=area;
  }
  const count=Math.ceil(min(band?6100:17500,area*178000)*p.furDensity*(lite?.46:1));
  const steps=lite?4:7,n=count*(steps+1)*2;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),rgb=new Float32Array(n*3);
  const indices=new (n>65535?Uint32Array:Uint16Array)(count*steps*12);
  const o=v3(),axis=v3(),side=v3(),up=v3(),delta=v3(),normalAt=v3();
  let ix=0,k=0;
  for(let h=0;h<count;h++){
    let lo=0,hi=areas.length-1;
    const pick=rng()*area;
    while(lo<hi){const m=(lo+hi)>>1;if(areas[m]<pick)lo=m+1;else hi=m}
    const i=lo*3,s=sqrt(rng()),v=rng()*s;
    function blend(attr,target){
      return target.fromBufferAttribute(attr,idx[i]).multiplyScalar(1-s)
        .addScaledVector(a.fromBufferAttribute(attr,idx[i+1]),s-v)
        .addScaledVector(b.fromBufferAttribute(attr,idx[i+2]),v);
    }
    blend(position,o);blend(normal,axis).normalize();
    const lock=tuft(o.x,o.y,o.z),wave=sin(120*o.y+90*o.x+70*o.z);
    const dir=p.furFlow*PI/180+.65*wave+lock*p.furLock+(rng()-.5)*(1.9-p.furLock);
    const ang=rng()*turn,spin=(rng()<.5?-1:1)*p.furCurl*(5.2+3*rng());
    const len=.001*p.furLength*(.66+.55*rng()+.16*lock*p.furLock)*(h%31?1:1.52);
    const width=.00048*p.furGauge*(.45+.85*rng())*(lite?1.36:1);
    side.set(axis.z,0,-axis.x);
    if(side.lengthSq()<.003)side.set(1,0,0);
    side.normalize();up.crossVectors(axis,side).normalize();
    const tint=.86+.21*rng()+.045*lock;
    for(let j=0;j<=steps;j++){
      const t=j/steps,phase=ang+t*spin,ht=t*(.62*p.furLoft+.24)-.032;
      const drift=t*t*(1.13-p.furLoft*.76);
      const curl=p.furCurl*.29*t;
      const dx=drift*sin(dir)+curl*cos(phase),dy=-drift*cos(dir)+curl*sin(phase);
      delta.copy(o).addScaledVector(axis,len*ht).addScaledVector(side,len*dx).addScaledVector(up,len*dy);
      const spread=width*(1-.94*t*t),ca=cos(phase*.38+ang),sa=sin(phase*.38+ang);
      normalAt.copy(axis).addScaledVector(side,sa*.34).addScaledVector(up,ca*.34).normalize();
      const color=hue(root,tip,.23+.77*t**.65,tint*(.65+.35*t));
      for(const sign of [-1,1]){
        const l=k*3;
        a.copy(delta).addScaledVector(side,sign*ca*spread).addScaledVector(up,sign*sa*spread).toArray(pos,l);
        normalAt.toArray(nor,l);rgb.set(color,l);k++;
      }
      // Both faces share outward pile normals. Using DoubleSide here would
      // reverse half of them and produce black flecks on the lit side.
      if(j){indices.set([k-4,k-3,k-2,k-2,k-3,k-1,k-2,k-3,k-4,k-1,k-3,k-2],ix);ix+=12}
    }
  }
  const out=new T.BufferGeometry();
  for(const [name,array] of [['position',pos],['normal',nor],['color',rgb]])out.setAttribute(name,new T.BufferAttribute(array,3));
  out.setIndex(new T.BufferAttribute(indices,1));return out;
}

export function buildFurHat(input={},lite=false){
  const p=furParameters(input),hat=new T.Group(),{surface,cuff,cuffEnd}=profile(p);
  hat.name='FurHat';hat.userData.parameters=p;
  const root=new T.Color(p.furRoot),tip=new T.Color(p.furTip);
  function add(name,g,props){
    const m=new T.MeshStandardMaterial({roughness:1-p.furSheen*.54,side:T.DoubleSide,...props});
    const obj=new T.Mesh(g,m);obj.name=name;hat.add(obj);
  }
  function face(name,g,band=false){
    const colors=[],rng=seed(),pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const lock=tuft(pos.getX(i),pos.getY(i),pos.getZ(i));
      colors.push(...hue(root,tip,.39+.09*lock,.88+.13*rng()));
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    add(name,g,{vertexColors:true});
    add(name+'Locks',groom(g,p,root,tip,lite,band),{vertexColors:true,side:T.FrontSide});
  }
  const n=lite?88:144;
  face('FurShell',grid(surface,n,lite?50:90));
  add('FurLining',grid((u,t)=>surface(u,t,true),n,50,true),{color:p.furLining});
  add('BoundRim',grid((u,t)=>surface(u,0,true).lerp(surface(u,0),t),n,1),{color:p.furRoot});
  if(p.furCuff>0){
    face('Turnback',grid(cuff,n,20),true);
    for(const t of [0,1])add('TurnbackEdge'+t,grid((u,v)=>{
      return cuff(u,t).lerp(surface(u,t*cuffEnd),v);
    },n,1),{color:p.furRoot});
  }
  hat.rotation.z=-p.furTilt*PI/180;
  return hat;
}
export function wornFurHat(input={},lite=true){
  const hat=buildFurHat(input,lite),p=hat.userData.parameters;
  const fit=(51/p.furSize)**.78;
  hat.scale.set(4.32*fit,3.6*fit,3.97*fit);
  hat.position.copy(SCALP_CENTER);
  hat.position.y+=.075-p.furDepth*.031;
  return hat;
}
