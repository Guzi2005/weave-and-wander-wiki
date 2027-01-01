import {museumPostcards} from './limis-images.js';
import {limisEntry,museumTile} from './limis-image-pages.js';
import {districtPath,sheetRegions} from './lt-postal.js';
import {stamps} from './stamps/catalog.js';
import {refreshFootnotes} from './section-sources.js';
import {additionalNames,webReference,paragraphNote} from './web-reference.js';
import {openImageReader} from './image-reader.js';
import {wopcSite} from './wopc-site.js';
import {researchEntryHref} from './research-routes.js';
import {lineIcon} from './line-icons.js';
import {mountAlbum} from './card-lightbox.js';
import {titleTags,compactTags} from './title-tags.js';
import {placeTags} from './place-tags.js';
import {fdcHref,cardsHref,cardCategories,imageLibraryHref,imageNavigation} from './image-navigation.js';
import {externalLinkMark} from './external-link.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {cardSets} from './card-catalog.js';
import {playingIntro,wopcAuthority} from './wopc-cards.js';
export {cardSets};

let clipSequence=0;
// Keep the archive scans intact. Never apply the sheet window to an edited face.
export function cardPicture(pic,preview=false,small=false,frame){
  const attrs=`data-card-image="${pic.key}"${preview?' data-preview':''}`;
  if(pic.pairedWith&&frame?.rotate!==undefined){
    const {width,height,rotate}=frame;
    const turn=pic.portraitRotation===-90?`translate(0 ${height}) rotate(-90)`:`translate(${width} 0) rotate(90)`;
    const transform=rotate?` transform="${turn}"`:'';
    return `<svg ${attrs} viewBox="0 0 ${width} ${height}" role="img" aria-label="${pic.title}">
      <image href="${pic.cover}" width="${rotate?height:width}" height="${rotate?width:height}"${transform} preserveAspectRatio="xMidYMid meet"/></svg>`;
  }
  // A turned Misfitz figure has one landscape back per piece. The standalone
  // plate and the image editor still use the single original portrait scan.
  if(pic.backRows&&frame){
    const {width,height}=frame,row=height/pic.backRows,id='card-back-'+(++clipSequence);
    const copies=Array.from({length:pic.backRows},(_,i)=>
      `<use href="#${id}" transform="translate(${width} ${row*i}) rotate(90)"/>`).join('');
    return `<svg ${attrs} viewBox="0 0 ${width} ${height}" width="100%" height="100%" role="img" aria-label="${pic.backRows} 张牌背">
      <defs><image id="${id}" href="${pic.cover}" width="${row}" height="${width}"/></defs>${copies}</svg>`;
  }
  if(small&&pic.thumbnail&&pic.cover===pic.original)return `<img ${attrs} src="${pic.thumbnail}" loading="lazy" alt="${pic.title}">`;
  if(!pic.rect||pic.cover!==pic.original)return `<img ${attrs} src="${pic.cover}" alt="${pic.title}"${small&&pic.originalUrl?' loading="lazy"':''}>`;
  const [x,y,w,h]=pic.rect;
  const rotate=pic.rotation?` transform="rotate(${pic.rotation} ${w/2} ${h/2})"`:'';
  // The opaque scan covers this hint once it has loaded. The caption keeps
  // a direct link to the original even if the external host is unavailable.
  const hint=pic.linked?'<text x="50%" y="50%" text-anchor="middle" fill="#89847b">外链图片 · 见来源</text>':'';
  const clipId=pic.path?'card-cut-'+(++clipSequence):'';
  const clip=clipId?`<defs><clipPath id="${clipId}"><path d="${pic.path}"/></clipPath></defs><g clip-path="url(#${clipId})">`:'<g>';
  return `<svg ${attrs} viewBox="0 0 ${w} ${h}" width="100%" height="${preview?360:'100%'}" role="img" aria-label="${pic.title}">
    <svg width="${w}" height="${h}" overflow="hidden">${clip}${hint}<image${rotate} x="-${x}" y="-${y}" href="${pic.cover}" width="${pic.width}" height="${pic.height}"/></g></svg></svg>`;
}

