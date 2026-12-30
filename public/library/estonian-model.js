import {drawings,applyRibbonTexture} from './woven-belt.js';
import {createBraidMotion} from './braid-motion.js';
import {waistTieGeometry} from './tied-strip.js';
import {gatherHide,laceFoot,ties} from './pastlad.js';
import {simunaFabric,buildSimunaApron,brassClasp,simunaLinen,simunaLace} from './simuna.js';
import {sewnCloth} from './sewn-cloth.js';
import * as T from '../vendor/three/build/three.module.js';
const {sin,cos,PI}=Math, tau=2*PI;
// Each band has a colour and a relative width. Border coordinates are measured up from the hem.
export const fabrics=[
 ['wine','酒红金线',18,'471725:9 842638:4 bc6260:1 371525:2 983044:7 541925:3 cc9259:1','a61936:9 e5b85c:0.8'],
 ['marine','深海彩条',13,'102335:9 9b3336:3 f8d788:1 17607b:4 102335:3 dcd9c2:1 943034:2 132539:8 e7ae37:4 813035:2 0d4252:5 6ab1bf:1',''],
 ['grove','秋野',16,'293729:6 b78e3f:2 823525:4 dfbb69:1 473324:3 675b36:4 ba4b31:2 282727:2','98233b:9'],
 ['honey','琥珀',15,'eab738:11 832037:4 f4d576:2 352031:2 d99833:3 812437:2 eec544:9 361a23:1 f7e4bf:2 603037:2',''],
 ['lake','湖蓝',24,'254862:12 172e43:1 34546a:6 182f44:1',''],
].map(([id,label,repeat,stripes,border])=>{
 const parse=s=>s?s.split(' ').map(t=>{const [c,w]=t.split(':');return ['#'+c,+w]}):[];
 return {id,label,repeat,stripes:parse(stripes),border:parse(border),grid:id==='lake'?28:0,
   bands:id==='lake'?[3,10,18,21,29,37].map((y,i)=>[y,i===2?1.6:.8,'#913c43']):[]};
});
export const leathers=[['#583630','棕褐'],['#904d35','赤褐'],['#211d24','黑色']];
export const skirtDefaults={length:1,flare:1,gather:1,swing:1,fabric:fabrics[1]};
export const pastladDefaults={tie:'high',color:leathers[0][0],instep:.55,shoeLength:1,toeHeight:1,quarter:1,pleatDepth:1,toe:1,thickness:1,gathers:15,strap:.8,height:1.1,turns:2};
export function clothCanvas(f){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;
 const ctx=c.getContext('2d'),w=c.width,h=c.height;
 function rect(color,x,y,a,b){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(a)+1,Math.ceil(b));}
 const unit=w/f.repeat/f.stripes.reduce((v,row)=>v+row[1],0);
 let x=0;
 for(let i=0;i<f.repeat;i++)for(const [color,width] of f.stripes){
   rect(color,x,0,width*unit,h);x+=width*unit;
 }
 for(let i=0;i<f.grid;i++)rect('#0e182968',0,h*i/f.grid,w,3);
 for(const [offset,size,color] of f.bands){
   const y=h*(1-offset/100);
   rect(color,0,y,w,h*size/100);rect(color,0,y-6,w,2);rect('#101c2b',0,y-3,w,2);
 }
 let y=h;
 for(const [color,width] of f.border){y-=width*h/100;rect(color,0,y,w,width*h/100);}
 for(let i=0;i<h;i+=3)rect('#110d1712',0,i,w,1);
 return c;
}
function surface(root,name,color,n,m,point){
 const p=[],uv=[],index=[];
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m,k=p.length/3;
   p.push(...point(tau*(u-.5),v));uv.push(u,1-v);
   if(i<n&&j<m)index.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
 for(let j=0;j<=m;j++){
   const k=j*(n+1),a=g.attributes.normal;
   const normal=new T.Vector3().fromBufferAttribute(a,k).add(new T.Vector3().fromBufferAttribute(a,k+n)).normalize();
   for(const i of [k,k+n])a.setXYZ(i,normal.x,normal.y,normal.z);
 }
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.88}));
 mesh.name=name;root.add(mesh);return mesh;
}
function cord(root,name,color,points,r,closed=false){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
 const mesh=new T.Mesh(new T.TubeGeometry(curve,points.length*3,r,7,closed),new T.MeshStandardMaterial({color,roughness:.72}));
 mesh.name=name;root.add(mesh);
}
const samples=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n));
function skirtSpread(v,flare){
 return flare*(.077*(1-Math.exp(-7*v))+.199*v)*T.MathUtils.smoothstep(v,0,.055);
}
const skirtDrop=1.221;
export function buildEstonianSkirt(options={}){
 const p={...skirtDefaults,...options},root=new T.Group(),f=p.fabric;
 // Soft, irregular gathers decay from the waist independently of the woven repeat.
 const skirt=surface(root,'EstonianSkirt',typeof document==='undefined'?f.stripes[0][0]:'#ffffff',144,44,(a,v)=>{
   const roll=a+.045*sin(3*a+v)+.027*v*sin(5*a);
   const r=p.gather*T.MathUtils.smoothstep(v,0,.062)*(1-Math.exp(-22*v))*(.016*sin(19*roll)*Math.exp(-5*v)+(.012+.015*v)*sin(8*roll+.4)+.011*cos(5*roll));
   // Keep the seam inside the straight waist wrap, then release the gathers.
   const spread=skirtSpread(v,p.flare);
   return [(.224+spread+r)*sin(a),1.521-skirtDrop*v*p.length+.009*v*cos(5*a),(.173+.81*spread+r)*cos(a)];
 });
 if(typeof document!=='undefined'){
   const map=new T.CanvasTexture(clothCanvas(f));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;skirt.material.map=map;
 }
 if(p.apron)root.add(buildSimunaApron(p.apron));
 if(p.withBelt!==false)root.add(skirtBelt({color:p.belt||beltDefaults.color,...p.beltOptions}));
 return addSkirtMotion(root,skirt,p);
}
function addSkirtMotion(root,skirt,p){
 const island=skirt.name==='Kiutkuub';
 const belt=root.getObjectByName('TiedWaistBand');
 const panels=[skirt,root.getObjectByName('Toot'),root.getObjectByName('SimunaApron')].filter(Boolean).map(mesh=>{
   const {position:pos,uv}=mesh.geometry.attributes,rest=pos.array.slice();
   const lining=mesh.name==='Toot',apron=mesh.name==='SimunaApron';
   const shape=new Float32Array(rest.length);
   for(let i=0;i<pos.count;i++){
     const v=lining?.935+.065*(1-uv.getY(i)):1-uv.getY(i);
     const a=tau*(uv.getX(i)-.5),r=island?.224+p.flare*(.11*(1-Math.exp(-6*v))+.256*v)-(lining?.004:0):skirtSpread(v,p.flare);
     // Unfold toward the smooth skirt envelope, keeping the lining inset.
     shape[3*i]=v;
     shape[3*i+1]=apron?0:(island?r:.224+r)*sin(a)-pos.getX(i);
     shape[3*i+2]=apron?0:(island?.86*r:.173+.81*r)*cos(a)-pos.getZ(i);
   }
   return {mesh,pos,rest,shape};
 });
 let omega=0,lag=0,opening=0,rate=0;
 const compliance=island?(.93+.18*p.depth)/(1+.23*p.stiffness):.56+.14*p.gather;
 const drop=(island?1.02:skirtDrop)*p.length;
 root.userData.advance=(dt,turn=0,reset=false)=>{
   const movingBelt=belt?.userData.advance(dt,turn,reset);
   if(!omega&&!lag&&!opening&&!rate&&(!turn||reset||!p.swing))return !!movingBelt;
   if(reset)omega=lag=opening=rate=0;
   else{
     dt=T.MathUtils.clamp(dt,.001,.08);
     const input=14*Math.tanh(turn/dt/14);
     const steps=Math.ceil(dt*120),h=dt/steps;
     for(let j=0;j<steps;j++){
       omega+=(input-omega)*(-Math.expm1(-12*h));
       lag+=(omega-input)*p.swing*h;
       lag*=Math.exp(-5*h);
       const load=omega*omega*.065*p.swing;
       const target=Math.min(.94,compliance*load/(1+load));
       rate+=(76*(target-opening)-13*rate)*h;
       opening=Math.max(0,opening+h*rate);
     }
     if(Math.abs(omega)+Math.abs(rate)+Math.abs(lag)+opening<.0002)omega=lag=opening=rate=0;
   }
   for(const {mesh,pos,rest,shape} of panels){
     if(!opening&&!lag)pos.array.set(rest);
     else{
       let row=-1,c,s,release,gain,lift;
       for(let i=0;i<pos.count;i++){
         const k=3*i,v=shape[k];
         if(v!==row){
           row=v;
           const theta=.62*Math.tanh(lag/.62)*v*v;
           c=cos(theta);s=sin(theta);
           release=opening*v*v;
           gain=1+release*(island?.59:.42);
           // Lift the hem as it swings out, approximating a fixed seam length.
           const spread=(island?.366:.276)*p.flare*v,extra=(.224+spread)*(gain-1);
           lift=(2*spread+extra)*extra/(2*drop*Math.max(v,.01));
         }
         const x=(rest[k]+release*shape[k+1])*gain,z=(rest[k+2]+release*shape[k+2])*gain;
         pos.setXYZ(i,x*c+z*s,rest[k+1]+lift,z*c-x*s);
       }
     }
     pos.needsUpdate=true;mesh.geometry.computeVertexNormals();
   }
   return true;
 };
 return root;
}

