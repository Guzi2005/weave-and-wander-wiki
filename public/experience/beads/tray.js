import {BEAD_SAMPLES,parseBead} from './model.js';

export const TRAY_KEY='ww.workshop.bead-tray.v1';
export function defaultTray(){
  return [{key:'free',name:'自由珠',bead:{...BEAD_SAMPLES[0].bead}},...BEAD_SAMPLES.map(({name,bead},i)=>({
    key:['cowrie','czechFlower','czechBird'].includes(bead.shape)?'special-'+bead.shape:'regular-'+i,name,bead:{...bead},
  }))];
}
// Keep the original storage keys for the two Czech samples already in people's trays.
export const isSpecialSlot=key=>key.startsWith('special-')||key==='regular-10'||key==='regular-11';
export function readTray(storage){
  const defaults=defaultTray(), raw=storage.getItem(TRAY_KEY);
  if(!raw)return defaults;
  const entries=JSON.parse(raw);
  if(!Array.isArray(entries))throw Error('珠盘数据无效。');
  const known=new Map(defaults.map(item=>[item.key,item]));
  for(const row of entries){
    if(!row||typeof row.key!=='string'||typeof row.name!=='string'||!row.name.trim())throw Error('珠盘样珠无效。');
    if(!known.has(row.key)&&!/^custom-[a-z0-9-]+$/i.test(row.key))continue;
    known.set(row.key,{key:row.key,name:row.name.trim().slice(0,40),bead:parseBead(row.bead)});
  }
  return [...known.values()];
}
// Merge just the edited slots so a change in another tab survives this write.
export function saveTray(storage,before,after){
  const stored=new Map(readTray(storage).map(item=>[item.key,item]));
  const next=new Map(after.map(item=>[item.key,item]));
  const old=new Map(before.map(item=>[item.key,item]));
  for(const key of old.keys())if(!next.has(key))stored.delete(key);
  for(const item of after)if(JSON.stringify(item)!==JSON.stringify(old.get(item.key)))stored.set(item.key,item);
  storage.setItem(TRAY_KEY,JSON.stringify([...stored.values()]));
}
