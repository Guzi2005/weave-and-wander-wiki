import {canonicalBookId} from './book-identifiers.js';
import scanIndex from './research/book-scan-index.json' with {type:'json'};
export function scanButton(id){
  const pages=scanIndex[canonicalBookId(id)];
  if(!Number.isInteger(pages)||pages<1)return '';
  return '<button class="btn btn-quiet" type="button" data-read-scans>查阅逐页识读与图版</button><section data-scans></section>';
}
export async function openScans(root,id) {
  const panel=root.querySelector('[data-scans]');
  if(panel.children.length)return;
  const response=await fetch('/library/research/book-ocr.json');
  if(!response.ok)throw new Error('逐页资料加载失败');
  const pages=(await response.json())[canonicalBookId(id)];
  if(!Array.isArray(pages)||!pages.length || !pages.every(p=>Number.isInteger(p?.page)&&typeof p.text==='string')){
    panel.textContent='这本书暂无逐页识读资料。';return;
  }
  const byPage=new Map(pages.map(p=>[p.page,p]));
  const search=document.createElement('input'), select=document.createElement('select'), body=document.createElement('article');
  search.type='search';search.placeholder='查找页内文字';search.setAttribute('aria-label',search.placeholder);
  select.setAttribute('aria-label','PDF 页码');
  function show(){
    const page=byPage.get(Number(select.value));
    body.replaceChildren();
    if(!page){body.textContent='没有匹配页';return;}
    const text=document.createElement('p');
    text.textContent=page.text;text.style.whiteSpace='pre-line';
    for(const plate of page.plates||[]){
      const figure=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');
      img.src=plate.image;img.loading='lazy';img.alt='纹样自动分割候选';img.style.maxWidth='100%';
      caption.textContent='扫描色样 · '+plate.rgb.join('、');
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
    for(const p of pages)if(p.text.replace(/\s/g,'').includes(search.value.replace(/\s/g,'')))select.add(new Option('PDF 第 '+p.page+' 页',p.page));
    show();
  }
  search.oninput=filter;select.onchange=show;panel.replaceChildren(search,select,body);filter();
}