// Hermite interpolation keeps the leather and gathered blouse tangent across sections.
function section(rows,v){
 const t=v*(rows.length-1),i=Math.min(Math.floor(t),rows.length-2),u=t-i;
 return rows[i].map((x,k)=>{
   const y=rows[i+1][k],a=rows[Math.max(0,i-1)][k],b=rows[Math.min(rows.length-1,i+2)][k];
   return x+(y-x)*u*u*(3-2*u)+.5*u*(1-u)*((1-u)*(y-a)-u*(b-x));
 });
}
export const pastladSpecs=[
 ['instep','脚背包裹度',0,1],['shoeLength','鞋长',.9,1.12,.01],['toe','前掌宽度',.8,1.06,.02],
 ['toeHeight','鞋头高度',.75,1.25],['quarter','侧帮高度',.8,1.2],['thickness','皮革厚度',.6,1.4],
 ['gathers','鞋头收褶',7,23,1],['pleatDepth','收褶深度',0,1.5],['strap','系带宽度',.65,1.6],
 ['height','绕踝高度',.65,1.65],['turns','绕踝圈数',1,4,1]
];
function shoeOptions(options){
 const preset=ties.find(([id])=>id===options.tie)?.[2]||{};
 const p={...pastladDefaults,...preset,...Object.fromEntries(Object.entries(options).filter(([,v])=>v!=null))};
 for(const [key,,min,max,step] of pastladSpecs){
   const n=Number(p[key]);
   p[key]=Number.isFinite(n)?T.MathUtils.clamp(step===1?Math.round(n):n,min,max):pastladDefaults[key];
 }
 return p;
}
// Shared last for the opening, exposed stocking and crossed thongs.
function vamp(a,u,p){
 const c=cos(a),front=Math.max(0,c),back=Math.max(0,-c);
 const blend=(x,y)=>x+(y-x)*u;
 const coverage=p.instep*(.64+.36*c);
 const z=.045+c*.09+front*(.172-.124*coverage)*p.shoeLength-.012*coverage*(1-c*c);
 const h=.079*p.quarter+.023*coverage+front**2*(.016*p.toeHeight+.018*coverage)+.043*back;
 return [sin(a)*blend(.114+.008*front-.023*coverage,.085),
   blend(h,.19)+.014*front*sin(PI*u),blend(z,.045+c*.09)];
}
export function buildPastlad(options={}){
 const p=shoeOptions(options),root=new T.Group(),steps=[];
 for(const side of [-1,1]){
   const foot=new T.Group();foot.name=side<0?'PastladL':'PastladR';root.add(foot);
   const cx=.15*side;
   const dark=new T.Color(p.color).multiplyScalar(.46);
   function leather(a,v){
     const c=cos(a),f=Math.max(0,c),s=sin(a),[x,h,z]=vamp(a,0,p);
     const length=.22*p.shoeLength;
     const fore=.066+length*(1+c)-.143+.015*(1-c*c);
     const width=.134+f*(.026+.12*(p.toe-1))-.011*Math.max(0,-c);
     const lift=.057*p.toeHeight*f*f;
     const [X,Y,Z]=section([[s*width*.91,.011+.009*f**5,fore-.012*c],
       [s*width,.027+.009*f**5,fore],[s*width*1.025,h*.37+.11*lift,fore],
       [s*width*.975,h*.62+.12*lift,fore*.84+z*.16],
       [s*width*.45+x*.55,h*.83+.09*lift,fore*.41+z*.59],[x,h,z]],v);
     return [cx+X,Y,Z];
   }
   const rim=gatherHide(surface(foot,'GatheredHide',p.color,144,20,leather),144,20,p);
   surface(foot,'FoldedSole',dark,192,9,(a,v)=>{
     const [x,h,z]=leather(a,0);
     return [cx+(x-cx)*v,.003+(h-.003)*v**6,.13+(z-.13)*v];
   });
   cord(foot,'Drawstring',dark,samples(90,u=>{
     const a=(2*u-1)*1.16,[x,h,z]=rim(a,.88).toArray();
     return [x+.002*sin(a),h+.0025,z+.002*cos(a)];
   }),.0024*p.strap);
   cord(foot,'RolledEdge',dark,samples(192,u=>leather(tau*u,1)),.004*p.thickness,true);
   surface(foot,'TurnedLeather',p.color,192,5,(a,v)=>{
     const [x,h,z]=rim(a,1-v*.26).toArray(),d=.006*p.thickness;
     return [x-d*sin(a),h-d*v,z-d*cos(a)];
   });
   steps.push(laceFoot(foot,p,side,new T.MeshStandardMaterial({color:dark,roughness:.74}),rim,vamp));
 }
 root.userData.advance=(...args)=>steps.map(fn=>fn(...args)).some(Boolean);
 return root;
}
export const kaisedDefaults={sleeveEnd:'gathered',hemEase:1,bending:1,color:'#fffaf3',length:1,width:1,sleeve:1,fullness:1,cuff:1,collar:1,flower:'#c33136',leaf:'#367352',embroidery:1,lace:1};
export const shiftDefaults={color:'#f5f0e6',length:1,width:1};
export const beltDefaults={weave:'auto',color:'#86303e',thread:'#f6dfbb',width:1,repeat:16,wraps:2};
export const islandDefaults={length:1,flare:1,swing:1,folds:64,depth:1,flat:.16,stiffness:1,red:'#ae2837',dark:'#201d28',stripe:'#21475c'};

