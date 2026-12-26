// Same capacity as an individual swatch set in the workshop drawer.
// Index zero is always the ground. Old ink assignments may outlive a card.
export const colorLimit=512;
// Original 936 × 1250 sRGB photograph. Coordinates are zero-based from the
// top left. Tests recompute each channel median over the centered 3 × 3 patch.
export const karaori={
  source:'WW-TNM-I-2027',imageNumber:'E0096353',name:'唐织取色 · I-2027',
  crop:[296,302,336,252],
  samples:[
    {label:'浅红地',hex:'#dea682',x:351,y:437},
    {label:'深蓝花瓣',hex:'#22284c',x:519,y:342},
    {label:'朱红花瓣',hex:'#c0512a',x:472,y:405},
    {label:'米白花瓣',hex:'#e7d9c4',x:486,y:519}
  ]
};
const photoColors=karaori.samples.map(s=>s.hex);
export function readPalette(value){
  if(!Array.isArray(value)||!value.length||value.length>colorLimit||
    !value.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))throw Error('色卡需要 1 至 '+colorLimit+' 个六位 HEX 色值');
  return [...value];
}
export function readPresets(cards){
  if(!Array.isArray(cards)||cards.length>64)throw Error('配方色卡最多保存 64 套');
  return cards.map(c=>{
    if(typeof c?.name!=='string'||!c.name.trim()||c.name.length>64)throw Error('色卡名称无效');
    const card={name:c.name.trim(),palette:readPalette(c.palette)};
    // A copied or edited palette must not inherit an unverified attribution.
    if(c.source===karaori.source&&card.palette.join().toLowerCase()===photoColors.join())card.source=karaori.source;
    return card;
  });
}
export function inkIndex(p,index){
  if(!index||p.length===1)return 0;
  const inks=p.length-1;
  return 1+((index-1)%inks+inks)%inks;
}
export function paletteInk(p,slot,ink=1,phase=0,base=p[0]){
  if(typeof slot==='string')return slot;
  return slot?p[inkIndex(p,ink+slot-1+phase)]:base;
}
export function mappedSlot(p,index,ink){
  if(!index)return 0;
  const count=p.length-1;
  return 1+((index-ink)%count+count)%count;
}
export function studyColors(id){
  if(id==='260')return [
    {name:'网页配色 · 珊瑚与薄荷',palette:['#f9f2a7','#ea6e64','#92cfb8']},
    {name:'现代试色 · 墨梅',palette:['#f6efe1','#332e31']},
    {name:'现代试色 · 红梅',palette:['#183b46','#cc414d','#fff3dc']}
  ];
  const colors=id==='1680'?['#dbdcdc','#eb0000','#00381c','#c79f62']:['#4b4f63','#ffffff'];
  return [
    {name:'网页配色 · '+(id==='1680'?'三色带':'五线带'),palette:colors},
    {name:karaori.name,source:karaori.source,palette:[...photoColors]},
    {name:'现代试色 · 浅红与金',palette:['#e8b0ac','#a77c39']},
    {name:'现代试色 · 靛与白',palette:['#f4eedf','#263a5f']}
  ];
}
