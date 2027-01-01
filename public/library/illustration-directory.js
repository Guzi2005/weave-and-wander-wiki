import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref,imageNavigation,illustrationsHref,illustrationSourceHref} from './image-navigation.js';
import {formatBookPages} from './book-pagination.js';
import {mediaIdentity,sameMedia} from './media-identity.js';
import {loadMediaAnnotations} from './image-taxonomy.js';
import {recordHref} from './geography.js';
import {esc} from './region-entry-cards.js';
import {catalogText} from './catalog-type.js';
import {leborkMuseum} from './polish-institutions.js';
import {enableWheelPan} from './wheel-pan.js';
import {mountImageView} from './image-view.js';
import {openDialog,closeDialog,bindDialogMotion} from './lightbox-motion.js';

// An illustration is a use of an image in a publication, independent of
// whether the original is a photograph, a cutting diagram or a pattern.
const publications=new Set(['liangshan_yi_1985','pattern_book_hqs_2021','lt-op-plates','by1953-plates','lt-regional-dress']);
export function illustrationOrigin(record){
  if(!record)return '';
  const {collection_id:collection,source={}}=record;
  if(publications.has(collection))return source?.record_id||'';
  if(collection==='fourdculture'&&record.category==='图像'){
    const slug=/^https:\/\/platform\.4dculture\.eu\/portfolio-item\/([a-z-]+)\/?$/.exec(source?.url)?.[1];
    if(slug)return '4dculture-'+slug;
  }
  if(collection==='pl-kashubian-embroidery')return 'lebork-kashubian';
  if(collection==='by-symbols-sheet')return 'submitted';
  return '';
}

function describe(id,record,book){
  const s=record.source||{};
  if(id==='submitted')return {section:'供图',title:'用户提供的图表',note:'原始出处待考'};
  if(id.startsWith('4dculture-')||id==='lebork-kashubian'){
    const title=id==='lebork-kashubian'?record.title:s.country||s.title;
    return {section:'网站专题',title,note:s.site,url:/^https?:\/\//i.test(s.url)?s.url:'',
      cover:id==='lebork-kashubian'?leborkMuseum.logo:''};
  }
  return {section:'图书与文献',title:book?.title||s.title||id,year:book?.source?.year||s.year,
    note:book?.source?.author||s.author,url:book?recordHref(book.id):'',cover:book?.media?.[0]?.path};
}

// Keep the catalogue transcription intact. The gallery separates the volume
// heading and the fields of a plate label only for display.
const fields=value=>String(value||'').split(/\s+·\s+/).filter(Boolean);
const displayHeading=title=>fields(title).join('　').replace('图谱·服装','图谱（服装）');
const facts=values=>values.filter(Boolean).map(value=>`<span>${catalogText(value)}</span>`).join('');

function position(record,entry){
  const source=record.source||{};
  if(record.collection_id==='fourdculture'){
    const no=/^Figur[ae]\s*(\d+)/i.exec(source.passage)?.[1];
    return no?['图 '+no]:[];
  }
  if(record.collection_id==='lt-regional-dress')return fields(entry?.label);
  const pages=formatBookPages(source.pages??source.page);
  return [...fields(pages),source.pdfPage&&!pages.includes('PDF')?'PDF 第 '+source.pdfPage+' 页':''].filter(Boolean);
}

