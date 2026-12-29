import * as T from '../vendor/three/build/three.module.js';

export const simunaLook={
 top:'estonian',bottom:'estonian',shoes:'pastlad',sockLength:'knee',sockColor:'#faf9f5',
 waistKnot:'off',legWarmers:'none',estonianFabric:'simuna',estonianBelt:'kirivoo',
 estonianSleeve:'gathered',simunaShirt:'on',simunaApron:'on',simunaHat:'on',
 simunaBraid:'on',simunaRed:'on',simunaMulti:'on',hat:'none',headband:'none',
 jewelry:'none',braidStyle:'default',pendant:'none',estonianFlower:'#d21c43',
 estonianThread:'#f6dfbb',shoesColor:'#201f21'
};
export const simunaFabric={
 id:'simuna',label:'Simuna · 茜红橙条',repeat:14,grid:0,border:[],bands:[],
 stripes:[['#ac1e24',8],['#f69038',3],['#fae6ac',1],['#253653',3],['#972227',4],
 ['#e84624',8],['#552336',3],['#e4ad50',1],['#253d42',4],['#eecd9d',1],['#e95729',5]]
};
export const apronDefaults={apronColor:'#548cb8',apronWidth:1,apronLength:1,folds:6,tapeWidth:1};
export function buildSimunaApron(options={}){
 const {apronColor,apronWidth,apronLength,folds,tapeWidth}= {...apronDefaults,...options};
 const group=new T.Group();
 const w=112,h=44,positions=[],uv=[],indices=[];
 // The middle sector of the tape's lower selvedge is also the apron top.
 const band=(a,t)=>[(.252+.002*t)*Math.sin(a),1.53-.027*tapeWidth*t,(.203+.002*t)*Math.cos(a)];
 const stitch=(a,b,c,d)=>indices.push(a,c,b,b,c,d);
 const add=(q,u,v)=>{positions.push(...q);uv.push(u,v);return positions.length/3-1};
 const span=1.11*apronWidth;
 const n=w+96;
 for(let j=0;j<=1;j++)for(let i=0;i<n;i++){
   const angle=i<=w?span*(2*i/w-1):span+(2*Math.PI-2*span)*(i-w)/96;
   add(band(angle,j),i/n,1-j*.02);
   if(!j)stitch(i,(i+1)%n,i+n,(i+1)%n+n);
 }
 const mesh=new T.BufferGeometry();
 mesh.addGroup(0,indices.length,0);
 for(let j=1;j<=h;j++)for(let i=0;i<=w;i++){
   const u=i/w,v=j/h,t=2*u-1;
   const a=t*span*(1-.35*v**.65);
   const y=1.53-.027*tapeWidth-1.066*v*apronLength;
   const f=(1.521-y)/1.221;
   const spread=.077*(1-Math.exp(-7*f))+.199*f;
   const phase=2*Math.PI*(folds*u+.10*Math.sin(t*4+v)+.12*v);
   const depth=(.022-.008*v)*(Math.cos(phase)+.38*Math.sin(2*phase));
   const start=band(span*t,1),release=T.MathUtils.smoothstep(v,0,.14);
   const coord=[(.272+spread+depth)*Math.sin(a),y+.009*Math.sin(phase+.3)*v,
     (.24+.81*spread+depth)*Math.cos(a)+.018*v*t];
   const k=add(coord.map((val,l)=>l===1?val:T.MathUtils.lerp(start[l],val,release)),u,1-v);
   const above=j===1?n+i:k-w-1;
   if(i)stitch(above-1,above,k-1,k);
 }
 mesh.addGroup(n*6,indices.length-n*6,1);
 mesh.setIndex(indices);
 mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 mesh.computeVertexNormals();
 const linen=color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.96});
 const panel=new T.Mesh(mesh,[linen('#952736'),linen(apronColor)]);
 panel.name='SimunaApron';
 group.add(panel);
 return group;
}

