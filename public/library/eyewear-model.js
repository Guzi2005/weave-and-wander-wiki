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
  const paint=(color,metalness=.04,roughness=.48)=>new T.MeshStandardMaterial({
    color,metalness,roughness,emissive:color,emissiveIntensity:metalness*.58+.09,side:T.DoubleSide
  });
  const frame=['snow','wayfarer','lemtosh','cat-eye','square'].includes(shape)
    ?paint(p.frameColor,.04,shape==='snow'?.57:.22):paint(p.frameColor,.68,.25),cord=paint(p.cordColor);
  function add(name,geometry,material,parent=group){
    if(material===frame&&['wayfarer','cat-eye','snow'].includes(shape)){
      const colors=[],pos=geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),v=pos.getY(i),z=pos.getZ(i);
        const fleck=Math.sin(x*223+v*140)*Math.cos(376*v-z*182)+Math.sin(433*x+v*89);
        const tint=shape==='snow'?1+.13*fleck:shape==='cat-eye'?
          1-.86*T.MathUtils.smoothstep(Math.abs(x)+v,.145,.236):Math.exp(.46*fleck);
        colors.push(tint,tint**1.15,tint);
      }
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));material.vertexColors=true;
    }
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;parent.add(mesh);return mesh;
  }
  function tube(name,points,r,m=frame,closed=false,parent=group){
    const curve=new T.CatmullRomCurve3(points,closed);
    return add(name,new T.TubeGeometry(curve,name.startsWith('GlassesTemple')?96:Math.max(14,points.length),r,8,closed),m,parent);
  }
  const clear=opacity=>new T.MeshPhysicalMaterial({color:'#f2f6f6',transparent:true,opacity,
    roughness:.17,clearcoat:1,clearcoatRoughness:.14,depthWrite:false,side:T.FrontSide});
  const kit={p,group,tube,add,frame,cord,paint,y};
  if(shape==='snow'){snowGoggles(kit);return group;}
  const lens=new T.MeshBasicMaterial({color:p.lensColor,opacity:p.lensOpacity,transparent:true,depthWrite:false,side:T.DoubleSide});
  function glass(suffix,ring,center,wire=true){
    if(wire)tube('GlassesRim'+suffix,ring,p.frameThickness,frame,true);
    if(p.lenses==='off')return;
    const geo=new T.BufferGeometry().setFromPoints([center,...ring]);
    geo.setIndex(ring.flatMap((_,i)=>[0,i+1,(i+1)%ring.length+1]));
    geo.computeVertexNormals();
    add('GlassesLens'+suffix,geo,lens);
  }
  if(shape==='monocle'){monocle({...kit,glass});return group;}
  const gap=p.bridgeWidth/2,r=p.frameThickness;
  const acetate=['wayfarer','lemtosh','cat-eye'].includes(shape);
  const club=shape==='clubmaster',cat=shape==='cat-eye',key=shape==='lemtosh',pilot=shape==='aviator';
  const metal=paint('#d7b478',.65,.22),brow=paint(p.browColor,.08,.23);
  const front=.291+p.faceDistance;
  const at=(x,v)=>V(x,v,front-p.faceCurve*(x/.22)**2+v*Math.tan(p.frameTilt*Math.PI/180));
  const [a,b]=({oval:[.093,.058],square:[.092,.067],aviator:[.101,.091],
    wayfarer:[.099,.076],clubmaster:[.096,.078],lemtosh:[.093,.079],
    'cat-eye':[.092,.063],cable:[.078,.078]})[shape]||[.082,.082];
  const w=a*p.frameSize,h=b*p.frameSize*p.lensAspect;
  // Lens openings traced clockwise from the outer endpiece, in half-width units.
  const outlines={
    aviator:[[1,.18],[.91,.62],[.59,.88],[.05,.95],[-.55,.86],[-.92,.65],[-1,.33],[-.87,-.04],[-.48,-.55],[.05,-.96],[.38,-1.02],[.75,-.81],[.96,-.37]],
    square:[[1,0],[.9,.88],[0,1],[-.9,.88],[-1,0],[-.9,-.88],[0,-1],[.9,-.88]],
    wayfarer:[[1,.54],[.81,.87],[.15,1],[-.66,.92],[-.98,.62],[-.85,-.32],[-.48,-.86],[.16,-1],[.72,-.74]],
    clubmaster:[[1,.45],[.75,.8],[.05,.95],[-.73,.83],[-1,.44],[-.88,-.36],[-.51,-.9],[.14,-1],[.73,-.72]],
    lemtosh:[[1,.4],[.76,.83],[.03,1],[-.71,.85],[-1,.37],[-.91,-.39],[-.52,-.92],[.1,-1],[.75,-.76]],
    'cat-eye':[[1,.62],[.79,.88],[.03,.92],[-.72,.7],[-1,.29],[-.85,-.59],[-.38,-.98],[.24,-.8],[.82,-.04]]
  };
  const outline=outlines[shape];
  const edge=outline&&new T.CatmullRomCurve3(outline.map(([x,v])=>V(x,v,0)),true);
  const arch=p.bridgeRise;
  if(acetate){
    // Follow the inside nasal edges down to the throat. The keyhole is open below.
    const cap=key?.57*h+arch:cat?.47*h+arch:.65*h+arch;
    const half=gap+w*.14;
    const border=key?[[1,cap],[.56,cap+.006],[0,cap+.007],[-.56,cap+.006],[-1,cap],[-.74,-.036],
      [-.25,-.012],[-.25,cap*.2],[-.46,cap*.32],[-.53,cap*.49],[-.44,cap*.64],[-.24,cap*.74],[0,cap*.77],
      [.24,cap*.74],[.44,cap*.64],[.53,cap*.49],[.46,cap*.32],[.25,cap*.2],[.25,-.012],[.74,-.036]]
      :[[1,cap],[0,cap-.005],[-1,cap],[-.74,-.016],[-.46,cap*.39],[0,cap*.47],[.46,cap*.39],[.74,-.016]];
    const profile=new T.Shape(border.map(([x,v])=>new T.Vector2(x*half,v)));
    const bridge=new T.ExtrudeGeometry(profile,{depth:.013,bevelThickness:.002,bevelSize:.0018,bevelSegments:3});
    bridge.translate(0,0,front-.007);add('GlassesBridge',bridge,frame);
  }
  for(const sign of [-1,1]){
    const suffix=sign>0?'L':'R';
    const coords=samples(128,t=>edge?edge.getPointAt(t):V(Math.cos(t*tau),Math.sin(t*tau),0)).slice(0,-1);
    const pos=(x,v)=>at(sign*(gap+w*(1+x)+(key?.012*Math.max(0,-x)**3:0)),v*h);
    const ring=coords.map(({x,y})=>pos(x,y));
    glass(suffix,ring,pos(0,0),!acetate);
    if(!acetate&&sign===1){
      // Sample the rim itself so changing lens proportions keeps both welds seated.
      function span(name,target,height,radius){
        const seat=ring.reduce((a,b)=>a.distanceToSquared(target)<b.distanceToSquared(target)?a:b);
        tube(name,samples(44,t=>{
          const u=2*t-1;
          return at(seat.x*u,seat.y+height*(1-u*u));
        }),radius);
        if(pilot)for(const side of [-1,1]){
          const weld=add(name+'Weld',new T.SphereGeometry(radius*1.24,14,10),frame);
          weld.position.copy(seat);weld.position.x*=side;
        }
      }
      const rise=(pilot?.53:club?.39:shape==='cable'?-.27:-.09)*h;
      span('GlassesBridge',at(gap,rise),arch+(shape==='cable'?.024:.003),r*(club?1.8:1));
      if(pilot)span('DoubleBridge',pos(-.32,.95),.002,r*1.1);
    }
    const hingeHeight=cat?.73:club||key||shape==='wayfarer'?.56:pilot?-.015:.15;
    const extension=cat?.047:acetate||club?.024:.009;
    const hinge=at(sign*(gap+2*w+extension),h*hingeHeight);
    if(acetate||club){
      const profiles=coords.map(({x,y:v},i)=>{
        const root=ring[i],upper=T.MathUtils.smoothstep(v,.05,.85);
        const wing=Math.exp(-((v-hingeHeight)**2)/.081)*Math.max(0,x);
        const wide=club?.021*upper+.0002:r*(cat?1.16:1.55);
        const outside=at(root.x+sign*(wide*x+extension*wing),root.y+wide*v*(1+upper*.26)+(cat?.037*wing:0));
        return [root,outside];
      });
      const shell=loft(profiles,.009,true);
      add(club?'Brow'+suffix:'GlassesRim'+suffix,shell,club?brow:frame);
    }
    if(p.pads!=='off'&&shape!=='cable'){
      const pad=V(sign*p.padSpread/2,.264-y,.309);
      const seat=ring.reduce((a,b)=>a.distanceToSquared(pad)<b.distanceToSquared(pad)?a:b);
      const screw=pad.clone().add(V(sign*.004,.001,.003));
      const wire=pilot?frame:metal;
      tube('PadArm'+suffix,[seat,seat.clone().add(V(-sign*.004,-.004,-.003)),
        screw.clone().add(V(sign*.003,.007,-.003)),screw],.00155,wire);
      const mount=add('PadMount'+suffix,new T.CylinderGeometry(.0027,.0027,.005,16),wire);
      mount.rotation.z=Math.PI/2;mount.position.copy(screw);
      // Taper the paddle and cup its contact face.
      const geo=new T.SphereGeometry(1,28,20),points=geo.attributes.position;
      for(let i=0;i<points.count;i++){
        const x=points.getX(i),v=points.getY(i),z=points.getZ(i);
        points.setXYZ(i,x*.0028+sign*.002*z*z,v*p.padHeight*.5,z*p.nosePad*(.87-.22*v));
      }
      geo.computeVertexNormals();
      const rest=add('NosePad'+suffix,geo,clear(p.padOpacity));
      rest.position.copy(pad);rest.rotation.set(.19,-sign*.26,sign*.53);
    }
    if(p.temples==='off')continue;
    const solid=acetate||club,armMaterial=cat?paint('#ae9455',.23,.28):club?brow:frame;
    const anchor=ring.reduce((a,b)=>a.distanceTo(hinge)<b.distanceTo(hinge)?a:b);
    tube('Endpiece'+suffix,[anchor,hinge,hinge.clone().add(V(0,0,-.014))],solid?.009:r*1.23,club?brow:frame);
    const joint=hinge.clone().add(V(0,0,-.015));
    const pin=add('Hinge'+suffix,new T.CylinderGeometry(.0045,.0045,solid?.024:.014,16),metal);
    pin.position.copy(joint);
    for(const offset of [-1,1]){
      const collar=add('Knuckle'+suffix,new T.CylinderGeometry(.0056,.0056,.005,14),metal);
      collar.position.copy(joint);collar.position.y+=offset*.004;
    }
    if(solid){
      const stud=add('Rivet'+suffix,key?new T.OctahedronGeometry(.005):new T.SphereGeometry(.004,16,10),paint('#e1d8c3',.55,.21));
      stud.scale.set(1.84,1,.55);stud.position.copy(hinge);stud.position.z+=.01;
    }
    const earX=.312-p.earGrip,earY=.304-y+p.templeRadius;
    const arm=[joint,V(sign*Math.max(.258,Math.abs(joint.x)),hinge.y*.88,.226),
      V(sign*.299,earY+.009,.113)];
    if(shape==='cable'){
      const radius=p.earHook*.72;
      arm.push(...samples(38,t=>{
        const arc=t*Math.PI*1.12;
        return V(sign*(earX+.011*Math.sin(arc)),earY-radius*(1-Math.cos(arc)),.045-radius*Math.sin(arc));
      }));
    }else arm.push(V(sign*earX,earY,.044),V(sign*earX,earY-.014,.002),
      V(sign*(earX-.009),earY-p.earHook,-.032));
    const path=new T.CatmullRomCurve3(arm);
    if(solid){
      const rails=samples(56,t=>{
        const center=path.getPoint(t),normal=path.getTangent(t).cross(V(sign,0,0)).normalize();
        const radius=p.templeRadius*(.78+.91*Math.exp(-t*7)+.44*t**4);
        return [-1,1].map(k=>center.clone().addScaledVector(normal,k*radius));
      });
      const bar=loft(rails,p.templeRadius*.56,false);
      bar.parameters={path};
      add('GlassesTemple'+suffix,bar,armMaterial);
      const end=add('TempleTip'+suffix,new T.SphereGeometry(p.templeRadius,16,12),armMaterial);
      end.position.copy(arm.at(-1));end.scale.set(.57,1,1.23);
      end.quaternion.setFromUnitVectors(V(0,1,0),path.getTangent(1));
    }else{
      tube('GlassesTemple'+suffix,arm,p.templeRadius,frame);
      const sleeve=pilot?clear(p.sleeveOpacity):frame;
      const radius=p.templeRadius*(pilot?2.16:1.64);
      if(shape!=='cable'){
        const length=pilot?p.sleeveLength:.47;
        add('EarSleeve'+suffix,closedSleeve(path,length,radius),sleeve);
      }else{
        const tip=add('TempleTip'+suffix,new T.SphereGeometry(radius,18,12),sleeve);
        tip.position.copy(arm.at(-1));
      }
    }
  }
  const parts=new Map();
  for(const mesh of [...group.children]){
    const name=mesh.name.startsWith('GlassesLens')?'Lenses':/^(NosePad|Pad)/.test(mesh.name)?'NosePads':
      /^(GlassesTemple|EarSleeve|SleeveCap|TempleTip|Hinge|Knuckle|Endpiece|Rivet)/.test(mesh.name)?'Temples':'Frame';
    if(!parts.has(name)){
      const node=new T.Group();node.name=name;group.add(node);parts.set(name,node);
    }
    parts.get(name).add(mesh);
  }
  return group;
}

