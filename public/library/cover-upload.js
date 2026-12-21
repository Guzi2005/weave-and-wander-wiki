import {lineIcon} from './line-icons.js';

const types=['image/png','image/jpeg','image/webp'];
export function coverFile(data){
  return Array.from(data?.files||[]).find(f=>types.includes(f.type))||
    Array.from(data?.items||[]).find(i=>i.kind==='file'&&types.includes(i.type))?.getAsFile();
}

export function chooseCover(onImage){
  const dialog=document.createElement('dialog');
  dialog.className='cover-upload';
  dialog.setAttribute('aria-labelledby','cover-upload-title');
  dialog.innerHTML='<h2 id="cover-upload-title">上传封面</h2>'+
    '<button class="cover-drop" type="button" autofocus>'+lineIcon('upload')+
    '<strong>选择图片或拖到这里</strong><span>也可以直接按 <kbd></kbd> 粘贴</span></button>'+
    '<input type="file" hidden><p role="status"></p>'+
    '<footer><button type="button" class="btn btn-quiet">取消</button><button type="button" class="btn">从剪贴板粘贴</button></footer>';
  const input=dialog.querySelector('input'),drop=dialog.querySelector('.cover-drop');
  const [cancel,paste]=dialog.querySelectorAll('footer button');
  const status=dialog.querySelector('[role=status]');
  const shortcut=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ V':'Ctrl + V';
  dialog.querySelector('kbd').textContent=shortcut;
  input.accept=types.join(',');
  status.textContent='PNG、JPEG、WebP';
  const events=new AbortController();
  let sequence=0;
  function error(message){
    status.textContent=message;
    status.className='cover-upload-error';
  }
  async function receive(file){
    const request=++sequence;
    if(!file)return error('未找到可用图片，请复制 PNG、JPEG 或 WebP 图片。');
    const url=URL.createObjectURL(file);
    try{
      const image=new Image();
      image.src=url;
      await image.decode();
    }catch{
      if(request===sequence)error('无法读取图片，请重新复制或选择其他文件。');
      return;
    }finally{URL.revokeObjectURL(url);}
    if(request!==sequence||!dialog.open)return;
    dialog.close();
    onImage(file);
  }
  input.onchange=()=>{if(input.files.length)receive(coverFile(input));input.value='';};
  drop.onclick=()=>input.click();
  cancel.onclick=()=>dialog.close();
  dialog.onpaste=e=>{
    e.preventDefault();e.stopPropagation();
    receive(coverFile(e.clipboardData));
  };
  dialog.ondragover=e=>{e.preventDefault();drop.classList.add('is-over');};
  dialog.ondragleave=e=>{if(!dialog.contains(e.relatedTarget))drop.classList.remove('is-over');};
  dialog.ondrop=e=>{
    e.preventDefault();e.stopPropagation();drop.classList.remove('is-over');
    receive(coverFile(e.dataTransfer));
  };
  paste.hidden=!navigator.clipboard?.read;
  paste.onclick=async()=>{
    const request=++sequence;
    try{
      const items=await navigator.clipboard.read();
      for(const item of items){
        const type=types.find(t=>item.types.includes(t));
        if(!type)continue;
        const blob=await item.getType(type);
        if(dialog.open&&sequence===request)receive(new File([blob],'cover.'+type.slice(6),{type}));
        return;
      }
      if(sequence===request)receive();
    }catch{
      if(sequence===request)error('无法读取剪贴板，请直接按 '+shortcut+' 或选择图片。');
    }
  };
  dialog.onkeydown=e=>{if(e.key==='Escape')e.stopPropagation();};
  window.addEventListener('hashchange',()=>dialog.close(),{once:true,signal:events.signal});
  dialog.onclose=()=>{events.abort();dialog.remove();};
  document.body.append(dialog);
  dialog.showModal();
}
