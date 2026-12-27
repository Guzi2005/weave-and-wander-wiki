import * as T from '../vendor/three/build/three.module.js';
const {sin,cos,PI,exp,sqrt}=Math,tau=2*PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const skirtId='ua-tucked-skirt', beltId='kraika';
export const styles=['条纹 · 散穗','酒红 · 束穗','米白 · 毛球','教材 · 两侧留垂'];
export const fields={
 uaLength:['裙长',.86,1.14,.01,1],uaFull:['摆宽',.8,1.2,.01,1],uaGather:['腰褶数',24,68,1,48],
 uaLevel:['饰带位置',.55,.8,.01,.7],uaAbove:['上排横折',0,3,1,2],uaBelow:['下排横折',0,3,1,2],
 uaDepth:['折深',.005,.021,.001,.013],uaGap:['折距',.026,.045,.001,.034],
 uaWidth:['带宽',.75,1.22,.01,1],uaTail:['留垂长度',.6,1.13,.01,1],uaBias:['左右长差',-.24,.24,.01,.14],
 uaSpread:['两端间距',.8,1.12,.01,1],uaSwing:['摆动',0,1.6,.01,1]
};
export function settings(d={}){
 const p={uaBlack:d.uaBlack==='black'?'black':'green',uaTie:String(clamp(Math.round(+d.uaTie||0),0,3))};
 for(const [k,[,a,b,step,v]] of Object.entries(fields)){
  const x=clamp(Number.isFinite(+d[k])?+d[k]:v,a,b);
  p[k]=step===1?Math.round(x):x;
 }
 return p;
}
function surface(parent,name,color,n,m,at){
 const geo=new T.BufferGeometry(),pos=[],uv=[],idx=[];
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
  const k=i*(n+1)+j;pos.push(...at(j/n,i/m,i,j));uv.push(j/n,1-i/m);
  if(i&&j)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.88,side:T.DoubleSide}));
 mesh.name=name;parent.add(mesh);return mesh;
}
const waist=1.52;
function radius(p,a,t){
 const q=p.uaGather*a+.48*sin(7*a)+.21*sin(13*a),w=13*a+.7*sin(5*a)+.37*cos(9*a+t*3);
 return .256+p.uaFull*(.23*t+.112*(1-exp(-7*t)))+(.014*sin(q)+.004*cos(2*q))*exp(-4*t)
 +(.026*sin(w)+.009*sin(2*w+.4)+.013*cos(8*a+t))*Math.min(1,t*5);
}
function skirt(root,p){
 const dark=p.uaBlack==='black',fabric=dark?'#262329':'#296257',length=1.09*p.uaLength;
 const bands=dark?[-.019,.019]:[0],width=dark?.017:.024,rows=[[0,0]],axis=p.uaLevel*length;
 // Traverse the cloth in material order. Each tuck returns to its stitch line.
 for(const side of [-1,1]){
  const count=side<0?p.uaAbove:p.uaBelow;
  for(let j=0;j<count;j++){
   const y=axis+side*((dark?.049:.036)+(side<0?count-1-j:j)*p.uaGap),d=p.uaDepth;
   rows.push([y-.002,0],[y,.006],[y+d-.002,.009],[y+d,.007],[y+d-.001,.004],[y,.002],[y,0]);
  }
  if(side<0)for(const b of bands)rows.push([axis+b-width/2,0],[axis+b+width/2,0]);
 }
 rows.push([length,0],[length+.002,-.004],[length-.035,-.007]);
 const point=(u,y,offset)=>{
  const a=tau*u,t=y/length,r=radius(p,a,t)+offset;
  return [r*sin(a),waist-y+t*(.013*sin(a*6)+.007*cos(a*13)+.009*cos(3*a)),.82*r*cos(a)];
 };
 const samples=[];
 for(const row of rows){
  const prev=samples.at(-1);
  if(prev)for(let y=prev[0]+.019;y<row[0]-.004;y+=.019)samples.push([y,0]);
  samples.push(row);
 }
 surface(root,'Gathered panels',fabric,336,samples.length-1,(u,v,i)=>point(u,...samples[i]));
 for(const b of bands){
  const ribbon=surface(root,'Applied ribbon',dark?'#d01632':'#98133e',336,4,(u,v)=>point(u,axis+b+(v-.5)*width,.003+.002*sin(PI*v)));
  ribbon.material.roughness=.38;
 }
 surface(root,'Waist facing',fabric,96,2,(u,v)=>[.276*sin(tau*u),waist+.023-.058*v,.229*cos(tau*u)]);
}
function fringe(root,style,w,color){
 const balls=style===2,loose=style===0,n=loose?43:5;
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:1});
 for(let i=0;i<n;i++){
  const x=w*((i+.5)/n-.5),h=loose?.092+.012*sin(i*23):.085+.011*cos(i*4);
  const c=loose?['#de3c33','#d4934c','#a82942','#88994d'][i%4]:color;
  const end=new T.Group();end.position.x=x;root.add(end);
  for(let k=0;k<(loose?1:2);k++){
   const strand=surface(end,'Warp',balls&&k?'#342834':c,5,loose?4:32,(u,v)=>{
    const a=36*v+PI*k,r=loose?.0013:.0023;
    return [r*cos(tau*u)+(loose?.006*sin(i)*v*v:r*cos(a)),-h*v,r*sin(tau*u)+(loose?.005*cos(i)*v:r*sin(a))];
   });strand.material.roughness=1;
  }
  if(balls){
   const ball=new T.Mesh(new T.IcosahedronGeometry(.018,3),mat(color));
   const pos=ball.geometry.attributes.position;
   for(let j=0;j<pos.count;j++){
    const v=new T.Vector3().fromBufferAttribute(pos,j);
    v.multiplyScalar(1+.05*sin(721*v.x+419*v.y+819*v.z)).toArray(pos.array,j*3);
   }
   ball.position.y=-h;end.add(ball);
  }else if(!loose){
   surface(end,'Bound fringe',color,32,10,(u,v)=>{
    const r=(.006+.012*v+.003*sin(PI*v)+.0015*cos(15*tau*u))*(1+.21*cos(11*v));
    return [r*sin(tau*u),-h-.075*v+.003*cos(11*tau*u)*v,r*cos(tau*u)];
   });
  }
 }
}

