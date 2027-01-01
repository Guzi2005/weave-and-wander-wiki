// Zhao et al., Antiquity 91 (2017), table 1, figures 4–6.
// L.186, sliding frames (NOT the twin hook rods of L.189–191).
import {Asset,turn,rod,box,ring,slab,pipe,beam,rot,pi,tau,sin,cos,X,Y,Z,O,cord,iron,gold} from './geometry.mjs';
const a=new Asset('laoguanshan-l186',{source:'https://doi.org/10.15184/aqy.2016.267',reference:'L.186, Table 1 and figures 4–6',
  scale:'6:1 from funerary model',motion:'Didactic cycle. Slot order, threading, cloth and shuttle are reconstructions.'});
const frame=a.root,oak='#915536',walnut='#67391f',sap='#bd814d',reed='#cf995e',cherry='#a83522',ochre='#db9d52';
const B=(p,s,c=oak,r=5)=>box(frame,p,s,c,0,null,r);
// Overall length 5100, of which the base rails occupy 3300 (550 × 6).
const pattern=[30,150,330,510,630],height=1122,stroke=118,beamX=-2965;
const cycle=24,steps=400;
const slide=a.part('SlidingFrames'),hook=a.part('HookBeam',O,slide);
const rocker=a.part('AxleTreadle',[995,201,0]);
const cloth=a.part('ClothBeam',[1710,height,0]);
const shuttle=a.part('Shuttle');
const comb=a.part('Batten');
const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
function phase(u){
  const beat=Math.floor(u*10)%10,t=(u*10)%1,i=Math.floor(beat/2);
  const lift=smooth((t-.17)/.2)*smooth((.85-t)/.17);
  const pick=beat%2===0;
  const from=pattern[(i+4)%5],x=pick?from+(pattern[i]-from)*smooth(t/.17):pattern[i];
  const travel=smooth((t-.38)/.29),bank=(i%2===0?1:-1);
  return {beat,t,i,x,bank,travel,patternLift:pick?lift:0,ground:pick?0:lift*bank,
    beatUp:smooth((t-.72)/.15)*smooth((1-t)/.13),z:(pick?1:-1)*(-528+1056*travel)};
}
function animate(part,path,f){
  const value=f(phase(0));
  if(path==='translation')part.p=value;
  if(path==='rotation')part.rotation=value;
  if(path==='scale')part.scale=value;
  a.track('Weave',part,path,cycle,steps,u=>f(phase(u)));
}
const move=(part,fn)=>animate(part,'translation',fn);
const tilt=(part,fn)=>animate(part,'rotation',p=>rot(Z,fn(p)));
// Mortised base rails, feet, protruding tenons. The rear extension folds
// the warp back from the back beam to the warp roller under the frame.
for(const s of [-1,1]){
  B([400,600,s*631],[3300,240,174],oak,9);
  B([400,691,s*720],[3290,13,7],sap,2);
  for(const x of [-970,1790]){
    B([x,249,s*579],[226,498,211],walnut,9);
    B([x,34,s*579],[241,68,224],oak,6);
    if(s===1)B([x,600,0],[197,188,1510],walnut);
    B([x+4,604,s*756],[77,91,18],sap);
  }
  B([-1677.5,1059,s*552],[2745,94,94],oak,6);
  B([-997,879,s*552],[106,354,100],walnut);
  B([beamX,1118,s*552],[62,259,79],walnut);
  B([1710,921,s*523],[121,402,109],oak);
  B([1710,1122,s*523],[155,114,127],walnut);
  for(const x of [-349,1009]){
    // Paired cheeks leave a real vertical guide for each moving stile.
    for(const off of [-43,43])B([x+off,1257,s*618],[46,1090,121],oak);
    B([x,1730,s*687],[172,106,57],walnut);
    B([x,733,s*722],[122,127,27],sap);
    box(slide,[x,2180,s*618],[35,1270,70],sap,0,null,3);
    B([x,2355,s*685],[210,86,56],walnut);
    B([x,2067,s*685],[65,567,47],oak);
    for(const dx of [-54,54])B([x+dx,2340,s*525],[54,62,368],oak);
  }
  B([330,1752,s*550],[1500,126,60],oak);
  B([330,2340,s*545],[1480,88,48],oak);
  B([330,1744,s*443],[1420,68,173],sap);
  B([330,2344,s*390],[1410,60,109],sap);
  // Each shaft rests on the inside ledge. The hook travels outside the
  // grille, reaching under the overhanging end of just one bar.
  B([330,2150,s*356],[1190,31,36],walnut,2);
  for(let j=0;j<=19;j++)B([-240+60*j,2042,s*390],[12,566,44],reed,2);
  box(slide,[330,2735,s*618],[1660,76,96],walnut,0,null,6);
  box(slide,[330,1603,s*618],[1428,51,64],sap,0,null,4);
  const link=a.part(s<0?'FarLink':'NearLink');
  box(link,[0,-582,0],[55,1164,53],oak,0,null,4);
  rod(link,[0,-1164,-28],[0,-1164,28],13,walnut);
  move(link,p=>[330,1603+p.patternLift*stroke,s*752]);
  tilt(link,p=>Math.asin((665-Math.sqrt(665**2-(p.patternLift*stroke)**2))/1164));
  box(slide,[330,1603,s*692],[55,51,165],sap,0,null,4);
  box(rocker,[-338,0,s*631],[697,70,67],walnut,0,null,4);
  rod(rocker,[-665,0,s*631],[-665,0,s*752],23,sap);
  const shank=a.part(s<0?'FarShank':'NearShank');
  rod(shank,O,[0,238,0],20,sap);
  ring(shank,[0,238,0],Z,25,9,walnut);
  move(shank,p=>[995-Math.sqrt(665**2-(p.patternLift*stroke)**2),201+p.patternLift*stroke,s*752]);
  box(rocker,[205,0,s*631],[450,62,70],walnut,0,null,5);
  // Notched selector travels on both guide rails with the suspended hook.
  box(hook,[0,2666,s*565],[2630,47,58],sap,0,null,4);
  for(let j=0;j<19;j++){
    slab(hook,[60*j+36,2644,s*565],[[-26,0],[0,-27],[26,0]],53,walnut);
  }
  box(hook,[0,2830,s*542],[48,340,46],walnut,0,null,3);
  box(hook,[0,2470,s*493],[20,680,19],walnut,0,null,3);
  box(hook,[0,2140,s*462],[26,25,82],walnut,0,null,2);
  // Side rests for the shuttle during treadle changes.
  B([1330,1108,s*538],[100,18,269],sap);
  B([1330,908,s*590],[52,388,58],oak);
  B([1330,749,s*460],[420,58,48],walnut);
  B([1330,741,s*518],[64,62,145],sap);
  box(comb,[0,-271,s*460],[41,174,37],oak,0,null,4);
  for(const off of [-1,1])B([1330+off*46,1127,s*538],[10,26,262],walnut,2);
}
box(hook,[0,2802,0],[93,62,1284],oak,0,null,6);
rod(rocker,[0,0,-772],[0,0,772],46,oak,0,24);
box(rocker,[384,0,0],[133,43,1390],sap,0,null,6);
move(slide,p=>[0,p.patternLift*stroke,0]);
move(hook,p=>[p.x,0,0]);
tilt(rocker,p=>-Math.asin(p.patternLift*stroke/665));
rod(frame,[beamX,height-41,-720],[beamX,height-41,720],41,sap,0,28);
rod(frame,[-966,884,-707],[-966,884,707],80,walnut,0,32);
rod(frame,[-966,884,-387],[-966,884,387],103,cherry,2,48);
rod(cloth,[0,0,-771],[0,0,771],72,walnut,0,32);
rod(cloth,[0,0,-397],[0,0,397],91,cherry,2,48);
for(const [node,x,y] of [[frame,-966,884],[cloth,0,0]]){
  turn(node,[x,y,645],Z,[[-34,99],[-28,118],[21,118],[29,99]],sap,0,32);
  for(let j=0;j<12;j++)box(node,[x+121*cos(tau*j/12),y+121*sin(tau*j/12),645],[32,34,50],walnut,0,rot(Z,tau*j/12+.2),3);
}
beam(frame,[1872,840,645],[1781,1020,645],42,36,oak);
animate(cloth,'rotation',p=>rot(Z,-tau*(p.beat+smooth((p.t-.88)/.12))/10));
const barY=2184;
for(const [i,x] of pattern.entries()){
  const shaft=a.part('Pattern'+(i+1));
  box(shaft,[0,barY,0],[36,37,948],walnut,0,null,3);
  for(const s of [-1,1]){
    rod(shaft,[0,barY,s*305],[0,1443,s*305],6,cord,2);
    rod(shaft,[0,1443,s*404],[0,852,s*404],10,oak);
    ring(shaft,[0,barY,s*305],Z,28,4,cord,2,12);
  }
  for(const y of [1443,852])box(shaft,[0,y,0],[31,42,840],oak,0,null,3);
  for(let k=0;k<20;k++){
    const z=-370+39*k;
    const shade=k%3?sap:cord;
    rod(shaft,[0,1435,z],[0,1150,z],2.6,shade,2,5);
    rod(shaft,[0,1094,z],[0,855,z],2.6,shade,2,5);
    ring(shaft,[0,1122,z],X,28,2.4,cord,2,10);
  }
  move(shaft,p=>[x,p.i===i?Math.max(0,p.patternLift*stroke-13):0,0]);
}
for(const s of [-1,1]){
  const pulley=a.part('Pulley'+(s===1?'Near':'Far'),[1080,1540,s*382]);
  turn(pulley,O,Z,[[-19,55],[-12,55],[-6,46],[6,46],[12,55],[19,55]],walnut);
  rod(pulley,[0,0,-23],[0,0,23],11,sap);
  rod(pulley,[-48,0,0],[48,0,0],5,reed);
  rod(frame,[1080,1540,s*610],[1080,1540,s*382],15,walnut);
  pipe(frame,Array.from({length:9},(_,j)=>[1080+46*cos(j*pi/8),1540+46*sin(j*pi/8),s*382]),5,cord,2);
  tilt(pulley,p=>p.ground*82/46);
  const ground=a.part(s<0?'GroundA':'GroundB');
  const x=1080+s*46;
  for(const j of [-1,1]){
    const rope=a.part('PulleyCord'+(s<0?'A':'B')+(j<0?'Far':'Near'),[x,1540,j*382]);
    rod(rope,O,[0,-100,0],4,cord,2);
    animate(rope,'scale',p=>[1,1-s*.82*p.ground,1]);
    rod(ground,[0,830,j*382],[0,1440,j*382],11,walnut);
  }
  for(const y of [830,1440])box(ground,[0,y,0],[30,32,804],sap);
  for(let i=0;i<24;i++)rod(ground,[0,830,-360+i*31],[0,1440,-360+i*31],2.6,cord,2,5);
  rod(ground,[0,830,s*173],[0,300,s*173],5,cord,2);
  move(ground,p=>[x,s*82*p.ground,0]);
  const pedal=a.part('GroundPedal'+(s<0?'A':'B'),[1760,295,s*173]);
  box(pedal,[-362,0,0],[803,40,105],oak,0,null,5);
  tilt(pedal,p=>-Math.asin(s*p.ground*82/(1760-x)));
}
rod(frame,[1760,295,-540],[1760,295,540],39,walnut);
// Warp pairs divided among five pattern shafts and two ground shafts.
// The ends follow their own moving heddle. Each segment spans both anchors.
const fell=1500;
for(let g=0;g<10;g++){
  const index=g%5,bank=g<5?-1:1,hx=pattern[index],gx=1080+bank*46;
  const rise=p=>p.i===index?Math.max(0,p.patternLift*stroke-13):0;
  const ground=p=>p.ground*bank*82+rise(p)*(fell-gx)/(fell-hx);
  for(const [name,left,right,f0,f1] of [['Rear',beamX,hx,()=>0,rise],['Mid',hx,gx,rise,ground],['Front',gx,fell,ground,()=>0]]){
    const set=a.part(name+'Warp'+g);
    for(let j=0;j<10;j++){
      const z=-369+(j*10+g)*7.45;
      rod(set,[0,0,z],[right-left,0,z],3.05,(j+g)%2?cherry:ochre,2,5);
    }
    move(set,p=>[left,height+f0(p),0]);
    tilt(set,p=>Math.atan2(f1(p)-f0(p),right-left));
    animate(set,'scale',p=>[Math.hypot(right-left,f1(p)-f0(p))/(right-left),1,1]);
  }
}
for(let j=0;j<100;j++){
  const z=-369+j*7.45,color=j%2?cherry:ochre;
  pipe(frame,Array.from({length:10},(_,i)=>[beamX-41*sin(i*pi/9),height-41+41*cos(i*pi/9),z]),3,color,2,5,10);
  rod(frame,[beamX,height-82,z],[-966,987,z],3,color,2,5);
  rod(frame,[fell,height,z],[1710,1211,z],3,color,2,5);
}
for(let i=0;i<16;i++)rod(frame,[fell+13*i,height+5.5*i+3,-375],[fell+13*i,height+5.5*i+3,375],4,i%4===0?ochre:cherry,2,6);
for(const s of [-1,1])box(comb,[0,0,s*460],[47,386,38],walnut,0,null,4);
for(const y of [-154,154])box(comb,[0,y,0],[38,41,940],sap,0,null,4);
for(let i=0;i<=50;i++)rod(comb,[0,-151,-373+i*14.9],[0,151,-373+i*14.9],2.2,reed,0,5);
move(comb,p=>[1190+p.beatUp*278,height,0]);
slab(shuttle,O,[[-25,-69],[0,-125],[25,-69],[25,69],[0,125],[-25,69]],6,sap,rot(X,pi/2),0,1);
rod(shuttle,[0,2,-60],[0,2,60],4,cord,2);
move(shuttle,p=>[1330,height+(p.beat%2?0:6*p.patternLift),p.z]);
await a.save();
