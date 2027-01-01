import {BRAID_STYLE_CHOICES} from './wardrobe-hair.js';
// One inventory for all fitting rooms. Paper-only items are added by the editor.
export const wardrobe=[
 ['上衣','top','ukrainian','乌克兰长衬衫','/experience/flat-cut/long.webp'],
 ['上衣','top','seediq-shirt','赛德克族女子短上衣'],
 ['上衣','top','atayal-coat','泰雅族女子长衣'],
 ['上衣','top','estonian','刺绣短上衣 · Käised','kaised'],
 ['上衣','top','alussark','无袖内衫 · Alussärk'],
 ['下装','bottom','ua-tucked-skirt','横折抽褶裙'],
 ['下装','bottom','bark-skirt','树皮裙'],
 ['下装','bottom','pleated','百褶裙','meigu-skirt'],
 ['下装','bottom','estonian','织纹裙','estonian-skirt'],
 ['下装','bottom','kiutkuub','Kiutkuub'],
 ['围裙','plainApron','plain-apron','基础围裙'],
 ['屁股帘','plainApron','rear-apron-blue','竹叶暗纹蓝地屁股帘'],
 ['屁股帘','plainApron','rear-apron-anhui','安徽水绿地婴儿屁股帘'],
 ['腰饰','kraika','woven-belt','织纹腰带'],
 ['腰饰','kraika','kraika','乌克兰腰带系法'],
 ['腰饰','barkBelt','bark-belt','树皮腰带'],
 ['头饰','hat','yi-adu-hat','圆盘八方帽'],
 ['头饰','hat','beret','贝雷帽'],
 ['头饰','hat','fez','菲兹帽'],
 ['头饰','hat','povoynik','波沃伊尼克'],
 ['头饰','hat','manchu-warm','红绒结顶暖帽'],
 ['头饰','hat','mongol-warm','蒙古四瓣暖帽'],
 ['头饰','hat','jobawi','조바위 暖帽'],
 ...BRAID_STYLE_CHOICES.filter(([id])=>id!=='none').map(([id,name])=>['发型','braidStyle',id,name,
    id==='default'?'/assets/node-styles/hair/legacy-00-low-buns.webp':'/assets/node-styles/previews/'+id+'.webp']),
 ['鞋履','shoes','pastlad','系带皮鞋']
];
export function fillCloset(host,entries,pick,rail){
  host.replaceChildren();
  for(const title of new Set(entries.map(row=>row[0]))){
    const h=document.createElement('h3');h.textContent=title;host.append(h);
    for(const row of entries){
      const [group,slot,key,name,image=key]=row;
      if(group!==title)continue;
      const b=document.createElement('button'),img=new Image();
      b.type='button';img.alt='';img.src=image.startsWith('/')?image:'/assets/node-styles/'+image+'.webp';
      b.dataset.garment=key;b.dataset.slot=slot;
      b.append(img,document.createTextNode(name));host.append(b);
      b.onclick=e=>{if(!e.detail||!b.hasAttribute('data-lifted'))pick(row)};
      img.draggable=false;
      if(rail)b.onpointerdown=e=>lift(e,rail.element,before=>pick(row,before));
    }
  }
}
export function openWardrobe(host,pick,entries=wardrobe,rail){
  const panel=document.createElement('section');
  panel.className='wear-closet';
  panel.innerHTML='<header><strong>衣橱</strong><button type="button">返回</button></header><div class="fc-stock"></div>';
  const close=()=>panel.remove();
  panel.querySelector('button').onclick=close;
  panel.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
  fillCloset(panel.lastElementChild,entries,([,slot,key,name],before)=>{close();pick(slot,key,name,before)},rail);
  host.querySelector('.wear-closet')?.remove();
  host.append(panel);panel.querySelector('button').focus();
}