const numberOrder=new Intl.Collator('zh-CN',{numeric:true});
export function illustrationGroups(records,rows){
  const index=new Map(records.map(record=>[record.id,record])),groups=new Map();
  for(const row of rows){
    const record=index.get(row.recordId),id=illustrationOrigin(record);
    if(!id)continue;
    if(!groups.has(id))groups.set(id,{id,...describe(id,record,index.get(id)),plates:[]});
    const group=groups.get(id);
    const entry=record.media.find(m=>sameMedia(m.path,row.cover));
    const caption=position(record,entry);
    let title=row.title;
    if(record.collection_id==='lt-regional-dress')title=record.title;
    else if(title==='纹样概览'){caption.unshift(title);title=record.title;}
    else if(title.startsWith('《'+group.title+'》'))title=title.slice(group.title.length+2);
    const ratio=row.width>0&&row.height>0?row.width/row.height:null;
    group.plates.push({cover:row.cover,ratio,href:row.href,title:fields(title).join('　'),caption,chapter:record.source?.chapter||'',sourcePage:entry?.sourcePage});
  }
  for(const group of groups.values()){
    // Keep editorial order within the same folio and for unnumbered series.
    const plates=group.plates;
    if(plates.every(p=>/^p\d|^图版\s*\d/.test(p.caption[0])))plates.sort((a,b)=>numberOrder.compare(a.caption[0],b.caption[0]));
    if(group.id.startsWith('4dculture-'))plates.sort((a,b)=>Number(!a.caption.length)-Number(!b.caption.length)||numberOrder.compare(a.caption[0],b.caption[0]));
    group.remote=plates.every(p=>/^https?:/.test(p.cover));
  }
  return [...groups.values()];
}

const limit=48;
const thumb=(src,alt='')=>`<img loading="lazy" decoding="async" src="${esc(src)}" alt="${esc(alt)}">`;
export function illustrationSamples(group){
  const {plates,remote,cover}=group;
  if(remote)return cover?[cover]:[];
  return [...new Set([plates[0],plates[Math.floor(plates.length/2)],plates.at(-1)])].map(p=>p.cover);
}
function sourceCard(group){
  const {id,plates,cover,title,year,note,url}=group;
  const heading=id==='submitted'?plates[0].title:displayHeading(title);
  const external=url&&!url.startsWith('#')?' target="_blank" rel="noopener noreferrer"':'';
  const main=cover&&url?`<a class="il-cover" href="${esc(url)}"${external} aria-label="${esc(heading)}">
    ${thumb(cover)}<small hidden>主图未加载</small></a>`:'';
  const previews=plates.map((p,i)=>{
    const caption=[p.title,...p.caption].join('　');
    return `<button type="button" aria-haspopup="dialog" tabindex="${i?-1:0}" title="${esc(caption)}"${p.ratio?` style="--ratio:${p.ratio}"`:''}>
      ${thumb(p.cover,caption)}<small${group.remote?'':' hidden'}>${group.remote?esc(p.title):'图版未加载'}</small></button>`;
  }).join('');
  return `<div class="il-source" data-origin="${esc(id)}">
    ${main}<div class="il-samples" role="group" aria-label="${esc(heading)}，左右滑动或使用方向键">${previews}</div>
    <div class="il-caption"><strong>${catalogText(heading)}</strong>
      <small>${facts([year||note])}<a href="${esc(illustrationSourceHref(id))}" title="按出处浏览插图">${plates.length} 幅</a></small></div>
    </div>`;
}

function directory(groups){
  return ['图书与文献','网站专题','供图'].map(section=>{
    const list=groups.filter(g=>g.section===section);
    if(!list.length)return '';
    if(section==='图书与文献')list.sort((a,b)=>Number(a.year||9999)-Number(b.year||9999));
    return `<section class="il-section"><h2>${section}</h2><div class="il-sources">${list.map(sourceCard).join('')}</div></section>`;
  }).join('');
}

