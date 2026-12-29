import {titleTags,compactTags} from './title-tags.js';
import {placeTags} from './place-tags.js';
import {joinBookmarks} from './bookmark-tags.js';
import {cardsHref,cardCategories,imageLibraryHref,imageNavigation} from './image-navigation.js';
import {externalLinkMark} from './external-link.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {cardSets} from './card-catalog.js';
export {cardSets};

let clipSequence=0;
// Keep the archive scans intact. Never apply the sheet window to an edited face.
export function cardPicture(pic,preview=false){
  const attrs=`data-card-image="${pic.key}"${preview?' data-preview':''}`;
  if(!pic.rect||pic.cover!==pic.original)return `<img ${attrs} src="${pic.cover}" alt="${pic.title}">`;
  const [x,y,w,h]=pic.rect;
  const clipId=pic.path?'card-cut-'+(++clipSequence):'';
  const clip=clipId?`<defs><clipPath id="${clipId}"><path d="${pic.path}"/></clipPath></defs><g clip-path="url(#${clipId})">`:'<g>';
  return `<svg ${attrs} viewBox="0 0 ${w} ${h}" width="100%" height="${preview?360:'100%'}" role="img" aria-label="${pic.title}">
    <svg width="${w}" height="${h}" overflow="hidden">${clip}<image x="-${x}" y="-${y}" href="${pic.cover}" width="${pic.width}" height="${pic.height}"/></g></svg></svg>`;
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

function caption(pic){
  if(!pic.depicted?.length)return pic.printed||pic.title;
  const name=pic.depicted.some(id=>places.get(id).label===pic.title)?'':`<span>${pic.title}</span>`;
  return `${name}<span class="mp-asset-links" aria-label="牌面地域">${placeTagsHTML(pic.depicted)}</span>`;
}

function locationPath(set){
  return set.locations?.length?set.locations.map(id=>{
    const {label,href}=places.get(id);
    return [label,href,id];
  }):set.place?[set.place]:[];
}

function metadata(set){
  const source=sourceLink(set.credit,set.source);
  const fields=set.author?[['署名',set.author],['年代',set.year],['图像来源',source],['来源标注','公有领域']]:
    set.scans?[['系列',set.series+' <span lang="ru">'+set.original+'</span>'],['年代',set.year],['橙版','巴尔瑙尔火柴厂 · 18 枚'],['蓝版','鲍里索夫联合厂 · 卡累利阿'],['蓝版原文',source+' · 2014-04-23'],['图像来源',sourceLink('Филумения',set.scans)]]:
    [[set.publisherRole||'发行',set.publisher],[set.publisherRole==='印制'?'印制地':set.publisherRole?'委托地':'发行地',`<span class="mp-asset-links" aria-label="发行地">${placeTagsHTML([set.region,set.cityId].filter(Boolean))}</span>`],
      ['系列',set.seriesName],['编号',set.number],['绘者',set.illustrator],['年代',set.year],['图文来源',source]].filter(([,value])=>value);
  return `<dl class="ich-facts ap-entry-metadata ap-sampler-facts" aria-label="元数据" data-toc-title="著录项">${fields.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}

function tile(set){
  const pic=set.extras.find(p=>p.id==='box')||set.faces[0];
  const cover=set.featured?`<div class="deck-cover" data-cover-set="${set.id}">${cardPicture(pic)}${set.featured.map(id=>
    `<span>${cardPicture(set.faces.find(p=>p.id===id))}</span>`).join('')}</div>`:
    `<div class="deck-sample">${cardPicture(pic)}</div>`;
  return `<div data-card-edit="${pic.key}"><a href="${set.href}">${cover}<strong>${set.title}</strong><small>${set.author?compactTags(locationPath(set)):set.series||set.place||''}<time>${set.year||''}</time></small></a></div>`;
}

function directory(category){
  const tabs=[{name:'全部卡片',href:cardsHref},...cardCategories];
  const list=cardSets.filter(s=>!category||category===s.category);
  // Direct entries precede the two categories on the unfiltered shelf.
  if(!category)list.sort((a,b)=>Number(!!a.category)-Number(!!b.category));
  return `<h1 class="image-heading">${category?.name||'卡片'}</h1>
    <div class="image-toolbar">${imageNavigation(cardsHref)}</div>
    <nav class="image-tabs deck-tabs" aria-label="卡片分类">${tabs.map(t=>`<a href="${t.href}"${(category?.href||cardsHref)===t.href?' aria-current="page"':''}>${t.name}</a>`).join('')}</nav>
    <div class="deck-list">${list.map(tile).join('')}</div>`;
}

function detail(set,current){
  const group=titleTags([['卡片',cardsHref],...(set.category?[[set.category.name,set.category.href]]:[])]);
  const strip=images=>images.map(pic=>`<div data-card-edit="${pic.key}"><a href="${pic.href}" ${pic===current?'aria-current="true"':''}><span class="deck-thumb">${cardPicture(pic)}</span><span>${pic.printed&&set.id==='trachten-quartett'?pic.printed:pic.title}</span></a></div>`).join('');
  const place=set.region?'':titleTags(locationPath(set));
  const info=set.description?`<section data-ai-section="cards-${set.id}:edition"><h2>版本</h2><p>${set.description}</p></section>
        ${set.rules?`<section data-ai-section="cards-${set.id}:rules"><h2>玩法</h2>
          <ol>${set.rules.map(([title,text])=>`<li><strong>${title}</strong>　${text}</li>`).join('')}</ol>
          ${set.variant?`<h3>变体玩法</h3><p>${set.variant}</p><p>${set.note}</p>`:''}
        </section>`:''}`:'';
  const other=set.author?cardSets.filter(s=>s.author&&s!==set):[];
  return `<header class="ap-detail-heading"><div class="ap-heading-copy">
      <h1>${set.title}</h1>
      <div class="mp-asset-links">${group}${place}</div>
    </div></header>
    ${set.author?'':metadata(set)}
    <div data-deck="${set.id}" class="deck-view ${set.author?'deck-postcard':set.scans?'deck-labels':''}">
      <figure class="deck-stage"><div data-card-edit="${current.key}"><button class="deck-main" aria-label="放大${current.title}">
        ${set.images.map(pic=>`<span class="deck-layer" data-plate="${pic.id}" aria-hidden="${pic!==current}">${cardPicture(pic)}</span>`).join('')}
      </button></div>
        ${set.author?'':`<figcaption aria-live="polite">${caption(current)}</figcaption>`}
      </figure>
      <dialog class="deck-zoom" aria-label="${current.title}"><button aria-label="关闭">×</button>${cardPicture(current)}</dialog>
      <div>
        ${set.author?metadata(set)+`<nav class="deck-related" aria-label="其他明信片">${other.map(tile).join('')}</nav>`:`
        <nav class="deck-strip" aria-label="${set.scans?'火柴盒贴纸':'服饰牌面'}">${strip(set.faces)}</nav>
        ${set.extras.length?`<nav class="deck-strip deck-extras" aria-label="${set.scans?'异版':'随附资料'}">${strip(set.extras)}</nav>`:''}
        ${info}`}
      </div>
    </div>`;
}

export function mountCardEditors(root,signal,allowed){
  Promise.resolve(allowed).then(async canEdit=>{
    if(!canEdit||signal.aborted||!root.querySelector('[data-card-edit]'))return;
    const {attachCardEditors}=await import('./card-picture-editor.js');
    if(!signal.aborted)attachCardEditors(root,signal,cardPicture);
  });
}

export function cardView(params,{canEditPictures=false}={}){
  const set=cardSets.find(s=>s.id===params.get('set'));
  const category=set?set.category:cardCategories.find(c=>c.id===params.get('category'));
  const trail=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  if(set||category)trail.push(['卡片',cardsHref]);
  if(set&&category)trail.push([category.name,category.href]);
  const heading=breadcrumbHTML(...trail,set?.title||category?.name||'卡片');
  const requested=params.get('plate');
  const current=set?.images.find(pic=>pic.id===requested)||set?.faces.find(pic=>String(pic.sheet)===requested)||set?.faces[0];
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/playing-cards.css">
    ${set?`<article class="ap-image-library deck-page">${heading}${detail(set,current)}</article>`:
      `<section class="ap-image-library deck-page deck-directory">${heading}${directory(category)}</section>`}`,mount(root,signal){
      mountCardEditors(root,signal,canEditPictures);
      const dialog=root.querySelector('.deck-zoom');
      if(!dialog)return;
      const view=root.querySelector('.deck-view');
      const main=view.querySelector('.deck-main');
      const label=view.querySelector('figcaption');
      const thumbs=[...view.querySelectorAll('.deck-strip a')];
      const layers=main.querySelectorAll('.deck-layer');
      let pending;
      // Keep the previous plate painted until the requested scan is decoded.
      view.addEventListener('click',async event=>{
        const link=event.target.closest('a');
        if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        const pic=set.images.find(item=>item.href===link.getAttribute('href'));
        if(!pic)return;
        event.preventDefault();
        pending=pic;
        const thumb=thumbs.find(item=>item.hash===pic.href);
        if(thumb.hasAttribute('aria-current'))return;
        const scan=new Image();
        scan.src=pic.cover;
        try{await scan.decode();}catch{return;}
        if(signal.aborted||pending!==pic)return;
        main.parentElement.dataset.cardEdit=pic.key;
        const restore=main.parentElement.querySelector('[data-card-restore]');
        if(restore)restore.hidden=pic.cover===pic.original;
        layers.forEach((layer,i)=>layer.setAttribute('aria-hidden',String(set.images[i]!==pic)));
        main.setAttribute('aria-label','放大'+pic.title);
        label.innerHTML=caption(pic);
        joinBookmarks(label,placeTags);
        dialog.lastElementChild.outerHTML=cardPicture(pic);
        dialog.setAttribute('aria-label',pic.title);
        for(const item of thumbs)item.removeAttribute('aria-current');
        thumb.setAttribute('aria-current','true');
        const url=new URL(location.href);
        const params=new URLSearchParams(url.hash.split('?')[1]);
        params.set('plate',pic.id);
        url.hash='/assets?'+params;
        history.replaceState(history.state,'',url);
      },{signal});
      main.addEventListener('click',()=>dialog.showModal(),{signal});
      dialog.addEventListener('click',()=>dialog.close(),{signal});
    }};
}