export function buildShift(options={}){
 const p={...shiftDefaults,...options},root=new T.Group();
 // Join the two panels by vertex index at the shoulders and side seams.
 const mix=T.MathUtils.lerp,vertices=[],triangles=[],front=[],cols=80,rows=64;
 for(const face of [1,-1]){
   const ids=[];
   for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
     const i=row*(cols+1)+col,u=2*col/cols-1,v=row/rows,a=u*PI/2;
     const neck=Math.min(1,Math.abs(u)*2),strap=Math.max(0,Math.abs(u)*2-1);
     const scoop=cos(neck*PI/2);
     const start=p.underBlouse?1.717:1.932-.088*strap**1.25-(face===1?.076:.045)*scoop**2;
     const y=start-(start-1.56)*Math.min(1,v*3)-Math.max(0,v*1.5-.5)*p.length;
     const hip=T.MathUtils.smoothstep(y,1.18,1.56);
     let rx=y>=1.56?(.216+.008*sin((y-1.56)*9))*p.width:(.325-.109*hip)*p.width;
     let rz=y>=1.56?.163:.229-.066*hip;
     if(p.outerSkirt){
       // Compress linen inside the wrap, then release it under the woven skirt.
       const {length,flare,gather}=p.outerSkirt;
       const drop=Math.max(0,(1.521-y)/(length*skirtDrop));
       const ease=skirtSpread(drop,flare)-.039*gather*(1-Math.exp(-22*drop));
       const tuck=T.MathUtils.smoothstep(y,1.515,1.592);
       rx=Math.min(rx,.214+ease+.06*tuck);
       rz=Math.min(rz,.163+.81*ease+.04*tuck);
     }
     const neckAngle=Math.sign(u)*neck*PI/2;
     const turn=Math.sin(Math.min(1,v*4)*PI/2);
     const hole=p.underBlouse?0:.56*sin(PI*T.MathUtils.clamp((start-y)/(start-1.67),0,1));
     const angle=(p.underBlouse?a:mix(neckAngle,a,turn))-hole*u**5;
     if(!p.underBlouse){
       const shoulder=T.MathUtils.smoothstep(y,1.72,1.95);
       const rise=T.MathUtils.smoothstep(v,0,.09);
       rx=mix(.123+.082*strap,Math.max(.131+.082*strap,rx-.077*shoulder),rise)+.014*sin(PI*turn);
       rz=Math.max(.115,rz-.04*shoulder)+.012*sin(PI*turn);
     }
     const x=rx*sin(angle),z=rz*cos(angle);
     const sewn=(!p.underBlouse&&row===0&&neck===1)||(Math.abs(u)===1&&y<=1.67);
     if(face<0&&sewn)ids[i]=front[i];
     else{
       ids[i]=vertices.length/3;
       vertices.push(x,y,sewn?0:face*z);
       if(face>0)front[i]=ids[i];
     }
     if(!col||!row)continue;
     const tl=ids[i-cols-2],tr=ids[i-cols-1],bl=ids[i-1],br=ids[i];
     if(face>0)triangles.push(tl,bl,tr,tr,bl,br);
     else triangles.push(tl,tr,bl,tr,br,bl);
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setIndex(triangles);g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,color:p.color,roughness:.95}));
 mesh.name='Alussark';root.add(mesh);
 return root;
}

