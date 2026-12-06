import {canonicalBookId} from './book-identifiers.js';
import scanIndex from './research/book-scan-index.json' with {type:'json'};

export function scanButton(id){
  const pages=scanIndex[canonicalBookId(id)];
  if(!Number.isInteger(pages)||pages<1)return '';
  return '<button class="btn btn-quiet" type="button" data-read-scans>查阅原文拆解与插图（'+pages+' 单元）</button><section data-scans></section>';
}

async function loadBookPages(cid){
  try{
    const split=await fetch('/library/research/book-scans/'+encodeURIComponent(cid)+'.json');
    if(split.ok){
      const data=await split.json();
      if(Array.isArray(data)&&data.length)return data;
    }
  }catch{}
  const response=await fetch('/library/research/book-ocr.json');
  if(!response.ok)throw new Error('逐页资料加载失败');
  return (await response.json())[cid];
}

export async function openScans(root,id) {
  const panel=root.querySelector('[data-scans]');
  if(panel.children.length)return;
  const cid=canonicalBookId(id);
  const pages=await loadBookPages(cid);
  if(!Array.isArray(pages)||!pages.length || !pages.every(p=>Number.isInteger(p?.page)&&typeof p.text==='string')){
    panel.textContent='这本书暂无逐页识读资料。';return;
  }
  const byPage=new Map(pages.map(p=>[p.page,p]));
  const search=document.createElement('input'), select=document.createElement('select'), body=document.createElement('article');
  search.type='search';search.placeholder='查找页内或章内文字';search.setAttribute('aria-label',search.placeholder);
  select.setAttribute('aria-label','章节或页码');
  function show(){
    const page=byPage.get(Number(select.value));
    body.replaceChildren();
    if(!page){body.textContent='没有匹配页';return;}
    if(page.label){
      const heading=document.createElement('h3');
      heading.textContent=page.label;
      body.append(heading);
    }
    const text=document.createElement('p');
    text.textContent=page.text;text.style.whiteSpace='pre-line';
    for(const plate of page.plates||[]){
      const figure=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');
      img.src=plate.image;img.loading='lazy';img.alt=plate.caption||'书页插图拆解';img.style.maxWidth='100%';
      const parts=[];
      if(plate.caption)parts.push(plate.caption);
      if(plate.rgb?.length)parts.push('色样 · '+plate.rgb.join('、'));
      caption.textContent=parts.join(' ｜ ')||'书页插图';
      figure.append(img,caption);body.append(figure);
    }
    if(page.swatches?.length){
      const colors=document.createElement('p');
      colors.textContent=page.swatches.map(s=>s.rgb+' '+s.printed).join('　');body.append(colors);
    }
    for(const mention of page.mentions||[]){
      const a=document.createElement('a');a.href=mention.href;a.textContent=mention.name;body.append(a,' ');
    }
    if(page.festivals?.length)body.append(document.createTextNode(page.festivals.join(' · ')));
    body.append(text);
  }
  function filter(){
    select.replaceChildren();
    const q=search.value.replace(/\s/g,'').toLowerCase();
    for(const p of pages){
      const hay=((p.label||'')+' '+p.text).replace(/\s/g,'').toLowerCase();
      if(!q||hay.includes(q)){
        const optLabel=p.label?`${p.label}（${p.plates?.length?`${p.plates.length} 图`:`#${p.page}`}）`:'PDF 第 '+p.page+' 页';
        select.add(new Option(optLabel,p.page));
      }
    }
    show();
  }
  search.oninput=filter;select.onchange=show;panel.replaceChildren(search,select,body);filter();
}
