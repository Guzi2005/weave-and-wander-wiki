import * as T from '../vendor/three/build/three.module.js';
import {defaultsFor,glassesSpecs,eyewear} from './eyewear.js';
const V=(...v)=>new T.Vector3(...v);
const tau=2*Math.PI;
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));


export function buildGlasses(input={}){
  const shape=eyewear.find(e=>e.shape===input.frameShape)?.shape||'round';
  const base=defaultsFor(shape),p={...base,...input};
  for(const [key,,lo,hi] of glassesSpecs){
    const n=Number(p[key]);
    p[key]=Number.isFinite(n)?T.MathUtils.clamp(n,lo,hi):base[key];
  }
  for(const key of Object.keys(base))if(key.endsWith('Color')&&!/^#[0-9a-f]{6}$/i.test(p[key]))p[key]=base[key];
  const group=new T.Group();
  group.name='Glasses';
  const y=(shape==='snow'?.308:.305)+p.glassesHeight;
  group.position.set(0,y,0);
  if(p.attachMode!=='bone')group.position.add(V(0,2.004,.035));
  const paint=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
  const frame=paint(p.frameColor),cord=paint(p.cordColor);
  function add(name,geometry,material,parent=group){
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;parent.add(mesh);return mesh;
  }
  function tube(name,points,r,m=frame,closed=false,parent=group){
    const curve=new T.CatmullRomCurve3(points,closed);
    return add(name,new T.TubeGeometry(curve,Math.max(14,points.length),r,8,closed),m,parent);
  }
  const kit={p,group,tube,add,frame,cord,paint,y};
  if(shape==='snow'){snowGoggles(kit);return group;}
  const lens=new T.MeshBasicMaterial({color:p.lensColor,opacity:p.lensOpacity,transparent:true,depthWrite:false,side:T.DoubleSide});
  function glass(suffix,ring,center){
    tube('GlassesRim'+suffix,ring,p.frameThickness,frame,true);
    const geo=new T.BufferGeometry().setFromPoints([center,...ring]);
    geo.setIndex(ring.flatMap((_,i)=>[0,i+1,(i+1)%ring.length+1]));
    geo.computeVertexNormals();
    add('GlassesLens'+suffix,geo,lens);
  }
  if(shape==='monocle'){monocle({...kit,glass});return group;}
  const gap=p.bridgeWidth/2,r=p.frameThickness;
  const [a,b,n]=({
    oval:[.09,.057,1],square:[.089,.067,.49],aviator:[.1,.079,.82],
    wayfarer:[.093,.07,.55],clubmaster:[.09,.073,.74],lemtosh:[.086,.073,.72],
    'cat-eye':[.097,.062,.96],cable:[.078,.078,1]
  })[shape]||[.082,.082,1];
  const w=a*p.frameSize,h=b*p.frameSize*p.lensAspect;
  const pow=x=>Math.sign(x)*Math.pow(Math.abs(x),n);
  const at=(x,v)=>V(x,v,.348-.24*(Math.abs(x)-gap)+v*Math.tan(p.frameTilt*Math.PI/180));
  const keyhole=shape==='lemtosh';
  const bridge=samples(24,t=>{
    const u=t*2-1;
    return at(gap*u,(keyhole?.021:0)+p.bridgeRise*(1-u*u));
  });
  tube('GlassesBridge',bridge,r*(keyhole?1.22:.87));
  if(shape==='aviator')tube('DoubleBridge',samples(16,t=>at((gap+w*.55)*(2*t-1),h*(.92+.05*Math.sin(Math.PI*t)))),r);
  const gold=paint('#cda86b'),brow=paint(p.browColor);
  for(const sign of [-1,1]){
    const suffix=sign>0?'L':'R';
    const ring=Array.from({length:96},(_,i)=>{
      const u=pow(Math.cos(i*tau/96)),v=pow(Math.sin(i*tau/96));
      let x=u,z=v;
      if(shape==='aviator'){z=v*(v<0?1+.28*u:.82)-.13*u;x=u+.14*v*(1-u*u);}
      if(shape==='wayfarer')x=u*(1+.11*v);
      if(shape==='clubmaster')z=v>0?v*.78:v;
      if(shape==='cat-eye'){z=v*(1-.19*u)+.48*Math.max(0,u)**3;x=u+.11*v*(1-u*u);}
      if(keyhole)x+=.11*Math.exp(-((v-.03)**2)/.026)*Math.max(0,-u);
      return at(sign*(gap+w*(1+x)),z*h);
    });
    glass(suffix,ring,at(sign*(gap+w),0));
    if(shape==='clubmaster')tube('Brow'+suffix,ring.slice(0,46),.009+r*.6,brow);
    if(shape==='cat-eye')tube('Wing'+suffix,ring.slice(0,28),r*1.32);
    // Fit the two rests to the upper hemisphere of RoundNose, world centre (0,2.234,.327).
    const pad=V(sign*.027,.264-y,.327);
    tube('PadArm'+suffix,[ring[48],V(sign*.025,.28-y,.336),pad],Math.min(.003,r));
    const rest=add('NosePad'+suffix,new T.SphereGeometry(1,14,10),paint('#d6b592'));
    rest.scale.set(p.nosePad*.66,.014,p.nosePad);
    rest.position.copy(pad);rest.rotation.z=sign*.55;
    const hinge=ring[shape==='cat-eye'?0:4];
    const earX=.273-p.earGrip,earY=.330-y+p.templeRadius;
    const arm=[hinge, V(sign*.25,hinge.y*.75,.243), V(sign*.27,earY,.112),
      V(sign*earX,earY,.018),V(sign*earX,earY-.011,-.031),
      V(sign*(earX-.004),earY-p.earHook,-.052)];
    if(shape==='cable')arm.push(V(sign*earX,earY-p.earHook-.032,-.025),V(sign*earX,earY-p.earHook-.032,.004));
    tube('GlassesTemple'+suffix,arm,p.templeRadius,shape==='clubmaster'?brow:frame);
    if(['wayfarer','lemtosh','cat-eye','clubmaster'].includes(shape)){
      const stud=add('Rivet'+suffix,new T.OctahedronGeometry(.005),gold);
      stud.scale.x=1.75;stud.position.copy(hinge);stud.position.z+=shape==='clubmaster'?.011:r;
    }
  }
  return group;
}

function monocle({p,group,glass,tube,add,frame,cord,y}){
  const sign=p.monocleSide==='left'?1:-1,r=.071*p.frameSize;
  const at=(a,depth=0)=>V(sign*(.115+r*Math.cos(a)),r*Math.sin(a),.317-.032*Math.cos(a)-depth);
  glass('Single',samples(96,t=>at(t*tau)).slice(0,-1),V(sign*.115,0,.317));
  for(const s of [-1,1]){
    // The rear rail follows the curved orbital surface while the lens remains planar.
    const arc=samples(24,t=>Math.PI*(.25+.5*t)*s);
    const rest=a=>{
      const v=at(a);
      const z=.288*Math.sqrt(Math.max(0,1-(v.x/.27)**2-((v.y+y-.306)/.30)**2));
      v.z=Math.min(v.z-.006,z+.016-p.galleryDepth);
      return v;
    };
    tube('Gallery',[at(arc[0]),...arc.map(rest),at(arc.at(-1))],p.frameThickness*.7);
  }
  if(p.retainer==='off')return;
  const pivot=new T.Group();pivot.name='MonocleDrop';group.add(pivot);
  pivot.position.copy(at(-.76)).add(V(sign*.005,-.006,0));
  add('Eyelet',new T.TorusGeometry(.008,.002,6,18),frame,pivot);
  const length=p.cordLength;
  if(p.retainer==='chain'){
    const link=new T.TorusGeometry(.005,.0014,6,12);
    for(let i=0;i<Math.round(length/.011);i++){
      const chain=add('ChainLink',link,frame,pivot);
      chain.position.set(0,-.012-i*.011,0);chain.scale.y=1.55;chain.rotation.y=i%2?1.19:-.24;
    }
  }else tube('SafetyCord',[V(0,-.005,0),V(sign*.009,-length*.26,.008),V(0,-length,.012)],.0027,cord,false,pivot);
  group.userData.drop={pivot,angle:0,velocity:0};
}

export function updateEyewear(group,dt,turn=0,reset=false){
  const drop=group?.userData.drop;
  if(!drop)return false;
  const h=Math.min(.034,Math.max(0,dt||0));
  if(reset)drop.velocity=drop.angle=0;
  const target=reset?0:T.MathUtils.clamp(-.06*turn/Math.max(.001,h),-.35,.35);
  drop.velocity+=((target-drop.angle)*52-drop.velocity*7)*h;
  drop.angle+=drop.velocity*h;
  const q=group.getWorldQuaternion(new T.Quaternion()).invert();
  const down=V(0,-1,0);
  drop.pivot.quaternion.setFromUnitVectors(down,down.clone().applyQuaternion(q));
  drop.pivot.rotateZ(drop.angle);
  return Math.abs(drop.velocity)+Math.abs(drop.angle)>.0001;
}

// Sweep the front/back and all cut walls, omitting the interval between the slit lips.
// Width:height follows the museum's 12.7 × 2.9 cm catalogue measurements.
function snowGoggles({p,add,frame,cord,paint,tube,y}){
  const half=.26*p.frameSize,H=half*2*2.9/12.7;
  const ink=paint('#563423');
  const top=t=>H*(.44625+.055*Math.sin(Math.PI*t)-.22*t**5);
  const bottom=t=>H*(-.29-.215*Math.sin(Math.PI*t)+.105*t**6);
  const middle=t=>.006-.013*t*t;
  const surface=(x,v,d=0)=>V(x,v,.368-p.snowCurve*(x/half)**2-.013*(v/H)**2+d);
  const vertices=[],faces=[];
  function quad(a,b,c,d){
    const i=vertices.length/3;
    for(const v of [a,b,c,d])vertices.push(...v.toArray());
    faces.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(const sign of [-1,1]){
    const sample=(t,v,d)=>surface(sign*t*half,v,d);
    const row=(t,d=0)=>{
      const gap=p.slitHeight*.5*Math.sqrt(Math.max(0,1-Math.pow((t-.565)/.295,12)));
      return [bottom(t),middle(t)-gap,middle(t)+gap,top(t)].map(v=>sample(t,v,d));
    };
    for(let i=0;i<100;i++){
      const a=row(i/100),b=row((i+1)/100),c=row(i/100,-p.snowDepth),d=row((i+1)/100,-p.snowDepth);
      const slit=i>=27&&i<86;
      for(const k of [0,1,2]){
        if(slit&&k===1)continue;
        quad(a[k],b[k],b[k+1],a[k+1]);quad(c[k],c[k+1],d[k+1],d[k]);
        if(i===99)quad(b[k],d[k],d[k+1],b[k+1]);
      }
      for(const k of slit?[0,1,2,3]:[0,3])quad(a[k],c[k],d[k],b[k]);
    }
    if(p.engraving!=='off'){
      for(const side of [-1,1]){
        const mark=(t,v)=>sample(t,(side>0?top(t):bottom(t))-side*v,.0008);
        for(const v of [.005,.009])tube('IncisedBorder',samples(64,t=>mark(t*.979,v)),.00095,ink);
        for(let i=0;i<10;i++){
          const t=.036+i*.097;
          tube('ForkStem',[mark(t,.009),mark(t,.016)],.00084,ink);
          tube('Fork',[mark(t-.012,.019),mark(t,.016),mark(t+.012,.019)],.00087,ink);
        }
      }
      tube('SlitBorder',samples(80,t=>{
        const a=t*tau,u=.565+.325*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.42;
        return sample(u,middle(u)+(p.slitHeight*.5+.006)*Math.sin(a),.001);
      }).slice(0,-1),.0012,ink,true);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(faces);
  geo.computeVertexNormals();add('ThuleVisor',geo,frame);
  if(p.snowStrap!=='off'){
    const points=samples(48,t=>V(.312*Math.cos(t*Math.PI),.318-y-.03*Math.sin(t*Math.PI),.092-.416*Math.sin(t*Math.PI)));
    points.unshift(surface(half,0,-.008));points.push(surface(-half,0,-.008));
    tube('HeadTie',points,.006,cord);
  }
}