// A repeating band of climbing stems, leaves and stitched rosettes on the lower edge.
function embroideredLinen(p){
 const c=document.createElement('canvas');c.width=2048;c.height=512;
 const ctx=c.getContext('2d');ctx.fillStyle=p.color;ctx.fillRect(0,0,c.width,c.height);
 ctx.translate(0,495);ctx.scale(1,p.embroidery);
 function petal(x,y,r,l,angle,color){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=color;
   ctx.beginPath();ctx.ellipse(0,-l,r,l,0,0,tau);ctx.fill();
   ctx.strokeStyle='#fff6dc88';ctx.lineWidth=1.6;
   for(let i=1;i<6;i++){ctx.beginPath();ctx.moveTo(-r*.65,-i*l*.28);ctx.lineTo(r*.65,-i*l*.28-4);ctx.stroke()}
   ctx.restore();
 }
 for(let i=0;i<16;i++){
   const x=i*128;
   ctx.strokeStyle=p.leaf;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,-25);
   ctx.bezierCurveTo(x+45,-7,x+86,-60,x+128,-25);ctx.stroke();
   ctx.beginPath();ctx.moveTo(x+52,-26);ctx.quadraticCurveTo(x+39,-49,x+55,-77);ctx.stroke();
   for(const [dx,y,t] of [[20,-21,-.7],[48,-48,-1.05],[48,-40,.8],[86,-34,.54],[112,-32,-.36]])petal(x+dx,y,7,17,t,p.leaf);
   for(let j=0;j<8;j++)petal(x+54,-86,8,14,j*PI/4,i%2?p.flower:'#dd7931');
   ctx.fillStyle='#ebad37';ctx.beginPath();ctx.arc(x+54,-86,8,0,tau);ctx.fill();
   for(let j=0;j<5;j++)petal(x+97,-62,4,7,j*tau/5,i%2?'#3a6894':p.flower);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function buildEstonianBlouse(options={}){
 const p={...kaisedDefaults,...(typeof options==='string'?{color:options}:options)},root=new T.Group();
 const {panel,particle,points,solve,bendAcross}=sewnCloth(root,p.color);
 const W=40,H=26,A=16,G=4,S=30;
 const hem=1.626-(p.length-1)*.29;
 const open=p.sleeveEnd==='open';
 const panelWidth=1.105*p.width;
 const slit={column:W/2,rows:9};
 const mix=T.MathUtils.lerp;
 // The front and back share the shoulder and side stitches. Leave an
 // armhole and four open intervals at each underarm for the square gusset.
 let woven,laceMap;
 function body(f,front){
   const piece=panel(f>0?'KaisedLinen':'KaisedBack',W,H,(i,j,u,v,right)=>{
     const t=2*u-1,b=Math.abs(t),side=Math.sign(t);
     if(front&&((!j&&b>=.499)||(j>=A+G&&(i===0||i===W))))return front.at(i,j);
     const neck=Math.min(1,b*2),shoulder=Math.max(0,b*2-1);
     const split=f>0&&j<slit.rows;
     const gap=split?.024*(1-j/slit.rows)*(1-neck)*(j===7?0:1):0;
     const x0=side*(.12*sin(neck*PI/2)+.151*shoulder);
     const z0=.104*cos(neck*PI/2);
     const y0=1.949-.124*shoulder**1.55-(f>0?.032:0)*(1-neck);
     const a=t*PI/2,r=Math.min(1,j/A),g=Math.max(0,(j-A)/(H-A));
     // Gather at the neckline only. Below the underarm the warp hangs
     // vertically and the free hem clears the shift on all sides.
     const sideZ=j<=A?.11*sin(PI*r)+.043*r:.043*Math.max(0,1-(j-A)/G);
     const spread=1-(1-r)**1.45;
     const pleat=.015*sin(12*PI*t+.28*sin(a))+.006*sin(18*PI*t);
     const radius=(.329+.007*g+.28*(p.hemEase-1)*g)*p.width+pleat-.044*b**4*(1-g);
     const x=mix(x0,radius*sin(a),spread)+(side||(right?1:-1))*gap;
     const z=mix(z0,(.262*p.width+pleat)*cos(a),spread)+sideZ*b**3;
     const y=mix(y0,1.68,r)+(hem-1.68)*g;
     return particle(x,y,f*z,'Spine',(!j&&b<=.61)||(split&&!b&&j<4));
   },(u,v)=>[panelWidth*(u-.5)*(1+(p.hemEase-1)*Math.max(0,(v*H-A)/(H-A))),.355*p.length*v],(u,v)=>[(f>0?u:2-u)*.5,1-v],f>0?slit:null,v=>mix(.626/p.width,1,T.MathUtils.smoothstep(v,0,.68)));
   if(typeof document!=='undefined'){
     const m=piece.mesh.material;m.color.set('#fff');m.map=woven??=(p.simuna?simunaLinen(p):embroideredLinen(p));
   }
   return piece;
 }
 const front=body(1),back=body(-1,front);
 // The sloping shoulder seam follows the clavicle and then the outer arm.
 for(const panel of [front,back])for(const col of [0,W]){
   for(let i=0;i<=9;i++){
     for(let j=0;j<=A;j++){
       const pt=points[panel.at(col===0?i:W-i,j)];
       pt.yoke=(1-i/10)*(1-j/(A+1));
       if(!i)pt.shoulderBlend=.47*(1-j/A);
     }
   }
 }
 function trim(name,n,h,edge,offset,width,length){
   return panel(name,n,h,(i,j,u,v)=>{
     const id=edge(i),q=points[id];
     if(!j)return id;
     const {x,y,z}=q.rest;
     return particle(x,y+offset(u,v),z,q.bone,true);
   },(u,v)=>[width*u,length*v]);
 }
 // Scallops follow the simulated hem. Interpolate between the actual hem particles.
 for(const piece of [front,back]){
   const edge=i=>piece.at(i,H);
   const lace=panel('Lace',W*6,2,(i,j,u,v)=>{
     const t=i/6,l=Math.floor(t),a=edge(l),b=edge(Math.min(W,l+1));
     if(!j&&l===t)return a;
     const q=points[a].rest.clone().lerp(points[b].rest,t-l);
     const dy=-p.lace*v*((p.simuna?.024:.006)+.008*(1-cos(80*PI*u))*.5);
     const id=particle(q.x,q.y+dy,q.z,'Spine',true);
     points[id].follow={a,b,t:t-l,dy};return id;
   },(u,v)=>[panelWidth*u,.012*v]);
   lace.mesh.material.color.set('#f2eadb');
   if(p.simuna&&typeof document!=='undefined'){
     lace.mesh.name='SimunaLace';
     lace.mesh.material.map=laceMap??=simunaLace();
     lace.mesh.material.alphaTest=.24;
     lace.mesh.material.color.set('#fffefa');
   }
 }
 // One doubled rectangular collar, turned outwards. The short ends do
 // not meet at the throat. Follow the neckline from front to back and around.
 // Use the solved yoke as the support for the turned leaf. Each section
 // rises from the sewn neckline, rolls over, then drapes towards its corner.
 const collarRows=12;
 const collar=panel('Collar',40,collarRows,(i,j,u,v)=>{
   const id=i<=10?front.at(20-i,0):i<=30?back.at(i,0):front.at(60-i,0,true);
   if(!j)return id;
   const q=points[id].rest;
   return particle(q.x,q.y+.016-v*.09,q.z,'Spine',true);
 },(u,v)=>[.71*u,.108*p.collar*v]);
 const binding=panel('CollarBinding',40,1,(i,j)=>{
   const id=collar.at(i,collarRows),q=points[id].rest;
   return j?particle(q.x,q.y-.004,q.z,'Spine',true):id;
 },(u,v)=>[.71*u,.004*v]);
 if(p.simuna)binding.mesh.material.color.set('#913846');
 else binding.mesh.material.color.multiplyScalar(.74);
 const edgePoints=Array.from({length:41},()=>new T.Vector3());
 const rowEnd=new T.Vector3(),avg=new T.Vector3();
 const clasp=p.simuna?brassClasp(p.buttonSize):null;
 if(clasp)root.add(clasp);
 const sleeveFronts=new Set();
 function turnCollar(display){
   if(clasp){
     // Keep the inner sleeve behind the free embroidered front at rest.
     for(const id of sleeveFronts){
       const q=display[id],fade=T.MathUtils.smoothstep;
       const weight=fade(q.y,1.39,1.56)*(1-fade(q.y,1.68,1.79))*(1-fade(Math.abs(q.x),.21,.3));
       q.z-=.05*weight*fade(q.z,0,.105);
     }
     const a=display[front.at(W/2,7)],b=display[front.at(W/2,7,true)];
     clasp.position.copy(a).lerp(b,.5);
     // Stay on the placket centre, above the linen and between the red rows.
     clasp.position.x*=.14;
     clasp.position.y+=.001;
     clasp.position.z=Math.max(.196,clasp.position.z+.017);
     for(let j=0;j<slit.rows;j++){
       const left=display[front.at(W/2,j)],right=display[front.at(W/2,j,true)];
       const width=j<7?.012*(1-j/7):j===8?.003:0;
       left.x=clasp.position.x-width;right.x=clasp.position.x+width;
     }
   }
   for(let i=0;i<=40;i++){
     const leaf=edgePoints[i],angle=tau*i/40;
     const piece=i<=10||i>=30?front:back;
     const half=i<20?-1:1,k=Math.min(i,40-i,Math.abs(i-20));
     const corner=piece===front?(1-k/10)**3:0;
     const col=20+half*(k+p.collar*(5.2*(k/10)**2+2.1*corner));
     const row=p.collar*(1-(k/10)**3)*(6.7+2.3*corner);
     const a=Math.floor(col),b=Math.floor(row);
     const sample=(j,out)=>out.copy(display[piece.at(a,j,half>0)]).lerp(display[piece.at(a+1,j,half>0)],col-a);
     sample(b,leaf).lerp(sample(b+1,rowEnd),row-b);
     const nx=-sin(angle),nz=cos(angle);
     leaf.x+=.008*nx;leaf.z+=.009*nz;leaf.y+=.005;
     // Simuna's folded points turn outwards, clear of the brass clasp.
     if(p.simuna&&piece===front){
       const opening=1-T.MathUtils.smoothstep(k,0,6);
       leaf.x+=half*.078*opening;
       leaf.y+=.062*opening;
       leaf.z-=.018*opening;
     }
   }
   // Stiffen the doubled outer edge across the small neckline gathers.
   for(let i=0;i<=40;i++){
     const neck=display[collar.at(i,0)],angle=tau*i/40;
     const nx=-sin(angle),nz=cos(angle);
     const leaf=avg.set(0,0,0);
     const radius=Math.min(i,40-i,3);
     for(let k=-radius;k<=radius;k++)leaf.addScaledVector(edgePoints[i+k],radius+1-Math.abs(k));
     leaf.multiplyScalar(1/(radius+1)**2);
     leaf.x+=.005*nx;leaf.z+=.005*nz;
     for(let j=1;j<=collarRows;j++){
       const out=display[collar.at(i,j)];
       if(j<=4){
         const phi=PI*j/4,d=.008*(1-cos(phi));
         out.set(neck.x+d*nx,neck.y+.013*sin(phi),neck.z+d*nz);
       }else{
         const v=(j-4)/(collarRows-4),roll=.009*sin(PI*v);
         out.copy(display[collar.at(i,4)]).lerp(leaf,v);
         out.x+=nx*roll;out.z+=nz*roll;out.y+=roll;
       }
     }
     display[binding.at(i,1)].copy(leaf).y-=.004;
   }
 }
 for(const side of [-1,1]){
   const suffix=side<0?'L':'R',col=side<0?0:W;
   const edge=i=>i<=A?front.at(col,A-i):back.at(col,i-A);
   const N=A*2,cuffY=1.88-(open?.455:.636)*p.sleeve;
   const sleeveSeam=[];
   const sleeve=panel('EstonianSleeve'+suffix,N,S,(i,j,u,v)=>{
     if(!j)return edge(i);
     if(i===N&&j>=G)return sleeveSeam[j];
     const a=2*PI*(u-.5),t=Math.min(1,j/7);
     const start=points[edge(i)].rest;
     const cx=.182+.129*(1-(1-v)**1.55);
     const R=(.119+.026*sin(PI*.9*v)+.013*sin(9*a+.7*v)*v)*p.fullness;
     const r=open?R*mix(1,p.cuff,v**3):mix(R,.076*p.cuff,T.MathUtils.smoothstep(v,.88,1));
     const x=side*(cx+r*cos(a));
     const y=mix(1.78,cuffY,v)+.049*cos(a)*(1-v);
     const z=.028*v-r*sin(a)+(1-2*u)*.05*Math.max(0,1-j/G);
     const id=particle(mix(start.x,x,t),mix(start.y,y,t),mix(start.z,z,t),
       (v<.5?'UpperArm':'Forearm')+suffix,!open&&j===S);
     if(j<9){
       points[id].shoulderBlend=mix(.47*(1-Math.abs(2*u-1)),1,T.MathUtils.smoothstep(j,0,9));
       points[id].yoke=1-j/9;
     }
     points[id].elbowBlend=T.MathUtils.smoothstep(v,open?.65:.38,open?1:.68);
     if(p.simuna&&j>G)sleeveFronts.add(id);
     if(!i)sleeveSeam[j]=id;
     return id;
   },(u,v)=>[u*.875*p.fullness,v*(open?.363:.572)*p.sleeve],undefined,null,v=>{
     const head=mix(.78/p.fullness,1,T.MathUtils.smoothstep(v,0,.43));
     return open?head:mix(head,.48*p.cuff/(.875*p.fullness),T.MathUtils.smoothstep(v,.9,1));
   });
   for(let i=2;i<N-1;i++){
     const bodyPoint=(i<=A?front:back).at(col-side,Math.abs(A-i));
     bendAcross(bodyPoint,sleeve.at(i,1),panelWidth/W+(open?.363:.572)*p.sleeve/S);
     bendAcross((i<=A?front:back).at(col-2*side,Math.abs(A-i)),sleeve.at(i,2),
       1.92*(panelWidth/W+(open?.363:.572)*p.sleeve/S));
   }
   panel('EstonianSleeveGusset'+suffix,G,G,(i,j,u,v)=>{
     if(!j)return front.at(col,A+i);
     if(!i)return sleeve.at(0,j);
     if(i===G)return back.at(col,A+G-j);
     if(j===G)return sleeve.at(N,G-i);
     const q=points[front.at(col,A+i)].rest.clone().lerp(points[sleeve.at(N,G-i)].rest,v);
     return particle(q.x,q.y,q.z,'UpperArm'+suffix);
   },(u,v)=>[.078*u,.078*v]);
   if(!open)trim('EstonianSleeveCuff'+suffix,N,4,i=>sleeve.at(i,S),(u,v)=>-.034*v,.48*p.cuff,.034);
 }
 solve(9.81,p.bending,turnCollar);
 return root;
}
function skirtBelt(options){
 if(!['tied','wrap'].includes(options.preset))return buildKirivoo(options);
 // Match the Kihelkonna and longitudinal skirt waist ellipse and height.
 const geometry=waistTieGeometry(options.style,'mosuo',options);
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:options.color,vertexColors:true,side:T.DoubleSide}));
 const adapt=new T.Matrix4().makeScale(.243/.322,1,.193/.238).setPosition(0,1.542-1.36,0);
 geometry.applyMatrix4(adapt);
 if(geometry.userData.ribbonMotion.length){
   // Both the simulation rest path and the surface must use the fitted waist.
   for(const strip of geometry.userData.ribbonMotion){
     for(const center of strip.centers)new T.Vector3().fromArray(center).applyMatrix4(adapt).toArray(center);
   }
   const motion=createBraidMotion(geometry,{motion:{damping:options.damping}});
   mesh.name='TiedWaistBand';
   mesh.userData.advance=(dt,turn,reset)=>motion.advance(dt,turn*(options.swing??1),{reset});
 }
 return mesh;
}
export function buildKirivoo(options={}){
 const p={...beltDefaults,...options},root=new T.Group();
 root.name='KirivooWrap';
 root.userData.bandHeight=.084*p.width;
 // All turns share the waist axis and stay parallel at the top and bottom.
 const wrap=(a,v,j)=>[(.243-.003*j)*sin(a),1.542+p.width*(.042-.084*v)+j*.002,(.193-.003*j)*cos(a)];
 const belt=surface(root,'EstonianBelt',p.color,144,8,(a,v)=>wrap(a,v,0));
 if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=1536;c.height=96;
   const ctx=c.getContext('2d');ctx.fillStyle=p.color;ctx.fillRect(0,0,1536,96);ctx.fillStyle=p.thread;
   for(const y of [6,13,80,87])ctx.fillRect(0,y,1536,3);
   for(let i=0;i<16*p.repeat;i++)for(let j=-4;j<=4;j++){
     const d=Math.abs(i%16-8)+Math.abs(j);
     if(d===4||d===1||d===10)ctx.fillRect(i*96/p.repeat,45+j*6,Math.ceil(96/p.repeat),6);
   }
   belt.material.color.set('#ffffff');belt.material.map=new T.CanvasTexture(c);belt.material.map.colorSpace=T.SRGBColorSpace;
   const recipe=p.weave&&p.weave!=='auto'&&drawings().find(r=>r.key===p.weave)?.payload;
   if(recipe){
     applyRibbonTexture(belt,recipe);
     root.ready=belt.ready;
   }
 }

 // The last turn covers the previous layers and the end tucks under at the back.
 for(let j=1;j<p.wraps;j++){
   surface(root,'BeltTurn',p.color,96,4,(a,v)=>wrap(a,v,j));
 }
 return root;
}
export function buildKiutkuub(options={}){
 const p={...islandDefaults,...options},root=new T.Group();
 // The stripe centre follows the outward ridge, including the first full fold beyond the apron.
 const n=p.folds*10;
 function panel(a,v,inset=0){
   const fold=T.MathUtils.smoothstep(Math.abs(a)/PI,p.flat,p.flat+.035);
   const phase=a*p.folds,crest=cos(phase);
   const depth=.015*p.depth*(.5+.5*v)*fold;
   const radius=.224+p.flare*(.11*(1-Math.exp(-6*v))+.256*v)+depth*(crest-.18*cos(2*phase))
      +.028*p.stiffness*v**3*cos(4*a)-inset;
   // Only tuck the hidden waistband; keep the island pleats below it.
   const release=p.withBelt===false?1:T.MathUtils.smoothstep(v*p.length,.018,.063);
   const waist=.213+depth*crest-inset;
   return [T.MathUtils.lerp(waist,radius,release)*sin(a),1.519-1.02*p.length*v,
     T.MathUtils.lerp(.86*waist,.86*radius,release)*cos(a)];
 }
 const skirt=surface(root,'Kiutkuub',p.dark,n,30,panel);
 if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=p.folds*48;c.height=512;
   const ctx=c.getContext('2d');
   for(let i=0;i<c.width;i+=48){
     for(const [x,w,color] of [[0,8,p.red],[8,16,p.dark],[24,16,p.stripe],[40,8,p.red]]){
       ctx.fillStyle=color;ctx.fillRect(i+x,0,w,512);
     }
   }
   ctx.fillStyle=p.red;ctx.fillRect(0,505,c.width,7);
   skirt.material.color.set('#ffffff');skirt.material.map=new T.CanvasTexture(c);skirt.material.map.colorSpace=T.SRGBColorSpace;
   skirt.material.map.anisotropy=8;
 }
 surface(root,'Toot',p.dark,n,3,(a,v)=>panel(a,.935+.065*v,.004));
 if(p.apron)root.add(buildSimunaApron(p.apron));
 if(p.withBelt!==false)root.add(skirtBelt({color:p.belt||beltDefaults.color,...p.beltOptions}));
 return addSkirtMotion(root,skirt,p);
}
export function estonianOutfit(d,params={}){
 const {top,bottom,shoes,topColor,bottomColor,shoesColor,estonianFabric,estonianBelt,estonianFlower,estonianSleeve,estonianThread,sockLength,sockColor}=d;
 const simuna=d.simunaShirt==='on';
 const group=new T.Group();
 if(top==='alussark'||(top==='estonian'&&params.withShift)){
   group.add(buildShift({color:top==='alussark'&&topColor||shiftDefaults.color,underBlouse:top==='estonian',outerSkirt:bottom==='estonian'?{...skirtDefaults,...params.skirt}:null,...params.shift}));
 }
 if(top==='estonian'){
     const blouse=buildEstonianBlouse({sleeveEnd:estonianSleeve||kaisedDefaults.sleeveEnd,simuna,buttonSize:d.buttonSize||1,width:d.shirtWidth||1,hemEase:d.hemEase||1,fullness:d.sleeveEase||1,
       color:topColor||(simuna?'#fffefd':kaisedDefaults.color),leaf:simuna?'#153b62':kaisedDefaults.leaf,flower:estonianFlower||kaisedDefaults.flower,...params.blouse});
     group.add(blouse);
     group.userData.bindCloth=blouse.userData.bindCloth;
     group.userData.bakedPose=blouse.userData.bakedPose;
     group.userData.pattern=blouse.userData.pattern;
     group.userData.advance=blouse.userData.advance;
 }
 const beltOptions={weave:d.estonianWeave,...(estonianFabric==='simuna'?{color:'#96192b',width:1.13}:{}),thread:estonianThread||beltDefaults.thread,...params.belt};
 for(const child of group.children)child.userData.wearSlot='top';
 if(bottom==='estonian'||bottom==='kiutkuub'){
   const regional=bottom==='kiutkuub';
   const skirt=(regional?buildKiutkuub:buildEstonianSkirt)({apron:d.simunaApron==='on'?{...d,...params.apron}:null,fabric:estonianFabric==='simuna'?simunaFabric:fabrics.find(f=>f.id===estonianFabric)||fabrics[1],belt:bottomColor,withBelt:estonianBelt!=='off',beltOptions,...(regional?params.island:params.skirt)});
   skirt.userData.wearSlot='bottom';group.add(skirt);
   const wrap=skirt.getObjectByName('KirivooWrap');
   if(wrap)group.add(wrap);
   const advance=group.userData.advance;
   group.userData.advance=(...args)=>{
     const moved=advance?.(...args);
     return skirt.userData.advance(...args)||moved;
   };
 }
 else if(estonianBelt==='kirivoo')group.add(buildKirivoo(beltOptions));
 if(shoes==='pastlad'){
   const shoe=shoeOptions({tie:d.pastladTie||'high',...shoesColor&&{color:shoesColor},...Object.fromEntries(pastladSpecs.map(([k])=>[k,d['pastlad_'+k]])),...params.shoes});
   const pair=buildPastlad(shoe),advance=group.userData.advance;
   pair.userData.wearSlot='shoes';group.add(pair);
   group.userData.advance=(...args)=>{
     const moved=pair.userData.advance(...args);
     return advance?.(...args)||moved;
   };
   for(const sign of [-1,1]){
     const y={none:.17,ankle:.235,crew:.42,knee:.665}[sockLength]||.61;
     surface(group,'Stocking',sockLength==='none'?'#efc5b0':sockColor||'#f2eee8',48,32,(a,v)=>{
       const [x,h,z]=vamp(a,Math.min(1,(1-v)*2),shoe);
       return [sign*.15+x,h+Math.max(0,1-2*v)*(Math.max(.19,y)-.19)-.003*v,z];
     });
   }
 }
 return group;
}

