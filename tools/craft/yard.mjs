// One group from Higeta's dye floor. Measurements in mm, +Z faces the dyer.
// The town documents 180 L Tokoname jars, tataki, and one fire pit per four.
// Section, lids, frame and tool travel are estimates from the working room.
import * as T from '../../public/vendor/three/build/three.module.js';
import sharp from 'sharp';
import {Asset,mesh,turn,rod,box,beam,ring,slab,pipe,rot,pi,tau,sin,cos,X,Y,Z,O,cord,iron,linen} from './geometry.mjs';
const yard=new Asset('indigo-yard',{
  source:'https://www.town.mashiko.lg.jp/cultural_property.php?code=4&mode=detail',
  description:'Higeta, Mashiko. One of 18 groups. Profile, section and work props inferred. Hide FrontBank to expose the section.',
  animation:'UncoverN before DipN or StirN. Omit 1 for Dip and Stir. Vent controls the central fire pit.'
});
const elm='#846349',ash='#ab8b67',dark='#49352c',bamboo='#bc915a';
const clamp=t=>Math.min(1,Math.max(0,t)),ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,f)=>a+(b-a)*f;
let seed=925;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const patina=(x,z)=>.44*sin(.043*x+.09*z)+.23*cos(1.07*x-.51*z)+.33*sin(.037*z-.019*x);
// Porous surface with a few coarse grains. No photographs or baked shadows.
const tex=Buffer.alloc(384*384*3);
for(let i=0;i<tex.length;i+=3){
  const x=i/3%384,y=Math.floor(i/1152);
  const v=218+6*patina(x,y)+39*(rand()-.5)-(rand()<.045?61:0);
  tex[i]=tex[i+1]=tex[i+2]=Math.min(255,v);
}
yard.clayMap=await sharp(tex,{raw:{width:384,height:384,channels:3}}).jpeg({quality:90}).toBuffer();

