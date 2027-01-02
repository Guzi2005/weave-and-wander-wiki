import {limisImages} from './limis-images.js';
import {validPicturePath,upload,write} from './picture-storage.js';
import {lineIcon} from './line-icons.js';
import {openImageReader} from './image-reader.js';

const pictures=new Map();
const toolsByHref=new Map(limisImages.filter(t=>t.tool||t.slide).map(t=>[t.href,t]));
export const toolByHref=href=>toolsByHref.get(href);
export const pictureKey=view=>'limis-picture:'+view.member.id+':'+view.obj.id;
const publishable=view=>['CC BY','CC BY-NC','PD'].includes(view.obj.licence.abbreviation);
for(const row of toolsByHref.values()){
  for(const view of row.views)pictures.set(pictureKey(view),{view,row,original:view.src,revision:0});
}

export function applyLimisPictures(edits){
  for(const edit of edits||[]){
    const pic=pictures.get(edit.id);
    if(!pic||edit.revision<=pic.revision||!publishable(pic.view))continue;
    let change;
    try{[change]=JSON.parse(edit.changes);}catch{continue;}
    if(change?.[0]!==0||change[1]!=='cover'||(change[2]!==''&&!validPicturePath(change[2])))continue;
    pic.revision=edit.revision;
    pic.view.src=change[2]||pic.original;
    if(pic.row.views[0]===pic.view)pic.row.cover=pic.view.src;
  }
}

const expand='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>';
export function pictureActions(view){
  return '<div class="limis-actions" data-picture="'+pictureKey(view)+'">'+
    '<button type="button" class="ap-expand" aria-label="放大图片" title="放大图片" aria-haspopup="dialog" data-enlarge>'+expand+'</button></div>';
}
export function pictureNote(view){
  const pic=pictures.get(pictureKey(view));
  return '<span data-edit-note'+(pic.original===view.src?' hidden':'')+'>编辑版</span>';
}

function mountEdit(panel,image,pic,signal){
  const {view,original}=pic,id=pictureKey(view),local=!publishable(view);
  const label=local?'编辑图片（仅下载本地副本）':'编辑图片';
  panel.insertAdjacentHTML('afterbegin','<output role="status"></output>'+
    '<button type="button" class="ap-expand" data-reset title="恢复原图" aria-label="恢复原图">'+lineIcon('restore')+'</button>'+
    '<button type="button" class="ap-expand" data-edit title="'+label+'" aria-label="'+label+'" aria-haspopup="dialog">'+lineIcon('scissors')+'</button>');
  const edit=panel.querySelector('[data-edit]'),reset=panel.querySelector('[data-reset]'),status=panel.querySelector('output');
  reset.hidden=view.src===original;
  function check(){
    if(signal.aborted||!panel.isConnected)throw Error('当前图片已切换');
  }
  async function save(file){
    check();
    if(local){
      const link=document.createElement('a');
      link.href=URL.createObjectURL(file);
      link.download='LIMIS-'+view.obj.id+'.'+file.type.split('/')[1];
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      return;
    }
    panel.inert=true;
    const revision=pic.revision;
    try{
      const path=file?await upload(file):'';
      check();
      const changes=[[0,'cover',path]];
      const result=await write('/api/admin/section-edits','PUT',{id,revision,changes});
      applyLimisPictures([{id,revision:result.revision,changes:JSON.stringify(changes)}]);
      image.src=view.src;
      const gallery=panel.closest('.limis-views');
      const thumb=gallery?.querySelector('[data-tool-view="'+pic.row.views.indexOf(view)+'"] img');
      if(thumb)thumb.src=view.src;
      reset.hidden=!path;
      const note=panel.closest('figure')?.querySelector('[data-edit-note]');
      if(note)note.hidden=!path;
      status.textContent='';
    }catch(error){status.textContent=error.message;throw error;}
    finally{panel.inert=false;}
  }
  edit.onclick=async()=>{
    edit.disabled=true;
    try{
      const {editImage}=await import('./image-tools.js');
      check();
      let src=view.src;
      if(src.startsWith('https:')){
        const input=document.createElement('input');
        input.type='file';input.accept='image/*';
        status.textContent='馆方在线图版，请选择对应的本地原图';
        const file=await new Promise(resolve=>{
          input.onchange=()=>resolve(input.files[0]);
          input.oncancel=()=>resolve(null);
          input.click();
        });
        status.textContent='';
        if(!file)return;
        check();
        src=URL.createObjectURL(file);
      }
      try{await editImage(src,save,status,{photo:true});}
      finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src);}
      if(local){
        const done=document.querySelector('dialog.image-tools [data-done]');
        if(done)done.textContent='下载本地副本';
      }
    }catch(error){status.textContent=error.message;}
    finally{edit.disabled=false;}
  };
  reset.onclick=()=>{if(confirm('恢复这幅馆图？编辑版本仍保留在历史中。'))save(null).catch(()=>{});};
}

export function mountPictures(root,signal,permissions){
  const allowed=Promise.resolve(permissions.canEditPictures).catch(()=>false);
  for(const panel of root.querySelectorAll('[data-picture]')){
    const pic=pictures.get(panel.dataset.picture);
    if(!pic)continue;
    const frame=panel.parentElement,image=frame.querySelector('img');
    const enlarge=panel.querySelector('[data-enlarge]');
    const show=event=>{
      const caption=document.createElement('div');
      caption.className='limis-caption';
      caption.textContent=image.alt||pic.row.title;
      openImageReader({thumbs:[image],trigger:event.currentTarget,signal,caption});
    };
    enlarge.onclick=show;
    const zoom=frame.querySelector('.limis-zoom');
    if(zoom)zoom.onclick=show;
    function failed(){
      panel.hidden=true;
      if(zoom){
        zoom.hidden=true;
        const link=document.createElement('a');
        link.href=pic.view.source;link.target='_blank';link.rel='noopener';
        link.textContent='到 LIMIS 查看馆方图版 ↗';
        frame.append(link);
      }else image.replaceWith(document.createTextNode('查看馆方图版 ↗'));
    }
    image.addEventListener('error',failed,{signal,once:true});
    if(image.complete&&!image.naturalWidth)failed();
    allowed.then(ok=>{if(ok&&!signal.aborted)mountEdit(panel,image,pic,signal);});
  }
}
