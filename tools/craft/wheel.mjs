import {Asset,turn,rod,box,ring,slab,pipe,axis,rot,V,pi,tau,sin,cos,X,Y,Z,O,cord,bone,iron,gold} from './geometry.mjs';
const a=new Asset('lnm-em-4969',{
  source:'https://www.limis.lt/valuables/e/805191/957198741',referenceViews:[957198766,957198777],
  measurements:'height 1140 mm, wheel diameter 580 mm',motion:'Working reconstruction. Estimated double drive. One revolution per 2 s.',
  variants:'Legs13488, Hub13488 and Spokes13735 adapt profiles from other LNM wheels to the EM 4969 frame.'
});
const base=a.root,honey='#b57539',dark='#754426',nut='#965327',edge='#ca8c4a';
const axle=541,top=982,fly=a.part('Flywheel',[0,axle,0]);
const profile=(p,d,c,steps=24)=>turn(base,p,d,c,honey,0,steps);
box(base,[0,222,0],[192,32,158],honey,0,null,3);
for(const [name,other] of [['Legs4969',false],['Legs13488',true]]){
  const legs=a.part(name);
  if(other)legs.scale=[0,0,0];
  for(const s of [-1,1])for(const t of [-1,1]){
    const start=[s*67,214,t*53],end=[s*150,13,t*149];
    const dir=V(end).sub(V(start)),L=dir.length();
    const shape=other?[[0,16],[.13,19],[.16,22],[.18,21],[.19,14],[.22,13],[.26,18],[.34,20],[.39,15],[.42,12],[.43,17],[.46,17],[.47,12],[.79,14],[.8,17],[.83,17],[.85,13],[.94,18],[1,17]]:
      [[0,16],[.16,19],[.24,19],[.257,18],[.263,12],[.28,12],[.30,16],[.39,19],[.50,20],[.59,18],[.65,14],[.675,10],[.69,11],[.735,17],[.82,20],[.94,19],[.98,17],[1,13]];
    turn(legs,start,dir.toArray(),shape.map(([u,r])=>[u*L,r]),honey);
    turn(legs,[end[0],0,end[2]],Y,[[0,12],[3,14],[9,16],[15,16],[19,13]],honey);
  }
}
for(const z of [-65,65]){
  profile([0,0,z],Y,[[232,16],[239,21],[254,21],[339,20],[354,17],[361,12],[367,14],[375,20],[388,22],[401,19],[406,13],[412,16],[417,18],[519,23],[550,23],[645,18],[653,16],[657,12],[668,12],[672,16],[683,21],[701,22],[743,20],[747,15],[754,13],[765,14],[768,20],[771,21],[775,15],[791,12],[808,12],[810,20],[815,21],[822,15],[827,12],[844,12]]);
  for(const y of [253,342,420,643,708,734,768])ring(base,[0,y,z],Y,y===420?18:20,.7,dark);
}
profile([0,857,0],Z,[[-86,9],[-67,11],[-39,14],[3,13],[10,20],[27,23],[46,21],[53,16],[61,14],[64,20],[69,20],[76,15],[81,18],[167,19],[170,16]]);
profile([0,0,-65],Y,[[820,13],[829,22],[839,27],[862,30],[881,26],[889,17],[900,14],[903,18],[906,18],[909,13],[929,15],[937,21],[941,30],[946,32],[1016,32],[1024,26],[1027,19],[1033,15],[1036,10],[1060,9],[1062,15],[1067,19],[1070,14],[1075,7],[1080,7],[1085,16],[1092,22],[1103,24],[1114,23],[1123,17],[1129,6],[1131,5],[1140,5]]);
profile([0,0,119],Y,[[812,5],[840,9],[877,9],[882,12],[889,16],[900,18],[954,18],[963,16],[975,11],[979,14],[1003,13],[1013,18],[1026,21],[1042,19],[1054,10],[1061,7],[1064,16],[1070,19],[1077,18],[1082,12],[1087,5],[1092,5]]);
for(const [z,y,r] of [[-65,949,32],[-65,960,32],[-65,1011,32],[-65,1105,24],[119,926,18],[119,932,18],[119,1028,21]])ring(base,[0,y,z],Y,r,.72,dark);
rod(base,[0,857,169],[0,857,171],16,dark);
rod(base,[0,axle,-85],[0,axle,91],6,iron,1);
for(const z of [-87,88])ring(base,[0,axle,z],Z,8,2,iron,1);
// Annular crown, two cord channels and incised mouldings on both cheeks.
turn(fly,O,Z,[[-22,240],[-22,251],[-21,253],[-22,255],[-22,287],[-19,290],[-14,290],[-11,284.4],[-8,290],[-4,290],[-1,284.4],[2,290],[17,290],[22,287],[22,255],[21,253],[22,251],[22,240],[19,236],[-19,236]],honey,0,128,true);
for(const s of [-1,1]){
  for(const r of [244,249,284])ring(fly,[0,0,s*22],Z,r,.85,dark,0,112);
  for(let j=0;j<4;j++){
    const t=.39+j*pi/2,point=r=>[r*cos(t),r*sin(t),s*22];
    rod(fly,point(237),point(286),.85,dark,0,6);
    for(const f of [-.05,.05])rod(fly,[268*cos(t+f),268*sin(t+f),s*21],[268*cos(t+f),268*sin(t+f),s*22.6],2.7,nut,0,10);
  }
}
const hub=a.part('Hub4969',O,fly),barrel=a.part('Hub13488',O,fly);
barrel.scale=[0,0,0];
turn(hub,O,Z,[[-43,13],[-36,26],[-28,35],[-21,37],[-19,33],[19,33],[21,37],[28,35],[36,26],[43,13]],dark,0,36);
turn(barrel,O,Z,[[-44,15],[-41,20],[-38,21],[-36,16],[-34,18],[-32,25],[-29,26],[-26,23],[-21,29],[-16,32],[16,32],[21,29],[26,23],[29,26],[32,25],[34,18],[36,16],[38,21],[41,20],[44,15]],honey,0,36);
for(const s of [-1,1])ring(barrel,[0,0,s*26],Z,23,2,dark);
for(const count of [16,8]){
  const part=a.part(count===16?'Spokes4969':'Spokes13735',O,fly);
  if(count===8)part.scale=[0,0,0];
  for(let i=0;i<count;i++){
    const t=i*tau/count+.17;
    turn(part,O,[cos(t),sin(t),0],count===16?
      [[30,7],[36,8],[67,7],[151,6],[156,7],[158,10],[163,11],[168,10],[171,6],[179,6],[185,9],[200,12],[217,13],[228,9],[233,7],[240,7]]:
      [[31,11],[44,13],[56,10],[63,7],[68,12],[73,13],[80,8],[151,7],[159,10],[169,16],[181,16],[191,10],[197,8],[201,13],[209,13],[214,9],[240,8]],count===16?honey:nut,0,16);
  }
}
// Pedal hinge along X, crankshaft along Z. Solve the closure in the
// hinge plane, including the small out-of-plane motion of the pitman.
const pedal=a.part('Treadle',[0,39,137]);
rod(pedal,[-134,0,0],[134,0,0],15,nut,0,24);
for(const s of [-1,1])rod(pedal,[129*s,0,0],[144*s,0,0],6,iron,1);
slab(pedal,[0,9,0],[[-31,-6],[31,-6],[33,91],[28,198],[16,296],[-16,296],[-28,198],[-33,91]],12,honey,rot(X,-pi/2),0,1.5);
const L=282,r=37,D=475;
const crank=a.part('Crank',[0,axle,0]);
rod(crank,[0,0,-82],[0,0,-115],6,iron,1);
rod(crank,[0,0,-115],[0,-r,-115],6,iron,1);
rod(crank,[0,-r,-115],[0,-r,-163],5,iron,1);
rod(crank,[0,-r,-157],[0,-r,-162],9,iron,1);
const pitman=a.part('Pitman');
turn(pitman,O,Y,[[0,3],[17,3],[20,7],[35,7],[39,6],[43,7],[D-52,7],[D-45,9],[D-38,10],[D-22,9],[D-13,6]],nut,0,12);
ring(pitman,[0,D-3,0],Z,11,5,nut);
for(let i=0;i<4;i++)ring(pitman,[0,D-22-i*2,0],Y,10,1.2,cord,2);
rod(pitman,[0,-11,0],[0,17,0],3,cord,2);
ring(pitman,[0,-8,0],X,5,2.5,cord,2);
function solve(t){
  const q=[r*sin(t),axle-39-r*cos(t),-145-137];
  const k=(V(q).lengthSq()+L*L-D*D)/(2*L);
  const angle=Math.asin(k/Math.hypot(q[1],q[2]))-Math.atan2(-q[2],q[1]);
  const p=[0,L*sin(angle),-L*cos(angle)],dir=V(q).sub(V(p));
  if(Math.abs(dir.length()-D)>1e-6||p[1]+39<12)throw Error('Treadle clearance');
  return [rot(X,angle),[0,p[1]+39,p[2]+137],axis(Y,dir.toArray())];
}
[pedal.rotation,pitman.p,pitman.rotation]=solve(0);
for(const [i,node] of [pedal,pitman,pitman].entries())
  a.track('Spin',node,i===1?'translation':'rotation',2,120,t=>solve(t*tau)[i]);
