import {assetImagePath} from '../library/asset-color-source.js';

export const uploadButton='<button type="button" class="wi-upload" title="上传图片" aria-label="上传图片" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>';

// The opener can live inside an embedded editor. Use viewport coordinates
// for the menu and keep the native file chooser in its user gesture.
export function imagePicker({shelf,signal,onPick,onLocal,notice}){
  const dialog=document.createElement('dialog');
  dialog.className='wi-picker';
  dialog.setAttribute('aria-label','上传图片');
  document.body.append(dialog);
  const dispose=()=>dialog.remove();
  signal.addEventListener('abort',dispose,{once:true});
  dialog.onclose=()=>{signal.removeEventListener('abort',dispose);dispose()};
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  function gallery(){
    dialog.classList.add('wi-gallery');
    dialog.innerHTML='<section><header>从抽屉选取<button aria-label="关闭">×</button></header><div class="wi-grid"></div></section>';
    dialog.querySelector('button').onclick=()=>dialog.close();
    const grid=dialog.querySelector('.wi-grid');
    let rows;
    try{
      rows=shelf.list().filter(row=>row.payload?.schema==='ww-wiki-image'&&assetImagePath(row.payload.path))
        .sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
    }catch(error){dialog.close();notice(error.message,true);return}
    for(const row of rows){
      const btn=document.createElement('button'),img=new Image();
      img.loading='lazy';img.alt='';img.src=assetImagePath(row.payload.path);
      btn.append(img,row.name);btn.title=row.name;
      btn.onclick=()=>{dialog.close();shelf.use(row);onPick(row)};
      grid.append(btn);
    }
    if(!rows.length)grid.innerHTML='<p>抽屉里还没有图片。可以先从影像库收藏图片，或直接从本地上传。</p>';
    const local=document.createElement('button');
    local.textContent='本地上传';local.onclick=()=>{dialog.close();onLocal()};
    dialog.querySelector('section').append(local);
    dialog.querySelector('button').focus();
  }
  return (anchor,frame)=>{
    const rect=anchor.getBoundingClientRect(),parent=frame?.getBoundingClientRect();
    const left=rect.left+(parent?.left||0),top=rect.bottom+(parent?.top||0);
    dialog.classList.remove('wi-gallery');
    dialog.innerHTML='<section><button>从抽屉选取</button><button>本地上传</button></section>';
    const [pick,local]=dialog.querySelectorAll('button');
    pick.onclick=gallery;
    local.onclick=()=>{dialog.close();onLocal()};
    dialog.style.setProperty('--wi-x',Math.max(6,Math.min(innerWidth-168,left))+'px');
    dialog.style.setProperty('--wi-y',Math.min(innerHeight-110,top+6)+'px');
    dialog.showModal();
  };
}
