import {registrationNote} from '../experience/plaid/registration-notes.js';
import {comparisonImage,mountComparisons} from './sett-comparison.js';
import { blackId, settSources, accessibleTartans, patternCard } from './tartan-sources.js';
import { fromClan } from '../experience/plaid/catalogue.js';
import { expandedBands, threadCount } from '../experience/plaid/weave.js';

const title=t=>t.name.split(' · ')[0];
const place=t=>t.place||'';
const version={plate:'图版',text:'文字版',table:'表列版',image:'配图版'};
const edition=t=>t.plate&&t.variant?'VS '+t.plate+' '+version[t.variant]:t.region?t.zh+'州 '+version[t.variant]:t.publication==='1949'?'Douglas 1949':t.bookId===blackId?'Black 1959':t.ref?'SRT '+t.ref:t.publication;
const count=t=>{
  const {warp,mirror}=fromClan(t.id);
  return threadCount(warp,mirror);
};
export function tartanAlbum(items){
  const cards=items.map(({id,cover,tartan:t})=>{
    const source=edition(t);
    const key=[t.name,t.clan,t.oldName,t.japanese,t.zh,t.countSource,source,place(t)].join(' ').toLowerCase().replaceAll('&','&amp;').replaceAll('"','&quot;');
    return `<a href="#/asset/${id}" data-sett="${key}" data-wiki="${!!(t.plate||t.region||t.countUrl.includes('wikipedia.org'))}" data-edition="${t.publication==='1949'?'book':t.bookId===blackId?'black':t.ref?'srt':'other'}" data-place="${place(t)}">
      ${comparisonImage(t.id,`<img loading="lazy" width="600" height="600" src="${cover}" alt="">`)}
      <strong lang="en">${title(t)}</strong><small>${source} · ${count(t)} 根</small></a>`;
  }).join('');
  return `<div class="sett-tools">
    <input type="search" aria-label="查找格纹" placeholder="查找格纹" title="按名称、地名、书名或登记号查找">
    <select aria-label="筛选格纹"><option value="">全部配方</option><option value="book">Douglas 1949</option><option value="black">Black 1959</option><option value="wiki">维基百科</option><option value="srt">附登记号</option><option value="place">名称含地名</option></select>
    <output aria-live="polite">${items.length} 款</output></div>
    <div class="sett-gallery">${cards}</div>`;
}

export function mountTartan(ui){
  mountComparisons(ui);
  const bar=ui.querySelector('.sett-tools');
  if(!bar)return;
  const search=bar.querySelector('input'),filter=bar.querySelector('select');
  function update(){
    let n=0;
    const q=search.value.trim().toLowerCase().replace(/[\s–—-]+/g,''),f=filter.value;
    for(const a of ui.querySelectorAll('[data-sett]')){
      a.hidden=!a.dataset.sett.replace(/[\s–—-]+/g,'').includes(q)||(f==='wiki'?a.dataset.wiki!=='true':f==='place'?!a.dataset.place:!!f&&f!==a.dataset.edition);
      if(!a.hidden)n++;
    }
    bar.querySelector('output').textContent=n?n+' 款':'无匹配';
  }
  search.oninput=filter.onchange=update;
}

export function tartanPlate(current,scotland,esc,reference){
  const t=current.tartan,registration=registrationNote(t),{warp,mirror}=fromClan(t.id);
  const sources=settSources(t);
  const sidebar=reference?sources.map(reference).join(''):'';
  const countLink=sidebar&&sources.some(s=>s.url===t.countUrl)?'':`<p><a href="${esc(t.countUrl)}" target="_blank" rel="noopener noreferrer">${esc(t.countSource)}</a></p>`;
  const sample=!!t.sampleId;
  const others=t.variant?accessibleTartans.filter(other=>other!==t&&(t.region?other.region===t.region:other.plate===t.plate)):[];
  const switches=others.map(other=>`<a href="${patternCard(other).href}">对照${version[other.variant]}</a>`).join('');
  const bands=expandedBands(warp,mirror);
  let offset=0;
  const strip=bands.map(b=>{
    const x=offset;
    offset+=b.width;
    return `<rect x="${x}" width="${b.width}" height="1" fill="${b.color}"/>`;
  }).join('');
  const tokens=t.sett.split(' ').map((s,i)=>`<span><i><svg width="100%" height="100%"><rect width="100%" height="100%" fill="${warp[i].color}"/></svg></i>${s}</span>`).join('');
  return `<article class="tartan-plate" data-pattern-browser><h1>${esc(title(t))}</h1>${scotland}
    <div class="sett-sheet">
      ${comparisonImage(t.id,`<img width="600" height="600" src="${current.cover}" alt="${esc(t.name)}">`,true)}
      <section data-ai-section="${current.id}:sett"><h2>经纬配方</h2>
        <p>${esc(edition(t))}${place(t)?' · 名称中的地名 '+place(t):''}</p>
        ${t.plate?`<p><span lang="en">${esc(t.oldName)}</span>　<span lang="ja">${esc(t.japanese)}</span><br>英文表 № ${t.plate}　日文表 № ${t.jpPlate}</p>`:''}
        ${switches?`<nav class="sett-versions">${switches}</nav>`:''}
        <div class="sett-strip" aria-hidden="true"><svg width="100%" height="100%" viewBox="0 0 ${offset} 1" preserveAspectRatio="none">${strip}</svg></div>
        <p>${sample?'经线每 ':'一个循环 '}${count(t)} 根${sample?'一组':''} · ${new Set(warp.map(b=>b.color)).size} 色 · 2/2 斜纹${mirror?' · 折返':''}</p>
        <div class="sett-tokens" aria-label="色序与根数">${tokens}</div>
        ${sample?`<p>白、蓝各 4 根交替穿经。由下往上织，先用蓝纬织 1½ 英寸，中间用白、蓝各 4 梭交替织 3 英寸，最后用白纬织 1½ 英寸。</p>
        <p>Lily 5 号丝光珍珠棉，白 984、蓝 476。原书经密每英寸 20 根，模拟按相同纬密取 120 根经线、120 梭，颜色近似。</p>
        <p><a href="${esc(t.countUrl)}" target="_blank" rel="noopener noreferrer">第 11 页织法 ↗</a>　<a href="${esc(t.countUrl.split('#')[0])}#page=12" target="_blank" rel="noopener noreferrer">第 12 页实物 ↗</a></p>`:`<p>${esc(t.countNote||'')} ${esc(t.colorSource||'')}</p>`}
        ${countLink}${sidebar}
        <a class="btn" href="#/experience/plaid?preset=${t.sampleId||t.id}">${sample?'打开三段织样':'在格纹生成器中打开'}</a>
        ${sample?`<a class="btn" href="#/experience/plaid?preset=${t.id}">打开中心格纹</a>`:''}
      </section></div>
    ${registration?`<section class="sett-history" data-ai-section="${current.id}:registration"><h2>设计与沿革</h2>
      ${registration.text.map(s=>`<p>${esc(s)}</p>`).join('')}
      <blockquote lang="en">${esc(registration.excerpt)}</blockquote>
      <small>原文节选　苏格兰格纹登记册 SRT ${registration.ref}　Registration notes</small>
    </section>`:''}</article>`;
}