function gallery(group,params){
  const {plates,id,url,remote}=group;
  const chapters=new Set(plates.map(p=>p.chapter).filter(Boolean));
  const chapter=chapters.size>1&&chapters.has(params.get('chapter'))?params.get('chapter'):'';
  const matches=chapter?plates.filter(p=>p.chapter===chapter):plates;
  const pages=Math.ceil(matches.length/limit),page=Math.min(pages,Math.max(1,parseInt(params.get('page'),10)||1));
  const href=(value,n=1)=>esc(illustrationSourceHref(id)+(value?'&chapter='+encodeURIComponent(value):'')+(n>1?'&page='+n:''));
  const filter=chapters.size>1?`<nav class="il-chapters" aria-label="章节">${['',...chapters].map(c=>
    `<a href="${href(c)}"${chapter===c?' aria-current="page"':''}>${esc(c||'全部')}</a>`).join('')}</nav>`:'';
  const pager=pages>1?`<nav class="ap-image-pages" aria-label="插图分页">${page>1?`<a href="${href(chapter,page-1)}">上一页</a>`:''}
    <span>第 ${page} / ${pages} 页</span>${page<pages?`<a href="${href(chapter,page+1)}">下一页</a>`:''}</nav>`:'';
  const source=!url?'':url.startsWith('#')?`<a href="${esc(url)}">查看文献</a>`:
    `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">原专题 ↗</a>`;
  const credit=facts([group.note,group.year,remote?'图片由原站提供':'']);
  return `<div class="il-credit">${credit}${source}</div>${filter}
    <div class="il-plates">${matches.slice((page-1)*limit,page*limit).map(p=>{
      const location=facts([chapter?'':p.chapter,...p.caption].filter(text=>text&&!p.title.includes(text)));
      const ref=/^https?:\/\//i.test(p.sourcePage)?`<a href="${esc(p.sourcePage)}" target="_blank" rel="noopener noreferrer">原图版页 ↗</a>`:'';
      return `<div><button type="button" class="il-image" aria-haspopup="dialog">${thumb(p.cover,p.title)}<small hidden>预览未加载，查看条目</small></button>
        <a href="${esc(p.href)}"><strong>${catalogText(p.title)}</strong></a>${location||ref?`<small>${location}${ref}</small>`:''}</div>`;
    }).join('')}</div>${pager}`;
}

function bindStrip(row,signal){
  enableWheelPan(row,signal);
  // Leave touch scrolling native. Capture only an actual mouse drag, so a
  // click on the same button still opens that plate.
  let drag;
  row.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button===0&&row.scrollWidth>row.clientWidth)
      drag={id:e.pointerId,x:e.clientX,left:row.scrollLeft};
  },{signal});
  row.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id||!(e.buttons&1))return;
    const delta=e.clientX-drag.x;
    if(!row.hasPointerCapture(e.pointerId)){
      if(Math.abs(delta)<5)return;
      row.setPointerCapture(e.pointerId);
      row.classList.add('is-dragging');
    }
    row.scrollLeft=drag.left-delta;
  },{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])row.addEventListener(type,()=>{
    drag=null;
    row.classList.remove('is-dragging');
  },{signal});
  row.addEventListener('focusin',e=>{
    if(!e.target.matches('button'))return;
    row.querySelector('[tabindex="0"]').tabIndex=-1;
    e.target.tabIndex=0;
  },{signal});
  row.addEventListener('keydown',e=>{
    const next={ArrowLeft:e.target.previousElementSibling,ArrowRight:e.target.nextElementSibling,
      Home:row.firstElementChild,End:row.lastElementChild}[e.key];
    if(!next)return;
    e.preventDefault();
    next.focus();
  },{signal});
}

