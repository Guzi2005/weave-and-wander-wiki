import {ivesGallery,ivesImage} from '../paper-issues.js';
import {allPlates,pageHref,plateNumber,series,albumPlates,wearable,byId,pieceKind,wearers} from './plates.js';
import {albums,albumFor,albumBook,albumPage,world,early,lane,bookHref,bookId,contents,daisy,issueAlbums,firstIssue,flightIssue} from './books.js';
import {currentPage} from './model.js';
import {paperIpHref} from '../image-navigation.js';
import {mek} from '../mek-berlin.js';
import {institutionReference} from '../institution-reference.js';

const screenshot='/library/stickers/dressing-room.jpg';

export function editions(edits,album=world){
  return albumPlates(album).map(page=>{try{return currentPage(page,edits)}catch{return page}});
}
export const title=p=>p.recordId?p.title+' · 换装纸偶':albumFor(p).ip+' · '+albumFor(p).title+' · '+p.title+'篇';
export const plateTerms=p=>[p.recordId?p.title+' 换装纸偶 柏林 '+p.accession:p.title+'篇',p.original,...p.pieces.flatMap(piece=>
  piece.kind==='person'||piece.pet?[piece.name,piece.caption]:[piece.name])].join(' ');
export function keywords(p){
  const a=albumFor(p);
  if(a.sheets)return [a.ip,a.title,a.artist,a.stamp,'纸偶 换装',plateTerms(p),...a.sheets.map(s=>s.title)].join(' ');
  if(p.sourceId)return [a.ip,a.title,a.artist,a.stamp,'纸偶 换装',plateTerms(p)].join(' ');
  if(a.museum)return plateTerms(p);
  return ['贴纸书','纸娃娃','换装','人偶','图鉴画册',a.ip,a.title,a.artist,a.original,a.year,a.book,plateTerms(p),
    ...(a.unit==='页'?[a.book.startsWith(series.magazine)?'图画评论':'妇女家庭杂志']: [series.magazine,series.publisher,series.edition,series.isbn])].join(' ');
}

