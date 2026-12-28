import {dollPictureKey,validCutout} from './doll-pictures.js';
import {editImage} from './image-tools.js';
import {lineIcon} from './line-icons.js';

async function write(url,method,body){
  const response=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'无法保存图片，请重试');
  return data;
}
async function upload(file){
  if(!['image/png','image/webp'].includes(file.type)||file.size>8388608)throw Error('需要 8 MB 以内的 PNG 或 WebP 图片');
  const data_base64=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
  const {path}=await write('/api/media','POST',{mime:file.type,data_base64});
  if(!validCutout(path))throw Error('返回的图片地址无效');
  return path;
}

export function mountDollPictureEditor(panel,record,entry,signal,onSaved){
  const id=dollPictureKey(record,entry);
  if(!id)return;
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
      onSaved({id,revision:result.revision,changes:JSON.stringify(changes)});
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
