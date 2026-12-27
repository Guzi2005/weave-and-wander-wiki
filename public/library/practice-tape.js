import {createShelf,SHELF_KEY} from '../experience/shelf-store.js';

const imageData=s=>typeof s==='string'&&/^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+=*$/.test(s);
export function drawerTapes(rows){
  return rows.filter(r=>r.payload?.schema==='ww-tape'&&imageData(r.payload.preview))
    .map(r=>({id:r.id,title:r.name,tile:r.payload.preview}));
}

async function randomTape(item){
  const query=new URLSearchParams({tab:'stamp-tape'});
  if(item.tapePost)query.set('prefer',item.tapePost);
  const r=await fetch('/api/auth/gallery?'+query,{cache:'no-store',signal:AbortSignal.timeout(3500)});
  const tape=r.ok?(await r.json()).tape:null;
  if(tape)item.tapePost=tape.id;
  return tape;
}

// One promise per question, including the empty and unavailable cases.
export function tapePicker(load=randomTape){
  const choices=new WeakMap();
  return item=>{
    if(!choices.has(item))choices.set(item,load(item).catch(()=>null));
    return choices.get(item);
  };
}

export function practiceTape(el,tools,frame,item,pick){
  const masks=[...frame.querySelectorAll('.pr-tape')];
  if(!masks.length)return;
  const scope=window.wwShelfKey||SHELF_KEY,key=scope+'.stampTape';
  const label=el('div',{class:'pr-tape-picker'},[el('span',{text:'纸胶带'})]);
  const select=el('select',{'aria-label':'邮票遮挡纸胶带'});
  const credit=el('span',{role:'status'});
  label.append(select,credit);
  tools.append(label);
  let revision=0,rows=[],preferred='';
  try{preferred=localStorage.getItem(key)||''}catch{}
  function refresh(){
    try{rows=drawerTapes(createShelf().list())}catch{rows=[]}
    select.replaceChildren(el('option',{text:'随机精选',value:''}),
      ...rows.map(r=>el('option',{text:r.title,value:r.id})));
    select.value=rows.some(r=>r.id===preferred)?preferred:'';
  }
  async function apply(){
    const n=++revision;
    const own=rows.find(r=>r.id===select.value);
    let entry=own||await pick(item);
    try{
      if(!imageData(entry?.tile))throw Error();
      const img=new Image();img.src=entry.tile;
      await img.decode();
    }catch{entry=null}
    if(n!==revision||scope!==(window.wwShelfKey||SHELF_KEY))return;
    credit.replaceChildren();
    for(const mask of masks){
      mask.replaceChildren();
      if(entry){
        const band=el('i',{'aria-hidden':'true'});
        band.style.backgroundImage='url("'+entry.tile+'")';
        mask.append(band);
      }
    }
    if(entry&&!own)credit.append(el('a',{href:'#/experience/gallery?id='+encodeURIComponent(entry.id)+'&version='+Number(entry.version),
      text:entry.title+' · '+entry.author,title:'精选纸胶带 · v'+entry.version}));
    if(!entry)credit.textContent=own?'加载失败 · 素纸':'素纸';
  }
  refresh();
  select.onfocus=()=>{
    if(scope!==(window.wwShelfKey||SHELF_KEY))return;
    const last=select.value;
    refresh();
    if(last!==select.value)apply();
  };
  select.onchange=()=>{
    preferred=select.value;
    try{localStorage.setItem(key,preferred)}catch{}
    apply();
  };
  return apply();
}
