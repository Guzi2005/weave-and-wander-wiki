import {Asset,turn,rod,box,beam,ring,rot,pi,tau,sin,cos,X,Y,Z,O,cord,iron,piercedFloor,linen} from './geometry.mjs';

const elm='#997248',pine='#bb9665',dark='#68462d',soil='#74604f',navy='#162f42';
const ease=u=>{const v=Math.max(0,Math.min(1,u));return v*v*(3-2*v);};
function vat(a,x,z,index,buried){
  const jar=a.part('Jar'+index,[x,0,z]),r=buried?351:370;
  const finish=buried?'#71402b':'#654534';
  // Hollow thrown profile. The single vat uses the published mouth, base
  // and height. The underground profile is constrained by capacity instead.
  const inside=[[29,111],[53,139],[118,172],[261,224],[422,266],[580,298],[704,320],[766,r-32],[800,r-32]];
  const litres=()=>inside.slice(1).reduce((sum,[y,b],i)=>{
    const [h,c]=inside[i];return sum+(y-h)*pi*(c*c+b*c+b*b)/3e6;
  },0);
  if(buried){
    for(let i=0;i<15;i++){
      const f=Math.sqrt(180/litres());
      for(const row of inside.slice(0,-2))row[1]*=f;
    }
    if(Math.abs(180-litres())>.01)throw Error('Capacity');
    jar.extras={litres:litres()};
  }
  const wall=[[0,130],[15,130],...inside.slice(1,-2).map(([y,b])=>[y,b+22]),
    [748,r-12],[765,r-13],[772,r-4],[783,r],[794,r-3],[800,r-12],...inside.reverse()];
  turn(jar,O,Y,wall,finish,3,96);
  for(const [y,b] of wall.slice(2,7))ring(jar,[0,y,0],Y,b,2.7,'#875538',3,72);
  ring(jar,[0,783,0],Y,r-4,5,'#4b372b',3,96);
  ring(jar,[0,798,0],Y,r-20,3,'#936743',3,96);
  const surface=a.part('Indigo'+index,[0,712,0],jar);
  const liquid=wall.find(([h])=>h===704)[1]-21;
  turn(surface,O,Y,[[-10,liquid],[0,liquid],[1,liquid-10]],navy,4,96);
  for(let j=0;j<22;j++){
    const angle=j*2.4,t=liquid-15-47*(.5+.5*sin(j*.76));
    ring(surface,[cos(angle)*t,2,sin(angle)*t],Y,2+4*(1+sin(j*.9)),1.2,'#57756e',4,10);
  }
  const lid=a.part('Lid'+index,[x,814,z]);
  for(let j=-2;j<=2;j++){
    const w=(r+22)*.4;
    box(lid,[0,0,j*w],[2*r+44,27,w-2],j%2?elm:'#ab895e',0,null,3);
  }
  for(const side of [-1,1]){
    box(lid,[side*r*.58,26,0],[51,30,2*r+27],dark,0,null,3);
    for(const j of [-2,0,2])rod(lid,[side*r*.58,38,j*.4*r],[side*r*.58,43,j*.4*r],5,iron,1);
  }
  // Lift clear of the lip, then tilt the detached lid onto the outer edge.
  const dir=buried?Math.sign(x):1;
  const tilt=u=>ease((u-.09)/.59);
  a.track('Uncover'+index,lid,'rotation',1,64,u=>rot(Z,dir*pi/2*tilt(u)));
  a.track('Uncover'+index,lid,'translation',1,64,u=>{
    const f=tilt(u),ang=pi/2*f,rest=buried?752:20;
    return [x+dir*((r+22)*(1-cos(ang))+(buried?61:73)*f),
      814+58*ease(u/.09)+(r+22)*sin(ang)-(872-rest)*ease((u-.68)/.32),z];
  });
  // Low rail with two notched supports to park the removable cover.
  const rack=a.root;
  for(const dz of [-126,126]){
    const cx=x+dir*(r+22+(buried?61:73)),base=buried?752:0;
    for(const side of [-1,1])
      box(rack,[cx+side*26,base+42,z+dz],[18,84,50],dark,0,null,3);
    if(!buried)box(rack,[cx,base+10,z+dz],[105,20,82],elm,0,null,3);
    else box(rack,[cx,base/2,z+dz],[82,base,62],dark,0,null,4);
  }
  return surface;
}

