import {lineIcon} from './line-icons.js';

// Each display has its own orientation. The catalogue, thumb, permalink and
// comparison position continue to identify the face while a back is showing.
export function cardTurns(page,signal,rows,picture,viewport){
  const displays=new WeakMap();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function show(display){
    const {host,face,back,turned,media,controls}=display;
    const pic=back||face;
    if(host.dataset.cardEdit!==pic.key){
      const status=host.querySelector('output');
      if(status)status.textContent='';
      host.dataset.cardEdit=pic.key;
      const restore=host.querySelector('[data-card-restore]');
      if(restore)restore.hidden=pic.cover===pic.original;
      media.innerHTML=picture(pic,false,media.matches('.deck-print'));
    }
    host.classList.toggle('is-turned',turned&&!back);
    for(const button of controls.querySelectorAll('[data-side]')){
      const target=face.backs[Number(button.dataset.side)];
      const active=target===back;
      button.setAttribute('aria-pressed',String(active));
      button.title=active?'返回正面':'翻面查看'+target.title;
      button.setAttribute('aria-label',button.title);
      button.textContent=active?'正面':face.backs.length>1?target.title:'翻面';
    }
    const rotate=controls.querySelector('[data-invert]');
    if(rotate){
      rotate.hidden=Boolean(back);
      rotate.setAttribute('aria-pressed',String(turned));
    }
    const label=back?face.title+'（'+back.title+'）':face.title;
    if(media.matches('.deck-main')){
      media.dataset.title=label;
      media.dataset.tap=(back?'返回正面':face.backs.length?'翻面':'倒转')+'　'+label;
      media.setAttribute('aria-label',media.dataset.tap);
      viewport.reset(media);
    }else{
      host.querySelector('[data-open-plate]').setAttribute('aria-label','放大'+label);
    }
  }
  function bind(host,face,from,initialBack){
    const previous=displays.get(host);
    previous?.animation?.cancel();
    previous?.controls.remove();
    displays.delete(host);
    host.classList.remove('is-turned');
    const media=host.querySelector('.deck-main,.deck-print');
    delete media.dataset.tap;
    if(!face.backs?.length&&!face.turnable)return;
    const controls=document.createElement('div');
    controls.className='deck-turn';
    const sides=face.backs.map((_,i)=>'<button type="button" data-side="'+i+'"></button>').join('');
    const rotate=face.turnable?'<button type="button" data-invert title="倒转查看另一端" aria-label="倒转查看另一端">'+lineIcon('rotate')+'</button>':'';
    const zoom=media.matches('.deck-main')?'<button type="button" data-zoom title="放大或还原" aria-label="放大或还原">'+lineIcon('search')+'</button>':'';
    controls.innerHTML=sides+rotate+zoom;
    host.append(controls);
    const seed=displays.get(from);
    const display={host,face,media,controls,back:initialBack||seed?.back,lastBack:initialBack||seed?.lastBack,turned:seed?.turned||false};
    displays.set(host,display);
    show(display);
  }
  function turn(host,side){
    const d=displays.get(host);
    if(!d)return false;
    d.animation?.cancel();
    if(side==='invert'||!d.face.backs.length){
      d.turned=!d.turned;
      show(d);
      return true;
    }
    // Tapping the image toggles the chosen variant. Only a labelled control switches variants.
    const next=side==null?(d.lastBack||d.face.backs[0]):d.face.backs[side];
    function swap(){
      d.lastBack=next;
      d.back=d.back===next?null:next;
      show(d);
    }
    if(reduced.matches)swap();
    else{
      const edge='perspective(950px) rotateY(90deg)';
      const out=d.media.animate([{transform:'none'},{transform:edge}],{duration:135,easing:'ease-in',fill:'forwards'});
      d.animation=out;
      out.onfinish=()=>{
        if(signal.aborted||!host.isConnected||d.animation!==out)return;
        out.cancel();
        swap();
        d.animation=d.media.animate([{transform:'perspective(950px) rotateY(-90deg)'},{transform:'none'}],{duration:175,easing:'ease-out'});
      };
    }
    return true;
  }
  for(const link of page.querySelectorAll('.deck-grid [data-open-plate]')){
    bind(link.parentElement,rows[Number(link.dataset.openPlate)].pic);
  }
  page.addEventListener('click',event=>{
    const button=event.target.closest('[data-side],[data-invert]');
    if(!button||!button.closest('.deck-turn'))return;
    turn(button.closest('[data-card-edit]'),button.dataset.side??'invert');
  },{signal});
  return {bind,turn};
}
