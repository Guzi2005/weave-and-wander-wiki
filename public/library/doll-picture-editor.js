import {upload,write} from './picture-storage.js';
import {dollPictureKey} from './doll-pictures.js';
import {editImage} from './image-tools.js';
import {lineIcon} from './line-icons.js';

export function mountDollPictureEditor(panel,record,entry,signal,onSaved){
  const id=dollPictureKey(record,entry);
  if(!id)return;
  if(id.startsWith('museum-photo:'))return mountMuseumEditor(panel,entry,signal);
  const raw=entry.rawPath||entry.path;
  panel.innerHTML='<button class="ap-expand" type="button" data-doll-restore title="恢复原图" aria-label="恢复原图">'+lineIcon('restore')+'</button>'+
    '<button class="ap-expand" type="button" data-doll-cut title="编辑图片" aria-label="编辑图片" aria-haspopup="dialog">'+lineIcon('scissors')+'</button>'+
    '<output role="status"></output>';
  const edit=panel.querySelector('[data-doll-cut]'),reset=panel.querySelector('[data-doll-restore]');
  const status=panel.querySelector('output');
  reset.hidden=entry.path===raw;
  const save=async file=>{
    if(signal.aborted||!panel.isConnected)throw Error('当前图片已切换');
    const revision=entry.pictureRevision||0;
    panel.inert=true;
    status.textContent='正在保存…';
    try{
      const path=file?await upload(file):'';
      if(signal.aborted||!panel.isConnected)throw Error('当前图片已切换');
      const changes=[[0,'cover',path]];
      const result=await write('/api/admin/section-edits','PUT',{id,revision,changes});
      entry.rawPath=raw;
      entry.path=path||raw;
      entry.pictureRevision=result.revision;
      reset.hidden=!path;
      status.textContent=path?'已保存':'已恢复原图';
      const row={id,revision:result.revision,changes:JSON.stringify(changes)};
      onSaved(row);
      if(typeof BroadcastChannel!=='undefined'){
        const channel=new BroadcastChannel('ww-doll-picture');
        channel.postMessage(row);channel.close();
      }
    }catch(error){status.textContent=error.message;throw error;}
    finally{panel.inert=false;}
  };
  edit.onclick=async()=>{
    edit.disabled=true;
    try{await editImage(entry.path,save,status,{photo:true});}
    catch{status.textContent='无法打开图片编辑工具，请重新加载图片';}
    finally{edit.disabled=false;}
  };
  reset.onclick=()=>{if(confirm('恢复这张照片的原图？已保存的图片仍保留在编辑历史中。'))save(null).catch(()=>{});};
}

// The museum has not granted public derivative rights. Keep revisions in the
// administrator's own browser and never replace the public catalogue image.
async function mountMuseumEditor(panel,entry,signal){
  const source='/api/admin/museum-photo?id='+entry.objectId;
  const host=panel.closest('.museum-doll-card,.ap-stage');
  const img=host?.querySelector('.ap-main-image img,.doll-edition img');
  if(!img)return;
  const original=entry.thumb&&panel.closest('.museum-doll-card')?entry.thumb:entry.path;
  panel.innerHTML='<button type="button" class="ap-expand" data-doll-restore hidden title="恢复馆图" aria-label="恢复馆图">'+lineIcon('restore')+'</button>'+
    '<button type="button" class="ap-expand" data-doll-cut aria-label="编辑图片" title="编辑图片 · 仅保存到本机" aria-haspopup="dialog">'+lineIcon('scissors')+'</button><output role="status"></output>';
  const edit=panel.querySelector('[data-doll-cut]'),restore=panel.querySelector('[data-doll-restore]'),status=panel.querySelector('output');
  let preview;
  const active=()=>!signal.aborted&&panel.isConnected;
  const show=blob=>{
    if(!active())return;
    if(preview)URL.revokeObjectURL(preview);
    preview=blob?URL.createObjectURL(blob):null;
    img.src=preview||original;
    restore.hidden=!preview;
  };
  signal.addEventListener('abort',()=>{if(preview)URL.revokeObjectURL(preview)},{once:true});
  const cache=await caches.open('ww-private-museum-v1');
  const saved=await cache.match(source);
  if(saved)show(await saved.blob());
  edit.onclick=async()=>{
    edit.disabled=true;
    try{
      await editImage(preview||source,async file=>{
        if(!active())throw Error('当前图片已切换');
        await cache.put(source,new Response(file,{headers:{'Content-Type':file.type}}));
        show(file);
      },status,{photo:true,localCopy:true});
    }finally{edit.disabled=false;}
  };
  restore.onclick=async()=>{
    if(!confirm('恢复馆方原图？'))return;
    await cache.delete(source);show(null);
  };
}
