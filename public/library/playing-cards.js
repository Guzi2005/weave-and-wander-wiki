import {cardsHref,imageLibraryHref,imageNavigation} from './image-navigation.js';
import {externalLinkMark} from './external-link.js';
import {breadcrumbHTML} from './breadcrumb.js';

export const cardSets=[{
  id:'golly-misfitz',title:'Golly Misfitz',year:'约 1905–1908 年',place:'英国',city:'伦敦',cityId:'city-gb-london',region:'world-826',
  publisher:'C. W. Faulkner & Co., Ltd.',
  source:'https://www.wopc.co.uk/uk/faulkner/golly-misfitz',
  description:'这套牌把漫画人物画成一排排玩偶，供大人和孩子一起拼配。C. W. Faulkner 曾在约 1905 至 1908 年间发行多个版本，设计者不详。',
  rules:[
    ['准备与发牌','人数不限。每人领 12 枚筹码，先交 5 枚到公共池。选出发牌人，从其左手边的玩家开始，每次每人发一张。发完半副牌就停，把余牌放在桌子中央作摸牌堆。'],
    ['拼成人物','发牌人左手边的玩家先出一张头部牌。若手里没有，就从余牌中摸一张。仍不能出牌时，向左轮到下一位持有头部牌的玩家。接下来，持有同一人物躯干牌的人把它接在头下，再由持有相配双腿牌的人接上双腿。放下双腿的人收走这三张牌，牌面朝下放在自己面前，算赢一墩。'],
    ['下一墩与整套手牌','刚赢一墩的人可以再出一张头部牌。若没有，便向左轮到下一位有头部牌的人。手里已集齐同一人物三张牌的玩家，可以与其他玩家换牌，也可以把整组牌面朝下放在自己面前，记一墩，从公共池取 5 枚筹码。'],
    ['奖惩','每出一张头部牌，从公共池取 3 枚筹码。每拼完一个人物赢得一墩，取 5 枚。因没有合适的牌而停出一轮，须交 1 枚并摸一张牌。有合适的牌却放过自己的回合，交 1 枚。出错牌，交 2 枚。罚交的筹码都放进公共池。'],
    ['补充筹码','公共池在牌局中用尽时，每人再交 5 枚筹码。'],
    ['胜负','只要有一人出完手牌，牌局立即结束。赢墩最多的人收走公共池里的全部筹码。若有多人并列第一，由他们平分池中筹码。']
  ],
  variant:'只替换第 2 条。起手仍从发牌人左侧开始。有人出头部牌后，下家即使有相配的躯干牌，也可以另出一张头部牌，摆在原来那张旁边。往后的玩家也能这样另起一个人物，既免去停出的罚金，又可领 3 枚筹码。桌上可以同时拼几个人物，每个人物都须先有头和躯干，才能接上双腿。赢墩与奖惩仍按第 3、4 条办理。',
  note:'说明书末尾另注明，也可以在开局时把整副牌发完。',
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
    [3,5,'日本',399,849,397,840],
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
      <div class="mp-asset-links">
        <a class="ap-bookmark-tag" href="${cardsHref}">卡牌</a>
        <a class="ap-bookmark-tag ap-community-tag" data-tag-id="${set.region}" href="#/region/${set.region}">${set.place}</a>
        <span class="ap-bookmark-tag ap-community-tag" data-tag-id="${set.cityId}">${set.city}</span>
      </div>
    </div></header>
    <dl class="ich-facts ap-entry-metadata ap-sampler-facts" aria-label="元数据" data-toc-title="著录项">
      <dt>发行</dt><dd>${set.publisher}</dd><dt>发行地</dt><dd>${set.city}</dd>
      <dt>年代</dt><dd>${set.year}</dd><dt>图文来源</dt><dd>The World of Playing Cards <a class="deck-source" href="${set.source}" target="_blank" rel="noopener" title="打开来源网页" aria-label="打开来源网页">${externalLinkMark(set.source).trim()}</a></dd>
    </dl>
    <div class="deck-view">
      <figure class="deck-stage"><button class="deck-main" aria-label="放大${current.title}">
        ${set.images.map(pic=>`<span class="deck-layer" data-plate="${pic.id}" aria-hidden="${pic!==current}">${cardPicture(pic)}</span>`).join('')}
      </button>
        <figcaption>${current.title}</figcaption>
      </figure>
      <dialog class="deck-zoom" aria-label="${current.title}"><button aria-label="关闭">×</button>${cardPicture(current)}</dialog>
      <div>
        <nav class="deck-strip" aria-label="服饰牌面">${strip(set.faces)}</nav>
        <nav class="deck-strip deck-extras" aria-label="随附资料">${strip(set.extras)}</nav>
        <section data-ai-section="cards-${set.id}:edition"><h2>版本</h2><p>${set.description}</p></section>
        <section data-ai-section="cards-${set.id}:rules"><h2>玩法</h2>
          <ol>${set.rules.map(([title,text])=>`<li><strong>${title}</strong>　${text}</li>`).join('')}</ol>
          <h3>变体玩法</h3><p>${set.variant}</p><p>${set.note}</p>
        </section>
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
        label.textContent=pic.title;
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
