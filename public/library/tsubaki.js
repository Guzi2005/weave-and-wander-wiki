import * as T from '../vendor/three/build/three.module.js';

export const pouchId='tsubaki-bag';
export const pouchPresets=[
  ['stripe','红条纹','#b12b27','#fff0da',.82],
  ['sprig','红碎花','#c42027','#fbe8cb',.94],
  ['pink','粉色','#ed98ae','#fff0db',.74],
  ['red','朱红','#dc2627','#fff4de',.58],
  ['rim','白底红边','#fff0e3','#ffe6ce',1.08]
];
export const pouchControls=[
  ['bagOpen','开度',.4,1.2,.02,.82],['bagWidth','瓣宽',.8,1.25,.05,1],
  ['bagBud','花苞',.7,1.6,.05,1],['bagPuff','充棉',.6,2.4,.05,1],['bagCore','花心',.8,1.15,.05,1],
  ['bagMouth','袋口',.25,1,.05,.55],['bagTail','绳长',.5,1.4,.05,1]
];
export const pouchColors=[['bagColor','花瓣','#b12b27'],['bagLining','花心','#fff0da'],['bagGreen','花萼','#609133']];
export function presetFields(id){
  const [bagStyle,,bagColor,bagLining,bagOpen]=pouchPresets.find(a=>a[0]===id)||pouchPresets[0];
  return {bagStyle,bagColor,bagLining,bagOpen};
}
const {sin,cos,PI,abs}=Math,tau=2*PI;
const V=(x,y,z)=>new T.Vector3(x,y,z);
function surface(uCount,vCount,point){
  const xyz=[],indices=[];
  for(let j=0;j<=vCount;j++)for(let i=0;i<=uCount;i++){
    xyz.push(...point(i/uCount,j/vCount).toArray());
    if(i&&j){
      const k=j*(uCount+1)+i,a=k-uCount-2;
      indices.push(a,a+1,k,a,k,k-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(indices);g.computeVertexNormals();
  return g;
}
export function updatePouch(root,d){
  const v=presetFields(d.bagStyle);
  for(const a of [...pouchControls,...pouchColors])v[a[0]]=d[a[0]]??v[a[0]]??a.at(-1);
  const key=JSON.stringify(v);
  if(root.userData.shapeKey===key)return;
  root.userData.shapeKey=key;
  root.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}});
  root.clear();
  const body=new T.Group();
  body.rotation.x=-.64;body.position.y=.004;
  body.scale.setScalar(.00148);
  root.add(body);
  function sew(name,g,color,pattern){
    const {position,normal}=g.attributes,colors=[];
    for(let i=0;i<position.count;i++){
      const n=V(0,0,0).fromBufferAttribute(normal,i);
      const fold=name.startsWith('花瓣')?Math.abs(sin(tau*(i%97)/96)):1;
      const shade=(.56+.32*Math.abs(n.z)+.13*n.y-.09*n.x)*(.79+.21*fold**.4+.035*sin(i*317)*cos(i*61));
      const c=new T.Color(pattern?.(i,position)||color).multiplyScalar(shade);
      colors.push(c.r,c.g,c.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    mesh.name=name;body.add(mesh);return mesh;
  }
  function cord(name,points,r,color){
    return sew(name,new T.TubeGeometry(new T.CatmullRomCurve3(points),48,r,7,false),color);
  }
  function ball(name,x,y,z,w,h,l,color){
    return sew(name,new T.SphereGeometry(1,18,12).scale(w,h,l).translate(x,y,z),color);
  }
  const expFold=t=>Math.exp(-(((t-.19)/.2)**2));
  // Five lined petals. The two faces meet at the notched seam.
  for(let k=0;k<5;k++){
    const a=k*tau/5;
    function petal(u,t){
      const b=tau*u,s=sin(PI*t),x=cos(b)*v.bagWidth*(9*(1-t)+27*s**.53*t**.36);
      const r=11+v.bagOpen*(51*t+6*s)-.009*x*x+sin(b)*s**.55*4.7*v.bagPuff*(1-.18*cos(6*PI*u)*expFold(t));
      const z=-21+Math.sqrt(65**2-(v.bagOpen*43)**2)*t+6*s-4*t**7*Math.exp(-x*x/18)+x*.14;
      return V(r*sin(a)+x*cos(a),r*cos(a)-x*sin(a),z);
    }
    const motif=(i,p)=>{
      const u=i%97/96,t=Math.floor(i/97)/90;
      if(v.bagStyle==='rim'&&(u<.55||t>.963||u>.95))return '#c81f30';
      const x=p.getX(i),y=p.getY(i);

      if(v.bagStyle==='sprig'&&k%2===0){
        const X=x-14*Math.round(x/14),Y=y-14*Math.round(y/14);
        if(Math.hypot(X,Y)<2.4+1.2*cos(5*Math.atan2(Y,X)))return '#fff0cd';
      }
    };
    sew('花瓣'+(k+1),surface(96,90,petal),v.bagColor,motif);
    if(v.bagStyle==='stripe'){
      for(const offset of [.16,.26,.39,.46,.71,.83]){
        cord('织纹',Array.from({length:35},(_,i)=>{
          const t=.03+.95*i/34;
          return petal(.5+offset*.5+.01*sin(10*t+offset*8),t);
        }),.32,'#f5c99a');
      }
    }
    for(const t of [0,1])cord('瓣缘',Array.from({length:21},(_,i)=>petal(i/40,t)),.55,v.bagStyle==='rim'?'#c81f30':v.bagColor);
  }
  const core=v.bagCore*.9;
  function ring(name,color,profile){
    sew(name,surface(100,36,(u,t)=>{
      const a=tau*u,[r,z]=profile(a,t);
      return V(r*cos(a),r*sin(a),z);
    }),color);
  }
  ring('束褶花心',v.bagLining,(a,t)=>[core*(10+9*sin(PI*t)**.65+1.4*t*cos(18*a)),-19+48*t]);
  ball('蕊底',0,0,28,11*core,11*core,3,'#e99819');
  for(let i=0;i<55;i++){
    const a=i*2.4,r=Math.sqrt(i)*1.27*core;
    ball('卷蕊',r*cos(a),r*sin(a),31+sin(i),1.7,1.6,2.3,i%3?'#ffcd37':'#efaa1b');
  }
  const mouth=10*v.bagMouth;
  ring('内袋','#f3dec1',(a,t)=>[mouth*t,-22-9*t]);
  ring('绳道',v.bagGreen,(a,t)=>[mouth+2+2*cos(tau*t)+.65*cos(22*a),-31+3*sin(tau*t)]);
  ring('褶萼',v.bagGreen,(a,t)=>[mouth+2+(12-mouth+4*sin(PI*t)+2*cos(15*a))*t,-31+t*(14+6*cos(5*a))]);
  const ends=[];
  for(const s of [-1,1]){
    const green=v.bagGreen;
    cord('绳圈',[V(0,0,-32),V(12*s,3,-35),V(22*s,1,-43),V(13*s,-2,-43),V(0,0,-33)],.85,green);
    cord('穿绳',[V(s*mouth,0,-31),V(s*mouth,-2,-33),V(0,0,-33)],.88,green);
    const anchor=V(0,0,-33);
    const tail=cord('抽绳',[anchor,V(s*16,-6,-53),V(s*28,-12,-74)],.84,green);
    const bud=new T.Group();
    bud.name='花苞坠';bud.scale.setScalar(v.bagBud);body.add(bud);
    const silk=v.bagStyle==='rim'?'#ca2534':v.bagColor;
    // Gathered collar with overlapping pointed sepals around a rolled bud.
    bud.add(ball('绳端花苞',0,0,-8,4.4,4.4,5.7,silk));
    for(let k=0;k<5;k++){
      const phase=k*tau/5;
      const leaf=surface(14,16,(u,t)=>{
        const a=phase+(u-.5)*(1.68-1.42*t*t)+.48*t;
        const r=1.35+4.1*sin(PI*t*.83)+.5*sin(PI*u)*sin(PI*t);
        return V(r*cos(a),r*sin(a),-t*(8.6+1.5*sin(PI*u)));
      });
      bud.add(sew('苞萼'+k,leaf,green));
      const angle=phase+.26;
      bud.add(ball('蕊穗',1.35*cos(angle),1.35*sin(angle),-13.2,.86,.86,1.6,'#ffc84a'));
    }
    for(let j=0;j<3;j++)bud.add(sew('扎线',new T.TorusGeometry(1.65+.22*j,.4,6,20).translate(0,0,-j*.55),green));
    ends.push(dangle(s,body,tail,bud,anchor,v.bagTail));
  }
  root.userData.advance=(dt,turn=0,reset=false)=>{
    body.updateWorldMatrix(true,false);
    let moved=false;
    for(const solve of ends)if(solve(dt,turn,reset))moved=true;
    return moved;
  };
  root.userData.advance(0,0,true);
  ball('绳结',0,0,-33,3.5,3,3,v.bagGreen);
}

// Damped angular links in the local frame. Segment lengths never stretch.
function dangle(side,body,tail,bud,anchor,length){
  const down=V(0,0,-1),q=new T.Quaternion(),last=new T.Vector3();
  const links=Array.from({length:6},(_,i)=>({a:side*(.9-.06*i),v:0,b:.18,w:0}));
  let ready=false;
  return (dt,turn,reset)=>{
    const inv=body.getWorldQuaternion(q).invert();
    const gravity=V(0,-1,0).applyQuaternion(inv);
    const here=body.localToWorld(anchor.clone());
    const delta=here.clone().sub(last).applyQuaternion(inv);
    last.copy(here);
    const impulse=reset||!ready?0:T.MathUtils.clamp(turn*3+delta.x*30,-2.4,2.4);
    ready=true;
    const step=Math.min(dt,.05)/4;
    let speed=0;
    const points=[anchor.clone()];
    for(let i=0;i<links.length;i++){
      const l=links[i],parent=links[i-1];
      const target=side*(.86-.124*i)+gravity.x*.48;
      const tilt=T.MathUtils.clamp(.99-.19*gravity.y-.038*i,.78,1.25);
      if(reset){l.a=target;l.b=tilt;l.v=l.w=0}
      l.v-=impulse*(1+i*.23);
      for(let j=0;j<4;j++){
        const k=105-i*10;
        l.v+=step*(k*(target-l.a)+22*(parent?parent.a-side*.124-l.a:0)-5*l.v);
        l.w+=step*(k*(tilt-l.b)-5*l.w);
        l.a=T.MathUtils.clamp(l.a+step*l.v,-1.4,1.4);
        l.b+=step*l.w;
      }
      speed=Math.max(speed,abs(l.v),abs(l.w));
      const dir=V(sin(l.a),-sin(l.b)*cos(l.a),-cos(l.b)*cos(l.a));
      points.push(points.at(-1).clone().addScaledVector(dir,9*length));
      if(i===links.length-1){
        bud.position.copy(points.at(-1));
        bud.quaternion.setFromUnitVectors(down,dir);
      }
    }
    if(!reset&&speed<.001)return false;
    const path=new T.CatmullRomCurve3(points);
    const frames=path.computeFrenetFrames(48,false);
    const p=tail.geometry.attributes.position;
    for(let i=0;i<=48;i++){
      const c=path.getPointAt(i/48);
      for(let j=0;j<=7;j++){
        const a=tau*j/7;
        const x=c.clone().addScaledVector(frames.normals[i],-.84*cos(a)).addScaledVector(frames.binormals[i],.84*sin(a));
        p.setXYZ(i*8+j,x.x,x.y,x.z);
      }
    }
    p.needsUpdate=true;tail.geometry.computeVertexNormals();tail.geometry.computeBoundingSphere();
    return true;
  };
}
