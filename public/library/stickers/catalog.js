import {rootHref,pageHref,collection,series,bookPlates as plates,wearable,byId} from './plates.js';
import {bookHref,bookId,contents,stickerBooks,isStickerBook} from './books.js';
import {currentPage} from './model.js';

export function editions(edits){
  return plates.map(page=>{try{return currentPage(page,edits)}catch{return page}});
}
export const title=p=>collection.ip+' · '+collection.title+' · '+p.title+'篇';
export const keywords=p=>['贴纸书','纸娃娃','换装','人偶','图鉴画册',collection.ip,collection.title,collection.artist,collection.original,
  series.magazine,series.year,series.book,series.publisher,series.edition,series.isbn,p.original,p.title,...p.pieces.map(i=>i.name)].join(' ');

// The shelf and details share real bibliography IDs. Only the 1978 selection
// contains this set of plates, even when another volume features the same doll.
export function bookLinks(id){
  if(!isStickerBook(id))return '';
  const others=stickerBooks.filter(book=>book.id!==id);
  const play=id===bookId?'<dt>贴纸书</dt><dd><a href="'+rootHref+'">进入《环球旅行》换装</a></dd>':'';
  return play+'<dt>同角色选本</dt><dd>'+others.map(book=>'<a href="#/asset/'+book.id+'">'+book.title+' ('+book.source.year+')</a>').join('<br>')+'</dd>';
}
export function volumeContents(id,edits){
  if(id!==bookId)return '';
  const pages=editions(edits);
  const group=(start,end)=>contents.slice(start,end).map(part=>{
    const page=pages.find(p=>p.id===part.plate);
    const number=String(part.number).padStart(2,'0')+(part.end?'–'+part.end:'');
    const label=page?'<a href="'+pageHref(page)+'&amp;view=read">'+part.title+'</a>':part.title;
    return '<li><span>'+number+'</span>'+label+'</li>';
  }).join('');
  const plates=pages.map(page=>{
    const href=pageHref(page);
    return '<figure><a href="'+href+'" aria-label="'+page.title+'篇换装"><img src="'+page.src+'" alt="'+page.title+'篇图版"></a>'+
      '<figcaption><a href="'+href+'">'+page.number+'　'+page.title+'篇</a><a href="'+href+'&amp;view=read">读图</a></figcaption></figure>';
  }).join('');
  return '<section class="ap-detail-section sb-volume" data-ai-section="'+bookId+':contents"><h2>环球旅行</h2>'+
    '<p>点图版换装，选「读图」查看整页和图注。四张扫描件由读者提供。</p>'+
    '<div class="sb-plate-strip">'+plates+'</div>'+
    '<details><summary>全书目录 · 16 张图版</summary>'+
    '<h3>1913 年　早期纸娃娃</h3><ol>'+group(0,3)+'</ol>'+
    '<h3>1917 年　环球旅行</h3><ol>'+group(3)+'</ol>'+
    '<p>图版序号按书末目录与书内顺序排列。埃及篇左下角印有「PLATE 7」。</p></details>'+
    '<p class="sb-volume-sources"><a target="_blank" rel="noreferrer" href="'+series.preview+'">扫描预览 · 序言与封底目录</a>'+
    '<a target="_blank" rel="noreferrer" href="'+series.museum+'">柏林欧洲文化博物馆藏本</a>'+
    '<a target="_blank" rel="noreferrer" href="'+series.archive+'">Internet Archive 藏本（借阅受限）</a></p></section>';
}

// Keep a page's doll separate from every other drawing of that character.
export function connectAlbum(nodes,edits){
  const books='#/research/books';
  if(!nodes.has(books))return;
  const shelf=nodes.get(books);
  shelf.edges=shelf.edges.filter(e=>e.href!==rootHref);
  function put(href,label,kind,parent,relation,extra){
    const child={href,label,kind,edges:[{href:parent,label:relation[1]}],...extra};
    nodes.set(href,child);
    nodes.get(parent).edges.push({href,label:relation[0],...parent===books?{collection:true}:{}});
  }
  if(!nodes.has(bookHref))put(bookHref,series.book,'book',books,['收录图书','所属栏目']);
  const book=nodes.get(bookHref);
  book.edges=book.edges.filter(e=>e.href!==rootHref);
  put(rootHref,collection.ip+' · '+collection.title,'directory',bookHref,['收录图集','收录于']);
  for(const page of editions(edits)){
    const url=pageHref(page);
    put(url,'图版 '+page.number+' · '+page.title+'篇','image',rootHref,['收录图版','所属图集'],{cover:page.src});
    for(const p of [...page.pieces].sort((a,b)=>Number(b.kind==='person')-Number(a.kind==='person'))){
      const parent=p.owner?pageHref(page,byId(page,p.owner)):url;
      const isPerson=p.kind==='person',wear=wearable(p);
      put(pageHref(page,p),isPerson?p.name+' · '+page.title+'篇':p.name,isPerson?'paperDoll':wear?'paperClothes':'paperProp',parent,
        isPerson?['纸偶','所在图版']:wear?[p.kind==='head'?'头饰':'衣装','适配纸偶']:['布景道具',p.owner?'图注关联':'所在图版'],
        {cover:page.src,sticker:p,...wear?{partOf:parent}:{}});
    }
  }
}
