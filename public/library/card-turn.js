import {lineIcon} from './line-icons.js';

let turnSequence=0;
const pieceDuration=230,step=165;

// A single reversible timeline keeps the three pieces in order on quick exits.
export function pieceAngle(time,index){
  const progress=Math.min(1,Math.max(0,(time-index*step)/pieceDuration));
  return Math.PI*progress;
}

function figureFrame(media,face){
  const front=media.firstElementChild;
  return front.viewBox?.baseVal||{
    width:front.naturalWidth||face.rect[2],height:front.naturalHeight||face.rect[3]
  };
}

// Keep the paper fixed while flipping. The scans may have been cropped
// independently, so contain the complete address side in the front's frame.
export function postcardBackFrame(front,back){
  const {naturalWidth:width,naturalHeight:height}=front;
  const rotate=(width>height)!==(back.naturalWidth>back.naturalHeight);
  return {width,height,rotate};
}

function turnPieces(d,back,picture,signal,finish){
  const {media,face}=d,original=media.firstElementChild;
  const frame=figureFrame(media,face),{width,height}=frame;
  const rows=back.backRows,row=height/rows,id='card-turn-'+(++turnSequence);
  const duration=pieceDuration+(rows-1)*step;
  // Clip both sides in the same coordinate system. Each scan occurs only once,
  // even when an edited front is an ordinary image rather than an SVG crop.
  const template=document.createElement('template');
  template.innerHTML=picture(face,false,media.matches('.deck-print'))+picture(back,false,false,frame);
  const [front,rear]=template.content.children;
  const panel=document.createElementNS('http://www.w3.org/2000/svg','svg');
  panel.setAttribute('viewBox',`0 0 ${width} ${height}`);
  panel.setAttribute('aria-hidden','true');
  panel.innerHTML=`<defs><g id="${id}-front"></g><g id="${id}-back"></g>
    ${Array.from({length:rows},(_,i)=>`<clipPath id="${id}-${i}"><rect y="${i*row}" width="${width}" height="${row}"/></clipPath>`).join('')}</defs>
    ${Array.from({length:rows},(_,i)=>`<g clip-path="url(#${id}-${i})"><use/></g>`).join('')}`;
  const [frontLayer,backLayer]=panel.firstElementChild.children;
  if(front.localName==='svg')frontLayer.append(...front.children);
  else{
    const image=document.createElementNS(panel.namespaceURI,'image');
    image.setAttribute('href',front.getAttribute('src'));
    image.setAttribute('width',width);
    image.setAttribute('height',height);
    frontLayer.append(image);
  }
  backLayer.append(...rear.children);
  const pieces=panel.querySelectorAll(':scope > g > use');
  let time=d.back?duration:0,previous=performance.now(),request;
  const motion=d.animation={
    towardBack:!d.back,
    cancel(){
      cancelAnimationFrame(request);
      if(panel.parentNode===media)panel.replaceWith(original);
      if(d.animation===motion)d.animation=null;
    }
  };
  function draw(){
    pieces.forEach((piece,i)=>{
      const projection=Math.cos(pieceAngle(time,i)),scale=Math.abs(projection);
      const href='#'+(projection<0?backLayer:frontLayer).id;
      if(piece.getAttribute('href')!==href)piece.setAttribute('href',href);
      piece.setAttribute('transform',`translate(${width*(1-scale)/2} 0) scale(${scale} 1)`);
    });
  }
  function tick(now){
    if(signal.aborted||!media.isConnected||panel.parentNode!==media)return motion.cancel();
    const delta=Math.max(0,now-previous);
    previous=now;
    time+=motion.towardBack?delta:-delta;
    if(motion.towardBack?time>=duration:time<=0){
      motion.cancel();
      if(motion.towardBack!==Boolean(d.back))finish();
      return;
    }
    draw();
    request=requestAnimationFrame(tick);
  }
  draw();
  media.replaceChildren(panel);
  request=requestAnimationFrame(tick);
}

