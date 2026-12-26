import {rootHref,pageHref,collection,series,plates,wearable,byId} from './plates.js';
import {currentPage} from './model.js';

export function editions(edits){
  return plates.map(page=>{try{return currentPage(page,edits)}catch{return page}});
}
export const title=p=>collection.ip+' · '+collection.title+' · '+p.title+'篇';
export const keywords=p=>['贴纸书','纸娃娃','换装','人偶','图鉴画册',collection.ip,collection.title,collection.artist,collection.original,
  series.magazine,series.year,series.book,series.publisher,series.edition,series.isbn,p.original,p.title,...p.pieces.map(i=>i.name)].join(' ');

export function shelfRow(index,edits){
  const row=document.createElement('div');
  row.className='ap-shelf-group';row.dataset.shelfId='stickers';
  const rail=document.createElement('div');
  rail.className='ap-bookshelf-row';rail.setAttribute('role','region');rail.setAttribute('aria-label','贴纸书书架');rail.tabIndex=0;
  row.append(rail);
  const label=document.createElement('a');
  label.href=rootHref;label.className='sb-shelf-label';label.textContent='贴纸书';rail.append(label);
  for(const p of editions(edits)){
    const id='dolly-world-'+p.id;
    const words=keywords(p).toLowerCase();
    index.set(id,{paper:false,chinese:false,versions:[{publisher:'',isbn:'',decade:''}],keywords:['人偶'],text:words,subject:words,readable:true});
    const a=document.createElement('a');
    a.className='ap-book sb-cover';a.dataset.bookKey=id;a.href=pageHref(p);
    a.setAttribute('aria-label','贴纸书 · '+title(p));a.title=a.ariaLabel;
    const cover=document.createElement('span');cover.className='ap-book-cover';
    const img=new Image();img.src=p.src;img.alt=p.title+'篇';img.loading='lazy';
    const ribbon=document.createElement('span');ribbon.textContent=p.title;
    cover.append(img,ribbon);a.append(cover);rail.append(a);
  }
  return row;
}

// Keep a page's doll separate from every other drawing of that character.
export function connectAlbum(nodes,edits){
  const books='#/research/books';
  if(!nodes.has(books))return;
  const previous=nodes.get(books);
  previous.edges=previous.edges.filter(e=>e.href!==rootHref);
  function put(href,label,kind,parent,relation,extra){
    const child={href,label,kind,edges:[{href:parent,label:relation[1]}],...extra};
    nodes.set(href,child);
    nodes.get(parent).edges.push({href,label:relation[0],...parent===books?{collection:true}:{}});
  }
  put(rootHref,'贴纸书 · Dolly Dingle 环球旅行','book',books,['收录图集','所属栏目']);
  for(const page of editions(edits)){
    const url=pageHref(page);
    put(url,page.title+'篇','image',rootHref,['收录图版','所属图集'],{cover:page.src});
    for(const p of [...page.pieces].sort((a,b)=>Number(b.kind==='person')-Number(a.kind==='person'))){
      const parent=p.owner?pageHref(page,byId(page,p.owner)):url;
      const isPerson=p.kind==='person',wear=wearable(p);
      put(pageHref(page,p),isPerson?p.name+' · '+page.title+'篇':p.name,isPerson?'paperDoll':wear?'paperClothes':'paperProp',parent,
        isPerson?['纸偶','所在图版']:wear?[p.kind==='head'?'头饰':'衣装','适配纸偶']:['布景道具',p.owner?'图注关联':'所在图版'],
        {cover:page.src,sticker:p,...wear?{partOf:parent}:{}});
    }
  }
}
