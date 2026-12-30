import {coverPayload,applyCardCover} from './card-catalog.js';
import {fitCover} from './card-lightbox.js';
import {write} from './picture-storage.js';

const label=i=>i?'例图 '+i:'主图';

export function pickCover(root,signal,set,render,coverHTML,host){
  const dialog=document.createElement('dialog');
  dialog.className='cover-picker';
  dialog.setAttribute('aria-label','选择封面');
  let parts=set.coverParts.slice(),active=0;
  const choice=(pic,i)=>`<button type="button" data-choice="${i}" title="${pic.title}">
    ${render(pic,false,true)}<span>${pic.title}</span><small></small></button>`;
  dialog.innerHTML=`<header><strong>选择封面</strong><span>${set.title}</span>
    <button type="button" data-cancel aria-label="关闭">×</button></header>
    <div class="cover-layout">
      <div class="cover-plan">
        <div class="cover-preview${set.postcardSeries?' deck-series':''}"></div>
        <div class="cover-slots">${parts.map((_,i)=>`<button type="button" data-slot="${i}"></button>`).join('')}</div>
        <p>先选位置，再选图片。选中已用的图可交换位置。</p>
      </div>
      <div class="cover-choices">${set.images.map(choice).join('')}</div>
    </div>
    <footer><button type="button" data-default>恢复默认</button><output role="status"></output>
      <button type="button" data-cancel>取消</button><button type="button" data-save>保存封面</button></footer>`;
  const preview=dialog.querySelector('.cover-preview');
  const slots=dialog.querySelectorAll('[data-slot]');
  const choices=dialog.querySelectorAll('[data-choice]');
  const save=dialog.querySelector('[data-save]');
  const reset=dialog.querySelector('[data-default]');
  const status=dialog.querySelector('output');
  function select(index){
    active=index;
    slots.forEach((button,i)=>button.setAttribute('aria-pressed',String(active===i)));
  }
  function update(){
    preview.innerHTML=coverHTML(set,parts);
    fitCover(preview.querySelector('.deck-art>[data-card-image]'));
    slots.forEach((button,i)=>{
      button.innerHTML=render(parts[i],false,true)+'<span>'+label(i)+'</span>';
      button.title=label(i)+'　'+parts[i].title;
      button.setAttribute('aria-label',button.title);
    });
    choices.forEach((button,i)=>{
      const slot=parts.indexOf(set.images[i]);
      button.setAttribute('aria-pressed',String(slot>=0));
      button.querySelector('small').textContent=slot>=0?label(slot):'';
    });
    reset.disabled=parts.every((pic,i)=>pic===set.defaultCover[i]);
    save.disabled=parts.every((pic,i)=>pic===set.coverParts[i]);
    select(active);
  }
  dialog.onclick=event=>{
    const button=event.target.closest('button');
    if(!button||dialog.inert)return;
    if(button.hasAttribute('data-cancel'))dialog.close();
    if(button.hasAttribute('data-slot'))select(Number(button.dataset.slot));
    if(button===reset){
      parts=set.defaultCover.slice();
      active=0;
      update();
    }
    if(button.hasAttribute('data-choice')){
      const pic=set.images[Number(button.dataset.choice)],old=parts.indexOf(pic);
      if(old!==-1)parts[old]=parts[active];
      parts[active]=pic;
      active=(active+1)%parts.length;
      update();
    }
  };
  save.onclick=async()=>{
    const request=coverPayload(set,parts);
    dialog.inert=true;
    status.textContent='正在保存…';
    try{
      const result=await write('/api/admin/section-edits','PUT',request);
      applyCardCover(set,{changes:JSON.stringify(request.changes),revision:result.revision});
      if(signal.aborted)return;
      if(host){
        const lead=set.coverParts[0];
        host.dataset.cardEdit=lead.key;
        host.querySelector('[data-card-restore]').hidden=lead.cover===lead.original;
        host.querySelector('.deck-cover').outerHTML=coverHTML(set,set.coverParts);
        fitCover(host.querySelector('.deck-art>[data-card-image]'));
      }
      dialog.close();
    }catch(error){status.textContent=error.message;}
    finally{dialog.inert=false;}
  };
  const close=()=>dialog.close();
  signal.addEventListener('abort',close,{once:true});
  dialog.oncancel=event=>{if(dialog.inert)event.preventDefault();};
  dialog.onclose=()=>{
    signal.removeEventListener('abort',close);
    dialog.remove();
  };
  root.append(dialog);
  update();
  dialog.showModal();
  slots[0].focus({preventScroll:true});
}
