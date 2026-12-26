import {layer} from './materials.js';
import {makeNode,toGraph} from './graph.js';

// Contemporary examples. Colours and relative sizes are estimates from
// photographs. The head, turned cap and terminal beads are additional.
const wood=(color,size,...layers)=>bead('wood',color,size,.64,0,layers);
const stone=(color,size,cloud,transmit=.21)=>bead('stone',color,size,.27,transmit,
  cloud?[layer('cloud',cloud,2.8,.43)]:[]);
function bead(material,color,size,roughness,transmit,layers){
  return {shape:'round',roundness:1,material,color,size,
    finish:{surface:{roughness,transmit:transmit*.32,metal:0,nacre:0,glow:0},layers}};
}
function seed(color,size,type,shade,scale,strength){
  const b=wood(color,size,layer(type,shade,scale,.94),layer('grain','#673618',7,.045));
  const finish=toGraph(b.finish),output=finish.nodes.at(-1);
  finish.nodes.push(makeNode('invert','n12',244,-173,{},{a:'n0'}));
  output.links.bump='n12';
  output.values.strength=strength;
  return {...b,finish};
}
const stars=size=>seed('#f0e5d2',size,'seedDots','#261714',4,.027);
const bamboo=size=>wood('#fff1c7',size,layer('grain','#d3ac69',8,.26),layer('pore','#a98056',4,.32));
const tiger=size=>bead('stone','#371e12',size,.3,0,[layer('grain','#9b5315',9,.32),layer('fiber','#ffc045',7,1)]);
const rudra=size=>seed('#bd6939',size,'seedFurrows','#5f2917',3.5,.13);
const phoenix=size=>seed('#ad6039',size,'seedEye','#6a341e',2,.08);
const gold=size=>wood('#d88a38',size,layer('cloud','#7a3a18',4,.57),layer('pore','#391c15',1.7,.89));
const dark=size=>wood('#292021',size,layer('grain','#120f12',8,.66));
const head=(inward,size)=>({...wood(inward?'#b76932':'#cb8b47',size,layer('grain','#663411',8,.22)),
  inscription:inward?'大慈寺':'鸡鸣寺',
  knot:{inward,length:inward?13:10,spread:inward?29:43,diameter:inward?6.4:5.6}});
const daci=[head(true,13),stone('#721820',9),bamboo(11),tiger(11),
  seed('#302322',10,'seedFurrows','#120d11',3,.08),stone('#1fa8b6',10,'#69dfdb'),
  wood('#8e3223',10,layer('cloud','#421a0f',3,.59)),stone('#334244',10,'#b0b3ae'),
  rudra(11),phoenix(12.6),gold(11.4),stone('#af2721',10,'#ef6244'),dark(10),bamboo(10.5),
  stone('#1d161e',10),wood('#ab5c2c',8,layer('grain','#632613',5,.36)),stone('#94bed4',10,'#e0f5ff',.37),
  stone('#e3bd57',10,'#ffe8a0',.42),stars(8)];
const jiming=[head(false,13),stone('#841622',8.5),bamboo(10.5),tiger(11),
  {...wood('#3d1b18',10,layer('grain','#1f0d10',5,.64)),form:{id:'seed',length:.79,depth:.87,taper:0}},
  stone('#0499b4',11,'#49d9de'),stars(10.5),stone('#9499a6',10.5,'#fbf9ed'),rudra(12.3),phoenix(14),
  gold(12.5),stone('#df1020',11,'#fd4537',.35),dark(10.5),bamboo(11),stone('#14111a',10.5),
  seed('#cc894e',10,'seedFurrows','#552613',1.6,.065),
  bead('stone','#14132d',10.5,.28,.09,[layer('fleck','#c5dafa',7,.92)]),
  stone('#f49507',11,'#ffcd43',.49),stars(8)];
function design(id,name,beads){
  return {id,name:'十八籽 · '+name,mode:'bracelet',length:19,beads,cord:{material:'waxed',diameter:.86,opacity:.58}};
}
export const SHIBAZI=[
  design('shibazi-daci','大慈寺',daci.slice(10).concat(daci.slice(0,10))),
  design('shibazi-jiming','鸡鸣寺',jiming)
];

// The double tail travels with the head when it is reordered. Distances
// are millimetres in the bore frame, +y pointing into the loop.
export function knotParts(head){
  if(!head.knot)return [];
  const {inward,length,spread,diameter}=head.knot;
  const d=head.size,s=inward?1:-1,parts=[];
  const at=(x,y,bead,angle=0)=>parts.push({x,y:s*y,bead,angle});
  const cap=(y,r,k)=>at(0,y*d,{...wood('#d88a35',d*r,layer('grain','#80441f',5,.23)),
    form:{id:'turned',length:k,depth:k,taper:0}},Math.PI/2);
  if(inward){cap(.53,.54,.42);cap(.71,.46,.61);cap(.842,.31,.70)}
  else{cap(.56,.55,.74);cap(.76,.31,1.54);cap(.936,.35,.5)}
  const tie=(x,y,size)=>at(x,y,wood('#382019',size));
  const base=d*(inward?.97:1.03),a=spread*Math.PI/180;
  tie(0,base,2.6);tie(0,base+1,2.4);
  for(const side of [-1,1]){
    const dx=side*Math.sin(a),dy=Math.cos(a);
    const close=length*(side>0?.94:1);
    const clearance=diameter*.51/Math.sin(a);
    const centre=inward?Math.max(close,clearance):Math.max(clearance,diameter*.61);
    const end=inward?centre+diameter*.57:centre+close;
    const point=t=>[dx*t,base+1+dy*t];
    const [x,y]=point(end+1.65);
    parts.push({from:[0,s*(base+1)],to:[x,s*y]});
    at(...point(centre),stars(diameter),s*side*(Math.PI/2-a));
    tie(...point(end),2.12);tie(...point(end+.8),1.9);
  }
  return parts;
}
