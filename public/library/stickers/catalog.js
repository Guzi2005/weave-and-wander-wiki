import {rootHref,pageHref,plateNumber,collection,series,bookPlates as plates,wearable,byId,pieceKind} from './plates.js';
import {bookHref,bookId,contents,stickerBooks,isStickerBook} from './books.js';
import {currentPage} from './model.js';
import {mek} from '../mek-berlin.js';
import {institutionReference} from '../institution-reference.js';

const screenshot='/library/stickers/dressing-room.jpg';

export function editions(edits){
  return plates.map(page=>{try{return currentPage(page,edits)}catch{return page}});
}
export const title=p=>collection.ip+' · '+collection.title+' · '+p.title+'篇';
export const plateTerms=p=>[p.title+'篇',p.original,...p.pieces.flatMap(piece=>
  piece.kind==='person'||piece.pet?[piece.name,piece.caption]:[piece.name])].join(' ');
export const keywords=p=>['贴纸书','纸娃娃','换装','人偶','图鉴画册',collection.ip,collection.title,collection.artist,collection.original,
  series.magazine,series.year,series.book,series.publisher,series.edition,series.isbn,plateTerms(p)].join(' ');

// The shelf and details share real bibliography IDs. Only the 1978 selection
// contains this set of plates, even when another volume features the same doll.
export function bookLinks(id){
  if(!isStickerBook(id))return '';
  const others=stickerBooks.filter(book=>book.id!==id);
  const play=id===bookId?'<template data-source-site><div class="rm-toc-site sb-game-entry"><small>换装游戏</small>'+
    '<a href="'+rootHref+'"><img src="'+screenshot+'" width="1416" height="893" alt="中国篇换装画面">'+
    '<span>进入《环球旅行》换装</span></a></div></template>'+institutionReference(mek,'馆藏机构'):'';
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
      '<figcaption><a href="'+href+'">'+plateNumber(page)+'　'+page.title+'篇</a><a href="'+href+'&amp;view=read">读图</a></figcaption></figure>';
  }).join('');
  return '<section class="ap-detail-section sb-volume" data-ai-section="'+bookId+':contents"><h2>环球旅行</h2>'+
    '<p>点图版换装，选「读图」查看整页和图注。</p>'+
    '<div class="sb-plate-strip">'+plates+'</div>'+
    '<p>图版序号依 1978 年选本。中国、印度、埃及和意大利四篇由读者提供，日本和西班牙两篇图像来自 '+
    '<a target="_blank" rel="noreferrer" href="'+series.vdc+'">Virtual Doll Convention</a>。苏格兰篇据'+
    '<a target="_blank" rel="noreferrer" href="'+series.scotland+'">书页照片</a>作透视校正。蒂罗尔、法国、荷兰、爱尔兰和圣诞篇据'+
    '<a target="_blank" rel="noreferrer" href="'+series.preview+'">选本扫描页</a>整理，圣诞篇合读图版 15–16。</p>'+
    '<details><summary>全书目录 · 16 张图版</summary>'+
    '<h3>1913 年　早期纸娃娃</h3><ol>'+group(0,3)+'</ol>'+
    '<h3>1917 年　环球旅行</h3><ol>'+group(3)+'</ol>'+
    '<p>图版序号按书末目录与书内顺序排列。埃及篇左下角印有「PLATE 7」。</p></details>'+
    '<p class="sb-volume-sources"><a target="_blank" rel="noreferrer" href="'+series.preview+'">扫描预览 · 序言与封底目录</a>'+
    '<a target="_blank" rel="noreferrer" href="'+series.museum+'">柏林欧洲文化博物馆藏本 · N (35 D) 132/2012</a>'+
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
  const museum=nodes.get('#/research/item/'+mek.id);
  if(museum&&!museum.edges.some(edge=>edge.href===bookHref)){
    museum.edges.push({href:bookHref,label:'馆藏图书'});
    book.edges.push({href:museum.href,label:'馆藏机构'});
  }
  book.edges=book.edges.filter(e=>e.href!==rootHref);
  put(rootHref,collection.ip+' · '+collection.title,'directory',bookHref,['收录图集','收录于'],{cover:screenshot});
  for(const page of editions(edits)){
    const url=pageHref(page);
    put(url,'图版 '+plateNumber(page)+' · '+page.title+'篇','image',rootHref,['收录图版','所属图集'],{cover:page.src});
    for(const p of [...page.pieces].sort((a,b)=>Number(b.kind==='person')-Number(a.kind==='person'))){
      const parent=p.owner?pageHref(page,byId(page,p.owner)):url;
      const isPerson=p.kind==='person',wear=wearable(p);
      const kind=p.toy?'paperToy':p.pet?'paperPet':isPerson?'paperDoll':wear?'paperClothes':'paperProp';
      put(pageHref(page,p),isPerson||p.toy||p.pet?p.name+' · '+page.title+'篇':p.name,kind,parent,
        wear?[p.kind==='head'?'头饰':p.kind==='shoe'?'鞋袜':'衣装','适配纸偶']:[pieceKind(p),p.owner?'图注关联':'所在图版'],
        {cover:page.src,sticker:p,...wear?{partOf:parent}:{}});
    }
  }
}
