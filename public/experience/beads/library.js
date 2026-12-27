import {SPRING_PRESETS} from './spring.js';
import {FROST_PRESETS} from './frosted.js';
import {CZECH_PRESETS} from './czech.js';
import {rocaillePresets} from './rocailles.js';
import {isCut} from './cuts.js';
import {MATERIAL_PRESETS,SHAPES} from './model.js';
import {defaultTray} from './tray.js';
import {STUDIO_PRESETS,SEED_PRESETS,materialNodes} from './materials.js';

export const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const baseForm=id=>({id,length:1,depth:1,taper:0});
export const asRecipe=bead=>({...bead,finish:materialNodes(bead)});
const builtins=[
  ...Object.entries(SHAPES).filter(([key])=>key!=='facet').map(([shape,name])=>({
    id:'base-'+shape,kind:'shape',name,shape,form:baseForm('base-'+shape),
  })),
  ...STUDIO_PRESETS.slice(0,4),...SPRING_PRESETS,...STUDIO_PRESETS.slice(4),...SEED_PRESETS,...FROST_PRESETS,...rocaillePresets,...CZECH_PRESETS,
  ...Object.entries(MATERIAL_PRESETS).flatMap(([mat,rows])=>rows.map(({name,bead},i)=>({
    id:'classic-'+mat+'-'+i,name,kind:'preset',bead,
  }))),
  ...defaultTray().slice(1).map(({name,bead,key})=>({id:'sample-'+key,name,bead,kind:'preset'})),
];
export function catalogue(library){
  const rows=new Map(builtins.map(row=>[row.id,row]));
  for(const item of library?.site?.items??[]){
    if(item.deleted)rows.delete(item.id);
    else rows.set(item.id,item);
  }
  const items=[...rows.values()];
  return {
    shapes:items.filter(r=>r.kind==='shape'),
    presets:items.filter(r=>r.kind==='preset'&&!r.id.startsWith('sample-')),
    samples:items.filter(r=>r.id.startsWith('sample-')),
    mine:library?.mine?.items??[],
  };
}
export function applyShape(bead,item){
  const next={...bead,shape:item.shape};
  if(item.id==='base-'+item.shape&&item.form.length===1&&item.form.depth===1&&item.form.taper===0&&Object.keys(item.form).length===4)delete next.form;
  else next.form={...item.form};
  if(!['round','oval'].includes(item.shape)&&next.randomForm){
    delete next.randomForm;delete next.seed;delete next.variation;delete next.locked;
  }
  if(!next.randomForm&&!['baroque','seed'].includes(item.shape)){
    delete next.seed;delete next.variation;delete next.locked;
  }
  if(item.shape!=='seed'){
    delete next.seedShape;delete next.hilum;delete next.boundary;delete next.second;
  }
  if(isCut(bead.shape)!==isCut(item.shape)||['baroque','cowrie','seed'].includes(item.shape)){
    delete next.roundness;delete next.faceted;
  }else if(bead.shape==='facet'&&bead.roundness===undefined)next.faceted=bead.faceted??true;
  return next;
}
export async function loadLibrary(signal){
  const response=await fetch('/api/bead-library',{signal,cache:'no-store'});
  if(!response.ok)throw Error('珠库暂不可用，当前显示内置样珠。');
  return response.json();
}
export async function saveItem(library,scope,id,item,signal){
  const response=await fetch('/api/bead-library',{method:item?'PUT':'DELETE',signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({scope,id,revision:library[scope].revision,item})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'珠库保存失败。');
  library[scope]=data;
  const channel=typeof BroadcastChannel!=='undefined'&&new BroadcastChannel('ww-bead-library');
  if(channel){channel.postMessage('refresh');channel.close();}
}
