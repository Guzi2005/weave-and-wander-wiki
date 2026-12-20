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
  ['bagPuff','厚度',.6,1.6,.05,1],['bagCore','花心',.8,1.15,.05,1],
  ['bagMouth','袋口',.25,1,.05,.55],['bagTail','绳长',.5,1.4,.05,1]
];
export const pouchColors=[['bagColor','花瓣','#b12b27'],['bagLining','花心','#fff0da'],['bagGreen','花萼','#609133']];
export function presetFields(id){
  const [bagStyle,,bagColor,bagLining,bagOpen]=pouchPresets.find(a=>a[0]===id)||pouchPresets[0];
  return {bagStyle,bagColor,bagLining,bagOpen};
}
const {sin,cos,PI}=Math,tau=2*PI;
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
      const shade=.52+.34*Math.abs(n.z)+.13*n.y-.07*n.x;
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
  // Five lined petals. The two faces meet at the notched seam.
  for(let k=0;k<5;k++){
    const a=k*tau/5;
    function petal(u,t){
      const b=tau*u,s=sin(PI*t),x=cos(b)*v.bagWidth*(9*(1-t)+27*s**.53*t**.36);
      const r=11+v.bagOpen*(51*t+6*s)-.009*x*x+sin(b)*s**.5*3*v.bagPuff;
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
  for(const s of [-1,1]){
    const green=v.bagGreen;
    cord('绳圈',[V(0,0,-32),V(12*s,3,-35),V(22*s,1,-43),V(13*s,-2,-43),V(0,0,-33)],.85,green);
    const x=s*34*v.bagTail,z=-34-36*v.bagTail;
    cord('抽绳',[V(s*mouth,0,-31),V(0,0,-33),V(.55*x,-6,z+10),V(x,-10,z)],.85,green);
    ball('蒂',x,-10,z,4,4,6,green);
    ball('绳端花苞',x,-10,z-5,3,3,4,'#c42b26');
    ball('蕊尖',x,-10,z-8,1.7,1.7,1.8,'#ffbd39');
  }
  ball('绳结',0,0,-33,3.5,3,3,v.bagGreen);
}
