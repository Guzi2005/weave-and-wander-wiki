// Millimetres. The limits describe the stand, never a catalogue measurement.
export function fitsBust(lengths){
  return Array.isArray(lengths)&&lengths.length>0&&lengths.every(mm=>Number.isFinite(mm)&&mm>=350&&mm<=760);
}
export function canDisplayStrands({mode,layers}){
  return mode==='necklace'&&layers?.some(row=>row.beads.length>0)&&
    fitsBust(layers.filter(row=>row.beads.length).map(row=>row.length*10));
}
// Match collarLoop's assembled pitch and two tied ends (14% used by the knot).
export function fitsCollar(d,g){
  if(!g.beads.length||!['collar','choker'].includes(d.kind))return false;
  const top=Math.min(...g.beads.map(p=>p.row));
  const xs=g.beads.filter(p=>p.row===top).map(p=>p.x);
  const pitch=d.size*(d.grid==='lace'?1.48/2.4:1);
  const ties=d.closure==='cord'?(d.cordLength??15)*17.2:0;
  const length=((Math.max(...xs)-Math.min(...xs))*pitch+ties)*(d.wearScale??100)/100;
  return fitsBust([length]);
}
export const bustFile='/assets/research/limis/sam-bust.glb';
export async function displayNecklace(design,signal){
  if(signal.aborted||document.querySelector('.necklace-display'))return;
  const dialog=document.createElement('dialog');
  dialog.className='necklace-display';
  dialog.setAttribute('aria-label','白色胸台展示');
  dialog.innerHTML='<header><strong>白色胸台</strong><button type="button" data-home>正面</button><button type="button" data-exit autofocus>关闭</button></header><div><span role="status">正在加载…</span></div>';
  document.body.append(dialog);
  const close=()=>dialog.close();
  const events=new AbortController();
  signal.addEventListener('abort',close,{once:true});
  dialog.onclose=()=>{
    signal.removeEventListener('abort',close);
    events.abort();dialog.remove();
  };
  dialog.querySelector('[data-exit]').onclick=close;
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.showModal();
  try{
    const {mountBust}=await import('./bust-viewer.js');
    if(!events.signal.aborted)await mountBust(dialog,design,events.signal);
  }catch(error){
    if(!events.signal.aborted){
      dialog.querySelector('[role=status]').textContent='胸台加载失败，请关闭后重试';
      console.warn(error);
    }
  }
}
