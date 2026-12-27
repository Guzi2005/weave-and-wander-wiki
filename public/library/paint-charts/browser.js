import {digitalCards,digitalPage,digitalAction} from './digital.js';
import {paintCharts as materials} from './catalog.js';
import {esc} from '../region-entry-cards.js';
import {lineIcon} from '../line-icons.js';
import {imageInfo} from '../image-attribution.js';
import {mountImageView} from '../image-view.js';
import {openDialog,closeDialog,bindDialogMotion} from '../lightbox-motion.js';

const paintCharts=[...materials,...digitalCards];
const brands=[...new Set(paintCharts.map(c=>c.brand))];
const normalize=value=>value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,'');
function number(card,color){
  if(!color.code)return '';
  if(color.group)return card.model+'_'+color.code;
  return (card.lang==='ja'?'No.':'')+color.code;
}

export function findPaintCharts(query){
  const term=normalize(query);
  const match=values=>values.some(v=>v && normalize(v).includes(term));
  return paintCharts.flatMap(card=>{
    const hits=term?card.colors.filter(c=>match([c.code,c.name,c.hex,c.reading,c.english,c.mark,c.group,
      c.finish,c.art,number(card,c),card.packaging?.[c.code]])):[];
    const exact=hits.filter(c=>c.hex?.slice(1).toLowerCase()===term.replace(/^#/,'')||normalize(c.code)===term||normalize(number(card,c))===term);
    return !term||hits.length||match([card.brand,card.model,card.title,card.aliases,card.subject,card.legend])
      ?[{card,hits:exact.length?exact:hits,exact:!!exact.length}]:[];
  }).sort((a,b)=>Number(b.exact)-Number(a.exact));
}

function colorLine(card,c){
  const label=card.packaging?.[c.code];
  return [c.code && `<b>${esc(number(card,c))}</b>`,esc(c.name),
    c.reading && `<span>（${esc(c.reading)}）</span>`,
    c.english && `<span lang="en">${esc(c.english)}</span>`,
    c.mark && `<span>${esc(c.mark)}</span>`,
    c.art && `<span>${esc(c.finish)} · ART. No. ${esc(c.art)}</span>`,
    label && `<span lang="zh">包装标字 · ${esc(label)}</span>`
  ].filter(Boolean).join(' ');
}

function searchResults({card,hits}){
  if(!hits.length)return '';
  if(hits[0].sample){
    return hits.map(c=>`<div class="bead-hit" lang="${card.lang}">
      <img src="${card.chart}" alt="" width="154" height="20">
      <span>${colorLine(card,c)}</span></div>`).join('');
  }
  if(!card.chart)return '';
  return `<span lang="${card.lang}">${hits.map(c=>colorLine(card,c)).join('　')}</span>`;
}

function groupBy(colors,getKey){
  const groups=Object.create(null);
  for(const c of colors)(groups[getKey(c)]??=[]).push(c);
  return groups;
}

function transcription(card){
  const {colors,lang,legend}=card;
  if(colors[0].finish){
    const groups=groupBy(colors,c=>c.art+' '+c.finish);
    return `<details><summary>色号、货号与工艺</summary>
      <ul class="bead-index" lang="${lang}">${Object.values(groups).map(group=>`<li>
        ${esc(group[0].finish)}<br><span>ART. No. ${esc(group[0].art)}</span>
        <div>${group.map(c=>`<b>${esc(c.code)}</b>`).join('')}</div>
      </li>`).join('')}</ul></details>`;
  }
  return `<details><summary>${colors[0].code?'色号与色名':'色名'}</summary>
    ${legend?`<p lang="${lang}">${esc(legend)}</p>`:''}
    <ul lang="${lang}">${colors.map(c=>`<li>${colorLine(card,c)}</li>`).join('')}</ul>
    </details>`;
}

function threadSamples(card,hits){
  const colors=hits.length?hits:card.colors;
  const groups=groupBy(colors,c=>c.group);
  function swatch(c){
    const code=esc(number(card,c));
    const label=`${esc(c.name)}<small>${code}</small>`;
    return c.swatch?`<button type="button" class="paint-photo" aria-haspopup="dialog" aria-label="放大 ${esc(c.name)} ${code}">
      <img src="${c.swatch}" width="200" height="200" loading="lazy" decoding="async" alt="${esc(c.name)} · ${code}">${label}</button>`
      :`<div class="thread-missing"><i lang="zh">暂无原图</i>${label}</div>`;
  }
  return `<label class="thread-filter">刺绣线样
      <select aria-label="按法文色系筛选"><option value="">全部色系</option>
        ${Object.keys(groups).map(name=>`<option lang="fr" value="${esc(name)}">${esc(name)}</option>`).join('')}
      </select></label>
    <div class="thread-samples" tabindex="0" lang="fr" role="region" aria-label="Mouliné Spécial">
      ${Object.entries(groups).map(([name,list])=>`<div data-thread-group="${esc(name)}"><h3>${esc(name)}</h3>
        <ul class="thread-group">${list.map(c=>`<li>${swatch(c)}</li>`).join('')}</ul></div>`).join('')}
    </div>`;
}

function page(card,hits=[]){
  if(card.digital)return digitalPage(card,hits);
  const {id,model,brand,title,lang,source,imageSource,colors,workshop}=card;
  const photo=(file,label)=>`<button type="button" class="paint-photo" aria-haspopup="dialog" aria-label="放大${label}">
    <img src="${file}" alt="${esc(brand+' '+model+' '+label)}" decoding="async"></button>`;
  const link=(url,label,icon)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(label)}" aria-label="${esc(label)}">${lineIcon(icon)}</a>`;
  return `<section class="paint-pair" data-ai-section="ethnic-colors:paint-${id}">
    <h2 lang="${brand==='马利'?'zh':lang}">${esc(title)}</h2>
    <div class="paint-product">
      <div class="paint-credit">
        <span class="paint-model">${esc(model)}</span>
        ${workshop?link(workshop[1],workshop[0],'tools'):''}
        <details class="paint-sources">
          <summary title="出处与说明" aria-label="出处与说明">${lineIcon('info-circle')}</summary>
          <div>
            ${card.catalog?link('#/research/websites/entries/preciosa-ornela','站点 · PRECIOSA ORNELA','book-2'):''}
            ${link(source,brand+' 官网','world-check')}
            ${imageSource?link(imageSource,card.catalog?'色卡 PDF':'包装与色卡出处','archive'):''}
            ${card.catalog?link(card.catalog,'珠饰目录','packages'):''}
            ${card.shadeCard?link(card.shadeCard,'W100B 实物色卡','color-swatch'):''}
            ${!colors[0].code?'<small>原卡未标色号</small>':''}
            ${card.note?`<small>${esc(card.note)}</small>`:''}
          </div>
        </details>
      </div>
      ${photo(card.product,'产品图')}
    </div>
    <div class="paint-original">
      ${card.chart?`${photo(card.chart,'原色卡')}
        <button type="button" class="paint-enlarge" title="放大原卡" aria-label="放大原卡">${lineIcon('search')}</button>
        ${transcription(card)}`:threadSamples(card,hits)}
    </div>
  </section>`;
}

function options(results,active){
  return results.map(({card})=>`<option value="${card.id}"${card===active?' selected':''}>${esc(card.subject||card.title)} · ${esc(card.model)}</option>`).join('');
}

function controls(results,active){
  const matches=results.filter(r=>r.card.brand===active?.brand);
  const brandsHTML=brands.map(brand=>{
    const available=results.some(r=>r.card.brand===brand);
    return `<button type="button" data-paint-brand="${brand}" aria-pressed="${active?.brand===brand}" ${available?'':'disabled'}>${brand}</button>`;
  }).join('');
  return `<div class="paint-brands" role="group" aria-label="色卡品牌">${brandsHTML}</div>
    <select aria-label="选择产品色卡" ${active?'':'disabled'}>${options(matches,active)}</select>
    <div class="paint-steps">
      <button type="button" data-step="-1" aria-label="上一张色卡" ${matches.length>1?'':'disabled'}>${lineIcon('chevron-left')}</button>
      <button type="button" data-step="1" aria-label="下一张色卡" ${matches.length>1?'':'disabled'}>${lineIcon('chevron-right')}</button>
    </div>`;
}

export function paintBrowser(id){
  if(id==='unesco-groups')id='unesco';
  const results=findPaintCharts('');
  const initial=results.find(r=>r.card.id===id)||results[0];
  return `<div class="paint-browser">
    <div class="paint-head"><h2>色卡</h2>
      <div class="paint-controls">${controls(results,initial.card)}</div>
      <label class="paint-search">${lineIcon('search')}<input type="search" aria-label="搜索全部色卡" placeholder="色号、色名、工艺或 HEX"></label>
    </div>
    <div class="paint-result" role="status"></div>
    <div class="paint-display">${page(initial.card)}</div>
  </div>`;
}

export function mountPaintBrowser(root,signal){
  const browser=root.querySelector('.paint-browser');
  const bar=browser.querySelector('.paint-controls');
  const status=browser.querySelector('.paint-result');
  const search=browser.querySelector('input');
  const display=browser.querySelector('.paint-display');
  let results=findPaintCharts('');
  let active=results.find(r=>r.card.id===bar.querySelector('select').value);
  function show(next,focus){
    const changed=active?.card!==next?.card;
    active=next;
    bar.innerHTML=controls(results,active?.card);
    if(focus)bar.querySelector(focus)?.focus({preventScroll:true});
    if(changed||active?.card.digital)display.innerHTML=active?page(active.card,active.hits):'';
    else if(active&&!active.card.chart)display.querySelector('.paint-original').innerHTML=threadSamples(active.card,active.hits);
    if(!active){status.textContent='没有匹配的色卡，试试其他色名或色号。';return;}
    const {card}=active;
    status.innerHTML=searchResults(active);
    status.querySelectorAll('.bead-hit img').forEach((img,i)=>{
      const [x,y]=active.hits[i].sample;
      img.style.objectPosition=`-${x}px -${y-10}px`;
    });
    status.scrollTop=0;
    if(!changed)return;
    const [route,query]=location.hash.split('?');
    const params=new URLSearchParams(query);
    params.set('paint',card.id);
    history.replaceState(history.state,'',route+'?'+params);
  }
  search.addEventListener('input',()=>{
    results=findPaintCharts(search.value);
    const current=results.find(r=>r.card===active?.card);
    show(results[0]?.exact&&!current?.exact?results[0]:current||results[0]);
  },{signal});
  bar.addEventListener('change',e=>{
    if(e.target.matches('select'))show(results.find(r=>r.card.id===e.target.value),'select');
  },{signal});
  bar.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button||button.disabled)return;
    const {paintBrand,step}=button.dataset;
    if(paintBrand){
      if(active.card.brand!==paintBrand)show(results.find(r=>r.card.brand===paintBrand),`[data-paint-brand="${paintBrand}"]`);
    }else if(step){
      const group=results.filter(r=>r.card.brand===active.card.brand);
      show(group[(group.indexOf(active)+Number(step)+group.length)%group.length],`[data-step="${step}"]`);
    }
  },{signal});

  display.addEventListener('click',e=>{
    const button=e.target.closest('[data-copy-hex],[data-store-chart]');
    if(button&&active?.card.digital)digitalAction(button,active.card);
  },{signal});
  display.addEventListener('change',e=>{
    if(!e.target.matches('.thread-filter select'))return;
    const group=e.target.value;
    for(const section of display.querySelectorAll('[data-thread-group]')){
      section.hidden=!!group&&section.dataset.threadGroup!==group;
    }
    display.querySelector('.thread-samples').scrollTop=0;
  },{signal});

  function hideSources(e){
    const menu=display.querySelector('.paint-sources[open]');
    if(!menu||menu.contains(e.target)&&e.key!=='Escape')return;
    menu.open=false;
    if(e.key==='Escape')menu.querySelector('summary').focus({preventScroll:true});
  }
  document.addEventListener('click',hideSources,{signal});
  document.addEventListener('focusin',hideSources,{signal});
  display.addEventListener('keydown',e=>{if(e.key==='Escape')hideSources(e);},{signal});

  const dialog=root.querySelector('.ap-lightbox');
  const stage=dialog.querySelector('[data-lightbox-stage]');
  bindDialogMotion(dialog);
  dialog.dataset.mode='image';
  dialog.querySelector('[data-save-image]').hidden=true;
  dialog.querySelector('[data-lightbox-controls]').hidden=true;
  stage.tabIndex=0;
  stage.autofocus=true;
  stage.setAttribute('aria-label','放大后可拖拽或用方向键移动');
  let release;
  display.addEventListener('click',e=>{
    const photo=e.target.closest('.paint-enlarge')?display.querySelector('.paint-original .paint-photo'):e.target.closest('.paint-photo');
    if(!photo)return;
    const img=photo.querySelector('img').cloneNode();
    img.draggable=false;
    img.loading='eager';
    stage.replaceChildren(img);
    dialog.setAttribute('aria-label',img.alt);
    const {imageSource,source,brand}=active.card;
    dialog.querySelector('[data-image-info]').innerHTML=imageInfo({
      title:img.alt,sourceHref:imageSource||source,sourceLabel:imageSource?'图像出处':brand+' 官网'
    });
    openDialog(dialog);
    document.documentElement.classList.add('has-media-lightbox');
    release=mountImageView(stage,img,dialog.querySelector('.ap-image-controls'));
  },{signal});
  dialog.querySelector('[data-close-lightbox]').addEventListener('click',()=>closeDialog(dialog),{signal});
  const stop=()=>{
    release?.();
    document.documentElement.classList.remove('has-media-lightbox');
  };
  dialog.addEventListener('close',stop,{signal});
  signal.addEventListener('abort',stop,{once:true});
}
