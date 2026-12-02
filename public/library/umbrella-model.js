import * as T from '../vendor/three/build/three.module.js';

export const umbrellaDefaults={length:1.12,height:1.95,angle:77,curve:.10,scallop:.32,channel:.035,ribs:10,ribRadius:.007,strutRadius:.005,shaftRadius:.018,joint:.48,strutRatio:.58,tip:.04,cloth:'#e5b847',bamboo:'#ae803f',wood:'#805628'};
export const umbrellaSpecs=[
 ['length','伞骨长度',.75,1.4,.01],['height','伞柄高度',1.7,2.5,.01],
 ['angle','展开角度',65,82,1],['curve','伞骨弯曲',.03,.16,.005],
 ['scallop','边缘内凹',.1,.5,.01],['channel','布面凹槽',0,.06,.002],
 ['ribRadius','伞骨粗细',.004,.012,.001],['strutRadius','撑骨粗细',.003,.008,.001],
 ['shaftRadius','伞柄粗细',.012,.026,.001],['joint','撑骨接点',.4,.55,.01],
 ['strutRatio','撑骨长度比',.57,.7,.01],['tip','露出骨尖',.02,.07,.005]
];
export const ribStops=[8,10,12,16];
export function normaliseUmbrella(input={}){
 const p={...umbrellaDefaults};
 for(const [key,,min,max,step] of umbrellaSpecs){const n=Number(input[key]);if(input[key]!==''&&Number.isFinite(n))p[key]=Number(Math.max(min,Math.min(max,min+Math.round((n-min)/step)*step)).toFixed(6));}
 if(Number.isFinite(Number(input.ribs)))p.ribs=ribStops.reduce((a,b)=>Math.abs(b-input.ribs)<Math.abs(a-input.ribs)?b:a);
 for(const key of ['cloth','bamboo','wood'])if(/^#[\da-f]{6}$/i.test(input[key]||''))p[key]=input[key];
 return p;
}
export function umbrellaFrame(input={},opening=1){
 const p=normaliseUmbrella(input),o=Math.max(0,Math.min(1,opening));
 // Radially separated pivots leave room for the shaft, folded cloth and rods.
 const hub=Math.max(.055,p.shaftRadius+.032,p.ribRadius*p.ribs/Math.PI+.02,(p.strutRadius+.002)/Math.sin(Math.PI/p.ribs)+.018);
 const theta=T.MathUtils.degToRad(8+(p.angle-8)*o),gap=p.ribRadius*2+.012;
 const radial=(r,y,a)=>new T.Vector3(r*Math.cos(a),y,r*Math.sin(a));
 function rib(t,a){return radial(hub+p.length*t*Math.sin(theta),p.height-p.length*t*Math.cos(theta)-p.curve*t*t*o,a);}
 function cloth(t,u,a){
   const b=a+2*Math.PI/p.ribs;
   const offset=angle=>radial(gap*Math.cos(theta),gap*Math.sin(theta),angle);
   const left=rib(t,a).add(offset(a)),right=rib(t,b).add(offset(b));
   const point=left.clone().lerp(right,u),half=left.distanceTo(right)/2;
   const sag=half*p.scallop*t*t*o;
   let arc=0;
   if(sag>1e-9){const radius=(half*half+sag*sag)/(2*sag),x=(2*u-1)*half;arc=Math.max(0,Math.sqrt(Math.max(0,radius*radius-x*x))-(radius-sag));}
   const profile=4*u*(1-u),fold=.065*Math.sin(Math.PI*t)*profile*(1-o);
   point.add(radial(fold-arc,-p.channel*t*o*profile,a+Math.PI/p.ribs));
   return point;
 }
 const joint=rib(p.joint,0);joint.y-=p.ribRadius*2+.012;
 const runnerRadius=hub-.018,rodLength=p.length*p.strutRatio;
 const runnerY=joint.y-Math.sqrt(rodLength**2-(joint.x-runnerRadius)**2);
 return {p,o,hub,theta,gap,rib,cloth,joint,runnerRadius,runnerY,rodLength,radial};
}

export function umbrellaGeometry(input={},opening=1){
 const f=umbrellaFrame(input,opening),{p,rib,cloth,radial}=f;
 const positions=[],indices=[],groups=[];
 const vertex=v=>{positions.push(v.x,v.y,v.z);return positions.length/3-1;};
 function tube(a,b,r,material,sides=8){
   const axis=b.clone().sub(a).normalize();let u=axis.clone().cross(new T.Vector3(0,1,0));
   if(u.length()<.01)u=axis.clone().cross(new T.Vector3(1,0,0));u.normalize();const v=axis.clone().cross(u),start=positions.length/3,indexStart=indices.length;
   for(const center of [a,b])for(let i=0;i<sides;i++)vertex(center.clone().addScaledVector(u,r*Math.cos(i*2*Math.PI/sides)).addScaledVector(v,r*Math.sin(i*2*Math.PI/sides)));
   for(let i=0;i<sides;i++){const j=(i+1)%sides;indices.push(start+i,start+sides+i,start+j,start+j,start+sides+i,start+sides+j);}
   for(let i=1;i<sides-1;i++)indices.push(start,start+i+1,start+i,start+sides,start+sides+i,start+sides+i+1);
   groups.push({start:indexStart,count:indices.length-indexStart,materialIndex:material});
 }
 tube(radial(0,0,0),radial(0,p.height+.08,0),p.shaftRadius,2,12);
 tube(radial(0,.03,0),radial(0,.28,0),p.shaftRadius*1.25,3,12);
 // Hollow annular hubs. No solid sleeve intersects the exposed centre shaft.
 function ring(y,r,width){
   const start=positions.length/3,indexStart=indices.length,sides=32;
   for(const [radius,level] of [[r,y-width/2],[r,y+width/2],[p.shaftRadius+.002,y+width/2],[p.shaftRadius+.002,y-width/2]])for(let j=0;j<sides;j++)vertex(radial(radius,level,j*2*Math.PI/sides));
   for(let k=0;k<4;k++)for(let j=0;j<sides;j++){const a=start+k*sides+j,b=start+k*sides+(j+1)%sides,c=start+(k+1)%4*sides+j,d=start+(k+1)%4*sides+(j+1)%sides;indices.push(a,c,b,b,c,d);}
   groups.push({start:indexStart,count:indices.length-indexStart,materialIndex:3});
 }
 ring(f.runnerY,f.runnerRadius+.008,.055);ring(p.height-.015,f.hub+.006,.05);
 for(let i=0;i<p.ribs;i++){
   const a=i*2*Math.PI/p.ribs;
   for(let j=0;j<24;j++)tube(rib(j/24,a),rib((j+1)/24,a),p.ribRadius*(1-.28*j/24),2);
   const end=rib(1,a),direction=end.clone().sub(rib(.96,a)).normalize();
   tube(end,end.clone().addScaledVector(direction,p.tip),p.ribRadius*.7,2);
   const hinge=rib(p.joint,a);hinge.y-=p.ribRadius*2+.012;
   tube(radial(f.runnerRadius,f.runnerY,a),hinge,p.strutRadius,3);
   tube(hinge,rib(p.joint,a),p.strutRadius,3);
   const start=positions.length/3,indexStart=indices.length,rows=24,cols=16;
   for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++)vertex(cloth(r/rows,c/cols,a));
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const v=start+r*(cols+1)+c;indices.push(v,v+cols+1,v+1,v+1,v+cols+1,v+cols+2);}
   groups.push({start:indexStart,count:indices.length-indexStart,materialIndex:i%2});
 }
 // Oilcloth top cap joins the panel roots around the central wooden finial.
 const start=positions.length/3,indexStart=indices.length;
 const peak=vertex(radial(p.shaftRadius,p.height+f.gap+.015,0));
 for(let i=0;i<=p.ribs*16;i++)vertex(cloth(0,(i%16)/16,Math.floor(i/16)*2*Math.PI/p.ribs));
 for(let i=0;i<p.ribs*16;i++)indices.push(peak,start+1+i,start+2+i);
 groups.push({start:indexStart,count:indices.length-indexStart,materialIndex:0});
 const ordered=[],merged=[];
 for(let materialIndex=0;materialIndex<4;materialIndex++){
   const start=ordered.length;
   for(const group of groups)if(group.materialIndex===materialIndex)for(let j=group.start;j<group.start+group.count;j++)ordered.push(indices[j]);
   merged.push({start,count:ordered.length-start,materialIndex});
 }
 return {positions:new Float32Array(positions),indices:new Uint32Array(ordered),groups:merged};
}
export function buildUmbrella(input={},opening=1){
 const p=normaliseUmbrella(input),raw=umbrellaGeometry(p,opening),geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(raw.positions,3));geometry.setIndex(new T.BufferAttribute(raw.indices,1));
 for(const group of raw.groups)geometry.addGroup(group.start,group.count,group.materialIndex);
 geometry.computeVertexNormals();
 const colors=[p.cloth,new T.Color(p.cloth).multiplyScalar(.97),p.bamboo,p.wood];
 const mesh=new T.Mesh(geometry,colors.map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})));mesh.name='YiYellowUmbrella';
 const root=new T.Group();root.name='Umbrella';root.add(mesh);return root;
}
export function updateUmbrella(root,input,opening){
 const next=buildUmbrella(input,opening);
 root.traverse(part=>{part.geometry?.dispose();if(Array.isArray(part.material))part.material.forEach(m=>m.dispose());});
 root.clear();root.add(next.children[0]);
}
