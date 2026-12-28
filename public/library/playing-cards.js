import {cardsHref,imageLibraryHref,imageNavigation} from './image-navigation.js';
import {breadcrumbHTML} from './breadcrumb.js';

export const cardSets=[{
  id:'golly-misfitz',title:'Golly Misfitz',year:'约 1905–1908 年',place:'英国',city:'伦敦',region:'world-826',
  publisher:'C. W. Faulkner & Co., Ltd.',author:'Rex Pitts',updated:'2022-11-17',
  source:'https://www.wopc.co.uk/uk/faulkner/golly-misfitz',
  description:'先出人物的头部，再依次接上相配的躯干和双腿。放下双腿的玩家收走这三张牌，记作一墩。',
  locator:'Rules §2',
  // Coordinates in the unscaled scans, measured per figure to account for skew.
  sheets:[1725,1725,1689,1706],
  faces:[
    [1,3,'苏格兰男孩',795,0,405,855],
    [1,5,'瑞士',401,856,391,869],
    [1,6,'土耳其',797,857,403,868],
    [2,3,'荷兰',801,0,399,861],
    [2,4,'布列塔尼农妇',0,862,408,863],
    [2,5,'缅甸',411,863,395,862],
    [2,6,'中国',809,864,391,861],
    [3,5,'日本题材',399,849,397,840],
    [3,6,'北美原住民题材',801,854,399,835],
    [4,2,'布洛涅女孩',400,0,394,853],
    [4,4,'挪威',0,854,394,852]
  ],
  featured:['1-3','4-4','2-4'],
  plates:[['box','牌盒'],['back','牌背'],['rules','规则']]
}].map(set=>{
  const href=cardsHref+'&set='+set.id;
  const image=(id,title,file=id)=>({
    id,title,cover:'/assets/research/cards/'+set.id+'/'+file+'.jpg',href:href+'&plate='+id
  });
  const faces=set.faces.map(([sheet,slot,title,x,y,w,h])=>({
    ...image(sheet+'-'+slot,title,sheet),sheet,slot,rect:[x,y,w,h],height:set.sheets[sheet-1]
  }));
  const extras=set.plates.map(([id,title])=>image(id,title));
  return {...set,href,faces,extras,images:[...faces,...extras]};
});

// Keep the archive scans intact. Every view, including the image index, uses the same pixel window.
export function cardPicture(pic,preview=false){
  if(!pic.rect)return `<img src="${pic.cover}" alt="${pic.title}">`;
  const [x,y,w,h]=pic.rect;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${preview?360:'100%'}" role="img" aria-label="${pic.title}">
    <svg width="${w}" height="${h}" overflow="hidden"><image x="-${x}" y="-${y}" href="${pic.cover}" width="1200" height="${pic.height}"/></svg></svg>`;
}
function deckCover(set){
  return `<div class="deck-cover">${cardPicture(set.extras.find(p=>p.id==='box'))}${set.featured.map(id=>
    `<span>${cardPicture(set.faces.find(p=>p.id===id))}</span>`).join('')}</div>`;
}

const caption=pic=>pic.title+(pic.sheet?` · 图版 ${pic.sheet} 第 ${pic.slot} 位`:'');

export function cardView(params){
  const set=cardSets.find(s=>s.id===params.get('set'));
  const trail=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  const heading=set?breadcrumbHTML(...trail,['卡牌',cardsHref],set.title):breadcrumbHTML(...trail,'卡牌');
  const requested=params.get('plate');
  const plate=set?.images.find(pic=>pic.id===requested)||set?.faces.find(pic=>String(pic.sheet)===requested);
  const strip=images=>images.map(pic=>`<a href="${pic.href}" ${pic===current?'aria-current="true"':''}><span class="deck-thumb">${cardPicture(pic)}</span><span>${pic.title}</span></a>`).join('');
  const current=plate||set?.images[0];
  const html=set?`
    <header class="ap-detail-heading"><div class="ap-heading-copy">
      <h1>${set.title}</h1>
      <div class="mp-asset-links"><a class="ap-bookmark-tag ap-community-tag" href="#/region/${set.region}">${set.place}</a></div>
    </div></header>
    <dl class="ich-facts ap-entry-metadata ap-sampler-facts" aria-label="元数据" data-toc-title="著录项">
      <dt>发行</dt><dd>${set.publisher}</dd><dt>发行地</dt><dd>${set.city}</dd>
      <dt>年代</dt><dd>${set.year}</dd><dt>图文来源</dt><dd>The World of Playing Cards <a class="deck-source" href="${set.source}" target="_blank" rel="noopener" title="打开来源网页" aria-label="打开来源网页"><img src="/library/icons/tabler/world.svg" width="16" height="16" alt=""></a></dd>
      <dt>来源作者</dt><dd>${set.author}</dd><dt>来源更新</dt><dd>${set.updated}</dd>
    </dl>
    <div class="deck-view">
      <figure class="deck-stage"><button class="deck-main" aria-label="放大${current.title}">
        ${set.images.map(pic=>`<span class="deck-layer" data-plate="${pic.id}" aria-hidden="${pic!==current}">${cardPicture(pic)}</span>`).join('')}
      </button>
        <figcaption>${caption(current)}</figcaption>
      </figure>
      <dialog class="deck-zoom" aria-label="${current.title}"><button aria-label="关闭">×</button>${cardPicture(current)}</dialog>
      <div>
        <nav class="deck-strip" aria-label="服饰牌面">${strip(set.faces)}</nav>
        <nav class="deck-strip deck-extras" aria-label="随附资料">${strip(set.extras)}</nav>
        <section data-ai-section="cards-${set.id}:rules"><h2>玩法</h2><p>${set.description}</p><small><a href="${set.images.find(pic=>pic.id==='rules').href}">${set.locator}</a></small></section>
      </div>
    </div>`:`<div class="deck-list">${cardSets.map(s=>`<a href="${s.href}">${deckCover(s)}<strong>${s.title}</strong><small>${s.place} · ${s.year}</small></a>`).join('')}</div>`;
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/playing-cards.css">
    <article class="ap-image-library deck-page">${heading}
    ${set?'':`<h1 class="image-heading">卡牌</h1><div class="image-toolbar">${imageNavigation(cardsHref)}</div>`}${html}</article>`,mount(root,signal){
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
        const picture=thumb.querySelector('.deck-thumb').firstElementChild;
        layers.forEach((layer,i)=>layer.setAttribute('aria-hidden',String(set.images[i]!==pic)));
        main.setAttribute('aria-label','放大'+pic.title);
        label.textContent=caption(pic);
        dialog.lastElementChild.replaceWith(picture.cloneNode(true));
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