// Row-major ruled surfaces. Keep common boundaries coincident between
// detachable cuts. Colours, UVs and positions are local to each part.
function grid(part,rows,cols,sample,reverse=false,material=5){
  const g=new T.BufferGeometry(),pos=[],rgb=[],uv=[],idx=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const [x,y,z,tint,gain=1,u=x/410,v=(z-y)/410]=sample(i,j);
    pos.push(x,y,z);uv.push(u,v);
    rgb.push(...new T.Color(tint).multiplyScalar(gain).toArray().map(clamp));
    const k=j*(cols+1)+i;
    if(i&&j){
      const a=k-cols-2,b=a+1,c=k-1;
      if(reverse)idx.push(a,c,b,b,c,k);
      else idx.push(a,b,c,b,k,c);
    }
  }
  for(const [k,a,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
  g.setIndex(idx);g.computeVertexNormals();
  mesh(part,g,O,'white',material,null,-1);
}
const soil=yard.part('RammedEarth'),bank=yard.part('FrontBank'),section=yard.part('CutFace');
const Xc=433,Zc=426,Xe=1190,Ze=1140,H=785,cut=834;
const positions=[[-Xc,Zc],[Xc,Zc],[-Xc,-Zc],[Xc,-Zc]];
// All adjoining surfaces meet at the datum, including the detachable
// bank. Unequal tessellation at the outer edges must not open thin slits.
const floor=(x,z)=>{
  const seam=Math.min(Math.abs(x),Math.abs(z),Xe-Math.abs(x),Ze-Math.abs(z),
    Math.abs(Math.abs(x)-cut),Math.abs(Math.abs(z)-Zc));
  return H+clamp(seam/45)*(3*patina(x,z)+2*cos(x*.014)*sin(z*.03));
};
const tone=(x,z)=>.99+.06*patina(x,z)+.05*sin(.01*x+.02*z);
const rim=[[289,748,'#302a28'],[297,759,'#403534'],[311,775,'#4e413b'],[333,783,'#645449'],[356,785,'#786556'],[382,785,'#877260']];
// Each half-well runs continuously into the four shared corners and
// the circular opening of the hearth. One seam crosses both front axes.
function well(x,z,outward){
  const sx=Math.sign(x),sz=Math.sign(z)*(outward?1:-1),far=outward?Math.sign(z)*Ze:0;
  const part=z>0&&outward?bank:soil;
  const extent=part===bank?cut:Xe;
  const border=[[sx*extent,z]];
  const line=(bx,bz,n)=>{
    const [a,b]=border.at(-1);
    for(let i=1;i<=n;i++)border.push([mix(a,bx,i/n),mix(b,bz,i/n)]);
  };
  line(sx*extent,far,outward?14:10);
  if(outward)line(0,far,24);
  else{
    line(sx*155,0,22);
    for(let i=1;i<=12;i++)border.push([sx*155*cos(i*pi/24),Math.sign(z)*155*sin(i*pi/24)]);
  }
  line(0,z,outward?14:8);
  grid(part,14,border.length-1,(i,j)=>{
    const [bx,bz]=border[i],dx=bx-x,dz=bz-z,dist=Math.hypot(dx,dz);
    const [r,h,col]=rim[j]??[mix(382,dist,(j-5)/9),H,'#907967'];
    const wobble=j<5?patina(dx/dist*135,dz/dist*135)*(j===0?1:5):0;
    const px=x+dx*(r+wobble)/dist,pz=z+dz*(r+wobble)/dist;
    const stain=j>5?1-.32*clamp((232-Math.hypot(px,pz))/65):1;
    return [px,h+floor(px,pz)-H,pz,col,tone(px,pz)*stain];
  },sx*sz<0);
}
// Section edges use the actual outside profile, not vertical cylindrical voids.
const inner=[[28,155],[62,188],[151,231],[299,274],[473,299],[584,302],[657,286],[702,269],[729,264],[754,264]];
const volume=()=>inner.slice(1).reduce((v,[y,b],i)=>{
  const [h,a]=inner[i];return v+pi*(y-h)*(a*a+a*b+b*b)/3e6;
},0);
for(let i=0;i<15;i++){
  const factor=Math.sqrt(180/volume());
  for(const row of inner.slice(0,-3))row[1]*=factor;
}
if(Math.abs(volume()-180)>.001)throw Error('Volume mismatch');
const outer=[[0,171],[12,174],...inner.slice(1,8).map(([y,r])=>[y,r+20]),[721,286],[735,293],[748,295],[754,289]];
const cutProfile=[...outer.slice(0,-1),...rim.slice(1).map(([r,h])=>[h,r])];
function edge(p,left,right,reverse){
  const [x0,z0]=left,[x1,z1]=right;
  grid(p,12,18,(i,j)=>{
    const x=mix(x0,x1,i/18),z=mix(z0,z1,i/18);
    const y=j===12?floor(x,z):j*65+Math.min(1,j)*7*sin(.008*x+.013*z+j);
    const col=y<140?'#594537':y<525?'#80604b':y<705?'#90705b':'#a18a73';
    return [x,y,z,col,(.86+.14*patina(x+y,z+y))*(j%5===2?.87:1)];
  },reverse);
}
// The opening stops inside the lid rests. Leave solid ground under the
// side rails and close the two reveal faces even when the front is removed.
for(const side of [-1,1]){
  edge(soil,[side*Xe,Zc],[side*Xe,Ze],side>0);
  edge(section,[side*cut,Zc],[side*cut,Ze],side<0);
  edge(soil,[side*cut,Ze],[side*Xe,Ze],side<0);
  grid(soil,14,9,(i,j)=>{
    const x=side*mix(cut,Xe,i/9),z=mix(Zc,Ze,j/14);
    return [x,floor(x,z),z,'#907967',tone(x,z)];
  },side>0);
  edge(soil,[side*Xe,-Ze],[side*Xe,Zc],side>0);
  for(const dir of [-1,1]){
    grid(section,cutProfile.length-1,14,(i,j)=>{
      const [y,r]=cutProfile[j],x=mix(side*(Xc+dir*r),dir===1?side*cut:0,i/14);
      const h=y<740?y:mix(y,H,i/14)+floor(x,Zc)-H;
      return [x,h,Zc,y>720?'#96806b':y>160?'#856349':'#564239',(.77+.25*clamp(i/3))*tone(x,h)];
    },dir*side<0);
  }
}
edge(bank,[-cut,Ze],[cut,Ze],false);
edge(soil,[-Xe,-Ze],[Xe,-Ze],true);
box(soil,[0,2,0],[2*Xe,4,2*Ze],'#4e3b2e',5);
for(const [x,z] of positions){well(x,z,true);well(x,z,false);}


// Glazed neck, recessed foot, throwing ridges and a separate liquid surface.
function jarAt(x,z,n){
  const jar=yard.part('Jar'+n,[x,0,z]);
  jar.extras={litres:volume(),material:'Tokoname',profile:'inferred'};
  const profile=[...outer,[758,277],[756,267],...inner.slice().reverse()];
  grid(jar,profile.length-1,64,(i,j)=>{
    const [h,r]=profile[j],t=i*tau/64;
    const gain=.93+.075*sin(3*t+h*.006)+.04*cos(17*t)+.035*cos(t*41+h);
    return [r*cos(t),h,r*sin(t),h>625?'#493330':h<40?'#653e30':'#995138',gain];
  },true,3);
  turn(jar,O,Y,[[0,171],[28,155]],'#673c2e',3,48);
  for(const j of [3,5,8,10]){
    const [y,r]=outer[j];
    ring(jar,[0,y,0],Y,r-.8,2.2,j<7?'#82422c':'#302527',3,64);
  }
  const liquid=yard.part('Indigo'+n,[0,701,0],jar);
  grid(liquid,12,64,(i,j)=>{
    const t=i*tau/64,r=2+j*22.32,u=r*cos(t),v=r*sin(t);
    const g=sin(4*t+r*.017)+.4*cos(11*t-r*.04);
    const light=clamp((v-12)/153)*clamp((260-r)/80)*(.58+.42*cos(u*.113+g*.38));
    const col=new T.Color('#101f30').lerp(new T.Color('#659293'),.45*light);
    return [u,.9*g*r/270,v,col,(1+.11*g)*(j===12?.47:1)];
  },false,4);
  turn(liquid,O,Y,[[-3,269],[-1,268]],'#112736',4,40);
  // Clusters of small blue-green bubbles, kept off the centre of the bath.
  const foam=yard.part('Bloom'+n,O,liquid);
  for(let group=0;group<7;group++){
    const a=rand()*tau,r=179+rand()*51;
    for(let b=0;b<6;b++){
      const u=r*cos(a)+49*(rand()-.5),v=r*sin(a)+43*(rand()-.5),d=2+rand()**2*8;
      turn(foam,[u,1.3,v],Y,[[0,d],[d*.38,d*.84],[d*.6,d*.46]],b%4?'#31555b':'#709089',4,7);
    }
  }
}
function lidAt(x,z,n){
  const side=Math.sign(x),radius=344;
  const lid=yard.part('Lid'+n,[x,803,z]);
  const colors=['#8c775d','#9e896c','#88735c','#a0886a','#947b5c'];
  // Five distinct boards. Only the end boards are clipped at the corners.
  const widths=[-344,-217,-87,79,212,344];
  for(let j=0;j<5;j++){
    const a=widths[j]+3,b=widths[j+1]-3;
    const cut=77+rand()*16;
    let outline=[[-344,a],[344,a],[344,b],[-344,b]];
    if(j===0)outline=[[-344+cut,a],[344-cut,a],[344,a+cut],[344,b],[-344,b],[-344,a+cut]];
    if(j===4)outline=[[-344,a],[344,a],[344,b-cut],[344-cut,b],[-344+cut,b],[-344,b-cut]];
    slab(lid,O,outline,22,colors[(j+2*n)%5],rot(X,pi/2),0,2);
    for(let k=0;k<4;k++){
      const start=rand()*310-217,v=mix(a+12,b-12,rand());
      rod(lid,[start,13,v],[start+55+rand()*96,13,v+rand()*2],.68,'#6f563e',0,4);
    }
  }
  for(const dx of [-203,203]){
    box(lid,[dx,29,0],[56,34,652],elm,0,null,4);
    for(let j=0;j<5;j++){
      const p=(widths[j]+widths[j+1])/2;
      turn(lid,[dx,46,p],Y,[[-2,7],[1,7],[3,4]],iron,1,10);
    }
  }
  // Lift above the earthen lip, tilt towards the nearest wall, then set
  // the bottom edge in a stop. Each lid has its own parking space.
  const angle=u=>1.45*ease((u-.11)/.65);
  yard.track('Uncover'+n,lid,'rotation',1,64,u=>rot(Z,side*angle(u)));
  yard.track('Uncover'+n,lid,'translation',1,64,u=>{
    const t=angle(u),travel=ease((u-.1)/.72);
    return [mix(x,side*1020,travel),803+86*ease(u/.11)+radius*sin(t)-99*ease((u-.82)/.18),z];
  });
  for(const dz of [-216,216])box(soil,[side*951,808,z+dz],[27,48,45],dark,0,null,3);
}
for(const [i,[x,z]] of positions.entries()){
  jarAt(x,z,i+1);
  lidAt(x,z,i+1);
}
const hearth=yard.part('Hearth');
turn(hearth,O,Y,[[0,119],[620,126],[743,135],[760,169],[784,162],[790,133],[783,111],[733,97],[158,94],[120,83]],'#413934',5,48);
turn(hearth,O,Y,[[122,90],[616,95],[631,83]],'#3a302c',5,36);
for(let i=0;i<95;i++){
  const t=tau*rand(),r=86*Math.sqrt(rand()),ember=rand();
  box(hearth,[r*cos(t),631+rand()*18-r*.1,r*sin(t)],[7+rand()*7,8,12+rand()*14],
    ember<.12?'#dc6233':ember<.4?'#2a2220':'#82756a',5,rot(Y,t*3));
}
const cover=yard.part('FireCover',[0,791,0]);
turn(cover,O,Y,[[0,132],[6,139],[13,138],[19,134],[26,123],[36,98],[45,61],[47,27],[50,19],[68,17],[73,24],[82,24],[85,20]],'#463a35',3,48);
ring(cover,[0,10,0],Y,138,2,iron,1);
yard.track('Vent',cover,'translation',1,48,u=>[0,791+121*sin(u*pi),418*ease(u)]);


// A removable bay at the edge of the room. Half-height lattice panels,
// exposed joints, high ventilation slots and a strip of bamboo ceiling.
const wall=yard.part('WindowBay'),timber='#593928',light='#885b38';
const wood=(p,s,c=timber,b=3)=>box(wall,p,s,c,0,null,b);
for(const x of [-1115,0,1115]){
  wood([x,1650,-1083],[99,1740,98],timber,6);
  wood([x,855,-1083],[117,128,116],dark);
  for(const y of [924,1516,2165])wood([x,y,-1024],[43,45,30],elm);
}
for(const [y,h,w] of [[824,89,124],[935,53,92],[1510,66,105],[2160,73,102],[2430,119,156]]){
  wood([0,y,-1083],[2360,h,w],timber,5);
  wood([0,y+h/2-6,-1081+w/2],[2345,12,11],light,1);
}
for(const s of [-1,1]){
  const x=s*559;
  for(let n=0;n<2;n++){
    const center=x+(n-.5)*507;
    wood([center,1218,-1080],[498,521,15],'#ddceb0',0);
    for(let i=0;i<=5;i++)wood([center-247+i*98.8,1219,-1054],[i===0||i===5?23:12,522,23],elm,0);
    for(const y of [994,1161,1328,1462])wood([center,y,-1053],[506,13,24],elm,0);
    wood([center+214,1219,-1039],[14,63,8],dark);
  }
  for(let i=0;i<16;i++)wood([x-476+i*63.5,2287,-1083],[25,177,64],timber,0);
  wood([s*1114,2365,-955],[128,121,373],dark,6);
  wood([s*1115,1091,0],[67,66,2090],timber,4);
  for(const z of [-848,0,848]){
    wood([s*1114,987,z],[59,404,65],light,4);
    wood([s*1114,1170,z],[72,18,80],dark,2);
  }
}
for(let i=0;i<68;i++){
  const x=-1139+i*34;
  rod(wall,[x,2515,-1139],[x,2515,-811],16,i%3?ash:bamboo,0,8);
  rod(wall,[x,2515,-811],[x,2515,-808],11,dark,0,8);
}
wood([0,2467,-852],[2360,68,63],dark,4);
// Needle-fine ties and separate bent strands form the hanging skeins.
const skeins=yard.part('Hanks',O,wall);
for(const x of [-951,951]){
  wood([x,2026,-1026],[52,121,40],elm);
  wood([x,2002,-969],[46,39,194],light);
  wood([x,2031,-887],[38,49,18],timber);
}
rod(wall,[-1021,2042,-922],[1021,2042,-922],23,bamboo,0,18);
for(const x of [-976,-741,-203,338,814,990])ring(wall,[x,2042,-922],X,23,2.8,elm,0,16);
const colors=['#b8c9c1','#7ca7b6','#456b88','#2d526f','#263f64','#1d3045'];
for(let j=0;j<6;j++){
  const x=48+j*123,h=[385,436,451,396,475,441][j];
  for(let i=0;i<8;i++){
    const offset=(i-3.5)*10;
    const path=Array.from({length:28},(_,k)=>{
      const t=k*tau/28,f=(1-cos(t))*.5;
      const y=2042+34-(h+34)*f;
      return [x+offset*(.87+.16*cos(11*f))+6*sin(10*f+j),y,
        -922+Math.tanh(5*sin(t))*(34+13*sin(f*7)+7*sin(f*25+i*.36))];
    });
    pipe(skeins,path,6.1,new T.Color(colors[j]).multiplyScalar(.81+rand()*.36),2,5,26,true);
  }
  for(const y of [1958,2105-h]){
    const path=Array.from({length:16},(_,k)=>[x+50*sin(k*pi/8),y+4*sin(k*pi/4),-922+56*cos(k*pi/8)]);
    pipe(skeins,path,3.4,cord,2,5,20,true);
  }
}

// Shallow bamboo basket. Each horizontal strip changes radius at every
// stake, with the crossings offset one stake on the next row.
const tools=yard.part('FloorTools');
const basket=yard.part('Basket',[877,788,935],tools);
const reed=['#b5854e','#cfab73','#ad7848','#cb9960'];
for(let j=0;j<10;j++){
  grid(basket,1,80,(i,k)=>{
    const t=i*pi/40,y=15+j*12+10*k,r=113+y*.34+5*cos(i*pi/2+j*pi);
    return [r*cos(t),y,r*sin(t),reed[j%4],.95+.12*sin(t*20+j*pi)];
  },true,0);
}
for(let i=0;i<40;i++){
  const t=i*pi/20,p=(y,d=0)=>[(113+y*.34)*cos(t+d),y,(113+y*.34)*sin(t+d)];
  beam(basket,p(4),p(137),9,6,reed[(i+1)%4],0);
}
for(const [y,r] of [[6,114],[13,117],[134,158],[143,158]])ring(basket,[0,y,0],Y,r,5,elm,0,40);
turn(basket,O,Y,[[0,111],[10,116]],bamboo,0,32);
for(let i=0;i<3;i++){
  const p=[(i-1)*66,83+(i%2)*42,0];
  turn(basket,p,Z,[[-95,24],[-89,38],[83,38],[95,29]],colors[1+i*2],2,18);
  for(const z of [-35,35])ring(basket,[p[0],p[1],z],Z,38,2.8,cord,2,16);
}
// Staved pail, hoops, bail pivots and long-handled scoop.
const pail=yard.part('Pail',[-859,788,938],tools);
for(let j=0;j<19;j++){
  const t=tau*j/19;
  box(pail,[127*cos(t),120,127*sin(t)],[18,240,42],j%3?elm:ash,0,rot(Y,-t),2);
}
turn(pail,O,Y,[[6,127],[19,126]],elm,0,24);
for(const y of [36,192])turn(pail,[0,y,0],Y,[[-9,136],[-7,141],[7,141],[9,136],[9,132],[-9,132]],iron,1,32,true);
const bail=Array.from({length:23},(_,k)=>[145*cos(k*pi/22),204+157*sin(k*pi/22),-29*sin(k*pi/22)]);
pipe(pail,bail,4,iron,1,7,28);
for(const s of [-1,1])rod(pail,[s*119,204,0],[s*153,204,0],9,iron,1);
rod(pail,[-44,356,-28],[44,356,-28],11,ash,0,14);
rod(pail,[45,35,0],[-127,409,120],10,bamboo,0,12);
turn(pail,[44,29,0],Y,[[0,51],[65,54],[65,47],[9,43]],bamboo,0,18);


// The same tools visit each of the four wells. Lift off the fork, clear
// the back rail, cross horizontally, lower, then reverse the path.
const rack=yard.part('DyeRack'),carrier=yard.part('DipRod',[-Xc,1490,-893]);
const cloth=yard.part('Cloth',O,carrier);
linen(cloth,'#f4e7cc');
rod(carrier,[-310,0,0],[310,0,0],17,bamboo,0,20);
for(const s of [-1,1]){
  const px=-Xc+s*273;
  box(rack,[px,1128,-893],[44,693,52],elm,0,null,3);
  box(rack,[px,816,-901],[84,57,182],dark,0,null,3);
  for(const d of [-1,1])box(rack,[px,1486,-893+d*28],[44,70,13],dark,0,null,2);
  for(let i=0;i<4;i++)ring(carrier,[s*(220+6*i),0,0],X,17,3,cord,2,14);
}
const paddle=yard.part('Paddle',[849,1295,-893]);
rod(paddle,[0,-461,0],[0,406,0],13,ash,0,12);
box(paddle,[0,-362,0],[64,204,29],dark,0,null,5);
for(let i=0;i<8;i++)ring(paddle,[0,297+6*i,0],Y,14,3,cord,2,12);
box(rack,[849,809,-893],[113,45,108],dark,0,null,4);
turn(rack,[849,829,-893],Y,[[0,55],[108,55],[114,51],[114,43],[2,43]],elm,0,24);
for(const [i,[x,z]] of positions.entries()){
  const suffix=i===0?'':String(i+1);
  for(const tool of [carrier,paddle]){
    const stir=tool===paddle,clip=(stir?'Stir':'Dip')+suffix;
    yard.track(clip,tool,'translation',stir?5:4,144,u=>{
      const f=Math.min(u,1-u),exit=ease((f-.08)/.07);
      const cross=ease((f-.15)/.12),down=ease((f-.27)/.16);
      const angle=tau*2*ease((u-.35)/.30);
      const radius=stir?125*down:0;
      return [mix(tool.p[0],x,cross)+radius*cos(angle),
        mix(tool.p[1],1580,ease(f/.08))-down*(1580-(stir?854:825)),
        mix(mix(-893,-643,exit),z,cross)+radius*sin(angle)];
    });
  }
}
await yard.save();