const flyer=a.part('Flyer',[0,top,0]),bob=a.part('Bobbin',[0,top,0]);
rod(flyer,[0,0,-42],[0,0,151],6,iron,1,20);
ring(flyer,[0,0,150],Z,8,2.2,iron,1);
turn(flyer,O,Z,[[-27,20],[-19,31],[-17,38],[-14,38],[-11,34.2],[-8,38],[-6,38]],nut,0,44);
turn(bob,O,Z,[[-5,34],[-4,34],[-1,30.2],[2,34],[6,34],[9,20],[10,10],[66,10],[69,27],[73,30],[76,27],[78,9]],dark,0,40);
for(let i=0;i<34;i++)ring(bob,[0,0,12+i*1.6],Z,11.4+1.7*sin(i*.1),1.12,i%3?cord:bone,2,22);
rod(bob,[0,0,74],[0,22,75],1.3,edge);
for(const s of [-1,1]){
  const side=[[0,80],[18,80],[31,76],[39,68],[43,56],[45,13],[53,12],[54,44],[52,63],[48,77],[40,87],[25,94],[0,96]];
  slab(flyer,O,side.map(([y,z])=>[-z,y*s]),12,honey,rot(Y,pi/2),0,1);
  for(let j=0;j<10;j++){
    const z=17+j*5;
    pipe(flyer,[[0,48*s,z],[7,48*s,z],[9,45*s,z],[6,42*s,z],[4,43*s,z]],.93,iron,1,5,8);
  }
}
ring(flyer,[0,0,96],Z,8,1.8,iron,1);
for(const [node,k] of [[fly,1],[crank,1],[flyer,8],[bob,9]])
  a.track('Spin',node,'rotation',2,Math.max(120,k*24),t=>rot(Z,k*tau*t));