function bindPlates(root,groups,signal){
  const directory=root.querySelector('.il-directory');
  for(const row of directory.querySelectorAll('.il-samples'))bindStrip(row,signal);
  const byPath=new Map(groups.flatMap(g=>g.plates.map(p=>[p.cover,p])));
  const dialog=document.createElement('dialog');
  dialog.className='ap-lightbox';
  dialog.dataset.mode='image';
  dialog.setAttribute('aria-label','查看插图');
  dialog.innerHTML=`<div class="ap-lightbox-shell">
    <div class="ap-lightbox-stage" tabindex="0" autofocus aria-label="放大后可拖动图片"></div>
    <div class="ap-image-info" aria-live="polite"></div>
    <div class="ap-image-controls" role="group" aria-label="图片工具">
      <button type="button" data-image-zoom="out" aria-label="缩小图片">−</button>
      <button type="button" data-image-zoom="reset">适应窗口</button>
      <button type="button" data-image-zoom="in" aria-label="放大图片">+</button>
    </div>
    <button type="button" class="ap-lightbox-close" aria-label="关闭灯箱">×</button>
    </div>`;
  directory.append(dialog);
  const stage=dialog.querySelector('.ap-lightbox-stage');
  const info=dialog.querySelector('.ap-image-info');
  const controls=dialog.querySelector('.ap-image-controls');
  let trigger,release;
  function cleanup(){
    release?.();
    release=null;
    stage.replaceChildren();
    document.documentElement.classList.remove('has-media-lightbox');
  }
  bindDialogMotion(dialog);
  signal.addEventListener('abort',()=>{
    if(dialog.open)dialog.close();
    cleanup();
    dialog.remove();
  },{once:true});
  dialog.querySelector('.ap-lightbox-close').onclick=()=>closeDialog(dialog);
  dialog.addEventListener('close',()=>{
    cleanup();
    trigger?.focus({preventScroll:true});
  },{signal});
  directory.addEventListener('click',e=>{
    const button=e.target.closest('.il-samples button,.il-image');
    if(!button)return;
    const plate=byPath.get(button.querySelector('img').getAttribute('src'));
    if(!plate)return;
    trigger=button;
    const image=new Image();
    image.draggable=false;
    image.alt=plate.title;
    image.onerror=()=>{image.alt='图版未加载';};
    image.src=plate.cover;
    const label=button.closest('.il-plates>div')?.querySelector('strong')?.textContent||plate.title;
    info.innerHTML=`<a class="il-label" href="${esc(plate.href)}">${catalogText(label)}</a>
      <small>${facts(plate.caption.filter(text=>!label.includes(text)))}</small>`;
    stage.replaceChildren(image);
    openDialog(dialog);
    document.documentElement.classList.add('has-media-lightbox');
    release=mountImageView(stage,image,controls);
  },{signal});
}

export function illustrationDirectory(records,rows,params){
  const groups=illustrationGroups(records,rows);
  const group=groups.find(g=>g.id===params.get('origin'));
  const trail=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  const heading=group?displayHeading(group.title):'插图';
  const count=group?group.plates.length:groups.reduce((sum,g)=>sum+g.plates.length,0);
  const content=group?gallery(group,params):groups.length?directory(groups):'<p>暂无可按出处浏览的插图。</p>';
  return {
    html:`<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/illustration-directory.css">
      <article class="ap-image-library il-directory">
      ${breadcrumbHTML(...trail,...(group?[['插图',illustrationsHref]]:[]),heading)}
      <div class="image-toolbar">${imageNavigation(illustrationsHref)}<small class="il-total">${facts([group?'':groups.length+' 组',count+' 幅'])}</small></div>
      <h1${group?'':' class="image-heading"'}>${catalogText(heading)}</h1>
      ${content}</article>`,
    async mount(root,signal){
      bindPlates(root,group?[group]:groups,signal);
      for(const img of root.querySelectorAll('.il-image img,.il-cover img,.il-samples img')){
        const fallback=img.nextElementSibling;
        const failed=()=>{img.hidden=true;fallback.hidden=false;};
        if(!fallback.hidden){
          const loaded=()=>{fallback.hidden=true;};
          if(img.naturalWidth)loaded();
          else img.addEventListener('load',loaded,{once:true,signal});
        }
        if(img.complete&&!img.naturalWidth)failed();
        else img.addEventListener('error',failed,{once:true,signal});
      }
      if(!group)return;
      const annotations=await loadMediaAnnotations();
      if(signal.aborted)return;
      for(const img of root.querySelectorAll('.il-image img')){
        const title=annotations[mediaIdentity(img.getAttribute('src'))]?.title;
        if(title)img.closest('button').nextElementSibling.querySelector('strong').textContent=fields(title).join('　');
      }
    }
  };
}
