import {buildBarkSkirt} from './bark-skirt.js';
import {cutCoat} from './nmp-cut.js';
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
 const button=makeButton(p.button,standalone?.00148:.00144),white=mat('#fff7e1'),chains=[],dots=[];
 const count=standalone?12:p.hanger.length,span=standalone?.24:tau;
 // The two bores and the rim are repeated meshes. Export one geometry per
 // component, even when each suspension thread has an independent swing.
 const hardware=[];
 button.updateMatrixWorld(true);
 button.traverse(o=>{
   if(!o.isMesh)return;
   const parts=new T.InstancedMesh(o.geometry,o.material,count);
   parts.frustumCulled=false;
   parts.name=o===button?'Hem buttons':'Button rims';
   const basis=new T.Matrix4().makeRotationZ(PI/2).multiply(o.matrixWorld);
   root.add(parts);hardware.push({parts,basis});
 });
 for(let i=0;i<count;i++){
  const a=(i+.5)*span/count,side=i%2===0;
  const chain=new T.Group();
  if(standalone)chain.position.set(a-.12,0,0);
  else {chain.position.set(...p.hanger[i]);chain.rotation.y=(i%40>=20?PI:0)+(p.flat?0:(i<40?-1:1)*(i%20+.5)*PI/40*(i%40>=20?-1:1))}
  chain.name="Button strand";root.add(chain);chains.push(chain);
  const length=(standalone?(side?.053:.031):(i%40>=20?.054+.003*sin(i*1.9):.029+.003*cos(i*2.2)))*p.drop;
  chain.userData.drop=length;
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
  for(const {parts,basis} of hardware){
   chains.forEach((g,i)=>parts.setMatrixAt(i,temp.makeTranslation(0,-g.userData.drop,.002).multiply(basis).premultiply(g.matrix)));
   parts.instanceMatrix.needsUpdate=true;
  }
  seeds.instanceMatrix.needsUpdate=true;
  return active;
 }
 step(0,0,true);root.userData.advance=step;
}
function belt(root,p){
 const paper=mat('#f4e2bc');
 const h=.19*p.width*(p.longBelt?23/22.5:1);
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
  const tail=(u,v)=>[x*(1+.19*v)+side*.05*sin(v*3)+.09*(u-.5),y-v*(p.longBelt?.63:.36)*p.length,z+.203*v+side*.04*(u-.5)];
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
 if(['atayal-coat','seediq-shirt'].includes(id))cutCoat(root,p,id==='seediq-shirt',{panel,cord,mesh,mat,fringe,beadLine});
 if(id==='atayal-fringe')fringe(root,p,true);
 if(id==='bark-skirt')buildBarkSkirt(root,p,panel);
 if(id==='bark-belt')belt(root,p);
 return root;
}
