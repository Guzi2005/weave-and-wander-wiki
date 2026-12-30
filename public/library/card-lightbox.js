import {cardTurns} from './card-turn.js';
import {cardViewport} from './card-viewport.js';
import {joinBookmarks} from './bookmark-tags.js';

let returning;
function density(page,signal){
  const axis=page.querySelector('.deck-size input');
  if(!axis)return;
  const grid=page.querySelector('.deck-postcards')||page.querySelector('.deck-grid,.deck-list');
  // A short first group must not cap the column control for every other game.
  const sizes=Array.from(grid.querySelectorAll('.deck-game'),group=>{
    const size=group.querySelectorAll('[data-cover-set]').length;
    group.style.setProperty('--sets',size);
    return size;
  });
  const count=sizes.length?Math.max(...sizes):grid.childElementCount;
  const preferred=Number(axis.defaultValue);
  let key;
  function resize(){
    page.style.setProperty('--columns',axis.value);
    axis.nextElementSibling.value=axis.value+' 列';
  }
  function layout(){
    const width=grid.clientWidth;
    const packets=grid.classList.contains('deck-list');
    const max=Math.max(1,Math.min(count,12,Math.floor(width/(packets?138:98))));
    const nextKey='wiki.deck.columns.'+preferred+'.'+max;
    if(nextKey===key)return;
    key=nextKey;
    axis.max=max;
    axis.value=Math.max(1,Math.min(preferred,Math.floor(width/(packets?155:135))));
    try{axis.value=localStorage.getItem(key)||axis.value;}catch{}
    resize();
  }
  layout();
  const observer=new ResizeObserver(layout);
  observer.observe(grid);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  axis.addEventListener('input',resize,{signal});
  axis.addEventListener('change',()=>{try{localStorage.setItem(key,axis.value);}catch{}},{signal});
}

function toggle(button,panel){
  panel.hidden=!panel.hidden;
  button.setAttribute('aria-expanded',String(!panel.hidden));
}

// Preserve the artwork's own aspect ratio inside the rotated cover slot.
export function fitCover(media){
  const box=media.closest('.deck-art');
  if(!box)return;
  const rect=media.viewBox?.baseVal;
  const ratio=rect?rect.width/rect.height:media.naturalWidth/media.naturalHeight;
  if(ratio)box.style.setProperty('--art-ratio',ratio);
}

