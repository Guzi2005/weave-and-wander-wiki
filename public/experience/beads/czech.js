// The die belongs to the shape. Glass, surface treatment and inlay belong
// to the bead, so a glass recipe can be applied to a different mould.
const dies={
  plumpFlower:['胖花',1.04],songbird:['飞鸟珠',1.41],dragonfly:['蜻蜓牌',.83],seahorse:['海马牌',1],
  pressedLeaf:['叶子珠',.63],butterfly:['蝴蝶珠',1.31],rayHeart:['心形珠',1],birdCoin:['压制小鸟珠',1.03],
};
export const dieNames=Object.fromEntries(Object.entries(dies).map(([key,v])=>[key,v[0]]));
export const dieWidths=Object.fromEntries(Object.entries(dies).map(([key,v])=>[key,v[1]]));
export const hasDie=shape=>Object.hasOwn(dies,shape);
export const isMould=shape=>hasDie(shape)||shape==='clover'||shape==='czechBird'||shape==='czechFlower';
export const counts={
  plumpFlower:['花瓣数',5,4,8],pressedLeaf:['叶脉对数',5,3,8],rayHeart:['放射纹数',18,8,26],
};
export const imprints={recessed:'凹刻',raised:'凸雕'};
export const methods={pressed:'压制',table:'桌切',fire:'火磨'};
export const bodies={clear:'透明',opaque:'不透明',milk:'乳白',silk:'丝绸',blend:'混合色'};
export const coats={none:'无涂层',lustre:'光泽',ab:'AB 彩膜',metal:'金属',burnt:'烧银',travertine:'洞石',picasso:'毕加索',white:'白光',tint:'彩光',bronze:'青铜',copper:'红铜',gold:'金',silver:'银'};
export const accents={none:'无描饰',gold:'描金',silver:'描银',copper:'描铜',ink:'彩绘'};
export const defaults={method:'pressed',body:'clear',coat:'none',accent:'none',amount:.72,wear:.12,ink:'#30c6cc',second:'#ffe6be'};
export function parseCraft(c){
  const fail=()=>{throw Error('捷克珠工艺参数无效。');};
  if(!c||typeof c!=='object'||Array.isArray(c))fail();
  const parsed={};
  for(const [k,set] of Object.entries({method:methods,body:bodies,coat:coats,accent:accents})){
    if(typeof c[k]!=='string'||!Object.hasOwn(set,c[k]))fail();
    parsed[k]=c[k];
  }
  for(const k of ['amount','wear']){
    if(!Number.isFinite(c[k])||c[k]<0||c[k]>1)fail();
    parsed[k]=c[k];
  }
  for(const k of ['ink','second']){
    if(typeof c[k]!=='string'||!/^#[0-9a-f]{6}$/i.test(c[k]))fail();
    parsed[k]=c[k];
  }
  return parsed;
}

const samples=[
  ['plumpFlower','捷克琉璃胖花','#c20838','clear','pressed','none','none',{wear:.07},.55,.43],
  ['plumpFlower','翠丝桌切花','#18ab68','silk','table','picasso','none',{amount:.94,wear:.46,second:'#8cd982'},.21,.35],
  ['songbird','松石描金小鸟','#32b6c5','opaque','pressed','travertine','gold',{wear:.34,amount:.52}],
  ['dragonfly','蓝釉蜻蜓牌','#3372bb','opaque','table','silver','silver',{amount:.82,wear:.27}],
  ['seahorse','薄荷金海马牌','#61cdba','milk','pressed','lustre','gold',{wear:.18}],
  ['pressedLeaf','冰蓝银叶','#86a9d9','clear','pressed','ab','silver',{amount:.29,wear:.04},.85,.19],
  ['butterfly','乳玉蝴蝶','#7dded3','milk','pressed','white','none',{amount:.38,wear:0}],
  ['rayHeart','晨光心形珠','#75c6bf','blend','pressed','lustre','copper',{second:'#edd5ad',wear:.06},.56,.19],
  ['birdCoin','蜜糖压制小鸟珠','#d88209','clear','fire','bronze','ink',{ink:'#54dbed',amount:.48,wear:.21},.64,.17],
];
export const CZECH_PRESETS=samples.map(([shape,name,color,body,method,coat,accent,extra,transmit=.16,roughness=.29],i)=>({
  id:'czech-'+(i===1?'silk':shape),kind:'preset',name,
  bead:{shape,color,material:'glass',size:shape==='plumpFlower'?12:11,
    ...(['seahorse','dragonfly'].includes(shape)?{form:{id:'base-'+shape,length:1,depth:1,taper:0,imprint:'recessed'}}:{}),
    czech:{...defaults,method,body,coat,accent,...extra},
    finish:{layers:[],surface:{roughness,metal:0,transmit,nacre:0,glow:0}}},
}));
