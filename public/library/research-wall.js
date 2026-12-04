import {researchEntryHref} from './research-routes.js';
import {researchSections} from './navigation-sections.js';
import {yanchuan} from './ich/yanchuan.js';

export const researchReferenceIds = {
  books:'WW-BIB-9Z86FQAV',
  institutions:'kaunas-university-of-technology',
  exhibitions:'moroccan-caftan-2026',
  websites:'fourdculture',
  techniques:yanchuan.id
};

export function researchWall(el,{books,resources}){
  const book=books.find(row=>row.id===researchReferenceIds.books);
  const featured={
    books:book && {...book,href:'#/asset/'+encodeURIComponent(book.id)},
    techniques:yanchuan
  };
  for(const kind of ['institutions','exhibitions','websites']){
    const row=resources.find(resource=>resource.kind===kind && resource.id===researchReferenceIds[kind]);
    if(row)featured[kind]={...row,href:researchEntryHref(row)};
  }
  const wall=el('div',{class:'research-wall','aria-label':'研究资料分区'});
  for(const {key,label,href} of researchSections.filter(row=>row.key!=='all')){
    const item=featured[key];
    const group=el('section',{class:'wall-group wall-'+key,'data-count':item?'1':'0','aria-label':label});
    group.append(el('a',{class:'wall-label',href,text:label}));
    if(item){
      const title=item.title.trim();
      const hanBook=key==='books' && /\p{Script=Han}/u.test(title) && !/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(title);
      const caption=hanBook && !(title.startsWith('《') && title.endsWith('》'))?'《'+title+'》':title;
      const img=el('img',{src:item.wallCover||item.cover,alt:'',decoding:'async',class:item.coverFit==='contain'?'wall-image-contain':''});
      const tile=el('a',{class:key==='institutions'?'wall-item institution-mark'+(item.buildingSticker?' building-sticker':''):'wall-item',href:item.href,'aria-label':caption},[img]);
      if(key!=='institutions'||item.buildingSticker){
        const text=el('span',{class:'wall-caption'});
        text.append(key==='books'&&!hanBook?el('cite',{text:caption}):caption);
        tile.append(text);
      }
      img.onerror=()=>{
        img.remove();
      };
      group.append(tile);
    }
    wall.append(group);
  }
  requestAnimationFrame(()=>{
    if(!wall.isConnected)return;
    function fit(){
      const top=wall.parentElement.getBoundingClientRect().top+window.scrollY;
      wall.parentElement.style.setProperty('--wall-top',top+'px');
    }
    fit();
    const observer=new ResizeObserver(fit);
    for(const bar of document.querySelectorAll('.site-header,#section-nav'))observer.observe(bar);
    const stopPaging=mountWallPaging(wall.parentElement);
    window.addEventListener('hashchange',()=>{observer.disconnect();stopPaging();},{once:true});
  });
  return wall;
}

function mountWallPaging(page){
  const topic=page.querySelector('.research-topic-sheet');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const events=new AbortController();
  let frame=0, direction=0, lastWheel=0, accumulated=0;
  function cancel(){
    cancelAnimationFrame(frame);
    frame=0;
    document.documentElement.classList.remove('is-wall-turning');
    direction=0;
    accumulated=0;
  }
  function wheel(event){
    if(!topic||!page.isConnected||event.ctrlKey||event.shiftKey||!event.cancelable||
       Math.abs(event.deltaY)<=Math.abs(event.deltaX)||reduced.matches)return;
    const now=performance.now(),sign=Math.sign(event.deltaY),gap=now-lastWheel;
    const start=window.scrollY;
    const boundary=Math.min(topic.getBoundingClientRect().top+start,document.documentElement.scrollHeight-innerHeight);
    lastWheel=now;
    if(!frame&&gap>=140)direction=0;
    if(sign===direction && (frame||gap<140)){event.preventDefault();return;}
    // Beyond the start of a tall topic sheet the reader can scroll its content normally.
    if(start>boundary+2||(!frame&&(sign>0?start>=boundary-2:start<=1)))return;
    event.preventDefault();
    if(frame)cancel();
    if(gap>140||Math.sign(accumulated)!==sign)accumulated=0;
    accumulated+=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    if(Math.abs(accumulated)<8)return;
    direction=sign;
    const goal=sign>0?boundary:0;
    document.documentElement.classList.add('is-wall-turning');
    function tick(time){
      const t=Math.min(1,(time-now)/1200);
      const eased=(1-Math.cos(Math.PI*t))/2;
      window.scrollTo({top:start+(goal-start)*eased,behavior:'instant'});
      if(t<1)frame=requestAnimationFrame(tick);
      else{
        frame=0;
        accumulated=0;
        document.documentElement.classList.remove('is-wall-turning');
      }
    }
    frame=requestAnimationFrame(tick);
  }
  window.addEventListener('wheel',wheel,{passive:false,signal:events.signal});
  for(const type of ['pointerdown','keydown','resize'])window.addEventListener(type,cancel,{signal:events.signal});
  reduced.addEventListener('change',cancel,{signal:events.signal});
  return ()=>{events.abort();cancel();};
}
