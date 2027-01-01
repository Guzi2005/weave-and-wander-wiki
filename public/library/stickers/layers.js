import {byId,fitting,slot,wearable} from './plates.js';

// Stored per wearer, back to front. Never reorder the printed pieces:
// page edits, folds, bookmarks and shared wardrobes depend on their IDs.
const slots=['expression','leftShoe','rightShoe','shoes','outfit','outer','hat'];
const rank=p=>p.kind==='person'?-1:slots.indexOf(slot(p));
export function checkedStack(page,doll){
  const items=doll.stack;
  if(doll.kind!=='person'||!Array.isArray(items)||items.length>page.pieces.length||
    !items.includes(doll.id)||new Set(items).size!==items.length||
    items.some(id=>id!==doll.id&&!wearable(byId(page,id))))throw Error('请核对纸偶与衣物的图层顺序');
  return items.slice();
}

export function wearStack(page,doll,look){
  const worn=look?slots.map(key=>byId(page,look[key])).filter(Boolean):page.pieces;
  const pieces=[doll,...worn.filter(p=>fitting(p,doll.id))];
  if(!doll.stack)return look?pieces:pieces.sort((a,b)=>rank(a)-rank(b));
  const order=new Map(doll.stack.map((id,i)=>[id,i]));
  // Newly assigned wearers may have clothes absent from an old saved order.
  return pieces.sort((a,b)=>(order.get(a.id)??order.size+rank(a))-(order.get(b.id)??order.size+rank(b)));
}

export function moveLayer(page,doll,id,anchor,above){
  const order=wearStack(page,doll).map(p=>p.id);
  if(id===anchor||!order.includes(id)||!order.includes(anchor))return;
  order.splice(order.indexOf(id),1);
  order.splice(order.indexOf(anchor)+Number(above),0,id);
  doll.stack=order;
}

// A region belongs to the printed doll. Its placement belongs to a wearable.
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
      if(!page.pieces.some(item=>item.id===id&&wearable(item))||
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

// For a shared selection, hide wins. Otherwise follow the frontmost
// explicitly configured garment. Overlapping selections keep list priority.
export function stackRegions(doll,stack,ghost){
  if(!doll.layers?.length)return [];
  const result=[];
  for(const region of doll.layers){
    if(!region.path)continue;
    let match;
    for(const item of stack){
      if(item===doll||item.id===ghost||!Object.hasOwn(region.wear,item.id))continue;
      match={path:region.path,position:region.wear[item.id],target:item.id};
      if(match.position==='hide')break;
    }
    if(match)result.push(match);
  }
  return result;
}