// The shelf and details share real bibliography IDs. Only the 1978 selection
// contains this set of plates, even when another volume features the same doll.
export function bookLinks(id){
  const spread=albums.find(a=>a.sheets?.some(s=>s.id===id));
  if(spread){
    const s=spread.sheets.find(s=>s.id===id),[page]=albumPlates(spread);
    const href=pageHref(page,byId(page,s.piece))+'&amp;view=play';
    return '<template data-source-site><div class="rm-toc-site sb-game-entry"><small>换装游戏</small>'+
      '<a href="'+href+'"><img src="'+s.src+'" alt=""><span>'+s.title+' · 换装</span></a></div></template>';
  }
  const sheet=allPlates.find(p=>p.sourceId===id||p.sources?.some(s=>s.id===id));
  if(sheet)return '<template data-source-site><div class="rm-toc-site sb-game-entry"><small>换装游戏</small>'+
    '<a href="'+pageHref(sheet)+'"><img src="'+sheet.src+'" alt=""><span>'+sheet.title+' · 换装</span></a></div></template>';
  const play=albums.filter(a=>a.bookId===id||a.imageId===id).map(a=>{
    const cover=a===world?screenshot:'/library/stickers/'+a.key+'-room.jpg';
    return '<template data-source-site><div class="rm-toc-site sb-game-entry"><small>换装游戏</small>'+
      '<a href="'+a.href+'"><img src="'+cover+'" alt="'+a.title+'换装画面">'+
      '<span>'+(a.model?a.model+' · 换装':'进入《'+a.title+'》换装')+'</span></a></div></template>';
  }).join('');
  const reprint=id===firstIssue?'<template data-source-site><div class="rm-toc-site sb-game-entry"><small>换装游戏</small>'+
    '<a href="'+pageHref(albumPlates(early)[0])+'"><img src="/library/stickers/early-room.jpg" alt="丁格尔谷换装画面">'+
    '<span>多莉 · 1978 年选本图版 1</span></a></div></template>':'';
  return play+reprint+(id===bookId?institutionReference(mek,'馆藏机构'):'');
}
function strip(pages){
  const plates=pages.map(page=>{
    const href=pageHref(page);
    return '<figure><a href="'+href+'" aria-label="'+page.title+'篇换装"><img src="'+page.src+'" alt="'+page.title+'篇图版"></a>'+
      '<figcaption><a href="'+href+'">'+(albumFor(page).unit==='页'?'第 '+page.number+' 页':plateNumber(page))+'　'+page.title+'篇</a><a href="'+href+'&amp;view=read">读图</a></figcaption></figure>';
  }).join('');
  return '<div class="sb-plate-strip">'+plates+'</div>';
}
export function volumeContents(id,edits){
  const issue=issueAlbums.find(a=>a.bookId===id);
  if(issue)return '<section class="ap-detail-section sb-volume" data-ai-section="'+id+':contents"><h2>'+issue.title+'</h2>'+
    strip(editions(edits,issue))+'<p>纸偶　'+issue.model+'　<a href="#/asset/'+issue.imageId+'">图版资料</a>　'+
    '<a href="'+issue.source+'" target="_blank" rel="noreferrer">原刊第 '+issue.entries[0].number+' 页</a></p></section>';
  if(id===firstIssue){
    const game=pageHref(albumPlates(early)[0]);
    const spread=[['34','纸偶图版'],['35','配诗与插画']].map(([page,title])=>{
      const src='/library/stickers/dingle-1913-'+page+'.jpg';
      return '<figure><a href="'+src+'" target="_blank" rel="noreferrer"><img src="'+src+'" alt="'+title+'"></a>'+
        '<figcaption><a href="'+src+'" target="_blank" rel="noreferrer">第 '+page+' 页　'+title+'</a></figcaption></figure>';
    }).join('');
    return '<section class="ap-detail-section sb-volume" data-ai-section="'+id+':contents"><h2>丁格尔谷的多莉</h2>'+
      '<div class="sb-plate-strip">'+spread+'</div><p>原刊第 34 页由 Grace G. Drayton 绘制，'+
      '第 35 页的诗由 Margaret G. Hays 署名。<a href="https://archive.org/details/pictorial-review-v-14-n-06-1913-03/page/n35/mode/2up" target="_blank" rel="noreferrer">翻阅原刊</a></p>'+
      '<p>这张纸偶后来收入<a href="'+bookHref+'">1978 年选本</a>，列为<a href="'+game+'&amp;view=read">图版 1</a>。</p></section>';
  }
  if(id===flightIssue)return '<section class="ap-detail-section sb-volume" data-ai-section="'+id+':contents"><h2>儿童栏</h2>'+
    '<p><a href="https://archive.org/details/pictorial-review-v-29-n-10-1928-07/page/n95/mode/1up" target="_blank" rel="noreferrer">第 94 页目录</a>　Grace G. Drayton，<cite>Dolly Dingle Flies to China</cite>，第 45 页。</p></section>';
  if(id===daisy.bookId)return '<section class="ap-detail-section sb-volume" data-ai-section="'+id+':contents"><h2>会动的娃娃</h2>'+
    strip(editions(edits,daisy))+'<p><a href="'+daisy.source+'" target="_blank" rel="noreferrer">原刊第 4 页</a>中央画的是实体娃娃黛西。左右两列是服装样图，站内按黛西的身量配成可试穿的衣帽。</p></section>';
  if(id===lane.bookId)return '<section class="ap-detail-section sb-volume" data-ai-section="'+id+':contents"><h2>莱蒂·莱恩的环球派对</h2>'+
    strip(editions(edits,lane))+'<p>瑞士篇刊于 <a href="'+lane.source+'" target="_blank" rel="noreferrer">1910-12-15 原刊第 22 页</a>。点图换装，选「读图」查看原页。两位女孩的衣帽归属按姿势和剪裁推定。</p>'+
    '<p>另见 <a href="'+ivesGallery+'" target="_blank" rel="noreferrer">Susanna Ives 选辑</a>中的<a href="/assets/research/paper-dolls/ives-39.webp" target="_blank" rel="noreferrer">瑞士篇扫描图</a>（<a href="'+ivesImage(39)+'" target="_blank" rel="noreferrer">原图 PD39</a>）。</p></section>';
  if(id!==bookId)return '';
  const first=editions(edits,early),pages=editions(edits),all=[...first,...pages];
  const group=(start,end)=>contents.slice(start,end).map(part=>{
    const page=all.find(p=>p.id===part.plate);
    const number=String(part.number).padStart(2,'0')+(part.end?'–'+part.end:'');
    const label=page?'<a href="'+pageHref(page)+'&amp;view=read">'+part.title+'</a>':part.title;
    return '<li><span>'+number+'</span>'+label+'</li>';
  }).join('');
  return '<section class="ap-detail-section sb-volume" data-ai-section="'+bookId+':early"><h2>丁格尔谷</h2>'+
    strip(first)+'<p><a href="#/asset/'+firstIssue+'">1913 年 3 月初刊</a>还保留着与多莉图版相对的诗页。</p><p>据<a href="'+series.preview+'#page=2" target="_blank" rel="noreferrer">选本序言</a>，前三张分别刊登在《Pictorial Review》1913 年 3 月、4 月和 5 月。这里按三张原题共有的 Dingle Dell 合列。</p></section>'+
    '<section class="ap-detail-section sb-volume" data-ai-section="'+bookId+':contents"><h2>环球旅行</h2>'+
    '<p>点图版换装，选「读图」查看整页和图注。</p>'+
    strip(pages)+
    '<p>图版序号依 1978 年选本。中国、印度、埃及和意大利四篇由读者提供，日本和西班牙两篇图像来自 '+
    '<a target="_blank" rel="noreferrer" href="'+series.vdc+'">Virtual Doll Convention</a>。苏格兰篇见 '+
    '<a target="_blank" rel="noreferrer" href="'+series.scotland+'">书页照片</a>。蒂罗尔、法国、荷兰、爱尔兰和圣诞篇据'+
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
  shelf.edges=shelf.edges.filter(e=>!albums.some(a=>a.href===e.href));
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
  for(const album of albums){
    if(!album.collectionHref){
      const parent=albumBook(album),first=albumPlates(album)[0];
      if(!nodes.has(parent))put(parent,album.book,'book',books,['收录图书','所属栏目']);
      const container=nodes.get(parent);
      container.edges=container.edges.filter(e=>e.href!==album.href);
      put(album.href,album.ip+' · '+album.title,'directory',parent,
        ['收录图集','收录于'],{cover:album===world?screenshot:first.src});
    }
    for(const page of editions(edits,album)){
      const url=pageHref(page),owner=page.sourceId?album.collectionHref:page.recordId?paperIpHref(page.id):album.href;
      if(!nodes.has(owner))continue;
      if(page.recordId||page.sourceId)nodes.get(owner).edges=nodes.get(owner).edges.filter(e=>e.href!==url);
      put(url,page.recordId?page.title+' · 换装':albumPage(album,page)+' · '+page.title+'篇','image',owner,
        page.recordId||page.sourceId?['换装游戏','所属 IP']:['收录图版','所属图集'],{cover:page.src});
      const original='#/asset/'+firstIssue;
      for(const sheet of album.sheets||page.sources?.slice(1)||[]){
        const href='#/asset/'+sheet.id,entry=nodes.get(href);
        if(!entry)continue;
        nodes.get(url).edges.push({href,label:'原图版'});
        if(!entry.edges.some(e=>e.href===url))entry.edges.push({href:url,label:'换装游戏'});
      }
      if(page.id==='dingle'&&nodes.has(original)){
        const from=nodes.get(original);
        if(!from.edges.some(e=>e.href===url))from.edges.push({href:url,label:'再版图版'});
        nodes.get(url).edges.push({href:original,label:'初刊'});
      }
      if(page.recordId||page.sourceId||album.imageId){
        const asset='#/asset/'+(page.recordId||page.sourceId||album.imageId),record=nodes.get(asset);
        if(record){
          nodes.get(url).edges.push({href:asset,label:page.sourceId?'纸偶图版':album.imageId?'原刊图版':'馆藏图像'});
          if(!record.edges.some(e=>e.href===url))record.edges.push({href:url,label:'换装游戏'});
        }
      }
      for(const p of [...page.pieces].sort((a,b)=>Number(b.kind==='person')-Number(a.kind==='person'))){
        const parent=p.owner?pageHref(page,byId(page,p.owner)):url;
        const isPerson=p.kind==='person',wear=wearable(p);
        const kind=p.toy?'paperToy':p.pet?'paperPet':isPerson?'paperDoll':wear?'paperClothes':'paperProp';
        put(pageHref(page,p),!page.recordId&&(isPerson||p.toy||p.pet)?p.name+' · '+page.title+'篇':p.name,kind,parent,
          wear&&p.skipOwner?['图注关联','原图归属']:wear?[p.kind==='faceplate'?'替换头像':p.kind==='head'?'头饰':p.kind==='shoe'?'鞋袜':'衣装','适配纸偶']:[pieceKind(p),p.owner?'图注关联':'所在图版'],
          {cover:page.src,sticker:p,scanSize:[page.width,page.height],...wear?{partOf:parent}:{}});
        if(wear)for(const doll of wearers(page,p)){
          if(doll.id===p.owner)continue;
          const target=pageHref(page,doll),item=pageHref(page,p);
          nodes.get(target).edges.push({href:item,label:'可穿戴'});
          nodes.get(item).edges.push({href:target,label:'适配纸偶'});
        }
      }
    }
  }
}
