// Same capacity as an individual swatch set in the workshop drawer.
// Index zero is always the ground. Old ink assignments may outlive a card.
export const colorLimit=512;
export function readPalette(value){
  if(!Array.isArray(value)||!value.length||value.length>colorLimit||
    !value.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))throw Error('色卡需要 1 至 '+colorLimit+' 个六位 HEX 色值');
  return [...value];
}
export function readPresets(cards){
  if(!Array.isArray(cards)||cards.length>64)throw Error('配方色卡最多保存 64 套');
  return cards.map(c=>{
    if(typeof c?.name!=='string'||!c.name.trim()||c.name.length>64)throw Error('色卡名称无效');
    return {name:c.name.trim(),palette:readPalette(c.palette)};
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
  // Each card is ordered for the selected construction. Museum colour
  // descriptions inform the second card. RGB values are modern estimates.
  if(id==='260')return [
    {name:'网页配色 · 珊瑚与薄荷',palette:['#f9f2a7','#ea6e64','#92cfb8']},
    {name:'现代试色 · 墨梅',palette:['#f6efe1','#332e31']},
    {name:'现代试色 · 红梅',palette:['#183b46','#cc414d','#fff3dc']}
  ];
  const colors=id==='1680'?['#dbdcdc','#eb0000','#00381c','#c79f62']:['#4b4f63','#ffffff'];
  return [
    {name:'网页配色 · '+(id==='1680'?'三色带':'五线带'),palette:colors},
    {name:'NS63 浅红地金线 · 示意',palette:['#e8b0ac','#a77c39']},
    {name:'现代试色 · 靛与白',palette:['#f4eedf','#263a5f']}
  ];
}
