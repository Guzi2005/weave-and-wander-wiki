import {isCrown} from './wardrobe-hair.js';
// Stable slot IDs keep a replacement in its previous position. Added garments
// use slot:style so a donor mesh is never shared by two copies of one piece.
export const whole=['toga','sarafan','rubakha','aoqun','chaobu','qipao'];
const defaults=['braidStyle','headband','hat','glasses','earrings','top','simunaBeads','jewelry','pendant','flower','staffBadge','armband','bracelet','bottom','plainApron','simunaApron','estonianBelt','barkBelt','kraika','waistKnot','heroBand','umbrella','sockLength','legWarmers','shoes'];
const extra=/^(top:(alussark|estonian|seediq-shirt|atayal-coat)|bottom:(estonian|kiutkuub|pleated|ua-tucked-skirt|bark-skirt)|(top|bottom):(default|mosuo|ukrainian|basic|lhasa))$/;
// Older profiles shared the Simuna apron fields. Migrate only a worn
// plain apron, keeping the old values when both were worn.
export function separateAprons(input){
  const d={...input};
  if(d.plainApron==='plain-apron' && d.plainLength==null && d.plainWidth==null && d.plainColor==null){
    for(const suffix of ['Length','Width','Color']){
      const key='apron'+suffix;
      if(d[key]==null)continue;
      d['plain'+suffix]=d[key];
      if(d.simunaApron!=='on')delete d[key];
    }
  }
  return d;
}
export function parseWear(raw){
  if(typeof raw!=='string'||raw.length>1800)return null;
  try{
    const {order,groups,colors,hidden}=JSON.parse(raw);
    if(!Array.isArray(order)||!Array.isArray(groups)||!colors||typeof colors!=='object'||Array.isArray(colors))return null;
    if(order.length>36||new Set(order).size!==order.length||order.some(id=>typeof id!=='string'||(!defaults.includes(id)&&!extra.test(id))))return null;
    if(groups.some(g=>!Array.isArray(g)||g.length<2||g.some(id=>!order.includes(id))))return null;
    const members=groups.flat();
    if(new Set(members).size!==members.length)return null;
    if(Object.entries(colors).some(([k,v])=>!extra.test(k)||!order.includes(k)||typeof v!=='string'||!/^#[a-f0-9]{6}$/i.test(v)))return null;
    if(hidden!==undefined&&(!Array.isArray(hidden)||new Set(hidden).size!==hidden.length||hidden.some(id=>!order.includes(id))))return null;
    return {order,groups,colors,...(hidden?.length?{hidden}:{})};
  }catch{return null;}
}
export function wearPlan(s){
  const plan=parseWear(s.wearLayers)||{order:[],groups:[],colors:{}};
  const active=defaults.filter(id=>{
    if(id==='braidStyle'&&s.braidStyle==='default')return false;
    if(id==='top'||id==='shoes')return true;
    if(id==='bottom')return !whole.includes(s.top);
    if(id==='sockLength')return s.sockLength!=='none'&&(s.shoes==='pastlad'||s.shoes==='ukrainian'||(s.sockLength&&s.sockLength!=='default'));
    if(id==='simunaBeads')return s.simunaRed==='on'||s.simunaMulti==='on';
    if(id==='estonianBelt')return s.estonianBelt==='kirivoo'||s.estonianBelt!=='off'&&['estonian','kiutkuub'].includes(s.bottom);
    if(id==='earrings'&&s.ears==='off')return false;
    if(id==='hat'&&s.simunaHat==='on')return true;
    return s[id]&&!['off','none'].includes(s[id]);
  });
  const rank=id=>defaults.indexOf(id.split(':')[0]);
  plan.order=plan.order.filter(id=>{
    if(!extra.test(id))return active.includes(id);
    const [slot,value]=id.split(':');
    return value!==(s[slot]||'default');
  });
  for(const id of active)if(!plan.order.includes(id)){
    const at=plan.order.findIndex(x=>rank(x)>rank(id));
    plan.order.splice(at<0?plan.order.length:at,0,id);
  }
  plan.groups=plan.groups.map(g=>plan.order.filter(x=>g.includes(x))).filter(g=>g.length>1);
  for(const g of plan.groups)moveTogether(plan,g,plan.order.indexOf(g[0]));
  if(plan.hidden)plan.hidden=plan.hidden.filter(id=>plan.order.includes(id));
  for(const id in plan.colors)if(!plan.order.includes(id))delete plan.colors[id];
  return plan;
}
export function moveTogether(plan,ids,to){
  const items=plan.order.filter(id=>ids.includes(id));
  const rest=plan.order.filter(id=>!ids.includes(id));
  rest.splice(to,0,...items);
  plan.order=rest;
}
export function combine(plan,ids){
  const start=plan.order.findIndex(id=>ids.includes(id));
  plan.groups=plan.groups.map(g=>g.filter(id=>!ids.includes(id))).filter(g=>g.length>1);
  if(ids.length>1){
    moveTogether(plan,ids,start);
    plan.groups.push(plan.order.filter(id=>ids.includes(id)));
  }
}

// A drop references the next visible tile, never a stale pre-insertion index.
// null means the bottom edge. A click has no anchor and keeps default ordering.
export function placeWear(plan,id,before){
  if(before===undefined||!plan.order.includes(id))return plan;
  const ids=plan.groups.find(g=>g.includes(id))||[id];
  if(ids.includes(before))return plan;
  const rest=plan.order.filter(x=>!ids.includes(x));
  const at=rest.indexOf(before);
  moveTogether(plan,ids,at<0?rest.length:at);
  return plan;
}

// Storage and cloth simulation run inside out. The rail shows the outside first.
export function reverseWear(plan){
  return {...plan,order:plan.order.slice().reverse(),groups:plan.groups.map(g=>g.slice().reverse())};
}
export function dropOuter(plan,id,before){
  return reverseWear(placeWear(reverseWear(plan),id,before));
}
export function revealWear(plan,state,id){
  const hidden=new Set(plan.hidden);
  hidden.delete(id);
  if(isCrown(state.braidStyle)){
    const other=id==='hat'?'braidStyle':id==='braidStyle'?'hat':null;
    if(other&&plan.order.includes(other))hidden.add(other);
  }
  if(hidden.size)plan.hidden=[...hidden];
  else delete plan.hidden;
}
export function addWear(state,slot,key,before){
  const plan=wearPlan(state);
  if(slot==='braidStyle'){delete state.simunaBraid;delete state.crownProfile}
  let id=slot;
  if(['top','bottom'].includes(slot)&&key!==(state[slot]||'default')&&extra.test(slot+':'+key)){
    id=slot+':'+key;
    if(!plan.order.includes(id)){
      const at=plan.order.findLastIndex(x=>x.split(':')[0]===slot);
      plan.order.splice(at<0?plan.order.length:at+1,0,id);
    }
  }else state[slot]=key;
  revealWear(plan,state,id);
  state.wearLayers=JSON.stringify(plan);
  state.wearLayers=JSON.stringify(dropOuter(wearPlan(state),id,before));
  return id;
}