const sourceLink=(name,url)=>`<a class="deck-source" href="${url}" target="_blank" rel="noopener noreferrer">${name}${externalLinkMark(url)}</a>`;

const places=new Map(placeTags.map(tag=>[tag.id,tag]));
function placeTagsHTML(ids){
  return ids.map(id=>{
    const {href,label}=places.get(id);
    const attrs=`class="ap-bookmark-tag ap-community-tag" data-tag-id="${id}"`;
    return href?`<a ${attrs} href="${href}">${label}</a>`:`<span ${attrs}>${label}</span>`;
  }).join('');
}

function caption({pic,set}){
  if(set.plateCredits){
    const credits=[pic,...(pic.backs||[])].map((side,i)=>
      `<span data-side-credit="${side.key}"${i?' hidden':''}>${sourceLink(side.credit||'WOPC',side.originalUrl)}</span>`).join('');
    return `<span class="deck-inscription deck-item-credit"><span data-side-title>${pic.title}</span><small>${credits}</small></span>`;
  }
  if(pic.sourceId){
    const en=pic.inscriptions?.[0];
    const link=sourceLink(set.credit+' № '+pic.sourceId,pic.originalUrl);
    return `<span class="deck-inscription deck-item-credit">${pic.title}<small>${en?`<span lang="en">${en}</span>`:''}${link}</small></span>`;
  }
  if(pic.inscriptions){
    const words=pic.inscriptions.map((text,i)=>`<span lang="${['ru','en','ja'][i]}">${text}</span>`).join(' ');
    return `<span class="deck-inscription">${pic.title}<small>${words}</small></span>`;
  }
  if(isSinglePostcard(set))return `<span>${pic.title}</span><span class="mp-asset-links">${titleTags(locationPath(set))}</span>`;
  if(pic.group&&pic.title.length>14)return `<span title="${pic.title}">${pic.title}</span>`;
  if(pic.group&&pic.depicted?.length>1){
    const title=pic.printed&&!pic.depicted.some(id=>places.get(id).label===pic.printed)?pic.title+'　'+pic.printed:pic.title;
    return `<span>${title}</span><span class="mp-asset-links" aria-label="牌面地域">${placeTagsHTML(pic.depicted)}</span>`;
  }
  if(pic.group)return `<span>${pic.title}</span><span class="mp-asset-links">${titleTags([pic.group])}</span>`;
  if(!pic.depicted?.length)return pic.printed||pic.title;
  const name=pic.depicted.some(id=>places.get(id).label===pic.title)?'':`<span>${pic.title}</span>`;
  return `${name}<span class="mp-asset-links" aria-label="牌面地域">${placeTagsHTML(pic.depicted)}</span>`;
}

function placePath(ids){
  return ids.map(id=>{
    const {label,href}=places.get(id);
    return [label,href,id];
  });
}
function locationPath(set){
  if(!set.locations?.length)return set.place?[set.place]:[];
  return placePath(set.continent?[set.continent,...set.locations]:set.locations);
}

function subjectTags(set,compact=false){
  const tags=compact?compactTags:titleTags;
  const main=locationPath(set);
  const extra=(set.subjectPlaces||[]).filter(id=>!set.locations?.includes(id));
  const subject=set.subject?tags([set.subject]):'';
  if(compact&&main.length)return subject+tags(main);
  return subject+tags(main)+extra.map(id=>tags(placePath([id]))).join('');
}

function creditName(name){
  const href=wopcAuthority(name);
  return href?sourceLink(name,href):name;
}

function maker([role,ids=[],name],links){
  const places=ids.length?`<span class="mp-asset-links">${titleTags(placePath(ids))}</span>`:'';
  return [role,`<span class="deck-maker">${places}${name?'<span>'+(links?creditName(name):name)+'</span>':''}</span>`];
}

function credits(set){
  const publisher=set.publisher?[[set.publisherRole||'发行',set.publisherPlaces,set.publisher]]:[];
  return [...publisher,...(set.makers||[])];
}

