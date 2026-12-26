import { blackId, settSources } from './tartan-sources.js';
import { fromClan } from '../experience/plaid/catalogue.js';
import { expandedBands, threadCount } from '../experience/plaid/weave.js';

const title=t=>t.name.split(' · ')[0];
const place=t=>t.place||'';
const edition=t=>t.publication==='1949'?'Douglas 1949':t.bookId===blackId?'Black 1959':t.ref?'SRT '+t.ref:t.publication;
const count=t=>{
  const {warp,mirror}=fromClan(t.id);
  return threadCount(warp,mirror);
};
export function tartanAlbum(items){
  const cards=items.map(({id,cover,tartan:t})=>{
    const source=edition(t);
    const key=[t.name,t.clan,t.countSource,source,place(t)].join(' ').toLowerCase();
    return `<a href="#/asset/${id}" data-sett="${key}" data-edition="${t.publication==='1949'?'book':t.bookId===blackId?'black':t.ref?'srt':'other'}" data-place="${place(t)}">
      <img loading="lazy" width="600" height="600" src="${cover}" alt="">
      <strong lang="en">${title(t)}</strong><small>${source} · ${count(t)} 根</small></a>`;
  }).join('');
  return `<div class="sett-tools">
    <input type="search" aria-label="查找格纹" placeholder="查找格纹" title="按名称、地名、书名或登记号查找">
    <select aria-label="筛选格纹"><option value="">全部配方</option><option value="book">Douglas 1949</option><option value="black">Black 1959</option><option value="srt">附登记号</option><option value="place">名称含地名</option></select>
    <output aria-live="polite">${items.length} 款</output></div>
    <div class="sett-gallery">${cards}</div>`;
}

export function mountTartan(ui){
  const bar=ui.querySelector('.sett-tools');
  if(!bar)return;
  const search=bar.querySelector('input'),filter=bar.querySelector('select');
  function update(){
    let n=0;
    const q=search.value.trim().toLowerCase(),f=filter.value;
    for(const a of ui.querySelectorAll('[data-sett]')){
      a.hidden=!a.dataset.sett.includes(q)||(f==='place'?!a.dataset.place:!!f&&f!==a.dataset.edition);
      if(!a.hidden)n++;
    }
    bar.querySelector('output').textContent=n?n+' 款':'无匹配';
  }
  search.oninput=filter.onchange=update;
}

export function tartanPlate(current,scotland,esc,reference){
  const t=current.tartan,{warp,mirror}=fromClan(t.id);
  const sources=settSources(t);
  const sidebar=reference?sources.map(reference).join(''):'';
  const countLink=sidebar&&sources.some(s=>s.url===t.countUrl)?'':`<p><a href="${esc(t.countUrl)}" target="_blank" rel="noopener noreferrer">${esc(t.countSource)}</a></p>`;
  const bands=expandedBands(warp,mirror);
  const strip=bands.map(b=>`<i style="flex:${b.width};background:${b.color}"></i>`).join('');
  const tokens=t.sett.split(' ').map((s,i)=>`<span><i style="background:${warp[i].color}"></i>${s}</span>`).join('');
  return `<article class="tartan-plate"><h1>${esc(title(t))}</h1>${scotland}
    <div class="sett-sheet">
      <img width="600" height="600" src="${current.cover}" alt="${esc(t.name)}">
      <section data-ai-section="${current.id}:sett"><h2>经纬配方</h2>
        <p>${esc(edition(t))}${place(t)?' · 名称中的地名 '+place(t):''}</p>
        <div class="sett-strip" aria-hidden="true">${strip}</div>
        <p>一个循环 ${count(t)} 根 · ${new Set(warp.map(b=>b.color)).size} 色 · 2/2 斜纹${mirror?' · 折返':''}</p>
        <div class="sett-tokens" aria-label="色序与根数">${tokens}</div>
        <p>${esc(t.countNote||'')} ${esc(t.colorSource||'')}</p>
        ${countLink}${sidebar}
        <a class="btn" href="#/experience/plaid?preset=${t.id}">在格纹生成器中打开</a>
      </section></div></article>`;
}