export function mountAlbum(page,signal,{rows,index,gridHref,caption,metadata,cardPicture,placeTags,editors,initialBack}){
  density(page,signal);
  for(const media of page.querySelectorAll('.deck-art>[data-card-image]'))fitCover(media);
  page.addEventListener('load',e=>{if(e.target.matches('img'))fitCover(e.target);},{capture:true,signal});
  // Retry an interrupted catalogue image once, including in the filmstrip.
  page.addEventListener('error',({target})=>{
    if(!target.matches('svg[data-card-image] image[href^="https://"]')||target.dataset.retried)return;
    target.dataset.retried='true';
    const href=target.getAttribute('href');
    target.removeAttribute('href');
    setTimeout(()=>{
      if(!signal.aborted&&target.isConnected)target.setAttribute('href',href);
    },750);
  },{capture:true,signal});
  for(const print of page.querySelectorAll('[data-print-ratio]'))print.style.aspectRatio=print.dataset.printRatio;
  const info=page.querySelector('#deck-info');
  const infoToggle=page.querySelector('.deck-info-toggle');
  infoToggle?.addEventListener('click',()=>toggle(infoToggle,info),{signal});
  const dialog=page.querySelector('.deck-zoom');
  if(!dialog)return;
  const q=selector=>dialog.querySelector(selector);
  const pair=q('.deck-pair'),focus=q('.deck-focus'),notes=q('#plate-info');
  const image=focus.querySelector('button'),stage=image.parentElement;
  const compare=q('[data-action=compare]'),infoButton=q('[data-action=info]');
  const reel=q('.deck-reel'),thumbs=[...reel.children];
  let current=Math.max(0,index),pinned=-1,fromGrid=false;

  const viewport=cardViewport(dialog,signal,step,(host,pointer)=>turns.turn(host,undefined,pointer));
  const turns=cardTurns(page,signal,rows,cardPicture,viewport);
  const expand=q('[data-action=expand]');
  function immersive(on){
    dialog.classList.toggle('is-immersive',on);
    expand.setAttribute('aria-pressed',String(on));
    expand.title=on?'恢复浏览界面':'最大化预览';
    expand.setAttribute('aria-label',expand.title);
    viewport.layout();
  }
  function select(i,direction=0){
    current=(i+rows.length)%rows.length;
    const row=rows[current],{set,pic}=row;
    const status=stage.querySelector('output');
    if(status)status.textContent='';
    stage.dataset.cardEdit=pic.key;
    const restore=stage.querySelector('[data-card-restore]');
    if(restore)restore.hidden=pic.cover===pic.original;
    image.dataset.title=pic.title;
    image.setAttribute('aria-label','放大'+pic.title);
    image.innerHTML=cardPicture(pic);
    focus.querySelector('figcaption').innerHTML=caption(row);
    turns.bind(stage,pic,page.querySelector('[data-open-plate="'+current+'"]')?.parentElement,initialBack);
    q('.deck-index').textContent=(current+1)+' / '+rows.length;
    thumbs.forEach((thumb,n)=>{
      if(n===current)thumb.setAttribute('aria-current','true');
      else thumb.removeAttribute('aria-current');
      thumb.disabled=n===pinned;
    });
    if(!info)notes.innerHTML=metadata(set);
    joinBookmarks(dialog,placeTags);
    viewport.select(image,thumbs[current],direction);
    history.replaceState(history.state,'',initialBack?.href||(info?pic.href:set.href));
    initialBack=undefined;
  }
  function step(direction){
    let next=(current+direction+rows.length)%rows.length;
    if(next===pinned)next+=direction;
    select(next,direction);
  }
  function unpin(){
    pair.querySelector('.deck-pin')?.remove();
    pinned=-1;
    compare.setAttribute('aria-pressed','false');
    thumbs.forEach(thumb=>thumb.disabled=false);
  }
  function open(i,push){
    fromGrid=push;
    const {pic,set}=rows[i];
    if(push)history.pushState(history.state,'',info?pic.href:set.href);
    if(info)notes.append(...info.childNodes);
    notes.scrollTop=0;
    dialog.showModal();
    select(i);
  }
  function close(){
    if(!dialog.open)return;
    viewport.stop();
    dialog.close();
    immersive(false);
    unpin();
    if(info)info.append(...notes.childNodes);
    notes.hidden=true;
    infoButton.setAttribute('aria-expanded','false');
    if(fromGrid){
      returning={gridHref,current,scroll:window.scrollY};
      history.back();
    }else{
      history.replaceState(history.state,'',gridHref);
      page.querySelector(`[data-open-plate="${current}"]`)?.focus();
    }
  }

  page.addEventListener('click',event=>{
    const link=event.target.closest('[data-open-plate],[data-open-document]');
    if(!link||event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    open(Number(link.dataset.openPlate??link.dataset.openDocument),true);
  },{signal});
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();},{signal});
  dialog.addEventListener('keydown',event=>{
    if(event.defaultPrevented)return;
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
      event.preventDefault();
      step(event.key==='ArrowRight'?1:-1);
    }
  },{signal});
  dialog.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-thumb')){
      const next=Number(button.dataset.thumb);
      select(next,Math.sign(next-current));
    }
    switch(button.dataset.action){
      case 'expand':immersive(!dialog.classList.contains('is-immersive'));break;
      case 'close':close();break;
      case 'prev':step(-1);break;
      case 'next':step(1);break;
      case 'info':toggle(infoButton,notes);break;
      case 'compare':{
        if(pinned!==-1){viewport.stop();unpin();viewport.layout();break;}
        pinned=current;
        const row=rows[pinned];
        pair.insertAdjacentHTML('afterbegin',`<figure class="deck-pin"><div class="deck-stage" data-card-edit="${row.pic.key}"><button type="button" class="deck-main" aria-label="放大${row.pic.title}">${cardPicture(row.pic)}</button></div>
          <figcaption>${caption(row)}</figcaption></figure>`);
        pair.querySelector('.deck-pin .deck-main').dataset.title=row.pic.title;
        turns.bind(pair.querySelector('.deck-pin .deck-stage'),row.pic,stage);
        editors();
        compare.setAttribute('aria-pressed','true');
        step(1);
        break;
      }
    }
  },{signal});
  compare.hidden=rows.length<2;
  if(index>=0)open(index,false);
  else if(returning?.gridHref===gridHref){
    const {current,scroll}=returning;
    page.querySelector(`[data-open-plate="${current}"]`)?.focus({preventScroll:true});
    requestAnimationFrame(()=>{if(!signal.aborted)window.scrollTo(0,scroll);});
  }
  returning=null;
  signal.addEventListener('abort',()=>{if(dialog.open)dialog.close();},{once:true});
}
