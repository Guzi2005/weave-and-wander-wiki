import {cardsHref,imageLibraryHref,imageNavigation} from './image-navigation.js';
import {breadcrumbHTML} from './breadcrumb.js';

export const cardSets=[{
  id:'golly-misfitz',title:'Golly Misfitz',year:'约 1905–1908 年',place:'英国 · 伦敦',region:'world-826',
  publisher:'C. W. Faulkner & Co., Ltd.',author:'Rex Pitts',updated:'2022-11-17',
  source:'https://www.wopc.co.uk/uk/faulkner/golly-misfitz',
  description:'先出人物的头部，再依次接上相配的躯干和双腿。放下双腿的玩家收走这三张牌，记作一墩。',
  locator:'Rules §2',
  plates:[['box','牌盒'],['1','牌面 1'],['2','牌面 2'],['3','牌面 3'],['4','牌面 4'],['back','牌背'],['rules','规则']]
}].map(set=>{
  const href=cardsHref+'&set='+set.id;
  return {...set,href,images:set.plates.map(([id,title])=>({
    id,title,cover:'/assets/research/cards/'+set.id+'/'+id+'.jpg',href:href+'&plate='+id
  }))};
});

export function cardView(params){
  const set=cardSets.find(s=>s.id===params.get('set'));
  const trail=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  const heading=set?breadcrumbHTML(...trail,['卡牌',cardsHref],set.title):breadcrumbHTML(...trail,'卡牌');
  const plate=set?.images.find(pic=>pic.id===params.get('plate'));
  const current=plate||set?.images[0];
  const html=set?`
    <div class="mp-asset-links"><a class="ap-bookmark-tag" href="#/region/${set.region}">${set.place}</a></div>
    <div class="deck-view">
      <a class="deck-main" href="${current.cover}" target="_blank" rel="noopener"><img src="${current.cover}" alt="${current.title}"></a>
      <div>
        <dl class="ich-facts"><dt>发行</dt><dd>${set.publisher}</dd><dt>年代</dt><dd>${set.year}</dd></dl>
        <nav class="deck-strip" aria-label="套内图版">${set.images.map(pic=>`<a href="${pic.href}" ${pic===current?'aria-current="true"':''}><img src="${pic.cover}" alt=""><span>${pic.title}</span></a>`).join('')}</nav>
        <section data-ai-section="cards-${set.id}:rules"><h2>玩法</h2><p>${set.description}</p><small><a href="${set.images.find(pic=>pic.id==='rules').href}">${set.locator}</a></small></section>
        <footer>图文来源　<a href="${set.source}" target="_blank" rel="noopener">${set.author} · The World of Playing Cards</a><br>更新于 ${set.updated}</footer>
      </div>
    </div>`:`<div class="deck-list">${cardSets.map(s=>`<a href="${s.href}"><img src="${s.images[0].cover}" alt=""><strong>${s.title}</strong><small>${s.place} · ${s.year}</small></a>`).join('')}</div>`;
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/playing-cards.css">
    <article class="ap-image-library ich-page">${heading}<h1 class="image-heading">${set?.title||'卡牌'}</h1>
    <div class="image-toolbar">${imageNavigation(cardsHref)}</div>${html}</article>`,mount(){}};
}