// Each display has its own orientation. The catalogue, thumb, permalink and
// comparison position continue to identify the face while a back is showing.
export function cardTurns(page,signal,rows,picture,viewport){
  const displays=new WeakMap();
  const postcards=new Set(rows.filter(row=>row.set.category?.id==='postcards').map(row=>row.pic));
  // This also handles a back replaced by the editor. A direct address-side
  // link can open before the corresponding front has finished loading.
  page.addEventListener('load',async({target})=>{
    if(!target.matches('img[data-card-image]'))return;
    const display=displays.get(target.closest('[data-card-edit]'));
    if(!display?.back||!postcards.has(display.face)||target.parentElement!==display.media)return;
    const {front,back}=display;
    if(!front.naturalWidth){
      try{await front.decode();}catch{return;}
    }
    if(signal.aborted||!target.isConnected||display.back!==back)return;
    const frame=postcardBackFrame(front,target);
    target.outerHTML=picture(back,false,false,frame);
  },{capture:true,signal});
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
      // Preserve the figure's frame even when an edited face replaces the scan.
      const frame=back?.backRows?figureFrame(media,face):undefined;
      if(back&&postcards.has(face)&&!display.front)display.front=media.firstElementChild;
      if(!back)display.front=null;
      media.innerHTML=picture(pic,false,media.matches('.deck-print'),frame);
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
      const caption=host.closest('figure')?.querySelector('figcaption');
      const title=caption?.querySelector('[data-side-title]');
      if(title){
        title.textContent=back?.pairedWith?back.title:label;
        for(const link of caption.querySelectorAll('[data-side-credit]'))link.hidden=link.dataset.sideCredit!==pic.key;
      }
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
    if(previous)cancel(previous);
    previous?.controls.remove();
    displays.delete(host);
    host.classList.remove('is-turned');
    const media=host.querySelector('.deck-main,.deck-print');
    delete media.dataset.tap;
    if(!face.backs?.length&&!face.turnable)return;
    const controls=document.createElement('div');
    controls.className='deck-turn';
    if(face.backs.length>1)controls.classList.add('has-variants');
    const sides=face.backs.map((_,i)=>'<button type="button" data-side="'+i+'"></button>').join('');
    const rotate=face.turnable?'<button type="button" data-invert title="倒转查看另一端" aria-label="倒转查看另一端">'+lineIcon('rotate')+'</button>':'';
    const zoom=media.matches('.deck-main')?'<button type="button" data-zoom title="放大或还原" aria-label="放大或还原">'+lineIcon('search')+'</button>':'';
    controls.innerHTML=sides+rotate+zoom;
    host.append(controls);
    const source=displays.get(from);
    const seed=source?.preview&&from!==host&&!from.matches('.deck-stage')?null:source;
    const display={host,face,media,controls,back:initialBack||seed?.back,lastBack:initialBack||seed?.lastBack,turned:seed?.turned||false};
    displays.set(host,display);
    show(display);
  }
  // Only the visible side is mounted. Reuse each decoded scan, including crops
  // of the same source sheet. Failed loads can be retried on another visit.
  const loaded=new Map();
  function ready(pic){
    const url=pic.cover;
    if(!loaded.has(url)){
      const img=new Image();
      img.src=url;
      loaded.set(url,img.decode().then(()=>true,()=>{loaded.delete(url);return null;}));
    }
    return loaded.get(url);
  }
  function cancel(d){
    clearTimeout(d.timer);
    d.animation?.cancel();
    d.pending=null;
  }
  function flip(d,next){
    if(d.animation?.towardBack!==undefined&&!reduced.matches){
      d.animation.towardBack=Boolean(next);
      return;
    }
    cancel(d);
    if(next===d.back)return;
    const swap=()=>{
      d.back=next;
      show(d);
    };
    if(reduced.matches){swap();return;}
    const back=next||d.back;
    if(back?.backRows)return turnPieces(d,back,picture,signal,swap);
    const edge='perspective(950px) rotateY(90deg)';
    const out=d.media.animate([{transform:'none'},{transform:edge}],{duration:105,easing:'ease-in',fill:'forwards'});
    d.animation=out;
    out.onfinish=()=>{
      if(signal.aborted||!d.host.isConnected||d.animation!==out)return;
      out.cancel();
      swap();
      d.animation=d.media.animate([{transform:edge},{transform:'none'}],{duration:145,easing:'ease-out'});
    };
  }
  function turn(host,side,pointer){
    const d=displays.get(host);
    if(!d)return false;
    // A mouse click magnifies the side under the pointer. Touch and keyboard
    // activation still turn the card, as do explicit variant buttons.
    if(pointer==='mouse'&&hover.matches&&d.face.backs.length&&(!d.back||d.preview)){
      cancel(d);
      d.preview=Boolean(d.back);
      return false;
    }
    cancel(d);
    d.preview=false;
    if(side==='invert'||!d.face.backs.length){
      d.turned=!d.turned;
      show(d);
    }else{
      const next=side==null?(d.lastBack||d.face.backs[0]):d.face.backs[side];
      d.lastBack=next;
      flip(d,d.back===next?undefined:next);
    }
    return true;
  }
  function leave(d){
    if(!d)return;
    d.inside=false;
    if(!d.preview||d.media.classList.contains('is-enlarged'))return;
    d.preview=false;
    flip(d,undefined);
  }
  const hover=matchMedia('(any-hover: hover)');
  page.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||event.buttons||!hover.matches)return;
    const media=event.target.closest('.deck-print,.deck-main');
    if(!media)return;
    const d=displays.get(media.closest('[data-card-edit]'));
    if(!d||d.inside||!d.face.backs.length||media.matches('.is-enlarged,.is-moving'))return;
    if(d.animation?.towardBack===false){
      d.inside=d.preview=d.animation.towardBack=true;
      return;
    }
    if(d.back)return;
    d.inside=d.preview=true;
    const back=d.lastBack||d.face.backs[0];
    d.timer=setTimeout(async()=>{
      const request=d.pending=ready(back);
      const ok=await request;
      if(signal.aborted||request!==d.pending||!media.isConnected)return;
      if(!ok||!media.matches(':hover')||media.matches('.is-enlarged,.is-moving'))return leave(d);
      flip(d,back);
    },media.matches('.deck-main')?360:160);
  },{signal});
  page.addEventListener('pointerout',event=>{
    const host=event.target.closest('[data-card-edit]');
    if(!host)return;
    if(host.contains(event.relatedTarget)&&!event.relatedTarget.closest('.deck-label'))return;
    const d=displays.get(host);
    if(!host.querySelector('.card-tools :disabled,.card-tools[inert]'))leave(d);
  },{signal});
  for(const link of page.querySelectorAll('.deck-grid [data-open-plate],.deck-extras [data-open-plate]')){
    bind(link.parentElement,rows[Number(link.dataset.openPlate)].pic);
  }
  page.addEventListener('click',event=>{
    const button=event.target.closest('[data-side],[data-invert]');
    if(!button||!button.closest('.deck-turn'))return;
    turn(button.closest('[data-card-edit]'),button.dataset.side??'invert');
  },{signal});
  return {bind,turn};
}