function imprintFields(set,links=false){
  return [...credits(set).map(entry=>maker(entry,links)),
    ...(set.topics||[]).filter(t=>t.role).map(t=>[t.role,links&&t.role==='品牌'?topicLink(t):t.label]),
    ['设计',links?creditName(set.designer):set.designer],['绘者',set.illustrator],['年代',set.year]
  ].filter(([,value])=>value);
}

function imprint(set){
  const fields=imprintFields(set);
  if(!fields.length)return '';
  return `<dl class="deck-imprint" aria-label="制作与发行">${fields.map(([role,value])=>
    `<div><dt>${role}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

const siteFor=entry=>entry.site||(entry.source?.startsWith(wopcSite.url)?wopcSite:null);
function sourceSidebar(entry){
  const site=siteFor(entry);
  if(!site)return '';
  const by=entry.excerptBy?entry.excerptBy+'，':'';
  return `<template data-source-site><div class="rm-toc-site">
    <div class="rm-source-identity">
      <a class="rm-site-brand" href="${researchEntryHref(site)}"><img src="${site.logo}" alt="${site.title}"></a>
      <div class="rm-site-citations"><small>${by}<cite>${entry.title}</cite></small></div>
    </div>
    <div class="rm-source-actions"><a class="rm-site-original" href="${entry.source}" target="_blank" rel="noopener noreferrer">查看原文</a></div>
  </div></template>`;
}
function metadata(set){
  const source=sourceLink(set.credit,set.source);
  const fields=set.author?[['署名',set.author],['年代',set.year],['图像来源',source],['来源标注','公有领域']]:
    set.scans?[['系列',set.series+' <span lang="ru">'+set.original+'</span>'],...imprintFields(set),['收录','橙版 18 枚，另附蓝版卡累利阿'],['蓝版原文',source+' · 2014-04-23'],['图像来源',sourceLink('Филумения',set.scans)]]:
    [['主题',`<span class="mp-asset-links">${subjectTags(set)}${topicTags(set)}</span>`],
      ...imprintFields(set,true),['全套',set.pack],
      ['系列',set.seriesName],['编号',set.number],...(set.facts||[]),['图文来源',source]].filter(([,value])=>value);
  const sourceStart=fields.length-(set.scans||set.author?2:1);
  for(const [label,name,url] of set.references||[])fields.push([label,sourceLink(name,url)]);
  if(set.reading){
    const [id,label]=set.reading,doc=set.extras.find(p=>p.id===id);
    fields.push([label,sourceLink(doc.title,doc.originalUrl)]);
  }
  return `<dl class="ich-facts deck-facts" aria-label="元数据">${fields.map(([k,v],i)=>`<dt${i===sourceStart?' class="deck-source-start"':''}>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}


const isSinglePostcard=set=>set.category?.id==='postcards'&&!set.postcardSeries;
const postcards=cardSets.filter(isSinglePostcard);
const covers=cardSets.filter(s=>s.postalCover).sort((a,b)=>b.year.localeCompare(a.year));
const editions=cardSets.filter(s=>s.postcardSeries);
const princeCard={views:[{width:695,height:1024}],href:'#/asset/images-WW-RO-STOMFF-2065',
  cover:'/assets/research/stomff/photo.jpg',record:{title:'戴白色毛皮帽的尼古拉王子'},title:'尼古拉王子',accession:'34'};
const postcardCount=1+museumPostcards.length+postcards.length+editions.reduce((sum,set)=>sum+set.faces.length,0);
const cardGroups=cardCategories.map(category=>({category,sets:cardSets.filter(set=>set.category===category)}));
const categoryTags=set=>titleTags([['卡片',cardsHref],...(set.category?[[set.category.name,set.category.href]]:[])]);

function information(set){
  const info=set.excerpt?`<section data-ai-section="cards-${set.id}:edition" data-content-origin="original" data-origin-url="${set.source}">
        <h2>简介</h2>
        <blockquote class="entry-original" lang="en" cite="${set.source}">${set.excerpt}</blockquote>
        <p class="deck-credit" lang="en">${set.excerptBy}</p></section>
        ${set.rules?`<section data-ai-section="cards-${set.id}:rules"><h2>玩法</h2>
          <ol>${set.rules.map(([title,text])=>`<li><strong>${title}</strong>　${text}</li>`).join('')}</ol>
          ${set.variant?`<h3>变体玩法</h3><p>${set.variant}</p><p>${set.note}</p>`:''}
        </section>`:''}`:'';
  const citations=set.contextSources?.map(pic=>sourceLink('№ '+pic.id,pic.originalUrl)).join('、')||
    (set.site||set.plateCredits?sourceLink('图录',set.source):'');
  const context=set.context?`<section data-ai-section="cards-${set.id}:context">
    <h2>${set.context[0]}</h2><p>${set.context[1]}${citations?` <sup>${citations}</sup>`:''}</p></section>`:'';
  return metadata(set)+(info||context?`<div class="deck-text">${info}${context}</div>`:'');
}

export function mountCardEditors(root,signal,allowed){
  Promise.resolve(allowed).then(async canEdit=>{
    if(!canEdit||signal.aborted||!root.querySelector('[data-card-edit]'))return;
    const {attachCardEditors}=await import('./card-picture-editor.js');
    if(!signal.aborted)attachCardEditors(root,signal,cardPicture,coverHTML);
  });
}

// Loose prints share a reel. Paired address sides travel with their fronts.
function albumRows(set){
  if(!set||isSinglePostcard(set))return postcards.map(set=>({set,pic:set.faces[0]}));
  return set.images.filter(pic=>!pic.pairedWith).map(pic=>({set,pic}));
}
function postcardShelf(rows){
  return `<h2 class="deck-group">套系</h2><div class="deck-list deck-series">${editions.map(packet).join('')}</div>
    <h2 class="deck-group">散张</h2>
    <div class="deck-grid deck-postcards">${rows.map(print).join('')}${museumPostcards.map(museumTile).join('')}${museumTile(princeCard)}</div>`;
}

function countDot(value,unit){
  const label='收录 '+value+' '+unit;
  return `<span class="deck-count" aria-label="${label}" title="${label}">${value}</span>`;
}

function coverHTML(set,parts){
  const [lead,...samples]=parts;
  const front=samples.pop();
  return `<div class="deck-cover" data-cover-set="${set.id}">${cardPicture(lead,false,true)}${samples.map(pic=>`<span>${cardPicture(pic,false,true)}</span>`).join('')}<span class="deck-front"><span class="deck-art">${cardPicture(front,false,true)}${countDot(set.faces.length,'张')}</span></span></div>`;
}

function packet(set){
  const origin=credits(set).find(([,ids])=>ids?.length);
  const line=origin?`<small class="deck-origin"><span>${origin[0]}</span>${compactTags(placePath(origin[1]))}</small>`:'';
  return `<div data-card-edit="${set.coverParts[0].key}"><a href="${set.href}">
    ${coverHTML(set,set.coverParts)}
    <strong>${set.title}</strong><small>${subjectTags(set,true)}</small>${line}
  </a></div>`;
}

function print({set,pic},index){
  const single=isSinglePostcard(set);
  const name=single?compactTags(locationPath(set)):pic.printed||pic.title;
  const wide=pic.rect&&pic.rect[2]>pic.rect[3]*.9;
  const ratio=wide?pic.rect[2]+'/'+pic.rect[3]:pic.ratio;
  return `<div data-card-edit="${pic.key}"><a href="${single?set.href:pic.href}" data-open-plate="${index}" aria-label="放大${pic.title}" aria-haspopup="dialog">
    <span class="deck-print"${ratio?' data-print-ratio="'+ratio+'"':''}>${cardPicture(pic,false,true)}</span><span class="deck-label">${name}</span>
  </a></div>`;
}

function sizeAxis(size){
  return `<label class="deck-size" title="调整每行陈列数量">${lineIcon('grid')}<input aria-label="每行列数" type="range" min="1" max="12" step="1" value="${size}"><output>${size} 列</output></label>`;
}

function directory(){
  const shelves=cardGroups.map(({category,sets})=>{
    const playing=category.id==='playing';
    const content=playing?`<div class="deck-list">${sets.map(packet).join('')}</div>`:postcardShelf(albumRows());
    return `<nav class="deck-shelf" aria-label="${category.name}">
      <h2><a href="${category.href}">${category.name}${countDot(playing?sets.length:postcardCount,playing?'套':'张')}${lineIcon('chevron-right')}</a></h2>
      ${content}</nav>`;
  });
  for(const set of cardSets.filter(s=>!s.category)){
    shelves.push(`<nav class="deck-shelf deck-direct" aria-label="${set.title}">
      <h2><a href="${set.href}">${set.title}${countDot(set.faces.length,'枚')}<small>${set.series}</small>${lineIcon('chevron-right')}</a></h2>
      <div class="deck-samples">${set.faces.slice(0,8).map(pic=>`<div data-card-edit="${pic.key}"><a href="${pic.href}" aria-label="${pic.title}">${cardPicture(pic)}</a></div>`).join('')}</div>
    </nav>`);
  }
  return `<h1 class="image-heading">卡片</h1><div class="image-toolbar">${imageNavigation(cardsHref)}</div>${shelves.join('')}`;
}

// The suited packs include regional suits and decks with fewer than 52 cards.
// Classify the dedicated games by edition, independently of their subject tags.
const playGroups=[
  ['拼人牌',['golly-misfitz','many-folk-misfitz','national-misfitz']],
  ['四联牌',['trachten-quartett','kostuum-kwartet']],
  ['家庭牌',['happy-families']],
  ['教育游戏牌',['nationalities']],
  ['扑克牌']
];

function byPlay(sets){
  const groups=playGroups.map(([title])=>({title,items:[]}));
  for(const set of sets){
    const index=playGroups.findIndex(([,ids])=>!ids||ids.includes(set.id));
    groups[index].items.push(set);
  }
  return `<div class="deck-list deck-by-play">${groups.filter(group=>group.items.length).map(({title,items})=>
    `<section class="deck-game">
      <h2 class="deck-group" data-toc-title="${title}">${title}${countDot(items.length,'套')}</h2>
      ${items.map(packet).join('')}
    </section>`).join('')}</div>`;
}

function intro(){
  return `<aside class="deck-intro" data-ai-section="cards-playing:intro" data-content-origin="translation">
    <h2>引言</h2>
    <p lang="zh-Hans">${playingIntro.translation}</p>
    <figure lang="en"><blockquote cite="${playingIntro.source}">${playingIntro.text}</blockquote>
      <figcaption>${sourceLink('The World of Playing Cards, '+playingIntro.title,playingIntro.source)}</figcaption>
    </figure>
  </aside>`;
}

function topicLink({name,label,href}){
  return `<a class="ap-bookmark-tag" href="${href}" target="_blank" rel="noopener noreferrer" title="${name}（The World of Playing Cards）">${label}</a>`;
}

function topicTags(album){
  const locations=locationPath(album).map(([label])=>label);
  return (album.topics||[]).filter(t=>!t.role&&!locations.includes(t.label)).map(topicLink).join('');
}

function faceGrid(rows){
  let html='',offset=0;
  while(offset<rows.length){
    const group=rows[offset].pic.group;
    let end=offset+1;
    while(end<rows.length&&rows[end].pic.group===group)end++;
    if(group)html+=`<h2 class="deck-group">${group}</h2>`;
    html+=`<div class="deck-grid">${rows.slice(offset,end).map((item,i)=>print(item,offset+i)).join('')}</div>`;
    offset=end;
  }
  return html;
}

function shelf(category,set,rows){
  const album=set&&!isSinglePostcard(set)?set:null;
  const packets=!album&&category?.id==='playing';
  const sets=cardGroups.find(group=>group.category===category)?.sets;
  const count=countDot(packets?sets.length:album?.faces.length||postcardCount,packets?'套':album?.scans?'枚':'张');
  const name=album?.title||category.name;
  const size=packets?4:album?.columns|| (album?.scans?9:album?.faces.length===16?8:album?6:4);
  const doc=album?.reading&&album.extras.find(p=>p.id===album.reading[0]);
  const reading=doc?`<a class="deck-reading" href="${doc.href}" data-open-document="${album.images.indexOf(doc)}" title="${doc.title}" aria-haspopup="dialog">${lineIcon('book-2')}<span>${album.reading[1]}</span></a>`:'';
  const controls=album?`<button type="button" class="deck-info-toggle" aria-expanded="false" aria-controls="deck-info" title="著录与来源">${lineIcon('info-circle')}<span>资料</span></button>`:'';
  const header=`<header class="deck-heading">
    <h1>${name}</h1>${count}
    ${album?`<div class="mp-asset-links">${categoryTags(album)}<span class="deck-role">主题</span>${subjectTags(album)}${topicTags(album)}</div>`:''}
    <div class="deck-options">${sizeAxis(size)}${reading}${controls}</div></header>`;
  if(packets)return header+sourceSidebar(playingIntro)+intro()+byPlay(sets);
  if(!album)return header+postcardShelf(rows);
  const n=album.faces.length;
  return header+imprint(album)+sourceSidebar(album)+`<aside class="deck-info" id="deck-info" hidden>${information(album)}</aside>
    <div data-deck="${album.id}" class="deck-view${album.scans?' deck-labels':''}">
      ${faceGrid(rows.slice(0,n))}
      ${rows.length>n?`<nav class="deck-strip deck-extras" aria-label="${album.scans?'异版':'随附资料'}">
        <strong>${album.scans?'异版':'随附资料'}</strong>${rows.slice(n).map((row,i)=>print(row,i+n)).join('')}</nav>`:''}
    </div>`;
}

function lightbox(rows,index){
  const row=rows[index],{set,pic}=row;
  const single=isSinglePostcard(set);
  const button=(action,name,icon)=>`<button type="button" data-action="${action}" aria-label="${name}" title="${name}">${lineIcon(icon)}</button>`;
  return `<dialog class="deck-zoom" aria-label="卡片灯箱">
    <div class="deck-bar">
      <span class="deck-context">${single?'<span class="mp-asset-links">'+categoryTags(set)+'</span>':set.title}</span>
      <span class="deck-index" aria-live="polite">${index+1} / ${rows.length}</span>
      <div class="deck-actions">
      <button type="button" data-action="compare" aria-pressed="false" title="固定当前图，与另一张对照查看">对照</button>
      <button type="button" data-action="info" aria-expanded="false" aria-controls="plate-info" title="著录与来源" aria-label="著录与来源">${lineIcon('info-circle')}</button>
      <button type="button" data-action="expand" aria-pressed="false" title="最大化预览" aria-label="最大化预览">${lineIcon('maximize')}${lineIcon('minimize')}</button>
      <button type="button" data-action="close" title="关闭" aria-label="关闭" autofocus>${lineIcon('x')}</button>
      </div>
    </div>
    <div class="deck-body">
      <div class="deck-pair">
        <figure class="deck-focus">
          <div class="deck-stage" data-card-edit="${pic.key}"><button class="deck-main" aria-label="放大${pic.title}">${cardPicture(pic)}</button></div>
          <figcaption aria-live="polite">${caption(row)}</figcaption>
        </figure>
      </div>
      <aside class="deck-info" id="plate-info" hidden>${single?metadata(set):''}</aside>
    </div>
    <nav class="deck-film" aria-label="逐张浏览">
      ${button('prev','上一张','chevron-left')}
      <div class="deck-reel">${rows.map(({pic},i)=>`<button type="button" data-thumb="${i}" aria-label="${pic.title}"${i===index?' aria-current="true"':''}>${cardPicture(pic,false,true)}</button>`).join('')}</div>
      ${button('next','下一张','chevron-right')}
    </nav>
  </dialog>`;
}

export function cardView(params,{canEditPictures=false}={}){
  if(params.get('topic')==='first-day-covers')return firstDayCovers(params);
  const museumCard=museumPostcards.find(row=>'limis-'+row.record.id===params.get('set'));
  if(museumCard)return limisEntry(museumCard);
  const set=cardSets.find(s=>s.id===params.get('set'));
  const category=set?set.category:cardCategories.find(c=>c.id===params.get('category'));
  if(set?.postalCover)return postalEntry(set);
  const album=set&&!isSinglePostcard(set)?set:null;
  const home=!set&&!category;
  const trail=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  if(!home)trail.push(['卡片',cardsHref]);
  if(album&&category)trail.push([category.name,category.href]);
  const heading=breadcrumbHTML(...trail,album?.title||category?.name||'卡片');
  const rows=!set&&category?.id==='playing'?[]:albumRows(set);
  const requested=params.get('plate');
  const initialBack=album?.extras.find(p=>p.pairedWith&&p.id===requested);
  const start=rows.findIndex(row=>row.set===set&&(isSinglePostcard(set)||row.pic.id===(initialBack?.pairedWith||requested)));
  const index=start<0&&album&&requested?rows.findIndex(({pic})=>pic.sheet!=null&&String(pic.sheet)===requested):start;
  const gridHref=home?cardsHref:album?.href||category.href;
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css">
    <section class="ap-image-library deck-page deck-directory">${heading}
    ${home?directory():shelf(category,set,rows)}
    ${rows.length?lightbox(rows,Math.max(0,index)):''}</section>`,mount(root,signal){
      const page=root.querySelector('.deck-page');
      if(!page)return;
      let editing=new AbortController();
      signal.addEventListener('abort',()=>editing.abort(),{once:true});
      const editors=()=>mountCardEditors(page,editing.signal,canEditPictures);
      page.addEventListener('wiki-view-change',({detail})=>{
        editing.abort();
        editing=new AbortController();
        canEditPictures=detail.canEdit;
        page.querySelectorAll('.card-tools,[data-pick-cover]').forEach(node=>node.remove());
        editors();
      },{signal});
      mountAlbum(page,signal,{rows,index,gridHref,caption,metadata,cardPicture,placeTags,editors,initialBack});
      editors();
    }};
}

function firstDayCovers(params){
  const selected=covers.find(c=>c.coverId===params.get('cover'));
  if(selected)return postalEntry(selected);
  const trail=breadcrumbHTML(['服饰图鉴','#/assets'],['影像',imageLibraryHref],'首日封');
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css">
    <section class="ap-image-library stamp-album">${trail}
    <div class="image-toolbar">${imageNavigation(fdcHref)}</div>
    <h1 class="fdc-heading">首日封 ${countDot(covers.length,'封')}</h1>
    <div class="fdc-gallery">${covers.map(set=>`<a href="${set.href}">
      <span class="plate-mount">${cardPicture(set.faces[0])}</span>
      <strong>${set.title}</strong><small>${set.place[0]} · ${set.year}</small>
    </a>`).join('')}</div></section>`,mount(){}};
}

