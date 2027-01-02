import {Asset,turn,rod,box,beam,ring,rot,pi,tau,sin,cos,X,Y,Z,O,cord,iron,linen} from './geometry.mjs';

const elm='#997248',pine='#bb9665',dark='#68462d',navy='#162f42';
const ease=u=>{const v=Math.max(0,Math.min(1,u));return v*v*(3-2*v);};
function vat(a,x,z,index){
  const jar=a.part('Jar'+index,[x,0,z]),r=370;
  const finish='#654534';
  // Hollow thrown profile. The single vat uses the published mouth, base
  // and height. The buried group has its own separate profile.
  const inside=[[29,111],[53,139],[118,172],[261,224],[422,266],[580,298],[704,320],[766,r-32],[800,r-32]];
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
  const dir=1;
  const tilt=u=>ease((u-.09)/.59);
  a.track('Uncover'+index,lid,'rotation',1,64,u=>rot(Z,dir*pi/2*tilt(u)));
  a.track('Uncover'+index,lid,'translation',1,64,u=>{
    const f=tilt(u),ang=pi/2*f,rest=20;
    return [x+dir*((r+22)*(1-cos(ang))+73*f),
      814+58*ease(u/.09)+(r+22)*sin(ang)-(872-rest)*ease((u-.68)/.32),z];
  });
  // Low rail with two notched supports to park the removable cover.
  const rack=a.root;
  for(const dz of [-126,126]){
    const cx=x+dir*(r+22+73),base=0;
    for(const side of [-1,1])
      box(rack,[cx+side*26,base+42,z+dz],[18,84,50],dark,0,null,3);
    box(rack,[cx,base+10,z+dz],[105,20,82],elm,0,null,3);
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
    const px=x+s*278,ground=0;
    box(stand,[px,(y+ground-18)/2,park],[45,y-ground-18,51],elm,0,null,4);
    for(const sign of [-1,1])box(stand,[px,y-6,park+sign*27],[42,67,14],dark,0,null,2);
    box(stand,[px,ground+32,park],[85,64,295],dark,0,null,5);
    beam(stand,[px,ground+228,park],[px,ground+56,park+125],32,38,elm,0,3);
  }
  box(stand,[x,102,park],[644,52,43],elm,0,null,3);
}

const single=new Asset('indigo-vat',{basis:'Sendai Cultural Properties Report 375, p.12. Tsutsumi-ware indigo vat donated by Miura dyers.',
  dimensions:'H 800, mouth 740, foot 260 mm. Accessory stand and flat cover estimated.'});
vat(single,0,0,1);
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
await import('./yard.mjs');
