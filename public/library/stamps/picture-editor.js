import {lineIcon} from '../line-icons.js';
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
  panel.innerHTML=`<button type="button" class="ap-expand ap-edit-cover" data-edit title="编辑邮票图片" aria-label="编辑邮票图片">${lineIcon('scissors')}</button><button type="button" data-reset>恢复原图</button><output aria-live="polite"></output>`;
  zoom.before(panel);panel.prepend(zoom);
  const find=selector=>panel.querySelector(selector);
  const status=find('output'),image=find('img'),reset=find('[data-reset]');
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
  find('[data-edit]').addEventListener('click',()=>editImage(image.src,save,status,{stamp:true}),{signal});
  reset.onclick=()=>{if(confirm('恢复目录原图？'))save(null).catch(()=>{});};
}
