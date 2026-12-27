import {enableWheelPan} from './wheel-pan.js';
import {canonicalBookId} from './book-identifiers.js';

export function isBookFavorite({kind,href}) {
  if(kind==='书目' || /^#\/research\/books\/.+/.test(href))return true;
  const match=/^#\/(?:asset|record)\/([^/?]+)/.exec(href);
  if(!match)return false;
  let id=match[1];
  try{id=decodeURIComponent(id)}catch{}
  return /^WW-(?:BIB-|ZOT-)/i.test(id)||canonicalBookId(id)!==id;
}

// 只替换书籍所在的槽位，保留其他收藏的顺序。
export function reorderBooks(list,from,to){
  const books=list.filter(isBookFavorite);
  if(from===to||!books[from]||!books[to])return list;
  books.splice(to,0,books.splice(from,1)[0]);
  let index=0;
  return list.map(item=>isBookFavorite(item)?books[index++]:item);
}

export function renderBookshelf(host,list,onSave){
  const books=list.filter(isBookFavorite);
  if(!books.length)return;
  const shelf=document.createElement('section');
  shelf.className='profile-bookshelf';
  shelf.innerHTML='<header><h3>我的书架</h3><span></span></header><div class="research-page research-books"><div class="ap-shelf-group"><div class="ap-bookshelf-row" role="region" aria-label="收藏图书" tabindex="0"></div></div></div><p role="status"></p>';
  shelf.querySelector('header span').textContent=books.length+' 本';
  const rack=shelf.querySelector('.ap-bookshelf-row');
  enableWheelPan(rack);
  host.append(shelf);
  async function save(next,focusIndex,focusSelector='.profile-book-drag'){
    if(shelf.inert || next===list)return;
    const scroll=rack.scrollLeft;
    shelf.inert=true;
    try{
      await onSave({favorites:next});
      const current=host.querySelector('.ap-bookshelf-row');
      if(current)current.scrollLeft=scroll;
      if(typeof focusIndex==='number'){
        const handle=host.querySelectorAll(focusSelector)[focusIndex];
        handle?.focus({preventScroll:true});
        handle?.closest('article').scrollIntoView({block:'nearest',inline:'nearest'});
      }
    }catch{
      shelf.querySelector('[role=status]').textContent='未能保存，请重试。';
    }finally{shelf.inert=false}
  }

  function settings(item,index){
    const dialog=document.createElement('dialog');
    dialog.className='profile-place-dialog book-options';
    dialog.innerHTML='<form><h2></h2><label>阅读书签 <select name="reading" class="profile-book-reading"><option value="">无书签</option><option>已读</option><option>在读</option><option>想读</option></select></label><label>书架位置 <select name="position"></select></label><footer><button type="button" class="remove">取消收藏</button><button type="button" class="cancel">取消</button><button type="submit">保存</button></footer></form>';
    const form=dialog.querySelector('form');
    const {reading,position}=form.elements;
    dialog.querySelector('h2').textContent=item.title;
    dialog.setAttribute('aria-label','管理藏书 '+item.title);
    reading.value=item.reading||'';
    books.forEach((_,i)=>position.add(new Option('第 '+(i+1)+' 本',i)));
    position.value=index;
    dialog.querySelector('.cancel').onclick=()=>dialog.close();
    dialog.querySelector('.remove').onclick=()=>{
      dialog.close();
      save(list.filter(row=>row!==item),Math.max(0,index-1));
    };
    form.onsubmit=event=>{
      event.preventDefault();
      const updated={...item};
      if(reading.value)updated.reading=reading.value;
      else delete updated.reading;
      const next=list.map(row=>row===item?updated:row);
      dialog.close();
      save(reorderBooks(next,index,Number(position.value)),Number(position.value)===index?null:Number(position.value));
    };
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }

  books.forEach((item,index)=>{
    const article=document.createElement('article');
    article.className='profile-book';
    article.innerHTML='<a class="ap-book" draggable="false"><span class="pb-cover"><span class="ap-book-cover"></span></span></a><div><button class="profile-book-drag" type="button">⠿</button><button type="button" class="pb-menu">•••</button></div>';
    const link=article.querySelector('a'),cover=article.querySelector('.pb-cover');
    const handle=article.querySelector('.profile-book-drag'),menu=article.querySelector('.pb-menu');
    link.href='/'+item.href;
    const face=cover.querySelector('.ap-book-cover');
    // 触屏首次轻点显示操作，再点封面打开书目。
    link.addEventListener('click',event=>{
      if(event.pointerType==='touch' && !article.classList.contains('pb-open')){
        event.preventDefault();
        rack.querySelector('.pb-open')?.classList.remove('pb-open');
        article.classList.add('pb-open');
        link.focus({preventScroll:true});
      }
    });
    article.onfocusout=e=>{if(!article.contains(e.relatedTarget))article.classList.remove('pb-open')};
    link.setAttribute('aria-label',item.title);
    const fallback=document.createElement('strong');
    fallback.textContent=item.title;
    face.append(fallback);
    if(item.cover){
      const img=new Image();
      img.draggable=false;
      img.alt='';
      img.loading='lazy';
      img.onerror=()=>img.remove();
      img.src=item.cover;
      face.prepend(img);
    }
    const heart=document.createElement('button');
    heart.type='button';
    heart.className='pb-heart';
    heart.setAttribute('aria-pressed',String(!!item.recommended));
    heart.setAttribute('aria-label','推荐《'+item.title+'》');
    heart.title=item.recommended?'取消推荐':'推荐';
    heart.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.6 12.6C-2 6.8 6.2-.5 12 5.7 17.8-.5 26 6.8 20.4 12.6Z"/></svg>';
    heart.onclick=event=>{
      const updated={...item};
      if(item.recommended)delete updated.recommended;
      else updated.recommended=true;
      save(list.map(row=>row===item?updated:row),event.detail===0?index:null,'.pb-heart');
    };
    article.append(heart);
    if(item.reading){
      const mark=document.createElement('span');
      mark.dataset.reading=item.reading;
      mark.textContent=item.reading;
      cover.append(mark);
    }
    const title=document.createElement('span');
    title.textContent=item.title;
    menu.before(title);
    menu.title='管理藏书 '+item.title;
    menu.setAttribute('aria-label',menu.title);
    menu.onclick=()=>settings(item,index);
    handle.title='拖动排序或按左右键移动 '+item.title;
    handle.setAttribute('aria-label',handle.title);
    handle.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const to=index+(e.key==='ArrowLeft'?-1:1);
      save(reorderBooks(list,index,to),to);
    };
    function start(e){
      if(!e.isPrimary||e.button!==0)return;
      const target=e.currentTarget;
      target.setPointerCapture(e.pointerId);
      let dest=null,dragging=false;
      target.onpointermove=move=>{
        if(!dragging && Math.hypot(move.clientX-e.clientX,move.clientY-e.clientY)<6)return;
        dragging=true;
        article.classList.add('pb-moving');
        const bounds=rack.getBoundingClientRect();
        if(move.clientX<bounds.left+30)rack.scrollLeft-=14;
        if(move.clientX>bounds.right-30)rack.scrollLeft+=14;
        dest?.classList.remove('pb-target');
        dest=document.elementFromPoint(move.clientX,move.clientY)?.closest('.profile-book');
        if(dest!==article)dest?.classList.add('pb-target');
      };
      target.onlostpointercapture=()=>{
        target.onpointermove=target.onpointerup=target.onlostpointercapture=null;
        article.classList.remove('pb-moving');
        dest?.classList.remove('pb-target');
      };
      target.onpointerup=()=>{
        if(!dragging)return;
        target.onclick=ev=>ev.preventDefault();
        setTimeout(()=>{target.onclick=null},0);
        const to=[...rack.children].indexOf(dest);
        save(reorderBooks(list,index,to),to);
      };
    }
    handle.onpointerdown=start;
    link.onpointerdown=e=>{if(e.pointerType==='mouse')start(e)};
    rack.append(article);
  });
}
