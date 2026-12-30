import {breadcrumbHTML} from './breadcrumb.js';
import {objectTitle} from './catalog-type.js';
import {imageLibraryHref,cardsHref} from './image-navigation.js';
import {looseImages} from './limis-images.js';
import {openImageReader} from './image-reader.js';
import {additionalNames} from './web-reference.js';
import {titleTags} from './title-tags.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=rows=>rows?.map(x=>x.title).join(' · ');
const text=html=>html?.replace(/<\/p>\s*<p>/g,'\n').replace(/<[^>]*>/g,'').replaceAll('&nbsp;',' ');
const external=(url,label)=>`<a class="wiki-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const trail=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
const styles='<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/limis-images.css">';
const field=(key,value)=>value?`<dt>${key}</dt><dd>${value}</dd>`:'';
const glosses=new Map([
  ['originalas','原件'],['kopija','复制件'],['gera','良好'],['patenkinama','尚可'],
  ['PAGALBINIS','辅助馆藏'],['PAGRINDINIS','基本馆藏'],['XX a. I p.','20世纪上半叶'],
  ['~XX a. 2 deš.','约20世纪10年代'],['Uralskas, Rusijos imperija','俄罗斯帝国乌拉尔斯克'],
  ['Kauno m. sav., Lietuva','立陶宛考纳斯市'],['Anykščiai, Lietuvos SSR, SSRS','苏联立陶宛苏维埃社会主义共和国阿尼克什奇艾'],
  ['Nežinomas fotografas','摄影者不详'],['nespalvotoji fotografija','黑白摄影'],['fotografinis popierius','相纸']
]);
function lt(key,value){
  if(!value)return '';
  const translated=glosses.get(value);
  return field(key,(translated?translated+' · ':'')+`<span lang="lt">${esc(value)}</span>`);
}
const date=s=>s?.split('T')[0];

export function museumTile(row){
  const {width,height}=row.views[0];
  return `<div><a href="${row.href}"><span class="deck-print" data-print-ratio="${width}/${height}">
    <img loading="lazy" src="${row.cover}" alt="${esc(row.record.title)}"></span>
    <span class="deck-label">${objectTitle(row.accession+' · '+row.title,row.accession)}</span></a></div>`;
}
export function looseDirectory(){
  return {html:styles+`<section class="ap-image-library deck-page deck-directory">
    ${breadcrumbHTML(...trail,'散张')}<header class="deck-heading"><h1>散张</h1>
    <span class="deck-count" aria-label="收录 ${looseImages.length} 件">${looseImages.length}</span></header>
    <div class="deck-grid deck-postcards loose-prints">${looseImages.map(museumTile).join('')}</div></section>`,mount(){}};
}

function viewPanel(view,i,count,title){
  const {obj,src,width,height,source}=view;
  const label=count===1?'馆藏图像':i===0?'正面':'背面';
  const license=obj.licence;
  return `<figure><button class="limis-zoom" type="button" aria-label="放大${label}" aria-haspopup="dialog">
    <img src="${src}" width="${width}" height="${height}" alt="${esc(title)} · ${label}" referrerpolicy="no-referrer"></button>
    <figcaption>${external(source,'LIMIS · '+label)} · ${width} × ${height} ·
    ${license.link?external(license.link,license.abbreviation):'未注明开放许可'}
    ${src.startsWith('https:')?' · 馆方在线图像':''}</figcaption></figure>`;
}

export function limisEntry(row){
  const {record:r,title,postcard,views,source,shelf}=row;
  const path=[...trail,...(postcard?[['卡片',cardsHref],['明信片',shelf]]:[['散张',shelf]])];
  const author=r.authors?.map(a=>[a.title,names(a.roles)].filter(Boolean).join(' · ')).join('；');
  const facts=field('馆藏号',external(source,r.inventoryNo))+
    field('馆藏类型',esc(row.type)+' · <span lang="lt">'+esc(r.type.title)+'</span>')+
    lt('收藏机构',r.museum.title)+lt('总登记号',r.primaryAccountingNo)+lt('馆藏类别',r.fund)+lt('所属藏集',r.set)+
    lt('所属收藏',r.valuableCollection?.parentTitle)+lt('原件与复制',r.authenticity?.title)+
    lt('作者',author)+lt('创作时间',r.creationDateStr)+lt('创作地点',r.creationLocation?.detailedInfo)+
    lt('制作方',names(r.manufacturers))+lt('制作时间',r.manufactureDateStr)+lt('制作地点',r.manufactureLocation?.detailedInfo)+
    lt('相关时期',names(r.creationRelatedPeriodEvents))+lt('出版资料',r.publicationInfo?.title)+
    (r.publicationInfo?field('插图标记',r.publicationInfo.illustrated?'是':'否'):'')+
    lt('主题',names(r.themes))+lt('尺寸',r.measurements?.join(' · '))+lt('材料',names(r.materials))+
    lt('技法',names(r.techniques))+lt('保存状况',r.condition?.title)+lt('状况说明',text(r.conditionDescription))+
    lt('权利人',names(r.copyright?.owners))+lt('编目',r.inventoryInfo.author?.title)+
    field('发布',date(r.inventoryInfo.publicationDateTime))+field('更新',date(r.inventoryInfo.updateDateTime))+
    field('原始记录',external(source,'LIMIS · '+r.id));
  const summary=text(r.publicityInformation);
  const key='limis-image-'+r.id;
  return {html:styles+`<article class="ich-page stamp-album limis-image">
    ${breadcrumbHTML(...path,title)}
    <header class="ap-detail-heading"><div class="ap-heading-copy"><div class="ap-title-row">
      <h1 class="page-title"><span data-entry-title>${objectTitle(r.inventoryNo+' · '+title,r.inventoryNo)}</span>${additionalNames(title,[{lang:'lt',text:r.title}],{inline:true})}</h1>
    </div><div class="mp-asset-links">${titleTags(path.slice(2))}<a class="ap-bookmark-tag" href="#/research/item/limis">LIMIS</a></div></div></header>
    <div class="limis-layout"><div class="limis-views">${views.map((v,i)=>viewPanel(v,i,views.length,title)).join('')}</div>
    <dl class="ich-facts">${facts}</dl></div>
    ${summary?`<section data-ai-section="${key}:description" data-content-origin="original" data-origin-url="${source}">
      <h2>馆方说明</h2><blockquote class="entry-original" lang="lt" cite="${source}">${esc(summary)}</blockquote>
      <p>${esc(r.inventoryInfo.author.title)} · ${external(source,'LIMIS · '+r.inventoryNo)}</p></section>`:''}
    <section data-ai-section="${key}:catalog" data-content-origin="original" data-origin-url="${source}"><h2>数字图版与著录</h2>
      ${views.map(({obj,source},i)=>`<p>${external(source,'#'+obj.id)} · ${esc(obj.title||r.title)} · ${esc(obj.media.originalFile.name)} · ${esc(obj.media.highestQualityImage.resolution)} px</p>`).join('')}
      <details><summary>完整馆方元数据 · LIMIS 原始字段</summary><pre>${esc(JSON.stringify(r,null,2))}</pre></details>
      <p>${external(source,'LIMIS · '+r.museum.title)} · 2026-12-30 采录</p></section>
    <template data-source-site><div class="rm-toc-site"><small>馆藏记录</small><a class="rm-site-brand" href="${source}" target="_blank" rel="noopener noreferrer"><span>LIMIS · ${esc(r.inventoryNo)}</span></a></div></template>
    </article>`,mount(root,signal){
      for(const button of root.querySelectorAll('.limis-zoom')){
        const image=button.querySelector('img');
        const fallback=()=>{button.hidden=true;};
        image.addEventListener('error',fallback,{signal});
        if(image.complete&&!image.naturalWidth)fallback();
        button.addEventListener('click',()=>openImageReader({thumbs:[image],trigger:button,signal}),{signal});
      }
    }};
}
