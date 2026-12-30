import {esc} from './region-entry-cards.js';

const chapter='https://www.lnkc.lt/eknygos/lt_kostiumas/';
const external=(url,text)=>'<a target="_blank" rel="noreferrer" href="'+esc(url)+'">'+esc(text)+' ↗</a>';

export function dressNotes(record){
  const {id,source,observations,museumObject:{examples}}=record;
  const credit={id:id+'-text',title:source.author+' · '+source.title,url:source.url,
    locator:source.section+' · '+(source.year?source.year+' · ':'')+'访问于 '+source.accessed};
  const rows=examples.map(({no,page,part,label,heading})=>
    '<li><span lang="lt">'+external(page,no)+'　'+esc(heading)+'</span>'+
    (part?'<span lang="lt">'+external(part,label)+'</span>':'')+'</li>').join('');
  const text=observations[0];
  const gallery=id.endsWith('-EKGT');
  const caption=gallery?external(source.url,'委员会原图集'):
    external(chapter+'sudarytojai.htm','图版署名');
  return '<section class="ap-detail-section lt-dress" data-ai-section="'+esc(id)+':description" data-origin-url="'+esc(source.url)+'">'+
    '<h2>'+(gallery||id.endsWith('-SETS')?'图版说明':'服饰说明')+'</h2><p>'+esc(text)+
    '<sup data-section-cite="'+esc(JSON.stringify(credit))+'" data-fragment="'+esc(text)+'"></sup></p>'+
    (rows?'<details><summary>原书图版与著录（'+examples.length+'）</summary><ul>'+rows+'</ul></details>':'')+
    '<small>'+caption+' · '+esc(source.license)+'</small></section>';
}

// Keep the reference usable if an external photograph is temporarily unavailable.
export function dressImageFallback(root,signal){
  const attempts=new WeakMap();
  const mark=img=>{
    if(img.tagName!=='IMG'||!img.src.startsWith(chapter)&&!img.src.startsWith('https://ekgt.lt/media/image/etnografiniai-regionai/'))return;
    const src=img.src;
    const last=attempts.get(img);
    const count=last?.src===src?last.count:0;
    if(count<2){
      attempts.set(img,{src,count:count+1});
      setTimeout(()=>{
        if(!signal.aborted&&img.isConnected&&img.src===src&&!img.naturalWidth)img.src=src;
      },(count?1800:500)+Math.random()*600);
      return;
    }
    img.alt='原图暂不可用';
    if(img.closest('.region-album'))img.remove();
    else if(img.closest('.region-entry-card'))img.hidden=true;
  };
  root.addEventListener('error',e=>mark(e.target),{capture:true,signal});
  for(const img of root.querySelectorAll('img'))if(img.complete&&!img.naturalWidth)mark(img);
}