// 31025 shows the repeat centred on the slit. 31031 resolves the two
// different flower centres, twisted runners and alternating side shoots.
export function simunaLinen(p){
 const c=document.createElement('canvas');c.width=4096;c.height=1024;
 const ctx=c.getContext('2d'),r=p.flower,n=p.leaf;
 ctx.fillStyle=p.color;ctx.fillRect(0,0,c.width,c.height);
 ctx.translate(0,1012);ctx.scale(c.width/(12*160),2.15*p.embroidery);
 function path(d,color,line=0){
   const shape=new Path2D(d);
   if(line){ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke(shape)}
   else{ctx.fillStyle=color;ctx.fill(shape)}
 }
 function berry(x,y,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,6.6,0,Math.PI*2);ctx.fill();
 }
 for(let i=0;i<=12;i++){
   ctx.save();ctx.translate(i*160,0);
   const pointed=i%2===1;
   path('M0 -23 Q80 3 160 -23',n,7);
   for(let k=0;k<16;k++){
     const u=(k+.5)/16,y=-23+52*u*(1-u);
     path(`M${160*u-3} ${y+3.4}l6 -6.8`,r,5);
   }
   path('M80 -10 Q71 -51 86 -80 M78 -35 Q64 -50 58 -45 M78 -28 Q87 -39 99 -34 M78 -64 Q65 -80 57 -76 M80 -58 Q89 -73 101 -67',n,2);
   berry(58,-45,r);berry(99,-34,n);berry(57,-76,n);berry(101,-67,r);
   for(const s of [-1,1]){
     ctx.save();ctx.scale(s,1);
     path('M0 -23 Q6 -12 0 -5 Q-6 -12 0 -23',pointed?n:r);
     if(pointed){
       path('M0 -22 Q62 -19 51 -76 Q39 -64 37 -54 Q33 -34 0 -22 M11 -51 Q32 -77 30 -97 Q10 -79 11 -51',r);
       path('M0 -22 Q48 -22 40 -83 Q18 -64 0 -22',n);
     }else{
       path('M0 -22 Q51 -22 53 -60 Q33 -70 0 -22',n);
       path('M0 -22 Q47 -38 39 -76 Q18 -94 0 -22',r);
     }
     ctx.restore();
   }
   ctx.save();
   ctx.clip(new Path2D(pointed?'M0 -23 Q-40 -61 0 -95 Q40 -61 0 -23':'M0 -23 C-9 -41 -36 -94 0 -95 C36 -94 9 -41 0 -23'));
   ctx.fillStyle=n;ctx.fillRect(-25,-98,50,76);
   if(pointed){
     ctx.translate(0,-60);ctx.rotate(Math.PI/4);
     for(let j=-6;j<6;j++)for(let k=-6;k<6;k++)if((k+j)%2===0){
       ctx.fillStyle=k%3===0?r:'#fdf6e8';ctx.fillRect(7*k,7*j,6.7,6.7);
     }
   }else{
     for(let j=-91;j<-23;j+=13){
       ctx.fillStyle=r;ctx.fillRect(-23,j,46,6);
       ctx.fillStyle='#fff4db';for(let k=-20;k<=20;k+=4)ctx.fillRect(k,j+2,1.6,1.6);
     }
   }
   ctx.restore();
   path('M72 -43 Q58 -62 71 -71 Q77 -59 72 -43 M79 -59 Q95 -72 92 -88 Q80 -81 79 -59',r);
   path('M78 -32 Q91 -43 86 -56 Q76 -49 78 -32 M79 -60 Q67 -75 72 -90 Q82 -79 79 -60',n);
   path('M0 -2 H160',n,2);
   for(let j=0;j<160;j+=10){
     path(`M${j} -108 l5 6 5 -6`,n,1.8);
     ctx.fillStyle=r;ctx.fillRect(j-1.5,-110,3,3);ctx.fillRect(j+3.5,-104,3,3);
   }
   ctx.restore();
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

export function simunaLace(){
 const c=document.createElement('canvas');c.width=2048;c.height=96;
 const ctx=c.getContext('2d');ctx.strokeStyle='#fffdfa';ctx.lineWidth=2.5;
 for(let i=-48;i<=c.width+48;i+=12){
   ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+48,96);ctx.moveTo(i,0);ctx.lineTo(i-48,96);ctx.stroke();
 }
 for(let x=0;x<=c.width;x+=64){
   ctx.beginPath();
   for(let j=0;j<8;j++){
     const a=j*Math.PI/4;
     ctx.moveTo(x,48);ctx.ellipse(x+Math.cos(a)*14,48+Math.sin(a)*14,14,5,a,0,Math.PI*2);
   }
   ctx.stroke();
 }
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,6);ctx.fillRect(0,90,c.width,6);
 return new T.CanvasTexture(c);
}

export function brassClasp(scale=1){
 const button=new T.Group();
 button.name='SimunaClasp';
 const gold=new T.MeshStandardMaterial({color:'#c79547',roughness:.35,metalness:.52});
 const raised=new T.MeshStandardMaterial({color:'#efd58f',roughness:.3,metalness:.44});
 const recess=new T.MeshStandardMaterial({color:'#64401f',roughness:.65});
 function add(name,geo,mat,z){
   const m=new T.Mesh(geo,mat);m.name=name;m.position.z=z;button.add(m);return m;
 }
 add('ClaspPlate',new T.SphereGeometry(.024,32,16),gold,0).scale.z=.34;
 for(const radius of [.023,.019]){
   add('ClaspRim',new T.TorusGeometry(radius,.0013,8,48),raised,.005);
 }
 for(let i=0;i<20;i++){
   const a=Math.PI*i/10;
   const stud=add('ClaspStud',new T.SphereGeometry(.00145,6,5),raised,.006);
   stud.position.x=.021*Math.cos(a);stud.position.y=.021*Math.sin(a);
 }
 add('ClaspAperture',new T.CircleGeometry(.011,28),recess,.0083).scale.y=.71;
 add('ClaspPin',new T.CapsuleGeometry(.0016,.026,4,8),raised,.01).rotation.z=Math.PI/2;
 button.scale.set(1.09*scale,.72*scale,scale);
 return button;
}