// Continuous end caps avoid overlapping transparent spheres.
function closedSleeve(path,length,radius){
  const axis=V(1,0,0),normal=V(),points=[],faces=[];
  const rings=samples(46,t=>[1-length+length*t,0,1]);
  for(let i=1;i<=5;i++){
    const a=i*Math.PI/12;
    rings.unshift([1-length,-Math.sin(a),Math.cos(a)]);
    rings.push([1,Math.sin(a),Math.cos(a)]);
  }
  for(const [t,offset,scale] of rings){
    const tangent=path.getTangentAt(t);
    const center=path.getPointAt(t).addScaledVector(tangent,offset*radius);
    axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
    normal.crossVectors(tangent,axis);
    const start=points.length;
    for(let j=0;j<16;j++){
      const a=j*tau/16,i=start+j,next=start+(j+1)%16;
      points.push(center.clone().addScaledVector(axis,radius*scale*Math.cos(a)).addScaledVector(normal,radius*scale*Math.sin(a)));
      if(start)faces.push(i-16,next-16,i,next-16,next,i);
    }
  }
  const last=points.length-16;
  for(let j=1;j<15;j++)faces.push(0,j+1,j,last,last+j,last+j+1);
  const geo=new T.BufferGeometry().setFromPoints(points);
  geo.setIndex(faces);geo.computeVertexNormals();
  return geo;
}