// Use the host bind pose so the thong and the stocking bend together across the ankle.
export function fitPastlad(group,model){
 let skeleton;
 model.traverse(node=>{if(node.isSkinnedMesh&&!skeleton)skeleton=node.skeleton;});
 if(!skeleton)return;
 const meshes=[];
 group.traverse(node=>{
   if(node.isMesh&&!node.isSkinnedMesh&&(node.name==='Stocking'||node.parent.name.startsWith('Pastlad')))meshes.push(node);
 });
 for(const mesh of meshes){
   const geometry=mesh.geometry,pos=geometry.attributes.position;
   const side=pos.getX(0)<0?'L':'R';
   const foot=skeleton.bones.findIndex(b=>b.name==='Foot'+side);
   const shin=skeleton.bones.findIndex(b=>b.name==='Shin'+side);
   if(foot<0||shin<0)continue;
   const indices=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4);
   for(let i=0;i<pos.count;i++){
     const t=T.MathUtils.smoothstep(pos.getY(i),.125,.19);
     indices[4*i]=foot;indices[4*i+1]=shin;weights[4*i]=1-t;weights[4*i+1]=t;
   }
   geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
   geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
   const bound=new T.SkinnedMesh(geometry,mesh.material);
   bound.name=mesh.name;bound.frustumCulled=false;bound.bind(skeleton,new T.Matrix4());
   mesh.parent.add(bound);mesh.removeFromParent();
 }
}