// Open belt tangent spans and wrap arcs. The contrasting lashing travels
// its own path period at exactly the rim's linear speed.
for(const [name,z,k] of [['FlyerBand',-11,8],['BobbinBand',-1,9]]){
  const R=286,B=R/k,theta=Math.asin((R-B)/(top-axle)),run=(top-axle)*cos(theta);
  const arc=B*(pi-2*theta),length=run*2+arc+R*(pi+2*theta);
  function point(u){
    let l=((u%1)+1)%1*length;
    if(l<run)return [R*cos(theta)-l*sin(theta),axle+R*sin(theta)+l*cos(theta),z];
    l-=run;
    if(l<arc)return [B*cos(theta+l/B),top+B*sin(theta+l/B),z];
    l-=arc;
    if(l<run)return [-B*cos(theta)-l*sin(theta),top+B*sin(theta)-l*cos(theta),z];
    const t=pi-theta+(l-run)/R;
    return [R*cos(t),axle+R*sin(t),z];
  }
  const band=a.part(name),knot=a.part(name+'Joint',point(.04));
  pipe(band,Array.from({length:240},(_,i)=>point(i/240)),1.55,cord,2,7,280,true);
  turn(knot,O,Y,[[-10,1.6],[-8,2.35],[8,2.35],[10,1.6]],dark,2,10);
  const duration=2*length/(tau*R);
  const tangent=t=>axis(Y,V(point(t+.041)).sub(V(point(t+.039))).toArray());
  knot.rotation=tangent(0);
  // Play Spin alone in a DCC or engine. In the viewer the two longer
  // tracks carry the seam phase across successive turns of the wheel.
  a.track('Spin',knot,'translation',2,240,t=>point(t*2/duration+.04));
  a.track('Spin',knot,'rotation',2,240,t=>tangent(t*2/duration));
  a.track(name,knot,'translation',duration,320,t=>point(t+.04));
  a.track(name,knot,'rotation',duration,320,tangent);
}
await a.save();
