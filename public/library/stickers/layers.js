// A region belongs to the printed doll. Its placement belongs to a single
// outfit on that doll, independent of crop boxes and garment translation.
export const isOutfit=p=>p?.kind==='body'||p?.kind==='full';
export const positions={front:'衣前',back:'衣后',hide:'隐藏',auto:'默认'};
export const maxRegions=24;

export function checkedLayers(page,p,path){
  const invalid=()=>{throw Error('请核对“'+p.name+'”的图层、选区和对应衣装')};
  if(p.kind!=='person'||!Array.isArray(p.layers)||p.layers.length>maxRegions)invalid();
  return p.layers.map(layer=>{
    if(!layer||typeof layer.name!=='string'||!layer.name.trim()||layer.name.length>32||
      (layer.path!==''&&!path(layer.path))||!layer.wear||typeof layer.wear!=='object'||Array.isArray(layer.wear))invalid();
    const wear={};
    for(const [id,placement] of Object.entries(layer.wear)){
      if(!page.pieces.some(item=>item.id===id&&isOutfit(item))||
        !['front','back','hide'].includes(placement))invalid();
      wear[id]=placement;
    }
    return {name:layer.name.trim(),path:layer.path,wear};
  });
}

// List order is top to bottom. Default regions leave the original
// keep/over/arm rules intact, including old hand-corrected plates.
export function activeLayers(doll,outfit){
  if(!outfit||!doll.layers?.length)return [];
  return doll.layers.filter(layer=>layer.path&&Object.hasOwn(layer.wear,outfit.id))
    .map(layer=>({path:layer.path,position:layer.wear[outfit.id]}));
}
