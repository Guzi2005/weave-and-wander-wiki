import {paintCharts} from './catalog.js';
import {esc} from '../region-entry-cards.js';
import {lineIcon} from '../line-icons.js';
import {mountImageView} from '../image-view.js';
import {openDialog,closeDialog,bindDialogMotion} from '../lightbox-motion.js';

const brands=[...new Set(paintCharts.map(c=>c.brand))];
const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
const number=(card,color)=>color.code && (card.lang==='ja'?'No.':'')+color.code;

export function findPaintCharts(query){
  const term=normalize(query);
  const match=values=>values.some(v=>v && normalize(v).includes(term));
  return paintCharts.flatMap(card=>{
    const hits=term?card.colors.filter(c=>match([number(card,c),c.name,c.reading,c.english,c.mark,card.packaging?.[c.code]])):[];
    return !term||hits.length||match([card.brand,card.model,card.title,card.brand==='吴竹'?'呉竹 Kuretake 颜彩耽美':"Marie's"])
      ?[{card,hits}]:[];
  });
}

function colorLine(card,c){
  const label=card.packaging?.[c.code];
  return [c.code && `<b>${number(card,c)}</b>`,esc(c.name),
    c.reading && `<span>（${esc(c.reading)}）</span>`,
    c.english && `<span lang="en">${esc(c.english)}</span>`,
    c.mark && `<span>${esc(c.mark)}</span>`,
    label && `<span lang="zh">包装标字 · ${esc(label)}</span>`
  ].filter(Boolean).join(' ');
}

function page(card){
  const {id,model,brand,title,lang,source,imageSource,colors,legend}=card;
  const photo=(file,label)=>`<button type="button" class="paint-photo" aria-haspopup="dialog" aria-label="放大${label}">
    <img src="${file}" alt="${esc(brand+' '+model+' '+label)}" decoding="async"></button>`;
  const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  return `<section class="paint-pair" data-ai-section="ethnic-colors:paint-${id}">
    <h2 lang="${brand==='吴竹'?'ja':'zh'}">${esc(title)}</h2>
    <div class="paint-product">
      <div class="paint-model">${esc(model)} · ${colors.length} 色</div>
      ${photo(card.product,'产品图')}
      <div class="paint-credit">${link(source,brand+'官网')}${imageSource?link(imageSource,'包装与色卡出处'):''}</div>
      ${!colors[0].code?'<small>原卡未标色号</small>':''}
      ${card.note?`<small>${esc(card.note)}</small>`:''}
    </div>
    <div class="paint-original">
      ${photo(card.chart,'原色卡')}
      <button type="button" class="paint-enlarge">${lineIcon('search')} 放大原卡</button>
      <details><summary>${colors[0].code?'色号与色名':'色名'} · 原卡转录</summary>
      ${legend?`<p lang="${lang}">${esc(legend)}</p>`:''}
      <ul lang="${lang}">${colors.map(c=>`<li>${colorLine(card,c)}</li>`).join('')}</ul>
      </details>
    </div>
  </section>`;
}

function options(results,active){
  return results.map(({card})=>`<option value="${card.id}"${card===active?' selected':''}>${esc(card.title)} · ${esc(card.model)}</option>`).join('');
}

function controls(results,active){
  const matches=results.filter(r=>r.card.brand===active?.brand);
  const brandsHTML=brands.map(brand=>{
    const count=results.filter(r=>r.card.brand===brand).length;
    return `<button type="button" data-paint-brand="${brand}" aria-pressed="${active?.brand===brand}" ${count?'':'disabled'}>${brand} <span>${count}</span></button>`;
  }).join('');
  return `<div class="paint-brands" role="group" aria-label="画材品牌">${brandsHTML}</div>
    <select aria-label="选择画材产品" ${active?'':'disabled'}>${options(matches,active)}</select>
    <div class="paint-steps">
      <button type="button" data-step="-1" aria-label="上一张色卡" ${matches.length>1?'':'disabled'}>${lineIcon('chevron-left')}</button>
      <button type="button" data-step="1" aria-label="下一张色卡" ${matches.length>1?'':'disabled'}>${lineIcon('chevron-right')}</button>
    </div>`;
}

export function paintBrowser(id){
  const results=findPaintCharts('');
  const initial=results.find(r=>r.card.id===id)||results[0];
  return `<div class="paint-browser">
    <div class="paint-head"><h2>画材色卡</h2>
      <div class="paint-controls">${controls(results,initial.card)}</div>
      <label class="paint-search">${lineIcon('search')}<input type="search" aria-label="搜索全部画材色卡" placeholder="搜色号、色名或型号"></label>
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
    if(changed)display.innerHTML=active?page(active.card):'';
    if(!active){status.textContent='没有匹配的色卡，试试其他色名或色号。';return;}
    const {card,hits}=active;
    status.innerHTML=hits.length?`本卡匹配 <span lang="${card.lang}">${hits.map(c=>colorLine(card,c)).join('　')}</span>`:'';
    if(!changed)return;
    const [route,query]=location.hash.split('?');
    const params=new URLSearchParams(query);
    params.set('paint',card.id);
    history.replaceState(history.state,'',route+'?'+params);
  }
  search.addEventListener('input',()=>{
    results=findPaintCharts(search.value);
    show(results.find(r=>r.card===active?.card)||results[0]);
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

  const dialog=root.querySelector('.ap-lightbox');
  const stage=dialog.querySelector('[data-lightbox-stage]');
  bindDialogMotion(dialog);
  dialog.dataset.mode='image';
  dialog.querySelector('[data-save-image]').hidden=true;
  dialog.querySelector('[data-lightbox-controls]').hidden=true;
  stage.tabIndex=0;
  stage.setAttribute('aria-label','放大后可拖拽或用方向键移动');
  let release;
  display.addEventListener('click',e=>{
    const photo=e.target.closest('.paint-enlarge')?display.querySelector('.paint-original .paint-photo'):e.target.closest('.paint-photo');
    if(!photo)return;
    const img=photo.querySelector('img').cloneNode();
    img.draggable=false;
    stage.replaceChildren(img);
    dialog.setAttribute('aria-label',img.alt);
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
