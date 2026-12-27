import {workThumbnail} from './work-thumbnails.js';

function node(tag,text,cls){
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function modal(title,hint,signal,cancel,build){
  if(signal.aborted)return Promise.resolve(cancel);
  if(!document.querySelector('[data-shelf-dialog-style]')){
    const css=node('link'); css.rel='stylesheet'; css.href='/experience/shelf-dialogs.css';
    css.dataset.shelfDialogStyle='';document.head.append(css);
  }
  return new Promise(resolve=>{
    const dialog=node('dialog',null,'shelf-dialog');
    dialog.setAttribute('aria-label',title);
    const body=node('section'),footer=node('footer');
    const close=(value=cancel)=>{
      signal.removeEventListener('abort',stop);
      dialog.close();dialog.remove();resolve(value);
    };
    const stop=()=>close();
    const action=(name,value,primary=false)=>{
      const b=node('button',name,primary?'sd-primary':'');
      b.type='button';
      b.onclick=()=>close(typeof value==='function'?value():value);
      footer.append(b);return b;
    };
    dialog.append(node('h2',title),node('p',hint),body,footer);
    build(body,action);
    signal.addEventListener('abort',stop,{once:true});
    dialog.oncancel=e=>{e.preventDefault();stop()};
    document.body.append(dialog);dialog.showModal();
  });
}
function card(entry,tag){
  const box=node(tag),image=node('div',null,'sd-image');
  if(entry)image.innerHTML=workThumbnail(entry);
  box.append(image,node('strong',entry?.name||'已删除'));
  if(entry){
    const date=new Date(entry.updatedAt);
    const local=new Date(date.getTime()-date.getTimezoneOffset()*60000);
    box.append(node('small',local.toISOString().slice(0,16).replace('T',' ')));
  }
  return box;
}
export function chooseMigration(entries,signal){
  return modal('合并本机作品','发现 '+entries.length+' 件未归属账号的作品。合并后会移入当前账号的私人抽屉，未选作品仍留在本机。',signal,[],(body,action)=>{
    const ids=new Set();
    body.className='sd-list';
    action('暂不合并',[]);
    const selected=action('合并所选',()=>[...ids]);selected.disabled=true;
    action('全部合并',entries.map(e=>e.id),true);
    for(const entry of entries){
      const label=card(entry,'label'),input=node('input');input.type='checkbox';
      input.onchange=()=>{
        if(input.checked)ids.add(entry.id);else ids.delete(entry.id);
        selected.disabled=!ids.size;
        selected.textContent=ids.size?'合并所选（'+ids.size+'）':'合并所选';
      };
      label.prepend(input);body.append(label);
    }
  });
}
export function chooseConflict({local,remote,localDevice,remoteDevice},signal){
  return modal('比较作品版本','两台设备修改了同一件作品。稍后处理会暂停本次同步，两版都将保留。',signal,null,(body,action)=>{
    body.className='sd-compare';
    for(const [entry,name,device] of [[local,'本机',localDevice],[remote,'云端',remoteDevice]]){
      const box=card(entry,'div');
      box.prepend(node('h3',name+' · '+(device||'未知设备')));body.append(box);
    }
    action('稍后处理',null);
    action(local?'保留本机版':'确认本机删除','local');
    action(remote?'保留云端版':'确认云端删除','remote');
    if(local&&remote)action('两版都保留','both',true);
  });
}
