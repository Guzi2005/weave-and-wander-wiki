import {applyDollPictures} from './doll-pictures.js';
import {recordHref} from './geography.js';

// The cover follows gallery order. Edits to other views stay on their own photographs.
export const dollPhoto=record=>record.media?.find(m=>m.role==='source'&&m.path);

export function syncDollThumbnails(cards,records,rows){
  applyDollPictures(records,rows,{incremental:true});
  for(const record of records){
    const img=cards.get(recordHref(record.id)),photo=dollPhoto(record),src=photo?.thumb||photo?.path;
    if(img&&src&&img.getAttribute('src')!==src)img.setAttribute('src',src);
  }
}

export function watchDollThumbnails(root,dolls,signal){
  const cards=new Map([...root.querySelectorAll('.doll-photos a[href]')].map(a=>[a.getAttribute('href'),a.querySelector('img')]));
  if(!cards.size)return;
  const records=dolls.filter(d=>cards.has(recordHref(d.id)));
  for(const record of records){
    if(record.collection_id!=='neprajz-dolls')continue;
    const img=cards.get(recordHref(record.id));
    if(!img)continue;
    const fallback=()=>{
      const photo=dollPhoto(record);
      if(photo?.thumb&&img.getAttribute('src')===photo.thumb)img.src=photo.path;
      else img.alt='馆图暂不可用';
    };
    img.addEventListener('error',fallback,{signal});
    if(img.complete&&!img.naturalWidth)fallback();
  }
  const sync=rows=>{
    if(!signal.aborted&&Array.isArray(rows))syncDollThumbnails(cards,records,rows);
  };
  const refresh=async()=>{
    if(document.hidden)return;
    try{
      const res=await fetch('/api/section-edits',{cache:'no-store',signal});
      if(res.ok)sync(await res.json());
    }catch{/* Keep the last successful revision when offline. */}
  };
  if(typeof BroadcastChannel!=='undefined'){
    const channel=new BroadcastChannel('ww-doll-picture');
    channel.onmessage=e=>{if(e.data?.id?.startsWith?.('doll-picture:'))sync([e.data])};
    signal.addEventListener('abort',()=>channel.close(),{once:true});
  }
  document.addEventListener('visibilitychange',refresh,{signal});
  window.addEventListener('pageshow',refresh,{signal});
  void refresh();
}
