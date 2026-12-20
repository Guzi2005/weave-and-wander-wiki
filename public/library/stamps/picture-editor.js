import {editImage} from '../image-tools.js';
import {pictureKey,originalPicture,validPicture,setPicture} from './pictures.js';

async function write(url,method,body){
  const response=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'保存失败，请重试');
  return data;
}
async function upload(file){
  if(!file?.type.match(/^image\/(jpeg|png|webp)$/)||file.size>8388608)throw Error('请选择 8 MB 以内的 PNG、JPEG 或 WebP 图片');
  const data_base64=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
  const {path}=await write('/api/media','POST',{mime:file.type,data_base64});
  if(!validPicture(path))throw Error('图片地址无效');
  return path;
}

export function mountPictureEditor(zoom,stamp,signal){
  const panel=document.createElement('div');
  panel.className='stamp-picture';
  panel.innerHTML='<div class="stamp-picture-actions"><button type="button" data-edit>编辑图片</button><button type="button" data-replace>替换</button><button type="button" data-reset>恢复原图</button><input hidden type="file" accept="image/jpeg,image/png,image/webp"></div><output aria-live="polite"></output>';
  zoom.before(panel);panel.prepend(zoom);
  const find=selector=>panel.querySelector(selector);
  const status=find('output'),image=find('img'),picker=find('input'),reset=find('[data-reset]');
  reset.hidden=stamp.cover===originalPicture(stamp);
  async function save(file){
    const revision=stamp.pictureRevision||0;
    panel.inert=true;status.textContent='正在保存…';
    try{
      const path=file?await upload(file):'';
      const result=await write('/api/admin/section-edits','PUT',{id:pictureKey(stamp),revision,changes:[[0,'cover',path]]});
      setPicture(stamp,path,result.revision);
      image.src=stamp.cover;reset.hidden=!path;
      status.textContent=path?'已保存':'已恢复原图';
    }catch(error){status.textContent=error.message;throw error;}
    finally{panel.inert=false;}
  }
  find('[data-edit]').onclick=()=>editImage(image.src,save,status);
  find('[data-replace]').onclick=()=>picker.click();
  picker.onchange=async()=>{
    const file=picker.files[0];picker.value='';
    if(!file)return;
    const url=URL.createObjectURL(file);
    try{
      await new Promise((resolve,reject)=>{const preview=new Image();preview.onload=resolve;preview.onerror=()=>reject(Error('无法读取图片'));preview.src=url;});
      if(signal.aborted)return;
      const dialog=document.createElement('dialog');
      dialog.className='stamp-replacement';
      dialog.innerHTML='<img alt="新票图预览"><div><button type="button">取消</button><button type="button">保存替换</button></div>';
      dialog.querySelector('img').src=url;
      const [cancel,accept]=dialog.querySelectorAll('button');
      cancel.onclick=()=>dialog.close();accept.onclick=()=>dialog.close('save');
      document.body.append(dialog);
      signal.addEventListener('abort',()=>dialog.close(),{once:true});
      await new Promise(resolve=>{dialog.onclose=resolve;dialog.showModal();});
      dialog.remove();
      if(!signal.aborted&&dialog.returnValue==='save')await save(file);
    }catch(error){status.textContent=error.message;}
    finally{URL.revokeObjectURL(url);}
  };
  reset.onclick=()=>{if(confirm('恢复目录原图？'))save(null).catch(()=>{});};
}
