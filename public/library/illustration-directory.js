import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref,imageNavigation,illustrationsHref,illustrationSourceHref} from './image-navigation.js';
import {formatBookPages} from './book-pagination.js';
import {mediaIdentity,sameMedia} from './media-identity.js';
import {loadMediaAnnotations} from './image-taxonomy.js';
import {recordHref} from './geography.js';
import {esc} from './region-entry-cards.js';
import {catalogText} from './catalog-type.js';
import {leborkMuseum} from './polish-institutions.js';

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

function position(record,entry){
  const source=record.source||{};
  if(record.collection_id==='fourdculture'){
    const no=/^Figur[ae]\s*(\d+)/i.exec(source.passage)?.[1];
    return no?'图 '+no:'';
  }
  if(record.collection_id==='lt-regional-dress')return entry?.label||'';
  const pages=formatBookPages(source.pages??source.page);
  return [pages,source.pdfPage&&!pages.includes('PDF')?'PDF 第 '+source.pdfPage+' 页':''].filter(Boolean).join(' · ');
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
    else if(title==='纹样概览')title=record.title+' · '+title;
    else if(title.startsWith('《'+group.title+'》'))title=title.slice(group.title.length+2);
    group.plates.push({cover:row.cover,href:row.href,title,caption,chapter:record.source?.chapter||'',sourcePage:entry?.sourcePage});
  }
  for(const group of groups.values()){
    // Keep editorial order within the same folio and for unnumbered series.
    const plates=group.plates;
    if(plates.every(p=>/^p\d|^图版\s*\d/.test(p.caption)))plates.sort((a,b)=>numberOrder.compare(a.caption,b.caption));
    if(group.id.startsWith('4dculture-'))plates.sort((a,b)=>Number(!a.caption)-Number(!b.caption)||numberOrder.compare(a.caption,b.caption));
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
  const {plates,cover,title,year,note,remote}=group;
  const lead=cover||plates[0].cover;
  // A site without its own cover uses the first plate once, on the left.
  const rest=plates.filter(p=>!sameMedia(p.cover,lead));
  const samples=rest.length<=4?rest:[0,1,2,3].map(i=>rest[Math.round(i*(rest.length-1)/3)]);
  const label=[year,note,remote?'原站外链':''].filter(Boolean).join(' · ');
  const detail=samples.length===1&&(samples[0].caption||samples[0].title);
  const previews=samples.map(p=>{
    const caption=p.caption||p.title;
    return `<span title="${esc(caption)}">${thumb(p.cover)}<small hidden>${esc(p.title)}</small></span>`;
  }).join('');
  return `<a href="${esc(illustrationSourceHref(group.id))}">
    <span class="il-cover">${thumb(lead)}<small hidden>${cover?'主图':'图版'}未加载</small></span>
    <span class="il-body">
      <span class="il-caption"><strong>${catalogText(title)}</strong><small>${plates.length} 幅</small></span>
      <small>${esc(label)}</small>
      ${samples.length?`<span class="il-samples" aria-hidden="true">${previews}${detail&&detail!==title?`<small>${esc(detail)}</small>`:''}</span>`:`<span class="il-only">${catalogText(plates[0].title)}</span>`}
    </span></a>`;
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
  const credit=[group.year,group.note,remote?'图片由原站提供':''].filter(Boolean).join(' · ');
  return `<div class="il-credit">${esc(credit)} ${source}</div>${filter}
    <div class="il-plates">${matches.slice((page-1)*limit,page*limit).map(p=>{
      const location=[chapter?'':p.chapter,p.caption].filter(text=>text&&!p.title.includes(text)).join(' · ');
      const ref=/^https?:\/\//i.test(p.sourcePage)?`<a href="${esc(p.sourcePage)}" target="_blank" rel="noopener noreferrer">原图版页 ↗</a>`:'';
      return `<div><a href="${esc(p.href)}"><span class="il-image">${thumb(p.cover)}<small hidden>预览未加载，查看条目</small></span>
        <strong>${catalogText(p.title)}</strong></a>${location||ref?`<small>${esc(location)} ${ref}</small>`:''}</div>`;
    }).join('')}</div>${pager}`;
}

export function illustrationDirectory(records,rows,params){
  const groups=illustrationGroups(records,rows);
  const group=groups.find(g=>g.id===params.get('origin'));
  const trail=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  const heading=group?group.title:'插图';
  const count=group?group.plates.length:groups.reduce((sum,g)=>sum+g.plates.length,0);
  const content=group?gallery(group,params):groups.length?directory(groups):'<p>暂无可按出处浏览的插图。</p>';
  return {
    html:`<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/illustration-directory.css">
      <article class="ap-image-library il-directory">
      ${breadcrumbHTML(...trail,...(group?[['插图',illustrationsHref]]:[]),heading)}
      <div class="image-toolbar">${imageNavigation(illustrationsHref)}</div>
      <header><h1>${catalogText(heading)}</h1><small>${group?'':groups.length+' 组 · '}${count} 幅</small></header>
      ${content}</article>`,
    async mount(root,signal){
      for(const img of root.querySelectorAll('.il-image img,.il-cover img,.il-samples img')){
        const failed=()=>{img.hidden=true;img.nextElementSibling.hidden=false;};
        if(img.complete&&!img.naturalWidth)failed();
        else img.addEventListener('error',failed,{once:true,signal});
      }
      if(!group)return;
      const annotations=await loadMediaAnnotations();
      if(signal.aborted)return;
      for(const img of root.querySelectorAll('.il-image img')){
        const title=annotations[mediaIdentity(img.getAttribute('src'))]?.title;
        if(title)img.closest('a').querySelector('strong').textContent=title;
      }
    }
  };
}