function dip(a,x,z,y,park){
  const carrier=a.part('DipRod',[x,y,park]);
  const stand=a.part('DyeRack');
  const cloth=a.part('Cloth',O,carrier);
  linen(cloth,'#f9ebca');
  rod(carrier,[-316,0,0],[316,0,0],17,pine,0,24);
  for(const s of [-1,1]){
    for(let k=0;k<5;k++)ring(carrier,[s*(249+k*6),0,0],X,17,3,cord,2,16);
  }
  // A small lift disengages the two supports before travel.
  a.track('Dip',carrier,'translation',4,108,u=>{
    const travel=ease(u/.22)*ease((1-u)/.22);
    const down=ease((u-.22)/.21)*ease((.78-u)/.21);
    return [x,y+75*ease(u/.08)*ease((1-u)/.08)-(y+75-836)*down,park+(z-park)*travel];
  });
  for(const s of [-1,1]){
    const px=x+s*278,ground=a.name==='indigo-yard'?752:0;
    if(ground)box(stand,[px,ground/2,park],[65,ground,75],dark,0,null,4);
    box(stand,[px,(y+ground-18)/2,park],[45,y-ground-18,51],elm,0,null,4);
    for(const sign of [-1,1])box(stand,[px,y-6,park+sign*27],[42,67,14],dark,0,null,2);
    box(stand,[px,ground+32,park],[85,64,295],dark,0,null,5);
    beam(stand,[px,ground+228,park],[px,ground+56,park+125],32,38,elm,0,3);
  }
  box(stand,[x,(a.name==='indigo-yard'?752:0)+102,park],[644,52,43],elm,0,null,3);
}

const single=new Asset('indigo-vat',{basis:'Sendai Cultural Properties Report 375, p.12. Tsutsumi-ware indigo vat donated by Miura dyers.',
  dimensions:'H 800, mouth 740, foot 260 mm. Accessory stand and flat cover estimated.'});
vat(single,0,0,1,false);
dip(single,0,0,1460,546);
const paddle=single.part('Paddle',[0,798,0]);
rod(paddle,[0,-521,0],[0,495,0],15,pine,0,20);
box(paddle,[0,-411,0],[76,212,33],dark,0,null,8);
for(let j=0;j<10;j++)ring(paddle,[0,335+j*7,0],Y,16,4,cord,2,16);
paddle.p=[-453,532,-185];
single.track('Stir',paddle,'translation',5,124,u=>{
  const enter=ease((u-.13)/.10)*ease((.87-u)/.10),dip=ease((u-.23)/.08)*ease((.77-u)/.08);
  const t=tau*2*ease((u-.31)/.38);
  return [-453*(1-enter)-125*enter*cos(t),532+860*ease(u/.13)*ease((1-u)/.13)-572*dip,-185*(1-enter)+125*enter*sin(t)];
});
box(single.root,[-453,20,-185],[122,40,110],dark,0,null,6);
turn(single.root,[-453,35,-185],Y,[[0,43],[128,43],[132,39],[132,25],[18,25]],elm,0,28);
await single.save();

const yard=new Asset('indigo-yard',{source:'https://www.town.mashiko.lg.jp/cultural_property.php?code=4&mode=detail',
  description:'One four-vat group out of 72. Tokoname ware, nominal 180 L each; inferred profile, pitch and hearth section.'});
const soilBlock=yard.part('RammedEarth'),holes=[];
for(const [i,[x,z]] of [[-555,465],[555,465],[-555,-465],[555,-465]].entries()){
  vat(yard,x,z,i+1,true);holes.push([x,z,350]);
}
holes.push([0,0,154]);
piercedFloor(soilBlock,[[-1040,-1030],[1040,-1030],[1040,1280],[-1040,1280]],holes,752,750,soil);
for(const [z,sign] of [[-1030,-1],[1280,1]]){
  for(let j=0;j<6;j++){
    const length=2040/5;
    for(let k=0;k<=5;k++){
      const left=Math.max(-1020,-1020+(k-(j%2)/2)*length),right=Math.min(1020,left+((k===0&&j%2) ? .5 : 1)*length);
      if(right>left)box(soilBlock,[(left+right)/2,62+j*124,z+sign*7],[right-left-4,122,21],
        ['#695342','#7b6452','#725c49','#786150'][(j*7+k*3)%4],5,null,4);
    }
  }
}
for(const [x,z,r] of holes.slice(0,4)){
  turn(soilBlock,[x,0,z],Y,[[731,r+70],[761,r+38],[770,r+21],[778,r-1],[730,r-1]],'#574938',5,88,true);
}
for(const s of [-1,1]){
  for(let j=0;j<12;j++)box(soilBlock,[s*1125,757,-932+j*192],[196,43,189],j%3===1?elm:dark,0,null,5);
  for(const z of [-884,0,1110])box(soilBlock,[s*1127,370,z],[112,737,123],dark,0,null,5);
  box(soilBlock,[s*1127,700,120],[130,78,2275],elm,0,null,5);
}
turn(yard.root,O,Y,[[0,151],[738,151],[751,174],[770,165],[772,136],[752,119],[120,114],[71,116]],'#473633',5,56);
for(let j=0;j<21;j++){
  const t=tau*j/21;
  box(yard.root,[cos(t)*68,130+10*sin(7*t),sin(t)*68],[28,21,50],j%4===0?'#a14626':'#3c2923',5,rot(Y,t),4);
}
const cover=yard.part('FireCover',[0,773,0]);
turn(cover,O,Y,[[0,164],[14,176],[31,167],[49,139],[65,64],[67,23],[82,20],[90,32],[105,31],[111,24]],'#423737',3,48);
ring(cover,[0,16,0],Y,173,5,iron,1);
yard.track('Vent',cover,'translation',1,32,u=>[0,773+92*sin(u*pi)-21*ease(u),427*ease(u)]);
dip(yard,-555,465,1460,1065);
await yard.save();
