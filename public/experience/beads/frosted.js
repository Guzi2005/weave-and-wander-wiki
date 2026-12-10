// Diameter and offset are fractions of the bead and its available clearance.
export const frostDefaults={haze:.83,grain:.32,radius:.44,blur:.7,opacity:1,offset:0,core:'#007cae'};
export const frostFields={
  haze:['磨砂度',0,100],grain:['砂粒感',0,100],radius:['内珠直径',0,90],
  blur:['边缘扩散',0,100],opacity:['内珠浓度',0,100],offset:['内珠偏移',-100,100],
};
export function parseFrosted(f){
  const invalid=()=>{throw Error('磨砂或内珠参数无效。');};
  if(!f||typeof f.core!=='string'||!/^#[a-f0-9]{6}$/i.test(f.core))invalid();
  const clean={core:f.core.toLowerCase()};
  for(const [key,[,min,max]] of Object.entries(frostFields)){
    if(!Number.isFinite(f[key])||f[key]<min/100||f[key]>max/100)invalid();
    clean[key]=f[key];
  }
  return clean;
}
const samples=[
  ['blue','湖蓝珠中珠','#c0e1ee','#006fa6',.44],
  ['berry','莓红珠中珠','#fac1c0','#c10d1b',.48],
  ['lemon','柠黄珠中珠','#fff0bc','#f2c000',.46],
  ['pink','桃粉珠中珠','#ffdae4','#eb5899',.48],
  ['ink','墨黑珠中珠','#d4d4d0','#16171a',.43],
  ['aqua','水绿珠中珠','#d4f2ec','#23c6cc',.41],
  ['tea','红茶珠中珠','#ebcdbf','#723326',.45],
  ['peach','杏橙珠中珠','#ffe0d4','#ff9379',.43],
  ['snow','雾白磨砂珠','#eaf1ed','#7299cf',0],
  ['matte','橘色磨砂珠','#ea6726','#f5c04b',0],
];
export const FROST_PRESETS=samples.map(([id,name,color,core,radius])=>({
  id:'frost-'+id,name,kind:'preset',
  bead:{shape:'round',material:'glass',size:id==='matte'?6:12,color,
    frosted:{...frostDefaults,core,radius},
    finish:{layers:[],surface:{roughness:.38,metal:0,transmit:id==='matte'?.08:1.08,nacre:0,glow:0}}},
}));