function lift(event,rail,drop){
  if(event.button!==0||!event.isPrimary)return;
  const b=event.currentTarget,list=rail.querySelector('.wear-list');
  if(!list)return;
  const session=new AbortController(),opts={signal:session.signal};
  const gap=document.createElement('span');
  gap.className='wear-target';gap.ariaHidden='true';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  b.removeAttribute('data-lifted');
  const size=list.getBoundingClientRect().width;
  const root=b.closest('dialog')||document.body;
  let ghost,x,y,frame,anchors,scroll=0;
  b.setPointerCapture(event.pointerId);
  const tiles=()=>[...list.querySelectorAll('[data-wear]:not(.wear-child)')];
  function insert(next){
    if(gap.isConnected&&gap.nextElementSibling===next)return;
    const items=[...rail.querySelectorAll('button')];
    const old=items.map(n=>n.getBoundingClientRect().top);
    if(next===undefined)gap.remove();
    else list.insertBefore(gap,next);
    if(!reduced)items.forEach((n,i)=>{
      n.getAnimations().filter(a=>a.id==='wear-shift').forEach(a=>a.cancel());
      const delta=old[i]-n.getBoundingClientRect().top;
      if(delta)n.animate([{transform:'translateY('+delta+'px)'},{transform:'none'}],
        {duration:150,easing:'ease-out',id:'wear-shift'});
    });
  }
  function position(){
    if(!b.isConnected||!list.isConnected||!list.clientWidth)return finish(false);
    const box=list.getBoundingClientRect();
    const near=x>box.left-26&&x<box.right+26&&y>=box.top-size*.65&&y<=box.bottom+size;
    scroll=0;
    let left=x-size/2,top=y-size/2;
    if(near){
      // Keep hit targets in the original layout. Otherwise the centered
      // stack jumps by half a row when the placeholder opens.
      const origin=rail.getBoundingClientRect().top-list.scrollTop;
      anchors??=tiles().map(n=>[n,n.offsetTop+n.offsetHeight/2]);
      const next=anchors.find(([,mid])=>y<origin+mid)?.[0]||null;
      insert(next);
      const rect=gap.getBoundingClientRect();
      left=rect.left;top=rect.top;
      scroll=y<box.top+16?-5:y>box.bottom-16?5:0;
      if(scroll&&!frame)frame=requestAnimationFrame(pan);
    }else if(gap.isConnected){insert(undefined);anchors=null}
    ghost.classList.toggle('snapped',near);
    ghost.style.left=left+'px';ghost.style.top=top+'px';
  }
  function pan(){
    frame=0;
    if(!scroll)return;
    const prev=list.scrollTop;
    list.scrollTop+=scroll;
    if(list.scrollTop!==prev)position();
  }
  function finish(accept){
    if(session.signal.aborted)return;
    session.abort();cancelAnimationFrame(frame);
    if(!ghost)return;
    const before=gap.nextElementSibling?.dataset.wear?.split(',')[0]??null;
    const commit=accept&&gap.isConnected;
    gap.remove();ghost.remove();b.classList.remove('wear-lifting');
    for(const n of list.querySelectorAll('.wear-child'))n.hidden=false;
    if(commit){
      drop(before);
      const tile=rail.querySelector('[data-wear][aria-pressed=true]');
      if(!reduced)tile?.animate([{transform:'scale(.90)'},{transform:'scale(1.035)'},{transform:'none'}],{duration:180,easing:'ease-out'});
    }
  }
  b.addEventListener('pointermove',e=>{
    if(e.pointerId!==event.pointerId)return;
    x=e.clientX;y=e.clientY;
    if(!ghost){
      if(Math.hypot(x-event.clientX,y-event.clientY)<6)return;
      // Captured releases can synthesize a click even after Escape.
      b.setAttribute('data-lifted','');
      ghost=b.querySelector('img').cloneNode();ghost.className='wear-flying';
      ghost.style.width=ghost.style.height=size+'px';
      root.append(ghost);b.classList.add('wear-lifting');
      for(const n of list.querySelectorAll('.wear-child'))n.hidden=true;
    }
    position();
  },opts);
  b.addEventListener('pointerup',e=>{
    if(e.pointerId!==event.pointerId)return;
    if(ghost){x=e.clientX;y=e.clientY;position()}
    finish(true);
  },opts);
  for(const type of ['pointercancel','lostpointercapture'])b.addEventListener(type,()=>finish(false),opts);
  const guard=new MutationObserver(()=>{if(!b.isConnected||!list.isConnected)finish(false)});
  guard.observe(root,{childList:true,subtree:true});
  session.signal.addEventListener('abort',()=>guard.disconnect(),{once:true});
  window.addEventListener('blur',()=>finish(false),opts);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&ghost){e.stopPropagation();e.preventDefault();finish(false)}
  },{...opts,capture:true});
}
