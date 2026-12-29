import {frameImage} from './website-card.js';
import {researchEntryHref} from './research-routes.js';
import {researchSections} from './navigation-sections.js';
import {yanchuan} from './ich/yanchuan.js';

export const researchReferenceIds = {
  books:'WW-BIB-SJMZFS-OZ-2006',
  institutions:'kaunas-university-of-technology',
  exhibitions:'moroccan-caftan-2026',
  websites:'fourdculture',
  techniques:yanchuan.id
};

export function exhibitionCaption({host,title}){
  return [host,title].map(value=>value?.trim()).filter(Boolean).join(' | ');
}

export function researchWall(el,{books,resources,institutionImage}){
  const groups={
    books:books.map(row=>({...row,href:'#/asset/'+encodeURIComponent(row.id)})),
    techniques:[yanchuan,{title:'联合国教科文组织非物质文化遗产名录',href:'#/research/techniques/catalog/unesco',cover:'/assets/ich-photos/images/10331.webp'}]
  };
  for(const kind of ['institutions','exhibitions','websites']){
    groups[kind]=resources.filter(row=>row.kind===kind).map(row=>({...row,href:researchEntryHref(row)}));
  }
  const wall=el('div',{class:'research-wall','aria-label':'研究资料分区'});
  for(const {key,label,href} of researchSections.filter(row=>row.key!=='all' && row.key!=='calendar')){
    const limit={books:4,institutions:3,exhibitions:2,websites:3,techniques:2}[key];
    const candidates=groups[key].filter(row=>row.wallCover||row.cover);
    const featured=candidates.find(row=>row.id===researchReferenceIds[key]);
    const pool=candidates.filter(row=>row!==featured);
    const items=featured?[featured]:[];
    while(pool.length && items.length<limit){
      items.push(...pool.splice(Math.floor(Math.random()*pool.length),1));
    }
    if(key==='exhibitions' && items.length===1 && items[0].gallery?.length){
      const exhibition=items[0],cover=exhibition.gallery[Math.floor(Math.random()*exhibition.gallery.length)];
      items.push({host:exhibition.host,title:exhibition.title+' · 展览图集',cover,href:exhibition.href+'?photo='+encodeURIComponent(cover)});
    }
    const group=el('section',{class:'wall-group wall-'+key,'data-count':String(items.length),'aria-label':label});
    group.append(el('a',{class:'wall-label',href,text:label}));
    for(const item of items){
      const title=item.title.trim();
      const hanBook=key==='books' && /\p{Script=Han}/u.test(title) && !/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(title);
      const caption=key==='exhibitions'?exhibitionCaption(item):hanBook && !(title.startsWith('《') && title.endsWith('》'))?'《'+title+'》':title;
      const img=key==='institutions'&&(item.backdropLogo||item.logo&&!item.logoOnly)&&institutionImage
        ?institutionImage(item,{alt:''})
        :el('img',{src:item.wallCover||item.cover,alt:'',decoding:'async',class:item.coverFit==='contain'?'wall-image-contain':''});
      const tile=el('a',{class:key==='institutions'?'wall-item institution-mark'+(item.buildingSticker?' building-sticker':''):'wall-item',href:item.href,'aria-label':caption},[img]);
      if(key==='websites'&&item.coverBackground){
        tile.classList.add('site-custom-cover');
        tile.style.backgroundColor=item.coverBackground;
        if(item.coverView)frameImage(img,item.coverView);
      }
      if(key==='exhibitions'){
        tile.append(el('span',{class:'exhibition-curtain',text:caption}));
      }
      if(key==='books'||key==='techniques'){
        const text=el('span',{class:'wall-caption'});
        text.append(key==='books'&&!hanBook?el('cite',{text:caption}):caption);
        tile.append(text);
      }
      img.onerror=()=>{
        tile.remove();group.dataset.count=String(group.querySelectorAll('.wall-item').length);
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
