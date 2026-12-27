import * as T from '../vendor/three/build/three.module.js';
import {makeButton} from '../experience/beads/button.js';
import {seedPoint,seedBands} from '../experience/beads/seeds.js';
import {SEED_NECKLACE} from '../experience/beads/necklace-seeds.js';
import {fabricCanvas} from './nmp-textiles.js';
const {PI,sin,cos}=Math,tau=PI*2;
const V=(...v)=>new T.Vector3(...v);
function mat(color){return new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.83})}
function textile(name){
 const m=mat('#ffffff');
 if(typeof document!=='undefined'){
  m.map=new T.CanvasTexture(fabricCanvas(name));m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=8;
 }
 return m;
}
function mesh(root,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);root.add(o);o.position.set(x,y,z);return o;
}
function panel(root,name,m,n,h,fn){
 const pos=[],uv=[],idx=[];
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/h,k=pos.length/3;
  pos.push(...fn(u,v));uv.push(u,1-v);
  if(i*j)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const obj=mesh(root,g,m);obj.name=name;return obj;
}
function cord(root,pts,r,m){
 const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
 return mesh(root,new T.TubeGeometry(curve,Math.max(6,pts.length*2),r,5),m);
}
function beadLine(root,pts,r,m){
 const geo=new T.SphereGeometry(r,8,6);
 const set=new T.InstancedMesh(geo,m,pts.length);
 pts.forEach((p,i)=>set.setMatrixAt(i,new T.Matrix4().makeTranslation(...p)));
 root.add(set);
}
export function seedGeo(bead){
 const g=new T.SphereGeometry(.5,24,16),p=g.attributes.position,colors=[];
 for(let i=0;i<p.count;i++){
  const a=seedPoint(bead,p.getX(i)*2,p.getY(i)*2,p.getZ(i)*2);
  p.setXYZ(i,...a.map(v=>v*.5));
  const {black,hilum}=seedBands(bead,2*a[0]*(bead.form?.length??1),a[1],a[2]);
  colors.push(...new T.Color(bead.color).lerp(new T.Color(bead.second),black).lerp(new T.Color('#8a5e43'),hilum).toArray());
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
export function seedGroups(root,beads){
 const types=new Map();
 return beads.map(b=>{
  const key=b.boundary>0;
  if(!types.has(key)){
   const obj=new T.InstancedMesh(seedGeo(b),new T.MeshStandardMaterial({vertexColors:true,roughness:1-b.gloss}),beads.filter(c=>(c.boundary>0)===key).length);
   obj.frustumCulled=false;root.add(obj);types.set(key,{obj,count:0});
  }
  const t=types.get(key);return [t.obj,t.count++];
 });
}
function strand(root,scale){
 const {beads}=SEED_NECKLACE,groups=seedGroups(root,beads),temp=new T.Object3D();
 const at=a=>V(.245*sin(a),.41*cos(a),0);
 const path=new T.CatmullRomCurve3(Array.from({length:100},(_,i)=>at(tau*i/100)),true);
 mesh(root,new T.TubeGeometry(path,300,.0015,5,true),mat('#382921'));
 const widths=beads.map(b=>b.size*(b.boundary?1:2)),sum=widths.reduce((a,b)=>a+b);
 let d=0;
 groups.forEach(([obj,index],i)=>{
  const t=(d+widths[i]/2)/sum;
  temp.position.copy(path.getPointAt(t));temp.quaternion.setFromUnitVectors(V(1,0,0),path.getTangentAt(t));
  temp.rotateX(i*2.2);
  const size=path.getLength()*beads[i].size/sum;
  temp.scale.set(size*(beads[i].boundary?1:2),size*scale,size*scale);
  temp.updateMatrix();obj.setMatrixAt(index,temp.matrix);d+=widths[i];
 });
}
function fringe(root,p,standalone=false){
 const button=makeButton(p.button,.00148),white=mat('#fff7e1'),chains=[],dots=[];
 const count=standalone?12:96,span=standalone?.24:tau;
 for(let i=0;i<count;i++){
  const a=(i+.5)*span/count,side=i%2===0;
  const chain=new T.Group();
  if(standalone)chain.position.set(a-.12,0,0);
  else {chain.position.set(p.rx*sin(a),p.y,p.rz*cos(a));chain.rotation.y=a}
  root.add(chain);chains.push(chain);
  const length=(side?.053:.031)*p.drop;
  const knot=button.clone();knot.position.y=-length;knot.rotation.z=PI/2;
  chain.add(knot);
  cord(chain,[[0,0,0],[0,-length*.48,.001],[0,-length,.002]],.00085,white);
  for(let j=1;j<length/.0042-1;j++)dots.push([chain,j*.0042]);
 }
 const seeds=new T.InstancedMesh(new T.SphereGeometry(.0021,6,4),white,dots.length);root.add(seeds);seeds.frustumCulled=false;
 const temp=new T.Matrix4();
 const angles=chains.map(()=>[0,0]);
 function step(dt,turn,reset){
  let active=false;
  chains.forEach((g,i)=>{
   let [a,w]=angles[i];
   if(reset)a=w=0;
   else{
    w-=T.MathUtils.clamp(turn,-.14,.14)*p.swing*14;
    const h=Math.min(.04,dt)/4;
    for(let j=0;j<4;j++){w-=(9*w+(i%2?290:176)*sin(a)/p.drop)*h;a+=w*h}
   }
   g.rotation.z=a;g.updateMatrix();angles[i]=[a,w];
   active||=Math.abs(w)+Math.abs(a)>.0001;
  });
  dots.forEach(([g,y],i)=>seeds.setMatrixAt(i,temp.makeTranslation(0,-y,.001).premultiply(g.matrix)));
  seeds.instanceMatrix.needsUpdate=true;
  return active;
 }
 step(0,0,true);root.userData.advance=step;
}
function coat(root,p){
 const dark=mat('#141017'),white=mat('#fff9ec'),red=mat('#b10d2d'),green=mat('#20735a');
 const hem=1.944-.93*p.length,rx=.355*p.width,rz=.293*p.width;
 const at=(u,v)=>{
  const a=(u-.5)*(tau-.026)+PI,t=Math.min(1,v*4),spread=1-(1-t)**1.7;
  const x=(.258+(rx-.258)*v)*sin(a),z=(.204+(rz-.204)*v)*cos(a);
  return [x*spread+.111*sin(a)*(1-spread),1.944-(1.944-hem)*v-(1-spread)*(.014+.086*Math.max(0,cos(a))**4),z*spread+.115*cos(a)*(1-spread)];
 };
 panel(root,'Atayal front and back',textile('body'),120,50,at);
 const collar=Array.from({length:101},(_,i)=>at(i/100,0));
 cord(root,collar,.012,dark);cord(root,collar.map(([x,y,z])=>[x*1.09,y+.004,z*1.09]),.0027,green);
 beadLine(root,collar.map(([x,y,z])=>[x*1.105,y-.003,z*1.105]),.0033,white);
 const metal=mat('#b28c58');metal.metalness=.57;metal.roughness=.4;
 for(const side of [-1,1]){
  const edge=Array.from({length:140},(_,i)=>at(side>0?0:1,i/139));
  cord(root,edge,.006,dark);
  beadLine(root,edge.map(([x,y,z])=>[x+side*.004,y,z+.007]),.0032,white);
  for(let j=0;j<8;j++){
   const a=side*(.09+j*.15),[x,y,z]=at(a/tau,0);
   const tip=[x*1.57,y-.055,z*1.53];
   cord(root,[[x,y,z],[x*1.33,y-.024,z*1.34],tip],.0019,dark);
   for(let k=1;k<=6;k++)mesh(root,new T.SphereGeometry(.0048,8,6),k%2?white:dark,x*(1+.09*k),y-.007*k,z*(1+.09*k));
   mesh(root,new T.SphereGeometry(.011,12,10),metal,...tip);
   mesh(root,new T.TorusGeometry(.005,.0015,5,10),metal,tip[0],tip[1]+.012,tip[2]);
   mesh(root,new T.BoxGeometry(.013,.002,.006),dark,tip[0],tip[1]-.002,tip[2]+.008);
  }
  panel(root,'AtayalSleeve'+side,textile('sleeve'),56,48,(u,v)=>{
   const a=tau*u,r=(.113-.012*v)*p.sleeve,sink=Math.exp(-16*v);
   return [side*(.15+.165*(1-(1-v)**3)+r*cos(a)*(1-sink)-.042*sink),1.854-.62*v+.055*cos(a)*(1-v)-.012*sink,.023*v+r*sin(a)*(1-.51*sink)];
  });
  cord(root,[[0,1.86,.136],[side*.135,1.726,.188],[side*.25,1.59,.126]],.0047,red);
  for(let i=0;i<18;i++)cord(root,[[side*.25,1.59,.126],[side*(.25+.004*sin(i)),1.56,.142],[side*(.258+.017*sin(i)),1.51+.008*cos(i),.15+.009*cos(i)]],.0027,i%3?red:dark);
 }
 fringe(root,{...p,y:hem,rx,rz});
}
function skirt(root,p){
 const top=1.519,d=.99*p.length;
 panel(root,'Bark pleats',textile('skirt'),p.folds*12,40,(u,v)=>{
  const a=tau*u,fold=p.folds*a;
  const r=.244+(.21*v+.066*(1-(1-v)**5))*p.width+.021*(sin(fold)+.33*sin(2*fold))*(1-.33*v);
  return [r*sin(a),top-v*d+.007*v*cos(fold),r*.82*cos(a)];
 });
 panel(root,'Fold binding',mat('#e8ce9f'),80,2,(u,v)=>[.27*sin(u*tau),top+.023-.06*v,.224*cos(u*tau)]);
 for(const side of [-1,1]){
  panel(root,'Back waist tie',mat('#dfc69d'),6,20,(u,v)=>[
   side*(.018+.112*v+.028*sin(5*v))+.045*(u-.5),top-.29*v,
   -.224-(.09*(1-(1-v)**4)+.026*v)*p.width+.013*sin(5*v)*(u-.5)]);
 }
}
function belt(root,p){
 const paper=mat('#f4e2bc');
 const h=.19*p.width;
 const at=(u,v)=>{
  const a=(u-.5)*tau*1.28+PI;
  const r=.295+.065*v+.018*u+.004*sin(a*7+v);
  return [r*sin(a),1.57-v*h+.013*sin(2*a),r*.85*cos(a)];
 };
 panel(root,'Bark waist wrap',paper,128,12,at);
 for(let i=0;i<90;i++){
  const [x,y,z]=at(i/90,1);
  cord(root,[[x,y,z],[x*1.025,y-.018,z*1.025],[x*1.06+.01*cos(i),y-.04*p.drop*(1+.23*cos(i*3)),z*1.06]],.002,paper);
 }
 for(const side of [1,-1]){
  const [x,y,z]=at(side>0?0:1,.5);
  const tail=(u,v)=>[x*(1+.19*v)+side*.05*sin(v*3)+.09*(u-.5),y-v*.36*p.length,z+.203*v+side*.04*(u-.5)];
  panel(root,'Bark ends',paper,8,14,tail);
  for(let i=0;i<16;i++){
   const [a,b,c]=tail(i/15,1);
   cord(root,[[a,b,c],[a+.006*cos(i),b-.05,c],[a+.013*sin(i),b-.115*p.drop+.016*cos(i),c+.012*cos(i)]],.003,paper);
  }
 }
}
export function buildNmp(id,options={}){
 const p={width:1,length:1,folds:18,drop:1,swing:1,sleeve:1,...options};
 const root=new T.Group();root.name=id;
 if(id==='nmp-seeds')strand(root,p.width);
 if(id==='atayal-coat')coat(root,p);
 if(id==='atayal-fringe')fringe(root,p,true);
 if(id==='bark-skirt')skirt(root,p);
 if(id==='bark-belt')belt(root,p);
 return root;
}