function postalEntry(set){
  const pic=set.faces[0];
  const trail=breadcrumbHTML(['服饰图鉴','#/assets'],['影像',imageLibraryHref],[set.category.name,set.category.href],set.title);
  const museum=set.coverId==='lt-2015';
  const ref={author:museum?'A. Navickienė':set.credit,title:set.original,url:set.source,language:'lt',figure:museum?'VDKM S 26337/2':'',accessed:'2026-12-30'};
  const citation=webReference(ref);
  const rows=museum?sheetRegions:set.numbers.map(number=>{
    const stamp=stamps.find(s=>s.number===number);
    return {stamp:stamp.href,image:stamp.cover,name:stamp.title.split('——').at(-1)};
  });
  const cells=rows.map(r=>`<div><a href="${r.stamp}"><img src="${r.image}" alt="${r.name}邮票"></a>
    <a class="wiki-link" href="${r.href||r.stamp}">${r.name}</a></div>`).join('');
  const annual=Number(set.year.slice(0,4));
  const catalogue=annual<2000?'https://www.post.lt/sites/default/files/filatelija/'+annual+'.pdf#page=1':'';
  const region=set.districts?.[0];
  const festival=set.numbers?.includes('LT016.2014');
  const note='封面贴有《2015年——民族志区域年》小全张，盖维尔纽斯首日戳。';
  const facts=museum?`
        <dt>馆藏号</dt><dd><a class="wiki-link" href="${set.source}" target="_blank" rel="noopener noreferrer"><code class="archive-badge">VDKM S 26337/2</code></a></dd>
        <dt>收藏机构</dt><dd><a class="wiki-link" href="#/research/item/vdkm">维陶塔斯大帝战争博物馆</a></dd>
        <dt>类型</dt><dd>首日封（无预印邮资符志）</dd>
        <dt>编号</dt><dd>FDC 2015–11</dd><dt>首日邮戳</dt><dd>维尔纽斯 · ${set.year}</dd>
        <dt>设计</dt><dd>${set.designer}</dd><dt>印量</dt><dd>900 封</dd>
        <dt>尺寸</dt><dd>16.3 × 11.3 cm</dd><dt>印制</dt><dd>铜版纸，彩色胶印</dd>
        <dt>正面图像</dt><dd>${sourceLink('LIMIS 馆藏原图',set.source)}</dd>
`:`
        <dt>发行者</dt><dd>立陶宛邮政 · <i lang="lt">Lietuvos paštas</i></dd>
        <dt>发行日期</dt><dd>${set.year}</dd>
        ${region?`<dt>民族志区域</dt><dd><a class="wiki-link" href="${region.href}">${region.name}</a></dd>`:''}
        ${festival?'<dt>世界非遗名录</dt><dd><a class="wiki-link" href="#/research/techniques/element/00087">波罗的海歌舞庆典</a></dd>':''}
        <dt>正面图像</dt><dd>${sourceLink('立陶宛邮政',set.source)} · ${pic.width} × ${pic.height} 像素${pic.width<400?'（目录小图）':''}</dd>`;
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css">
    <article class="ich-page stamp-album postal-entry">${trail}
    <header class="ap-detail-heading"><div class="ap-heading-copy"><div class="ap-title-row">
      <h1 class="page-title"><span data-entry-title>${set.title}</span>${additionalNames(set.title,[{lang:'lt',text:set.original}],{inline:true})}</h1>
    </div><div class="mp-asset-links">${titleTags([['影像',imageLibraryHref],['首日封',fdcHref]])}${titleTags(region?districtPath(region):locationPath(set))}</div></div></header>
    <div class="stamp-issue"><div class="stamp-detail">
      <button class="stamp-zoom" type="button" aria-haspopup="dialog" aria-label="放大首日封正面">${pic.width<400?`<span class="fdc-small" style="--scan-width:${pic.width}px">${cardPicture(pic)}</span>`:cardPicture(pic)}</button>
      <dl class="ich-facts">${facts}</dl></div></div>
    ${rows.length?`<section data-ai-section="cards-${set.id}:sheet"><h2>贴用邮票</h2>
      ${museum?`<p>${note}${paragraphNote(set.id+'-sheet',ref,note)}</p>`:''}
      <div class="postal-strip">${cells}</div></section>
      <template data-source-site><div class="rm-toc-site postal-list"><small>贴用邮票</small>
        ${rows.map(r=>`<a href="${r.stamp}"><img src="${r.image}" alt=""><b>${r.name}</b></a>`).join('')}
      </div></template>`:''}
    <section data-ai-section="cards-${set.id}:sources"><h2>参考资料</h2><ol><li>${citation}${museum?' · <a class="wiki-link" href="#/research/item/limis">LIMIS</a>':''}</li>
      ${catalogue?`<li>${sourceLink('立陶宛邮政 · '+annual+' 年邮票图录，第 1 页',catalogue)}</li>`:''}</ol></section>
    </article>`,mount(root,signal){
      const zoom=root.querySelector('.stamp-zoom');
      zoom.addEventListener('click',()=>openImageReader({thumbs:[zoom.querySelector('img')],trigger:zoom,signal}),{signal});
      refreshFootnotes(root);
    }};
}
