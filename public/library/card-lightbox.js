import {joinBookmarks} from './bookmark-tags.js';

let returning;
function density(page,signal){
  const axis=page.querySelector('.deck-size input');
  if(!axis)return;
  const grid=page.querySelector('.deck-grid,.deck-list');
  const preferred=Number(axis.defaultValue);
  let key;
  function resize(){
    page.style.setProperty('--columns',axis.value);
    axis.nextElementSibling.value=axis.value+' 列';
  }
  function layout(){
    const width=grid.clientWidth;
    const packets=grid.classList.contains('deck-list');
    const max=Math.max(1,Math.min(grid.childElementCount,12,Math.floor(width/(packets?138:98))));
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

// Zoom around the chosen point, using native scrolling for touch and keyboard.
function zoom(button,event){
  const stage=button.parentElement;
  if(button.classList.toggle('is-enlarged')){
    const box=stage.getBoundingClientRect();
    const x=event.detail?event.clientX-box.left:box.width/2;
    const y=event.detail?event.clientY-box.top:box.height/2;
    stage.scrollTo(x,y);
  }else stage.scrollTo(0,0);
}

export function mountAlbum(page,signal,{rows,index,gridHref,caption,metadata,cardPicture,placeTags,editors}){
  density(page,signal);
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

  function centre(){
    const thumb=thumbs[current];
    reel.scrollLeft=thumb.offsetLeft-(reel.clientWidth-thumb.offsetWidth)/2;
  }
  const stripObserver=new ResizeObserver(()=>{if(dialog.open)centre();});
  stripObserver.observe(reel);
  function select(i){
    current=(i+rows.length)%rows.length;
    const row=rows[current],{set,pic}=row;
    const status=stage.querySelector('output');
    if(status)status.textContent='';
    stage.dataset.cardEdit=pic.key;
    const restore=stage.querySelector('[data-card-restore]');
    if(restore)restore.hidden=pic.cover===pic.original;
    image.classList.remove('is-enlarged');
    stage.scrollTo(0,0);
    image.setAttribute('aria-label','放大'+pic.title);
    image.innerHTML=cardPicture(pic);
    focus.querySelector('figcaption').innerHTML=caption(row);
    q('.deck-index').textContent=(current+1)+' / '+rows.length;
    thumbs.forEach((thumb,n)=>{
      if(n===current)thumb.setAttribute('aria-current','true');
      else thumb.removeAttribute('aria-current');
      thumb.disabled=n===pinned;
    });
    if(!info)notes.innerHTML=metadata(set);
    joinBookmarks(dialog,placeTags);
    centre();
    history.replaceState(history.state,'',info?pic.href:set.href);
  }
  function step(direction){
    let next=(current+direction+rows.length)%rows.length;
    if(next===pinned)next+=direction;
    select(next);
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
    dialog.showModal();
    select(i);
    requestAnimationFrame(()=>{if(dialog.open)centre();});
  }
  function close(){
    if(!dialog.open)return;
    dialog.close();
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
    const link=event.target.closest('[data-open-plate]');
    if(!link||event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    open(Number(link.dataset.openPlate),true);
  },{signal});
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();},{signal});
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
      event.preventDefault();
      step(event.key==='ArrowRight'?1:-1);
    }
  },{signal});
  dialog.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.matches('.deck-main')){
      if(!dragged)zoom(button,event);
      dragged=false;
    }
    if(button.hasAttribute('data-thumb'))select(Number(button.dataset.thumb));
    switch(button.dataset.action){
      case 'close':close();break;
      case 'prev':step(-1);break;
      case 'next':step(1);break;
      case 'info':toggle(infoButton,notes);break;
      case 'compare':{
        if(pinned!==-1){unpin();break;}
        pinned=current;
        const row=rows[pinned];
        pair.insertAdjacentHTML('afterbegin',`<figure class="deck-pin"><div class="deck-stage" data-card-edit="${row.pic.key}"><button type="button" class="deck-main" aria-label="放大${row.pic.title}">${cardPicture(row.pic)}</button></div>
          <figcaption>${caption(row)}</figcaption></figure>`);
        editors();
        compare.setAttribute('aria-pressed','true');
        step(1);
        break;
      }
    }
  },{signal});
  let drag,dragged=false;
  pair.addEventListener('pointerdown',event=>{
    dragged=false;
    const button=event.target.closest('.deck-main.is-enlarged');
    if(!button||event.pointerType!=='mouse'||event.button!==0)return;
    const panel=button.parentElement;
    button.setPointerCapture(event.pointerId);
    drag={button,panel,x:event.clientX,y:event.clientY,left:panel.scrollLeft,top:panel.scrollTop};
  },{signal});
  pair.addEventListener('pointermove',event=>{
    if(!drag)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)<4&&!dragged)return;
    dragged=true;
    drag.button.classList.add('is-moving');
    drag.panel.scrollTo(drag.left-dx,drag.top-dy);
  },{signal});
  pair.addEventListener('lostpointercapture',()=>{
    drag?.button.classList.remove('is-moving');
    drag=null;
  },{signal});
  let touch;
  pair.addEventListener('touchstart',event=>{
    touch=event.touches.length===1&&event.target.closest('.deck-main:not(.is-enlarged)')?event.touches[0]:null;
  },{signal,passive:true});
  pair.addEventListener('touchend',event=>{
    if(!touch)return;
    const end=event.changedTouches[0],dx=end.clientX-touch.clientX;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(end.clientY-touch.clientY)*1.5)step(dx<0?1:-1);
    touch=null;
  },{signal,passive:true});
  pair.addEventListener('touchcancel',()=>{touch=null;},{signal});
  compare.hidden=rows.length<2;
  if(index>=0)open(index,false);
  else if(returning?.gridHref===gridHref){
    const {current,scroll}=returning;
    page.querySelector(`[data-open-plate="${current}"]`)?.focus({preventScroll:true});
    requestAnimationFrame(()=>{if(!signal.aborted)window.scrollTo(0,scroll);});
  }
  returning=null;
  signal.addEventListener('abort',()=>{stripObserver.disconnect();if(dialog.open)dialog.close();},{once:true});
}
