import {school,sleeve} from './arrow.js';
const sleeveColors=sleeve.samples.map(s=>s[2]);
import {bgPatterns} from './bg-patterns.js';

// Same capacity as an individual swatch set in the workshop drawer.
// Index zero is always the ground. Old ink assignments may outlive a card.
export const colorLimit=512;
// Original 936 × 1250 sRGB photograph. Coordinates are zero-based from the
// top left. Tests recompute each channel median over the centered 3 × 3 patch.
export const karaori={
  source:'WW-TNM-I-2027',imageNumber:'E0096353',name:'唐织取色 · I-2027',
  crop:[296,302,336,252],detail:[313,376,84,63],
  samples:[
    {label:'浅红地',hex:'#da9e7b',x:336,y:405},
    {label:'籠目宽带',hex:'#e6cdb1',x:344,y:405}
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
    if(c.source){
      const original=c.source===karaori.source?photoColors:c.source===sleeve.source?sleeveColors:c.source===school.source?school.palette:bgCard(c.source)?.palette;
      if(original&&card.palette.join().toLowerCase()===original.join())card.source=c.source;
    }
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
const plumNames=['珊瑚与薄荷','青绿与白','嫩绿与浅黄','白与珊瑚','金黄与青绿'];
const byPage=new Map(bgPatterns.map(row=>[row.id,row]));
export function bgCard(source){
  const match=typeof source==='string'&&/^bg(\d+)-([0-4])$/.exec(source);
  const page=match&&byPage.get(match[1]);
  if(!page)return;
  const i=Number(match[2]);
  return {source,name:'原站 '+(i+1)+' · '+(page.id==='260'?plumNames[i]:page.name),
    palette:[...page.palettes[i]]};
}
export function studyColors(id){
  if(id===sleeve.source)return [{name:sleeve.name,source:sleeve.source,palette:[...sleeveColors]}];
  if(id==='I-2027')return [{name:karaori.name,source:karaori.source,palette:[...photoColors]}];
  const page=byPage.get(String(id));
  return page?page.palettes.map((_,i)=>bgCard('bg'+page.id+'-'+i)):[];
}
