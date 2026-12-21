export const paletteKey='ww.atlas.palette.v1';
export const plansKey='ww.atlas.plans.v1';
export const neutral={warmth:0,saturation:0,light:0,hue:0,jitter:100};
export const fonts={
  zhuan:'"Atlas SJzhuanli","Wiki RunYuan 45W",sans-serif',
  sans:'"Wiki RunYuan 45W","Microsoft YaHei",sans-serif',
  song:'"Songti SC",SimSun,serif',
  kai:'KaiTi,STKaiti,serif',
  ysabeau:'Ysabeau,Arial,sans-serif',roman:'Georgia,"Times New Roman",serif',arial:'Arial,sans-serif'
};
export const modes={world:'世界国名',admin:'行政区划',culture:'民族志与专题',distribution:'民族分布底图'};
export const presets={
  '图志':{zh:'zhuan',foreign:'ysabeau',size:15,spacing:4,strategy:'fixed'},
  '简明':{zh:'sans',foreign:'arial',size:14,spacing:1,strategy:'fixed'},
  '古典':{zh:'song',foreign:'roman',size:17,spacing:5,strategy:'fit'},
  '疏朗':{zh:'kai',foreign:'ysabeau',size:16,spacing:7,strategy:'scale'}
};
export const initial={
  sea:null,
  inks:{mint:'#b5ddd6',lemon:'#fffbbc',lilac:'#c3b8dc',coral:'#ebaea4',leaf:'#b4e0c6',apricot:'#f0caaa'},
  tune:{warmth:27,saturation:-22,light:2,hue:-1,jitter:80},
  lines:{national:'#71867d',division:'#799e96',visible:false},
  labels:{world:presets.图志,admin:{...presets.简明,size:16,spacing:6,strategy:'fit'},
    culture:{...presets.简明,strategy:'fit'},distribution:presets.图志}
};
const color=(v,f)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
const number=(v,min,max,f)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):f;
export function normalize(data){
  const out=structuredClone(initial);
  out.sea=color(data?.sea,null);
  for(const k in out.inks)out.inks[k]=color(data?.inks?.[k],out.inks[k]);
  let extra=0;
  for(const [key,value] of Object.entries(data?.inks??{})){
    if(/^extra[1-9]\d*$/.test(key)&&color(value,null))out.inks["extra"+(++extra)]=value;
  }
  for(const k in out.tune)out.tune[k]=number(data?.tune?.[k],k==='jitter'?0:-100,k==='jitter'?200:100,out.tune[k]);
  for(const k of ['national','division'])out.lines[k]=color(data?.lines?.[k],out.lines[k]);
  out.lines.visible=data?.lines?.visible===true;
  for(const mode in modes){
    const src=data?.labels?.[mode],dest={...out.labels[mode]};
    for(const k of ['zh','foreign'])if(typeof src?.[k]==='string'&&Object.hasOwn(fonts,src[k]))dest[k]=src[k];
    dest.size=number(src?.size,10,28,dest.size);
    dest.spacing=number(src?.spacing,0,14,dest.spacing);
    if(['fixed','fit','scale'].includes(src?.strategy))dest.strategy=src.strategy;
    out.labels[mode]=dest;
  }
  return out;
}
export const ceramic={
  ...structuredClone(initial),
  inks:{mint:'#a8cbc5',lemon:'#fef5e6',lilac:'#c2aeae',coral:'#d8c4b7',leaf:'#e5d89f',apricot:'#9a4333'}
};
export const fir=normalize({
  sea:'#eff3f6',
  inks:{mint:'#acdbd3',lemon:'#dfd8c8',lilac:'#a5a4c2',coral:'#90b2ce',leaf:'#92bca6',apricot:'#80bfd7'},
  tune:initial.tune,
  lines:{national:'#eff3f6',division:'#799e96',visible:true}
});
// Median RGB of the 20 pigment circles in the supplied illuminated-manuscript chart.
// Keep the sampled inks unshifted; use the draft's parchment sea and national borders.
export const medieval=normalize({
  sea:'#ede9e0',
  inks:{
    mint:'#aa0809',lemon:'#eedeb5',lilac:'#ef981b',coral:'#e05867',leaf:'#468055',apricot:'#0346af',
    extra1:'#cfcb5a',extra2:'#d62b33',extra3:'#6f895b',extra4:'#457d9d',extra5:'#81234a',
    extra6:'#04174a',extra7:'#8cb4cf',extra8:'#370e0d',extra9:'#513b5f',extra10:'#f62614',
    extra11:'#ce5817',extra12:'#d0b98a',extra13:'#2c3a1f',extra14:'#6a3713'
  },
  tune:{...neutral,jitter:18},
  lines:{national:'#ede9e0',division:'#799e96',visible:true}
});
let site=ceramic,revision=0;
const id='atlas:palette-v1';
export const defaults=()=>normalize(site);
export function readPalette(){
  try{
    const local=JSON.parse(localStorage.getItem(paletteKey));
    if(local?.inks)return normalize(local);
  }catch{}
  return defaults();
}
export async function loadDefault(){
  const r=await fetch('/api/section-edits?id='+encodeURIComponent(id),{cache:'no-store'});
  if(!r.ok)throw Error('无法读取本站方案');
  const [row]=await r.json();
  if(row){
    const data=JSON.parse(JSON.parse(row.changes)[0][2]);
    site=normalize(data);
    revision=row.revision;
  }else{site=ceramic;revision=0;}
  return defaults();
}
export async function publishDefault(data){
  const value=normalize(data);
  const r=await fetch('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id,revision,changes:[[0,'',JSON.stringify(value)]]})});
  if(!r.ok)throw Error(r.status===409?'本站方案已更新，请先保存个人方案并刷新。':'未能发布，请检查登录状态和内容管理权限。');
  revision=(await r.json()).revision;
  site=value;
}