function loft(rails,depth,closed){
  const section=[[0,-.65],[.08,-1],[.92,-1],[1,-.65],[1,.65],[.92,1],[.08,1],[0,.65]];
  const points=[],indices=[],n=section.length;
  rails.forEach(([a,b],i)=>{
    const along=rails[Math.min(i+1,rails.length-1)][0].clone().sub(rails[Math.max(0,i-1)][0]);
    const axis=closed?V(0,0,1):along.cross(b.clone().sub(a)).normalize();
    section.forEach(([u,d],j)=>{
      points.push(a.clone().lerp(b,u).addScaledVector(axis,d*depth));
      if(i===rails.length-1&&!closed)return;
      const k=i*n+j,l=i*n+(j+1)%n,next=(i+1)%rails.length*n;
      indices.push(k,l,next+j,l,next+(j+1)%n,next+j);
    });
  });
  if(!closed)for(let i=1;i<n-1;i++){
    const k=points.length-n;
    indices.push(0,i+1,i,k,k+i,k+i+1);
  }
  const g=new T.BufferGeometry().setFromPoints(points);
  g.setIndex(indices);g.computeVertexNormals();return g;
}

function monocle({p,group,glass,tube,add,frame,cord,y}){
  const sign=p.monocleSide==='left'?1:-1,r=.071*p.frameSize;
  const at=(a,depth=0)=>V(sign*(.115+r*Math.cos(a)),r*Math.sin(a),.291+p.faceDistance-p.faceCurve*Math.cos(a)-depth);
  glass('Single',samples(96,t=>at(t*tau)).slice(0,-1),V(sign*.115,0,.291+p.faceDistance));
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
  const local=(x,h,z)=>V(sign*x,h-y,z).sub(pivot.position);
  // A return loop through the bail, around the nape and back across the chest.
  const low=.305-p.cordLength;
  const route=new T.CatmullRomCurve3([
    V(0,0,-.004),V(0,-.011,-.006),V(.004*sign,-.022,0),
    local(.18,.124,.273),local(.17,.034,.194),local(.135,-.016,.064),
    local(.084,-.006,-.074),local(0,-.005,-.111),local(-.09,-.01,-.076),
    local(-.126,-.032,.03),local(-.084,Math.min(-.064,low),.155),
    local(.07,Math.min(-.085,low-.04),.2),local(.14,.053,.266),
    local(.154,.143,.302),V(-.004*sign,-.022,.003),V(0,-.011,.006),V(0,0,.004)
  ],true);
  if(p.retainer==='chain'){
    const link=new T.TorusGeometry(.005,.0014,6,12);
    const count=2*Math.round(route.getLength()/.022);
    for(let i=0;i<count;i++){
      const chain=add('ChainLink',link,frame,pivot);
      chain.position.copy(route.getPointAt(i/count));chain.scale.y=1.55;
      chain.quaternion.setFromUnitVectors(V(0,1,0),route.getTangentAt(i/count));
      chain.rotateY(i%2?1.3:0);
    }
  }else{
    add('SafetyCord',new T.TubeGeometry(route,288,.0024,8,true),cord,pivot);
    tube('CordBinding',samples(42,t=>V(.0068*Math.cos(3*t*tau),-.017-.009*t,.004*Math.sin(3*t*tau))),.0018,cord,false,pivot);
  }
  const anchors=pivot.children.map(mesh=>({mesh,origin:mesh.position.clone(),rest:mesh.geometry.attributes.position.clone()}));
  group.userData.drop={pivot,anchors,angle:0,velocity:0};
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
  // Cancel pendulum motion at the nape. Only the free span carries the full swing.
  const inverse=drop.pivot.quaternion.clone().invert(),v=V(),fixed=V();
  function constrain(point){
    const weight=T.MathUtils.smoothstep(.26-point.z-drop.pivot.position.z,0,.13);
    fixed.copy(point).applyQuaternion(inverse);
    return point.lerp(fixed,weight);
  }
  for(const {mesh,origin,rest} of drop.anchors){
    if(mesh.name==='ChainLink')mesh.position.copy(constrain(v.copy(origin)));
    if(mesh.name!=='SafetyCord')continue;
    const pos=mesh.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      constrain(v.fromBufferAttribute(rest,i));pos.setXYZ(i,v.x,v.y,v.z);
    }
    pos.needsUpdate=true;
  }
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
  const surface=(x,v,d=0)=>V(x,v,.334+p.faceDistance-p.snowCurve*(x/half)**2-.013*(v/H)**2+d);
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
