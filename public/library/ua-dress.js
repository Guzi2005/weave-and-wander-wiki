import {stripeRows,stripeLength,warp,warpWidths,repeats} from '../experience/flat-cut/ua-cut.js';
import {drawings,paintBand,wovenId,openBelt} from './woven-belt.js';
import {layBand,simulate} from './kraika-cloth.js';
import * as T from '../vendor/three/build/three.module.js';
const {sin,cos,PI,exp,sqrt}=Math,tau=2*PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const skirtId='ua-tucked-skirt', beltId='kraika';
export const styles=['偏交叉 · 散穗','中央收拢 · 束穗','平覆 · 毛球','教材 · 两侧留垂','自由打结'];
export const fields={
 uaLength:['裙长',.86,1.14,.01,1],uaFull:['摆宽',.8,1.2,.01,1],uaGather:['腰褶数',24,68,1,48],
 uaLevel:['饰带位置',.55,.8,.01,.7],uaAbove:['上排横折',0,3,1,2],uaBelow:['下排横折',0,3,1,2],
 uaDepth:['折深',.005,.021,.001,.013],uaGap:['折距',.026,.045,.001,.034],
 uaWidth:['带宽',.75,1.22,.01,1],uaTail:['留垂长度',.6,1.13,.01,1],uaBias:['左右长差',-.24,.24,.01,.14],
 uaSpread:['两端间距',.8,1.12,.01,1],uaSwing:['摆动',0,1.6,.01,1],
 uaBend:['弯曲硬度',0,1,.01,.56],uaElastic:['拉伸弹性',0,1,.01,.18],
 uaThickness:['带厚',.005,.016,.001,.009],uaFriction:['摩擦系数',.05,1,.01,.67]
};
export function settings(d={}){
 const p={uaWeave:/^[a-z0-9]{1,32}$/i.test(d.uaWeave||'')?d.uaWeave:'auto',uaBlack:d.uaBlack==='black'?'black':'green',uaTie:String(clamp(Math.round(+d.uaTie||0),0,4))};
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
export function radius(p,a,t){
 const q=p.uaGather*a+.48*sin(7*a)+.21*sin(13*a),w=13*a+.7*sin(5*a)+.37*cos(9*a+t*3);
 return .256+p.uaFull*(.23*t+.112*(1-exp(-7*t)))+(.014*sin(q)+.004*cos(2*q))*exp(-4*t)
 +(.026*sin(w)+.009*sin(2*w+.4)+.013*cos(8*a+t))*Math.min(1,t*5);
}
// Each ring carries angular inertia and radial stretch. The waist is
// fixed. Adjacent rings transmit twist and share a damped restoring force.
function skirtMotion(root,length){
 const N=18,field=()=>new Float64Array(N+1);
 const angle=field(),speed=field(),flare=field(),out=field(),cs=field(),sn=field();
 const meshes=[];
 root.traverse(o=>{
  if(!o.isMesh||o.name==='Waist facing')return;
  const g=o.geometry,attr=g.attributes.position,base=attr.array.slice(),ring=new Float32Array(attr.count);
  for(let j=0;j<ring.length;j++)ring[j]=attr.getY(j)>=waist-1e-6?0:clamp((waist-attr.getY(j))/length,0,1)*N;
  attr.setUsage(T.DynamicDrawUsage);
  meshes.push({g,attr,base,ring});
 });
 let live=0,rigidity=.45,elapsed=0,pending=0;
 function advance(dt=1/60,turn=0,reset=false){
  if(reset){
   for(const a of [angle,speed,flare,out])a.fill(0);
   elapsed=pending=live=0;
  }else{
   if(turn)live=2.6;
   if(live<=0||dt<=0)return false;
   const step=1/120;
   elapsed+=Math.min(dt,.066);pending+=turn;
   const ticks=Math.floor(elapsed/step);
   if(!ticks)return true;
   const yaw=clamp(pending/ticks,-.08,.08);
   pending=0;elapsed-=ticks*step;
   for(let k=0;k<ticks;k++){
    for(let i=1;i<=N;i++){
     const u=i/N,j=Math.min(i+1,N);
     const lap=a=>a[i-1]+a[j]-2*a[i];
     speed[i]+=step*((620+rigidity*1600)*lap(angle)-(32+65*rigidity)*angle[i]-6*speed[i]);
     const spin=clamp(speed[i]+yaw/step*(1-u),-7,7);
     out[i]+=step*(980*lap(flare)+.32*spin*spin*u-96*flare[i]-10*out[i]);
    }
    for(let i=1;i<=N;i++){
     angle[i]=clamp(angle[i]+speed[i]*step-yaw*(i/N)**.74,-.65,.65);
     flare[i]=clamp(flare[i]+out[i]*step,0,.115*i/N);
    }
   }
   live-=ticks*step;
   if(live<=0)return advance(0,0,true);
  }
  for(let i=0;i<=N;i++){cs[i]=cos(angle[i])*(1+flare[i]);sn[i]=sin(angle[i])*(1+flare[i])}
  for(const {g,attr,base,ring} of meshes){
   const v=attr.array;
   for(let i=0,j=0;i<v.length;i+=3,j++){
    const k=Math.min(N-1,ring[j]|0),t=ring[j]-k;
    const c=cs[k]+(cs[k+1]-cs[k])*t,s=sn[k]+(sn[k+1]-sn[k])*t;
    v[i]=base[i]*c+base[i+2]*s/.82;
    v[i+2]=base[i+2]*c-base[i]*s*.82;
    v[i+1]=base[i+1]+.18*(flare[k]+(flare[k+1]-flare[k])*t);
   }
   attr.needsUpdate=true;g.computeVertexNormals();
  }
  return true;
 }
 Object.assign(root.userData,{ownsClothMotion:true,advance,reset:()=>advance(0,0,true),stiffness:n=>{rigidity=clamp(n,0,1)},angle,flare});
}
export function warpTexture(green){
 const inks=warp.flatMap((ink,i)=>Array(warpWidths[i]).fill(ink===warp[0]?green:ink));
 const bytes=new Uint8Array(inks.length*4);
 inks.forEach((ink,i)=>{
  const hex=new T.Color(ink).getHex();
  bytes.set([hex>>16,(hex>>8)&255,hex&255,255],4*i);
 });
 const tex=new T.DataTexture(bytes,inks.length,1);
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.needsUpdate=true;
 return tex;
}
import {moveGathered} from './ukrainian-cloth.js';
import {drapeWidths} from '../experience/flat-cut/gathered-cloth.js';
export function skirt(root,p,cut){
 const striped=cut?.variant==='stripe';
 const dark=p.uaBlack==='black',fabric=dark?'#262329':'#296257',length=cut?.length??1.09*p.uaLength;
 const bands=striped?[]:dark?[-.019,.019]:[0],width=dark?.017:.024,rows=[[0,0]],axis=p.uaLevel*length;
 // Traverse the cloth in material order. Each tuck returns to its stitch line.
 if(!striped)for(const side of [-1,1]){
  const count=side<0?p.uaAbove:p.uaBelow;
  for(let j=0;j<count;j++){
   const y=axis+side*((dark?.049:.036)+(side<0?count-1-j:j)*p.uaGap),d=p.uaDepth;
   rows.push([y-.002,0],[y,.006],[y+d-.002,.009],[y+d,.007],[y+d-.001,.004],[y,.002],[y,0]);
  }
  if(side<0)for(const b of bands)rows.push([axis+b-width/2,0],[axis+b+width/2,0]);
 }
 rows.push([length,0],[length+.002,-.004],[length-.035,-.007]);
 const point=(u,y,offset)=>{
  const a=tau*u,t=y/length,r=(cut?.radius?.(a,t)??radius(p,a,t))+offset;
  return [r*sin(a),waist-y+t*(.013*sin(a*6)+.007*cos(a*13)+.009*cos(3*a)),.82*r*cos(a)];
 };
 const samples=striped?stripeRows():[];
 if(!striped)for(const row of rows){
  const prev=samples.at(-1);
  if(prev)for(let y=prev[0]+.019;y<row[0]-.004;y+=.019)samples.push([y,0]);
  samples.push(row);
 }
 const fit=cut?.fit;
 const drop=fit?76*fit.scale*length/1.09:length*stripeLength/1.09;
 const drape=striped?drapeWidths(cut.widths,drop,cut.waist/.2,fit):null;
 for(const side of striped?[0,1,2,3]:cut?[0,1]:[0]){
  const back=side>=2;
  const angle=u=>striped?(back?.75-(u+side-2)/4:(u+side-1)/4):cut?(side?.75-u*.5:u*.5-.25):u;
  const cols=striped?84:cut?168:336;
  const panel=surface(root,'Gathered panels',cut?.colors[side]??fabric,cols,samples.length-1,(u,v,i)=>{
   if(!striped)return point(angle(u),...samples[i]);
   const [t,fold]=samples[i],a=tau*angle(u);
   const xyz=drape(a,t,fold);
   xyz[1]+=.02;
   return xyz;
  });
  if(striped){
   const tex=warpTexture(cut.colors[side]);
   tex.repeat.x=(back?-1:1)*repeats/4;
   panel.material.color.set(0xffffff);panel.material.map=tex;
  }
  panel.userData.index=side;
  for(const b of bands){
   const ribbon=surface(cut?panel:root,'Applied ribbon',dark?'#d01632':'#98133e',cols,4,(u,v)=>point(angle(u),axis+b+(v-.5)*width,.003+.002*sin(PI*v)));
   ribbon.material.roughness=.38;
  }
 }
 for(const side of cut?[0,1]:[0]){
  const facing=surface(root,'Waist facing',cut?.colors[side+(striped?4:2)]??fabric,96,2,(u,v)=>{
   const a=tau*(cut?(side?.75-u*.5:u*.5-.25):u);
   if(fit){
    const h=cut.height*(fit.scale*76/stripeLength)*(1-v)-.003*v;
    const [x,z]=fit.edge(a,h);
    return [x,waist+h,z];
   }
   const r=striped?cut.waist*.207/.2:cut?.waist??.276;
   return [r*sin(a),waist+(cut?.height??.023)*(1-v)-(cut?.003:.035)*v,(striped?.176/.207:.83)*r*cos(a)];
  });
  facing.userData.index=side+(striped?4:2);
 }
 if(striped)moveGathered(root,drape,samples);
 else skirtMotion(root,length);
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

// Offset both faces from the neutral cloth surface. Keep picking
// indices on the original face and separate the selvage normals.
function thicknessShell(band,cols,end,depth){
 const geo=band.geometry,{position:pos,normal:norm,uv,color}=geo.attributes;
 const back=geo.clone(),wall=new T.BufferGeometry(),chain=[],pitch=cols+1;
 const inside=back.attributes.position;
 for(let i=0;i<back.index.count;i+=3){
  const a=back.index.array;
  [a[i],a[i+1]]=[a[i+1],a[i]];
 }
 for(let j=0;j<cols;j++)chain.push(j);
 for(let i=0;i<end;i++)chain.push(i*pitch+cols);
 for(let j=cols;j>0;j--)chain.push(end*pitch+j);
 for(let i=end;i>0;i--)chain.push(i*pitch);
 const sides=[],edge=new T.BufferAttribute(new Float32Array(chain.length*6),3);
 const tex=new T.BufferAttribute(new Float32Array(chain.length*4),2),ink=edge.clone();
 for(let k=0;k<chain.length;k++){
  const i=k*2,j=(i+2)%(chain.length*2),v=chain[k];
  sides.push(i,j,i+1,j,j+1,i+1);
  tex.copyAt(i,uv,v);tex.copyAt(i+1,uv,v);
  ink.copyAt(i,color,v);ink.copyAt(i+1,color,v);
 }
 wall.setIndex(sides);wall.setAttribute('position',edge);
 wall.setAttribute('uv',tex);wall.setAttribute('color',ink);
 for(const g of [back,wall]){
  const part=new T.Mesh(g,band.material);part.frustumCulled=false;band.add(part);
 }
 return ()=>{
  for(let i=0;i<pos.array.length;i++){
   const delta=norm.array[i]*depth*.5;
   inside.array[i]=pos.array[i]-delta;pos.array[i]+=delta;
   back.attributes.normal.array[i]=-norm.array[i];
  }
  for(let k=0;k<chain.length;k++){
   edge.copyAt(2*k,pos,chain[k]);edge.copyAt(2*k+1,inside,chain[k]);
  }
  inside.needsUpdate=back.attributes.normal.needsUpdate=edge.needsUpdate=true;
  wall.computeVertexNormals();
 };
}
function belt(root,p,stage,recipe){
 // The avatar's generic lag pass must never clone the live cloth buffer.
 root.userData.ownsClothMotion=true;
 const mode=+p.uaTie,flat=mode===2,book=mode===3,thin=mode===0||mode===4;
 const w=(thin?.089:flat?.159:.128)*p.uaWidth,color=['#63222b','#661d37','#ebdcad','#284568','#63222b'][mode];
 const ends=[],cols=24;
 const {rows,tailRows,arcRows}=layBand(p,w);
 // Sample the actual gathered skirt only below the waist. Cache contact
 // radii in cylindrical coordinates to keep trigonometry out of iterations.
 const table=new Float32Array(256*65);
 for(let i=0;i<65;i++)for(let j=0;j<256;j++)table[i*256+j]=radius(p,tau*j/256,i/64);
 let skirtOn=true,skirtMotionState;
 function setSkirt(on,motion){skirtOn=on;skirtMotionState=motion;cloth.wake()}
 function body(v,old){
  const r=Math.sqrt(v.x*v.x+v.z*v.z/.6724);
  const t=clamp((waist-v.y)/(1.09*p.uaLength),0,1)*64,k=Math.min(63,Math.floor(t)),f=t-k;
  const row=Math.min(17,Math.floor(t*18/64)),mix=t*18/64-row;
  const rot=skirtMotionState?.angle,flare=skirtMotionState?.flare;
  const rotation=rot?rot[row]*(1-mix)+rot[row+1]*mix:0;
  const a=((Math.atan2(v.x,v.z/.82)-rotation)/tau+1)*256,idx=Math.floor(a);
  const i=k*256+(idx&255),j=k*256+((idx+1)&255);
  const b=table[i]*(1-f)+table[i+256]*f,c=table[j]*(1-f)+table[j+256]*f;
  const limit=skirtOn?Math.max(.278,(b+(c-b)*(a-idx))*(1+(flare?flare[row]*(1-mix)+flare[row+1]*mix:0)))+.011+.58*p.uaThickness:Math.max(.12,.273-.19*t/64);
  if(r>=limit||r<1e-7)return;
  if(old){
   const slip=Math.hypot(v.x-old.x,v.y-old.y,v.z-old.z);
   old.lerp(v,Math.min(.93,p.uaFriction*(limit-r)/Math.max(.00001,slip)));
  }
  v.x*=limit/r;v.z*=limit/r;
 }
 const cloth=simulate(rows,p,body),{x,stride}=cloth;
 const vertex=(i,u,out)=>{
  const q=Math.min(stride-2,Math.floor(u*(stride-1))),j=i*stride+q;
  out.lerpVectors(x[j],x[j+1],u*(stride-1)-q);
  body(out);return out;
 };
 const tmp=new T.Vector3();
 const band=surface(root,'Continuous kraika',color,cols,rows.length-1,(u,v,i)=>vertex(i,u,tmp).toArray());
 const geo=band.geometry,pos=geo.attributes.position;
 paintBand(band,p,mode,recipe);
 for(const i of [0,rows.length-1]){
  const g=new T.Group();root.add(g);fringe(g,mode===4?0:mode,w,color);ends.push(g);
 }
 const end=[tailRows,tailRows+arcRows,rows.length-1-Math.ceil(tailRows*.5),rows.length-1][stage-1]??rows.length-1;
 geo.setDrawRange(0,end*cols*6);ends[1].visible=stage===4;
 const thicken=thicknessShell(band,cols,end,p.uaThickness);
 const velocities=ends.map(g=>g.children.map(()=>({d:new T.Vector3(),prev:new T.Vector3(),v:new T.Vector3()})));
 function move(dt,turn,reset){
  if(!cloth.advance(dt,turn,reset))return false;
  for(let i=0;i<rows.length;i++)for(let j=0;j<=cols;j++)
   vertex(i,j/cols,tmp).toArray(pos.array,(i*(cols+1)+j)*3);
  // Relax only along the warp, preserving the terminal fringe anchors.
  const pitch=(cols+1)*3;
  for(let j=0;j<pitch;j++){
   let prev=pos.array[j];
   for(let i=j+pitch;i<pos.array.length-pitch;i+=pitch){
    const v=pos.array[i];
    pos.array[i]=v+.18*(prev+pos.array[i+pitch]-2*v);
    prev=v;
   }
  }
  pos.needsUpdate=true;geo.computeVertexNormals();thicken();geo.computeBoundingSphere();
  ends.forEach((g,j)=>{
   const row=j?rows.length-1:0;
   vertex(row,.5,g.position);
   g.children.forEach((o,k)=>{
    const {v,prev,d}=velocities[j][k],t=Math.min(dt,.035);
    vertex(row,(k+.5)/g.children.length,tmp);
    if(reset){prev.copy(tmp);v.setScalar(0);d.setScalar(0)}
    v.addScaledVector(d,-t*(65+k%7)).multiplyScalar(Math.exp(-6*t));
    v.x+=clamp((prev.x-tmp.x)*7,-.08,.08);
    v.z+=clamp((prev.z-tmp.z)*7,-.08,.08);
    d.addScaledVector(v,t).clampLength(0,.06);prev.copy(tmp);
    o.position.copy(tmp).sub(g.position);
    o.rotation.z=.052*Math.sin(13*k)+d.x*10;
    const length=thin?.095:flat?.113:.16;
    tmp.y-=length;tmp.z+=d.z*length*10;
    const depth=tmp.z;
    body(tmp);
    o.rotation.x=-Math.atan2(d.z*length*10+Math.max(0,tmp.z-depth)+(thin?.006:.017),length);
   });
  });
  return true;
 }
 move(0,0,true);root.userData.advance=move;
 root.userData.cloth={...cloth,band,setSkirt,setSwing:x=>{p.uaSwing=x},index:i=>Math.floor(i/(cols+1))*stride+Math.round(i%(cols+1)*(stride-1)/cols)};
}
export function uaDress(id,d={},stage=4){
 const group=new T.Group(),p=settings(d);group.name=id;
 if(id===skirtId)skirt(group,p);
 else {
  const recipe=d.ribbon??(p.uaWeave==='auto'?null:drawings().find(r=>r.key===p.uaWeave)?.payload);
  if(id===wovenId){
   if(stage!=='wrapped')return openBelt(p,recipe);
   const band=surface(group,'Woven belt','#ffffff',24,192,(u,v)=>{
    const a=tau*v+PI,y=(.5-u)*.106*p.uaWidth;
    const r=.305+Math.max(0,-y)*.65;
    return [r*sin(a),waist+y,r*.83*cos(a)];
   });
   paintBand(band,p,0,recipe);return group;
  }
  belt(group,p,stage,recipe);
 }
 return group;
}