function cubic(t,a,b,c,d){
 const v=(c-a)/2,w=(d-b)/2;
 return b+t*(v+t*(3*(c-b)-2*v-w+t*(2*(b-c)+v+w)));
}
function belt(root,p,stage){
 const mode=+p.uaTie,flat=mode===2,book=mode===3,thin=mode===0;
 const w=(thin?.089:flat?.159:.128)*p.uaWidth,color=['#63222b','#661d37','#ebdcad','#284568'][mode];
 const rows=[],moving=[],ends=[],cols=24;
 // The weft direction rotates from horizontal in a tail to vertical on the waist.
 const half=(s)=>{
  const a=(flat?.46:book?.94:.62)*p.uaSpread*s,span=p.uaBias;
  const len=(.61-s*span/2)*p.uaTail,start=waist-.088;
  const tail=[];
  for(let i=0;i<=36;i++){
   const t=i/36;
   tail.push({s,t,a,y:start-len*t,len});
  }
  const turn=[];
  const height=flat?.135:thin&&s>0?.041:.103;
  const keys=[
   [a,-.088,.062,0,1],[a,-.015,.015,0,.99],[a,height-.02,.014,0,.92],
   [a,height,.025,0,.9],[a,height-.012,.041,.12,.91],
   [a*.92,.042,.05,.45,.83],[a*.78,-.013,.056,.93,.74],
   [a*.51,-.026,.062,1.33,.72],[a*.18,-.018,.065,1.54,.79]
  ];
  if(flat)keys.splice(5,4,[a,.037,.036,.62,.88],[a*1.22,-.012,.042,1.35,.91],[s*.88,-.014,.043,1.55,1],[s*1.32,-.011,.05,1.57,1]);
  if(book)keys.splice(2,7,[a,.048,.021,0,1],[a,.084,.052,.35,.9],[a*.8,.045,.075,1,.9],[a*.45,0,.069,1.5,1]);
  for(let i=0;i<keys.length-1;i++)for(let j=0;j<6;j++){
   const [angle,y,r,b,f]=keys[i].map((v,k)=>cubic(j/6,keys[Math.max(i-1,0)][k],v,keys[i+1][k],keys[Math.min(i+2,keys.length-1)][k]));
   turn.push({s,a:angle,y:waist+y,r,b,f});
  }
  return {tail,turn,last:keys.at(-1)};
 };
 const L=half(-1),R=half(1);
 rows.push(...L.tail.slice(1).reverse(),...L.turn);
 const laps=flat||book?1:2;
 for(let i=0;i<=144*laps;i++){
  const u=i/(144*laps),a=L.last[0]+(tau*laps+R.last[0]-L.last[0])*u;
  const front=exp(-19*(1-cos(a-(thin?.25:0)))),pinch=flat||book?0:front;
  rows.push({a,y:waist-.011+.018*sin(a)+(.078*(u-.5)+.037*sin(4*a))*pinch,
   r:.051+.022*sin(PI*u)+.015*u+.027*pinch*sin(6*a+u*4),b:PI/2+.79*pinch*sin(6*a+u*3),s:1,f:1-.48*pinch});
 }
 rows.push(...R.turn.reverse(),...R.tail.slice(1));
 const swing=[0,0],velocity=[0,0];
 function vertex(row,u){
  const {s,t,y,a,r,b,f}=row,h=(u-.5)*w;
  if(t!==undefined){
   const v=clamp((waist-y)/(1.09*p.uaLength),0,1),angle=a*(flat?.32:.335)/Math.max(.33,radius(p,a,v))+s*.058*t+.015*sin(4*t+s)+swing[s>0?1:0]*t*t;
   const radius0=radius(p,angle,v),theta=angle+h/radius0;
   const rr=Math.max(radius0,radius(p,theta,v))+.022+.028*sin(PI*t)+.008*t+.004*cos(2*PI*u+t*3);
   return [rr*sin(theta),y+.024*t*t*Math.abs(swing[s>0?1:0]),.82*rr*cos(theta)];
  }
  const angle=a+h*cos(b)/.32;
  const rr=.27+r+.004*cos(tau*u)+.007*sin(PI*u)+.004*sin(3*angle+u);
  return [rr*sin(angle),y+h*sin(b)*f,.84*rr*cos(angle)];
 }
 const band=surface(root,'Continuous kraika',color,cols,rows.length-1,(u,v,i)=>vertex(rows[i],u));
 const geo=band.geometry,pos=geo.attributes.position;
 for(let i=0;i<rows.length;i++)if(rows[i].t!==undefined)moving.push(i);
 // Woven selvages follow the transverse coordinate even at the tucked ends.
 if(thin||flat||book){
  const colors=[];
  for(let i=0;i<rows.length;i++)for(let j=0;j<=cols;j++){
   const k=Math.min(j,cols-j);
   const c=thin?['#461d23','#b04240','#e7b879','#77152a','#57242d','#d26c47'][k%6]:
    (k===2||k===4)&&(i%3!==0)?(flat?'#282029':'#c09947'):color;
   colors.push(...new T.Color(c).toArray());
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));band.material.vertexColors=true;band.material.color.set(0xffffff);
 }
 for(const i of [0,rows.length-1]){
  const g=new T.Group();root.add(g);fringe(g,mode,w,color);ends.push(g);
 }
 const end=[36,36+L.turn.length+144*laps,rows.length-37,rows.length-1][stage-1]??rows.length-1;
 geo.setDrawRange(0,end*cols*6);ends[1].visible=stage===4;
 function move(dt,turn,reset){
  let active=false;
  for(let j=0;j<2;j++){
   if(reset)swing[j]=velocity[j]=0;
   const t=Math.min(.035,dt),acc=-32*swing[j]-6*velocity[j]-clamp((turn||0)/Math.max(.001,dt),-3,3)*p.uaSwing*(j?3:4);
   velocity[j]+=acc*t;swing[j]=clamp(swing[j]+velocity[j]*t,-.32,.32);
   if(Math.abs(velocity[j])+Math.abs(swing[j])>.0001)active=true;
  }
  if(!active&&!reset)return false;
  for(const i of moving)for(let j=0;j<=cols;j++)pos.setXYZ(i*(cols+1)+j,...vertex(rows[i],j/cols));
  pos.needsUpdate=true;geo.computeVertexNormals();
  ends.forEach((g,j)=>{
   const row=rows[j?rows.length-1:0];
   g.position.set(...vertex(row,.5));

   g.children.forEach((o,k)=>{
    o.position.set(...vertex(row,(k+.5)/g.children.length)).sub(g.position);
    o.rotation.z=swing[j]+velocity[j]*.08+.052*sin(13*k)+velocity[j]*.06*cos(k);
   });
  });
  return active;
 }
 move(0,0,true);root.userData.advance=move;
}
export function uaDress(id,d={},stage=4){
 const group=new T.Group(),p=settings(d);group.name=id;
 if(id===skirtId)skirt(group,p);else belt(group,p,stage);
 return group;
}
