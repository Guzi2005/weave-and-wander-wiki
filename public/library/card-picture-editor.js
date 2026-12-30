import {cardPictures,cardSets} from './card-catalog.js';
import {pickCover} from './card-cover-editor.js';
import {editImage} from './image-tools.js';
import {lineIcon} from './line-icons.js';
import {write,upload} from './picture-storage.js';

// A scan may contain six figures. Give the editor only the selected face.
async function editSource(pic){
  if(!pic.rect||pic.cover!==pic.original)return pic.cover;
  const scan=new Image();
  if(pic.linked)scan.crossOrigin='anonymous';
  scan.src=pic.original;
  await scan.decode();
  const [x,y,w,h]=pic.rect;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const context=canvas.getContext('2d');
  if(pic.path)context.clip(new Path2D(pic.path));
  if(pic.rotation){
    context.translate(w/2,h/2);
    context.rotate(pic.rotation*Math.PI/180);
    context.translate(-w/2,-h/2);
  }
  context.drawImage(scan,-x,-y);
  return canvas.toDataURL();
}

function localSource(){
  const input=document.createElement('input');
  input.type='file';
  input.accept='image/*';
  return new Promise(resolve=>{
    input.oncancel=()=>resolve('');
    input.onchange=()=>{
      const file=input.files[0];
      if(!file)return resolve('');
      const reader=new FileReader();
      reader.onloadend=()=>resolve(reader.result);
      reader.readAsDataURL(file);
    };
    input.click();
  });
}

export function attachCardEditors(root,signal,render,coverHTML){
  const albumId=root.querySelector('[data-deck]')?.dataset.deck;
  const album=cardSets.find(set=>set.id===albumId);
  const options=root.querySelector('.deck-heading .deck-options');
  if(album?.defaultCover&&options&&!options.querySelector('[data-pick-cover]')){
    options.insertAdjacentHTML('beforeend',`<button type="button" class="deck-info-toggle" data-pick-cover aria-haspopup="dialog">${lineIcon('layers')}<span>封面</span></button>`);
    options.querySelector('[data-pick-cover]').onclick=()=>pickCover(root,signal,album,render,coverHTML);
  }
  for(const host of root.querySelectorAll('[data-card-edit]')){
    if(host.querySelector('.card-tools'))continue;
    const panel=document.createElement('div');
    panel.className='card-tools';
    panel.innerHTML=`<button type="button" class="ap-expand" data-card-correct title="编辑图片" aria-label="编辑图片" aria-haspopup="dialog">${lineIcon('scissors')}</button>
      <button type="button" class="ap-expand" data-card-restore title="恢复原图" aria-label="恢复原图">${lineIcon('restore')}</button>
      <output role="status"></output>`;
    host.append(panel);
    const cover=host.querySelector('[data-cover-set]');
    if(cover){
      const set=cardSets.find(s=>s.id===cover.dataset.coverSet);
      panel.insertAdjacentHTML('afterbegin',`<button type="button" class="ap-expand" data-pick-cover title="选择封面主图和例图" aria-label="选择封面主图和例图" aria-haspopup="dialog">${lineIcon('layers')}</button>`);
      panel.querySelector('[data-pick-cover]').onclick=()=>pickCover(root,signal,set,render,coverHTML,host);
    }
    const status=panel.querySelector('output');
    const current=()=>cardPictures.get(host.dataset.cardEdit);
    const restore=panel.querySelector('[data-card-restore]');
    restore.hidden=current().cover===current().original;
    const active=pic=>!signal.aborted&&host.isConnected&&current()===pic;
    async function save(pic,file){
      if(!active(pic))throw Error('当前图片已切换');
      const revision=pic.revision||0;
      panel.inert=true;
      status.textContent='正在保存…';
      try{
        const path=file?await upload(file):'';
        if(!active(pic))throw Error('当前图片已切换');
        const result=await write('/api/admin/section-edits','PUT',{id:pic.key,revision,changes:[[0,'cover',path]]});
        pic.cover=path||pic.original;
        pic.revision=result.revision;
        if(signal.aborted)return;
        for(const image of root.querySelectorAll(`[data-card-image="${pic.key}"]`)){
          image.outerHTML=render(pic,image.hasAttribute('data-preview'),false,image.viewBox?.baseVal);
        }
        for(const button of root.querySelectorAll(`[data-card-edit="${pic.key}"] [data-card-restore]`))button.hidden=!path;
        status.textContent='';
      }catch(error){status.textContent=error.message;throw error;}
      finally{panel.inert=false;}
    }
    const edit=panel.querySelector('[data-card-correct]');
    edit.onpointerenter=()=>{
      const pic=current();
      edit.title=pic.localEdit&&pic.cover===pic.original?'选择本地图片编辑（外链图）':'编辑图片';
    };
    edit.onclick=async()=>{
      const pic=current();
      edit.disabled=true;
      try{
        // Some catalogues allow display only. Start with a local copy
        // provided by the editor instead of tainting the editing canvas.
        const src=pic.localEdit&&pic.cover===pic.original?await localSource():await editSource(pic);
        if(active(pic))await editImage(src,file=>save(pic,file),status,{card:true});
      }catch{status.textContent='无法打开图片编辑工具，请重新加载图片';}
      finally{edit.disabled=false;}
    };
    restore.onclick=()=>{
      if(confirm('恢复这张卡片的原图？已保存的图片仍保留在编辑历史中。'))save(current(),null).catch(()=>{});
    };
  }
}
