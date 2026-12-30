export function openImageReader({thumbs,index=0,continuous=false,trigger,signal,caption,zoomFrom}){
  if(signal?.aborted || !thumbs[index] || document.querySelector('dialog.contents-reader[open]'))return;
  const dialog=document.createElement('dialog');
  dialog.className='contents-reader'+(continuous?' is-book':'');
  dialog.setAttribute('aria-label',continuous?'原书目录页':thumbs[index].alt || thumbs[index].getAttribute?.('aria-label') || '图片');
  dialog.innerHTML='<button class="contents-reader-close" type="button" aria-label="关闭看图" autofocus>×</button><div class="contents-reader-pages" tabindex="0"><div class="reader-stage"><div class="reader-strip"></div></div></div>';
  const pages=dialog.querySelector('.contents-reader-pages');
  if(caption)dialog.append(caption);
  const strip=pages.querySelector('.reader-strip');
  const images=(continuous?thumbs:[thumbs[index]]).map((thumb,i)=>{
    if(thumb.localName==='svg'){
      thumb.classList.remove('research-detail-cover');
      Object.assign(thumb.style,{display:'block',width:'100%',height:'auto',maxHeight:'none'});
      strip.append(thumb);
      return thumb;
    }
    const img=new Image();
    img.alt=thumb.alt || (continuous?'原书目录扫描页 '+(i+1):'');
    img.draggable=false;
    img.style.clipPath=thumb.style.clipPath;
    if(thumb.dataset.silhouette)img.style.filter=thumb.style.filter;
    if(thumb.naturalWidth){img.width=thumb.naturalWidth;img.height=thumb.naturalHeight;}
    img.src=thumb.currentSrc || thumb.src;
    strip.append(img);
    return img;
  });
  let scale=1,pair=null,drag=null,interacted=false;
  function size(){
    const first=images[0];
    let base=pages.clientWidth;
    if(continuous)base=Math.min(base,864);
    else if(first.localName==='svg'){
      const box=first.viewBox.baseVal;
      base=Math.min(base*.94,(pages.clientHeight-96)*box.width/box.height);
    }
    else if(first.naturalHeight)base=Math.min(base*.94,(pages.clientHeight-96)*first.naturalWidth/first.naturalHeight);
    dialog.classList.toggle('is-large',scale>1);
    strip.style.width=base*scale+'px';
  }
  function zoom(from,to,factor){
    const before=strip.getBoundingClientRect();
    if(!before.width)return;
    const x=(from.x-before.x)/before.width,y=(from.y-before.y)/before.width;
    scale=Math.max(continuous?1:.25,Math.min(8,scale*factor));
    size();
    const after=strip.getBoundingClientRect();
    pages.scrollBy(after.x+x*after.width-to.x,after.y+y*after.width-to.y);
  }
  function fingers(touches){
    if(touches.length!==2)return null;
    const [a,b]=touches;
    return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  pages.addEventListener('touchstart',event=>{
    interacted=true;
    pair=fingers(event.touches);
    if(pair)event.preventDefault();
  },{passive:false});
  pages.addEventListener('touchmove',event=>{
    const next=fingers(event.touches);
    if(next){event.preventDefault();if(pair)zoom(pair,next,next.d/pair.d);}
    pair=next;
  },{passive:false});
  pages.ontouchend=pages.ontouchcancel=()=>{pair=null;};
  pages.addEventListener('wheel',event=>{
    interacted=true;
    if(continuous && !event.ctrlKey && !event.metaKey)return;
    event.preventDefault();
    const at={x:event.clientX,y:event.clientY};
    const sensitivity=event.ctrlKey ? .005 : .001;
    const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?pages.clientHeight:1);
    zoom(at,at,Math.exp(Math.max(-.35,Math.min(.35,-pixels*sensitivity))));
  },{passive:false});
  pages.ondblclick=e=>{const at={x:e.clientX,y:e.clientY};zoom(at,at,scale!==1?1/scale:2);};
  pages.onpointerdown=e=>{
    interacted=true;
    if(e.pointerType==='mouse' && e.button===0 && scale>1){
      drag={x:e.clientX,y:e.clientY};pages.setPointerCapture(e.pointerId);e.preventDefault();
    }
  };
  pages.onpointermove=e=>{
    if(!drag)return;
    pages.scrollBy(drag.x-e.clientX,drag.y-e.clientY);drag={x:e.clientX,y:e.clientY};
  };
  pages.onlostpointercapture=()=>{drag=null;};
  dialog.addEventListener('keydown',event=>{
    interacted=true;
    if(!['+','=','-','0'].includes(event.key))return;
    event.preventDefault();
    const box=pages.getBoundingClientRect(),at={x:box.x+box.width/2,y:box.y+box.height/2};
    zoom(at,at,event.key==='0'?1/scale:event.key==='-' ? 1/1.08 : 1.08);
  });
  const close=()=>{if(dialog.open)dialog.close();};
  dialog.firstElementChild.onclick=close;
  pages.onclick=e=>{if(e.target.classList.contains('reader-stage'))close();};
  const resize=new ResizeObserver(size);
  dialog.addEventListener('close',()=>{
    resize.disconnect();
    signal?.removeEventListener('abort',close);
    window.removeEventListener('hashchange',close);
    dialog.remove();
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
  },{once:true});
  window.addEventListener('hashchange',close);
  signal?.addEventListener('abort',close,{once:true});
  document.body.append(dialog);dialog.showModal();
  resize.observe(pages);size();
  if(zoomFrom && images[0].naturalWidth && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const from=zoomFrom.getBoundingClientRect(),to=strip.getBoundingClientRect();
    const dx=from.left+from.width/2-to.left-to.width/2;
    const dy=from.top+from.height/2-to.top-to.height/2;
    const factor=Math.min(from.width/to.width,from.height/to.height);
    strip.animate([{transform:`translate(${dx}px,${dy}px) scale(${factor})`,opacity:.6},{transform:'none',opacity:1}],
      {duration:300,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  function align(){
    if(!continuous || !dialog.open || interacted)return;
    pages.scrollTop=images[index].getBoundingClientRect().top-images[0].getBoundingClientRect().top;
  }
  align();
  Promise.allSettled(images.slice(0,continuous?index+1:1).map(img=>img.decode?.())).then(()=>{
    if(!dialog.open)return;
    size();align();
  });
}
