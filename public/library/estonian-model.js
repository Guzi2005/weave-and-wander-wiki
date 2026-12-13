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
export const pastladDefaults={color:leathers[0][0],toe:1,thickness:1,gathers:15,strap:1,height:1,turns:2};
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
export function buildEstonianSkirt(options={}){
 const p={...skirtDefaults,...options},root=new T.Group(),f=p.fabric;
 // Soft, irregular gathers decay from the waist independently of the woven repeat.
 const skirt=surface(root,'EstonianSkirt',typeof document==='undefined'?f.stripes[0][0]:'#ffffff',144,44,(a,v)=>{
   const roll=a+.045*sin(3*a+v)+.027*v*sin(5*a);
   const r=p.gather*(1-Math.exp(-22*v))*(.016*sin(19*roll)*Math.exp(-5*v)+(.012+.015*v)*sin(8*roll+.4)+.011*cos(5*roll));
   const spread=p.flare*(.095*(1-Math.exp(-7*v))+.313*v);
   return [(.199+spread+r)*sin(a),1.521-1.082*v*p.length+.009*v*cos(5*a),(.173+.81*spread+r)*cos(a)];
 });
 if(typeof document!=='undefined'){
   const map=new T.CanvasTexture(clothCanvas(f));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;skirt.material.map=map;
 }
 const belt=surface(root,'EstonianBelt',p.belt||'#823343',144,8,(a,v)=>[(.209+.026*v)*sin(a),1.587-.093*v,(.184+.024*v)*cos(a)]);
 if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=1536;c.height=96;
   const ctx=c.getContext('2d');ctx.fillStyle=p.belt||'#823343';ctx.fillRect(0,0,1536,96);ctx.fillStyle='#ebd7ad';
   for(const y of [6,13,80,87])ctx.fillRect(0,y,1536,3);
   for(let i=0;i<256;i++)for(let j=-4;j<=4;j++){
     const d=Math.abs(i%16-8)+Math.abs(j);
     if(d===4||d===1||d===10)ctx.fillRect(i*6,45+j*6,6,6);
   }
   belt.material.color.set('#ffffff');belt.material.map=new T.CanvasTexture(c);belt.material.map.colorSpace=T.SRGBColorSpace;
 }
 const pos=skirt.geometry.attributes.position,rest=pos.array.slice();
 let angle=0,speed=0;
 root.userData.advance=(dt,turn,reset)=>{
   dt=Math.min(dt,.04);
   speed=reset?0:(speed-55*angle*dt-T.MathUtils.clamp(turn,-.18,.18)*3*p.swing)*Math.exp(-7*dt);
   if(!angle&&!speed)return false;
   angle=reset?0:T.MathUtils.clamp(angle+speed*dt,-.26,.26);
   if(Math.abs(angle)+Math.abs(speed)<.0001)angle=speed=0;
   for(let i=0;i<pos.count;i++){
     const v=1-skirt.geometry.attributes.uv.getY(i),a=angle*v*v,x=rest[i*3],z=rest[i*3+2];
     pos.setXYZ(i,x*cos(a)+z*sin(a),rest[i*3+1],z*cos(a)-x*sin(a));
   }
   pos.needsUpdate=true;skirt.geometry.computeVertexNormals();return true;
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
function ankle(y){
 const u=T.MathUtils.smoothstep(y,.112,.17);
 return [.094-.009*u,.073-.028*u,.105-.015*u];
}
export function buildPastlad(options={}){
 const p={...pastladDefaults,...options},root=new T.Group();
 for(const side of [-1,1]){
   const foot=new T.Group();foot.name=side<0?'PastladL':'PastladR';root.add(foot);
   const cx=.15*side;
   function leather(a,v){
     const [y,width,depth,z]=section([[.012,.103,.154,.108],[.032,.113,.166,.108],[.066,.115,.167,.108],[.095,.111,.151,.102],[.112,.098,.114,.082],[.119,.094,.101,.072]],v);
     const front=Math.max(0,cos(a)),pinch=.005*v*v*front*cos(a*p.gathers*2);
     return [cx+sin(a)*(width+pinch+.003*(p.thickness-1)+front*(p.toe-1)*.044),y+.009*v*front+pinch*.6,z+cos(a)*(depth+pinch)];
   }
   surface(foot,'GatheredHide',p.color,128,30,leather);
   surface(foot,'FoldedSole',p.color,72,6,(a,v)=>[cx+.104*v*sin(a),.012-.009*p.thickness*(1-v**8),.108+.155*v*cos(a)]);
   cord(foot,'RolledEdge',p.color,samples(120,u=>leather(tau*u,1)),.004*p.thickness,true);
   // One continuous lace passes through the rim then crosses over the instep and behind the ankle.
   const path=samples(114,u=>{
     const a=.73+(tau-1.46)*u,point=leather(a,.91);
     point[0]+=.004*sin(a)*sin(20*a);point[2]+=.004*cos(a)*sin(20*a);return point;
   });
   for(const sign of [-1,1]){
     const tail=samples(1+40*p.turns,u=>{
       const t=u*(1+40*p.turns)/(40*p.turns),a=sign*(-.73+(tau*p.turns+.73)*t),y=.117+.143*t*p.height;
       const [x,z,d]=ankle(y),over=p.strap*(.003+.003*(sign>0?1:0));
       return [cx+(x+over)*sin(a),y,z+(d+over)*cos(a)];
     });
     const knot=tail.at(-1),h=knot[1];
     tail.push([cx+sign*.013,h+.006,.147],[cx+sign*.028,h+.015,.153],[cx+sign*.044,h+.002,.151],[cx+sign*.015,h,.148],[cx+sign*.023,h-.025,.155],[cx+sign*.032,h-.044,.157]);
     if(sign<0)path.unshift(...tail.reverse());else path.push(...tail);
   }
   cord(foot,'CrossedThong',p.color,path,.0064*p.strap);
 }
 return root;
}
export function buildEstonianBlouse(color='#fff9ee'){
 const root=new T.Group();
 surface(root,'Linen',color,96,32,(a,v)=>{
   const [y,x,z]=section([[1.936,.094,.098],[1.885,.16,.138],[1.796,.206,.171],[1.684,.222,.189],[1.60,.219,.187],[1.56,.182,.164],[1.51,.174,.154]],v);
   const d=.008*sin(18*a+.4*sin(v*5))*sin(v*PI);
   return [(x+d)*sin(a),y,(z+d)*cos(a)];
 });
 for(const s of [-1,1]){
   const suffix=s<0?'L':'R';
   surface(root,'EstonianSleeve'+suffix,color,56,36,(a,v)=>{
     const [y,x,r]=section([[1.898,.125,.025],[1.848,.166,.081],[1.745,.203,.099],[1.55,.259,.105],[1.353,.295,.106],[1.286,.31,.085],[1.264,.31,.056],[1.21,.315,.056]],v);
     const w=r+.006*sin(12*a+.6*v)*sin(PI*v);
     return [x*s+w*sin(a),y,.022+w*cos(a)];
   });
   for(let i=0;i<5;i++){
     const a=s*(.39+i*.29);
     for(let j=0;j<6;j++){
       const t=tau*j/6;
       const petal=new T.Mesh(new T.SphereGeometry(.008,8,6),new T.MeshStandardMaterial({color:j%2?'#ae3841':'#d68933'}));
       petal.name='CollarEmbroidery';
       petal.position.set(.159*sin(a)+.01*cos(t),1.888+.01*sin(t),.14*cos(a)+.006);
       root.add(petal);
     }
   }
 }
 return root;
}
export function estonianOutfit({top,bottom,shoes,topColor,bottomColor,shoesColor,estonianFabric,sockLength,sockColor},params={}){
 const group=new T.Group();
 if(top==='estonian')group.add(buildEstonianBlouse(topColor||undefined));
 if(bottom==='estonian'){
   const skirt=buildEstonianSkirt({fabric:fabrics.find(f=>f.id===estonianFabric)||fabrics[1],belt:bottomColor,...params.skirt});
   group.add(skirt);group.userData.advance=skirt.userData.advance;
 }
 if(shoes==='pastlad'){
   group.add(buildPastlad({...shoesColor&&{color:shoesColor},...params.shoes}));
   for(const sign of [-1,1]){
     const y={none:.17,ankle:.235,crew:.42,knee:.665}[sockLength]||.61;
     surface(group,'Stocking',sockLength==='none'?'#efc5b0':sockColor||'#f2eee8',48,32,(a,v)=>{
       const h=y-(y-.103)*v,[x,z,d]=ankle(h);
       return [sign*.15+x*sin(a),h,z+d*cos(a)];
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
