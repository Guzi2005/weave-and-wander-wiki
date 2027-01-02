import {painting} from './ocha.js';
import {lineIcon} from './line-icons.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {withResearchPresets} from './research-presets.js';
import {researchEntryHref} from './research-routes.js';
import {modelsForImage} from './prop-catalog.js';
import {institutionReference} from './institution-reference.js';
import {mountRelationEntry} from './relation-entry.js';
import {matchesToolTag,placeTags,toolMap} from './limis-tool-place.js';
import {photoLocation} from './limis-photo-place.js';
import {geoTags} from './museum-place-tags.js';
import {pictureActions,mountPictures} from './limis-pictures.js';
import {objectTitle,accessionHTML} from './catalog-type.js';
import {imageLibraryHref,cardsHref} from './image-navigation.js';
import {galleryById,limisImages,looseImages} from './limis-images.js';
import {openImageReader} from './image-reader.js';
import {additionalNames,paragraphNote} from './web-reference.js';
import {titleTags} from './title-tags.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=rows=>rows?.map(x=>x.title).join(' · ');
const text=html=>html?.replace(/<\/p>\s*<p>/g,'\n').replace(/<[^>]*>/g,'').replaceAll('&nbsp;',' ');
const external=(url,label)=>`<a class="wiki-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const trail=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
const albumStyles='<link rel="stylesheet" href="/library/stamps/pages.css">';
const field=(key,value)=>value?`<dt>${key}</dt><dd>${value}</dd>`:'';
const glosses=new Map([
  ['XX a. 3 deš. – XX a. 4 deš.','20世纪20至30年代'],['1946 m.','1946年'],
  ['1936 m.','1936年'],['1972 m.','1972年'],['XIX a. vid.','19 世纪中叶'],['medis','木材'],
  ['tekinimas · drožyba','车木、雕刻'],['aliejinė tapyba','油画'],['Lietuva','立陶宛'],
  ['lino drobė · aliejiniai dažai · medis','亚麻画布、油彩、木材'],
  ['Nežinomas amatininkas','工匠不详'],['Nežinomas autorius','作者不详'],['fotografija','摄影'],['Dėmėta','有污斑'],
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
    <span class="deck-label">${objectTitle([row.accession,row.title].filter(Boolean).join(' · '),row.accession)}</span></a></div>`;
}
const resources=withResearchPresets([]);
const resource=id=>resources.find(r=>r.id===id);
const isTool=row=>!!(row.slide||row.tool);
const showId=row=>row.slide?'limis-spinning':row.show;
const tools=limisImages.filter(isTool);
const pageLabel=row=>row.slide?'第 '+row.slide+' 页':'第 '+row.page+' 图';
const tagLink=(row,t)=>row.shelf+'&tag='+encodeURIComponent(t);

function exhibitions(rows,entry){
  const ids=[...new Set(rows.map(showId))];
  return '<div class="limis-shows" role="group" aria-label="关联展览">'+ids.map(id=>{
    const show=resource(id);
    // When the poster is only available remotely, identify a local exhibit as such.
    const display=show.cover||tools.find(r=>showId(r)===id&&r.cover.startsWith('/')).cover;
    const label=id==='limis-spinning'?'立陶宛的纺纱工具':'纺杆与纺锤';
    const title=show.title.replace(' · ','　');
    return `<div><button type="button" class="limis-poster" aria-haspopup="dialog" aria-label="放大${label}${show.cover?'封面':'展品'}"><img width="54" height="66" src="${display}" alt="${esc(title)}${show.cover?'':'（展品）'}"></button>
      <a href="${researchEntryHref(show)}" title="${esc(title)}"><small>${entry?pageLabel(entry):'线上展览'}</small>${label}</a></div>`;
  }).join('')+'</div>';
}

function mountGallery(root,signal,permissions){
  mountPictures(root,signal,permissions);
  const posters=[...root.querySelectorAll('.limis-poster')];
  for(const button of posters)button.addEventListener('click',()=>openPoster(button,posters,signal),{signal});
}

function openPoster(button,posters,signal){
  const index=posters.indexOf(button);
  const image=button.querySelector('img'),caption=document.createElement('div');
  caption.className='limis-caption limis-show-caption';
  const link=button.nextElementSibling.cloneNode(false);
  link.textContent=image.alt+'　查看展览 →';
  caption.append(link);
  openImageReader({thumbs:[image],trigger:button,signal,caption,zoomFrom:image});
  const dialog=caption.closest('dialog');
  if(!dialog||posters.length<2)return;
  const move=step=>{
    const next=posters[(index+step+posters.length)%posters.length];
    dialog.addEventListener('close',()=>{if(!signal.aborted)next.click();},{once:true});
    dialog.close();
  };
  for(const [step,label] of [[-1,'上一展览'],[1,'下一展览']]){
    const control=document.createElement('button');
    control.type='button';
    control.textContent=step<0?'←':'→';
    control.setAttribute('aria-label',label);
    control.onclick=()=>move(step);
    if(step<0)caption.prepend(control);else caption.append(control);
  }
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      move(event.key==='ArrowLeft'?-1:1);
    }
  });
}

function toolDirectory(rows,crumbs,tag,permissions){
  const shelf=rows[0].shelf;
  const matches=tag?rows.filter(t=>matchesToolTag(t,tag)):[];
  const selected=matches.length?tag:'';
  const filtered=selected?matches:rows;
  const filters=[...new Set(rows.map(t=>t.type))];
  if(selected&&!filters.includes(selected))filters.push(selected);
  return {html:`<section class="ap-image-library deck-page deck-directory limis-tools">${breadcrumbHTML(...crumbs)}
    <header class="ap-detail-heading"><div class="ap-heading-copy"><div class="ap-title-row"><h1>纺织工具</h1><span class="limis-count">${filtered.length} 件</span></div></div>
    ${exhibitions(rows)}</header>
    <nav class="mp-asset-links" aria-label="工具类别">${['',...filters].map(t=>`<a class="ap-bookmark-tag" href="${t?tagLink(rows[0],t):shelf}" ${selected===t?'aria-current="page"':''}>${esc(t||'全部')}</a>`).join('')}</nav>
    <div class="deck-grid deck-postcards loose-prints">${filtered.map(r=>`<div class="limis-tile">
      <a href="${r.href}"><span class="deck-print"><img loading="lazy" src="${r.cover}" alt="${esc(r.title)}" referrerpolicy="no-referrer"></span>
      <span class="deck-label">${accessionHTML(r.accession)}${esc(r.title)}</span></a>${pictureActions(r.views[0])}</div>`).join('')}</div></section>`,
    mount(root,signal){mountGallery(root,signal,permissions);}};
}

function toolHeader(row,path){
  const {record:r,title}=row;
  const tags=row.tags.filter(t=>!row.titlePath.includes(t)&&t!==row.place?.city&&t!=='Nežinomas amatininkas');
  return `<header class="ap-detail-heading"><div class="ap-heading-copy"><div class="ap-title-row">
    <h1>${accessionHTML(row.accession)}<span data-entry-title>${esc(title)}</span>${additionalNames(title,[{lang:r.attachment?'en':'lt',text:r.title}],{inline:true})}</h1></div>
    <nav class="mp-asset-links" aria-label="标签">${titleTags([...path.slice(2),[row.type,tagLink(row,row.type)]])}
    ${tags.map(t=>titleTags([[t,tagLink(row,t)]])).join('')}${placeTags(row,true)}</nav></div>
    ${toolSequence(row)}</header>`;
}

const materialNames={medis:'木材',molis:'黏土','beržo mediena':'桦木',metalas:'金属'};
const techniqueNames={
  'drožyba':'木雕',tekinimas:'车木','dažymas':'着色',kalyba:'锻造',
  'gilusis pjaustinėjimas':'深刻','kontūrinis pjaustinėjimas':'轮廓刻',
  'reljefinis pjaustinėjimas':'浮雕','kiaurapjūvis pjaustinėjimas':'透雕',
  'monochrominis dažymas':'单色彩绘','polichrominis dažymas':'多色彩绘'
};
const measureNames={
  'aukštis':'高','skersmuo':'直径','ilgis':'长','plotis':'宽','skersmuo (angos)':'孔径',
  'aukštis (visos verpstės)':'通高','aukštis x plotis (mentelės)':'板面高 × 宽',
  'ilgis (galvos)':'头部长','plotis (galvos)':'头部宽','ilgis (pasėstės)':'座板长',
  'skersmuo (rato)':'轮径','plotis (per vidurį)':'中宽','plotis (viršuje)':'上宽',
  'plotis (apačioje)':'下宽','ilgis (smeigtuko)':'插针长'
};
function dimensions(measurements){
  return measurements?.map(value=>{
    const [name,size]=value.split(' – ');
    if(!size||!measureNames[name])return esc(value);
    return measureNames[name]+' '+esc(size.replaceAll(',','.').replaceAll('x',' × '));
  }).join('<br>');
}
function period(value){
  if(!value)return '';
  if(value==='I tūkst. pr. Kr.')return '公元前 1 千纪';
  const centuries={'XVIII':'18','XIX':'19','XX':'20'};
  return value.replace(/^~/,'约 ').replace(/(\d+) m\./g,'$1 年')
    .replace(/(XVIII|XIX|XX) a\./g,(_,roman)=>centuries[roman]+' 世纪')
    .replace(' I p.','上半叶').replace(' II p.','下半叶').replace(' vid.','中叶')
    .replace(' pab.','末').replace(' pr.','初').replace(' – ','至');
}
function toolFacts(row){
  const r=row.record;
  const terms=(list,dict)=>list?.map(({title})=>esc(dict[title]||title)).join('、');
  const maker=r.authors?.filter(a=>!a.title.startsWith('Nežinomas ')).map(a=>esc(a.title)).join('、');
  const fields=field('年代',esc(period(r.creationDateStr||r.manufactureDateStr)))+
    field('作者',maker)+field('尺寸',dimensions(r.measurements))+
    field('材料',terms(r.materials,materialNames))+field('工艺',terms(r.techniques,techniqueNames));
  return fields?'<dl class="ich-facts ap-entry-metadata ap-sampler-facts" aria-label="藏品元数据">'+fields+'</dl>':'';
}

function toolMetadata(row){
  const r=row.record,licence=row.views[0].obj.licence;
  const fields=field('保存状况',esc(glosses.get(r.condition?.title)||r.condition?.title))+
    field('登记号',r.primaryAccountingNo&&r.primaryAccountingNo!==row.accession?accessionHTML(r.primaryAccountingNo):'')+
    field('图像许可',licence.link?`<a href="${esc(licence.link)}" target="_blank" rel="noopener noreferrer">${esc(licence.abbreviation)}${licence.link.includes('/4.0/')?' 4.0':''}</a>`:'');
  return fields?'<template data-asset-metadata><dl class="kamon-metadata limis-meta" aria-label="元数据">'+fields+'</dl></template>':'';
}

function plateLabel(view){
  const file=view.member.attachment?.attachment.fileName||view.obj.media?.originalFile?.name;
  return ['查看馆方图版',file,view.width+' × '+view.height+' px'].filter(Boolean).join('　');
}

function toolSidebar(row){
  const site=resource('limis');
  const models=modelsForImage(row.href).map(({model,role})=>
    `<template data-source-site><div class="rm-toc-site"><small>${model.imageEntry===row.href?'三维复刻':role}</small>
    <a class="limis-model" href="${model.href}"><img width="160" src="${model.cover}" alt="">${model.title}</a></div></template>`).join('');
  const source=`<template data-source-site><div class="rm-toc-site limis-source">
    <div class="rm-source-identity"><a class="rm-site-brand" href="${researchEntryHref(site)}"><img src="${site.logo}" alt="LIMIS"></a></div>
    <div class="rm-source-actions"><a class="rm-site-original" data-site-article href="${esc(row.source)}" target="_blank" rel="noopener noreferrer">${row.record.attachment?'查看展览原文':'查看馆藏记录'}</a>
    <a data-image-original href="${esc(row.views[0].source)}" aria-label="查看馆方图版" title="${esc(plateLabel(row.views[0]))}" target="_blank" rel="noopener noreferrer">${lineIcon('images')}</a></div>
    </div></template>`;
  return toolMap(row)+toolMetadata(row)+institutionReference(resource(row.institution),'馆藏机构')+
    '<template data-source-site><div class="rm-toc-site limis-exhibit"><small>关联展览</small>'+exhibitions([row],row)+'</div></template>'+
    models+source;
}

function toolSequence(row){
  const group=limisImages.filter(t=>showId(t)===showId(row)).sort((a,b)=>(a.slide||a.page)-(b.slide||b.page));
  const index=group.indexOf(row);
  return '<nav class="limis-sequence" aria-label="同展图版">'+[group[index-1],group[index+1]].map((r,i)=>{
    if(!r)return '';
    const label=(i?'下一件':'上一件')+'　'+pageLabel(r)+'　'+esc(r.title);
    return `<a rel="${i?'next':'prev'}" href="${r.href}" title="${label}" aria-label="${label}">${lineIcon(i?'chevron-right':'chevron-left')}</a>`;
  }).join('')+'</nav>';
}

function toolPanel(row,v,i){
  const label=row.views.length>1?'图 '+(i+1):'';
  const alt=[row.title,label].filter(Boolean).join('　');
  const credit=v.member.attachment?.author?.trim();
  const caption=[label,credit?'摄影　'+esc(credit):''].filter(Boolean).join('　');
  return `<figure${i?' hidden':''}><div class="limis-frame"><button class="limis-zoom" type="button" aria-label="放大${esc(alt)}" aria-haspopup="dialog">
    <img src="${v.src}" width="${v.width}" height="${v.height}" alt="${esc(alt)}" referrerpolicy="no-referrer"></button>${pictureActions(v)}</div>
    ${caption?`<figcaption class="ap-caption" data-image-caption>${caption}</figcaption>`:''}</figure>`;
}

function toolGallery(row){
  const thumbs=row.views.length<2?'':'<div class="ap-thumbnails" role="group" aria-label="切换图片">'+
    row.views.map((v,i)=>`<button type="button" data-tool-view="${i}" aria-label="查看图 ${i+1}" aria-pressed="${i===0}"><img src="${v.src}" alt="" referrerpolicy="no-referrer"></button>`).join('')+'</div>';
  return '<div class="limis-views">'+row.views.map((v,i)=>toolPanel(row,v,i)).join('')+thumbs+'</div>';
}

function mountToolEntry(root,row,signal,permissions){
  mountPictures(root,signal,permissions);
  const shell=root.closest('.rm-shell')||root;
  // The article navigation clones the source templates after the gallery mounts.
  shell.addEventListener('click',event=>{
    const poster=event.target.closest('.limis-exhibit .limis-poster');
    if(poster)openPoster(poster,[poster],signal);
  },{signal});
  const figures=root.querySelectorAll('.limis-views figure');
  const thumbs=root.querySelectorAll('[data-tool-view]');
  for(const [index,button] of thumbs.entries()){
    button.addEventListener('click',()=>{
      figures.forEach((f,i)=>{f.hidden=i!==index;});
      thumbs.forEach((thumb,i)=>thumb.setAttribute('aria-pressed',String(i===index)));
      const source=shell.querySelector('.limis-source [data-image-original]');
      if(source){
        source.href=row.views[index].source;
        source.title=plateLabel(row.views[index]);
      }
    },{signal});
  }
  mountRelationEntry(root,row.href);
}

function toolEntry(row,path,permissions){
  const {record:r,views,slide,caption,source}=row;
  const count=[532576653,532581802,533059599,452990746].includes(r.id)?2:1;
  const description=slide?'<p>'+esc(caption)+paragraphNote('lnm-spinning-'+slide,row.reference,caption)+'</p>':
    excerpt(views[0],text(r.publicityInformation).split(/(?<=\.)\s+/).slice(0,count).join(' '),caption,
      '馆藏说明及著录项　'+(r.inventoryInfo?.author?.title||r.museum.title),'caption',row.accessed);
  return {html:`<article class="limis-tools ap-image-library limis-image" data-limis-id="${r.id}" data-inline-citations>
    ${breadcrumbHTML(...path,row.title)}${toolHeader(row,path)}
    <div class="limis-layout">${toolGallery(row)}
      <div class="limis-copy">${toolFacts(row)}
      <section data-ai-section="limis-image-${r.id}:description" data-content-origin="original-edited" data-origin-url="${source}">
        <h2>${slide?'展签摘译':'馆方说明与摘译'}</h2>${description}
      </section></div>
    </div>${toolSidebar(row)}</article>`,mount(root,signal){mountToolEntry(root,row,signal,permissions);}};
}

export function topicDirectory(topic,rows,category,tag,permissions={}){
  const groups=[[topic.category,topic.label,rows.filter(r=>!r.slide&&!r.tool)]];
  if(topic.id==='paintings')groups.push(['nihonga','日本画',[{href:painting.href,accession:painting.id,title:painting.title,
    record:{title:'校方图录题签'},cover:painting.cover,views:[{width:320,height:400}]}]]);
  if(topic.id==='tools')groups.push(['textile-tools','纺织工具',rows.filter(r=>r.slide||r.tool)]);
  const child=groups.find(([key])=>category===key);
  const heading=child?child[1]:topic.name;
  const crumbs=child?[...trail,[topic.name,topic.href],heading]:[...trail,heading];
  if(child?.[0]==='textile-tools'&&child[2].length)return toolDirectory(child[2],crumbs,tag,permissions);
  const tile=child?child[2].map(museumTile).join(''):groups.map(([key,label,items])=>
    `<div><a href="${topic.href}&category=${key}"><span class="deck-print"><img src="${items[0].cover}" alt=""></span><span class="deck-label">${label}（${items.length}）</span></a></div>`).join('');
  return {html:albumStyles+`<section class="ap-image-library deck-page deck-directory">${breadcrumbHTML(...crumbs)}
    <header class="deck-heading"><h1>${heading}</h1><span class="deck-count">${child?child[2].length:groups.reduce((sum,g)=>sum+g[2].length,0)}</span></header>
    <div class="deck-grid deck-postcards loose-prints">${tile}</div></section>`,mount(){}};
}
export function looseDirectory(tag){
  const list=tag?limisImages.filter(row=>row.tags.includes(tag)||(!isTool(row)&&photoLocation(row).path.some(([name])=>name===tag))):looseImages;
  const heading=tag?esc(tag):'散张';
  return {html:albumStyles+`<section class="ap-image-library deck-page deck-directory">
    ${breadcrumbHTML(...trail,heading)}<header class="deck-heading"><h1>${heading}</h1>
    <span class="deck-count" aria-label="收录 ${list.length} 件">${list.length}</span></header>
    <div class="deck-grid deck-postcards loose-prints">${list.map(museumTile).join('')}</div></section>`,mount(){}};
}

const translations={
  363432024:'这张贺卡由画家 Maria Orlowska Gabrys 创作。1967-12-22，历史研究所民族学家 Vacys Milius 从波兰扎科帕内寄给民俗生活博物馆，背面写有迎接 1968 年的新年祝福。',
  20000006709394:'这是一架卧式纪念纺车，座板和脚踏板经雕刻，其余部件用车床旋制。轮上有五个圆孔，安放线轴的两根立杆形似小塔。座板上的赠言写有巴黎及日期 1972-07-26。馆方撰文者为 Daiva Beliūnienė。',
  1176562640:'这幅半身肖像中的年轻女子侧转约四分之三脸，目视观者。馆方认为她的发式、头饰和服装具有 19 世纪中叶立陶宛女装的特征。画作原属艺术史家 Marija Matušakaitė 的母系家族 Tvirbutai，来自今凯代尼艾区 Kampai-Motiejūnai 一带已不存的家族庄园。',
  542492690:'新人及随行亲友的婚礼合影。谢杜瓦，1936 年。',
  212019457:'凯代尼艾一家人。',
  1301050546:'萨尤季斯在陶拉格夏季露天剧场举行集会。',
  1301291169:'萨尤季斯在陶拉格夏季露天剧场举行集会。人们庄重地擎着立陶宛三色旗行进。',
  1302772270:'萨尤季斯在陶拉格夏季露天剧场举行集会。立陶宛三色旗升起。',
  80956049:'作家安塔纳斯·茹考斯卡斯－维埃努奥利斯（坐在中央）与阿尼克什奇艾中学的学生和教师合影。照片出自维埃努奥利斯的相册。'
};
function excerpt(view,original,translation,section,suffix,accessed){
  const {member:r,source}=view;
  const ref={title:r.title,author:r.museum.title,section:(r.inventoryNo||r.primaryAccountingNo)+' · '+section,url:source,
    modified:date(r.inventoryInfo.updateDateTime),accessed};
  return `<blockquote class="entry-original" lang="lt" cite="${source}">${esc(original)}</blockquote>
    <p>${esc(translation)}${paragraphNote('limis-'+r.id+'-'+suffix,ref,translation)}</p>`;
}
function viewPanel(view,i,count,title,grouped){
  const {obj,src,width,height,source}=view;
  const label=view.member.id===90000004118379?'展览选用图版':view.member.attachment?'展览图版':view.member.museum.id===805191||galleryById.get(view.member.id)?.sash||galleryById.get(view.member.id)?.tool?'馆图 '+(i+1):[150000030049408,150000029994450,542492690,1176562640,363432024].includes(view.member.id)?'正面':grouped?'第 '+(i+1)+' 幅 · '+view.member.inventoryNo:count===1?'馆藏图像':i===0?'正面':'背面';
  const license=obj.licence;
  const member=view.member;
  const detail=grouped?`<div class="limis-print-meta"><bdi class="ap-accession">${esc(member.inventoryNo)}</bdi>${member.primaryAccountingNo?' · '+esc(member.primaryAccountingNo):''}
    <br>${esc(member.measurements.join(' · '))} · ${external(source,'LIMIS '+member.id)}</div>`:'';
  return `<figure>${detail}<button class="limis-zoom" type="button" aria-label="放大${label}" aria-haspopup="dialog">
    <img src="${src}" width="${width}" height="${height}" alt="${esc(title)} · ${label}" referrerpolicy="no-referrer"></button>
    <figcaption>${external(source,'LIMIS · '+label)} · ${width} × ${height} ·
    ${member.attachment?esc(member.attachment.author)+' · '+esc(member.attachment.owner)+' · ':''}${license.link?external(license.link,license.abbreviation):'未注明开放许可'}
    ${license.abbreviation==='InC-EDU'?' · 受版权保护，允许教育用途':''}${src.startsWith('https:')?' · 馆方在线图像':''}</figcaption></figure>`;
}

function exhibitNote(row){
  const sky=row.show==='limis-sky';
  const text=sky?'展签记载，床罩由 Emilija Patiejūnaitė 在伊格纳利纳区 Mažviliškė 村织成，纹样包括菱形与植物。':
    '展览导言将这批幻灯片的摄影者记作 Živilė Baltušnikaitė，笔名 Živilė Baltė。';
  const ref={title:sky?'Dangaus ženklai aukštaičių raštuose':'Beria saujom, ima glėbiais, vėl ima saujom ir dalina visiems (Grūdai)',
    author:sky?'Virginija Bareikienė、Jūratė Zamuškienė':'Sigita Žukauskaitė',section:sky?'第 1 图展签':'导言第 2 段',
    url:'https://www.limis.lt/v-exhibition/exhibitions/slides/'+(sky?'805272/60309':'805307/128242'),accessed:row.accessed};
  return `<section data-ai-section="limis-image-${row.record.id}:exhibit" data-content-origin="original-edited" data-origin-url="${ref.url}"><h2>展览补记</h2>
    <p>${text}${paragraphNote('show-'+row.record.id,ref,text)}</p></section>`;
}
export function limisEntry(row,permissions={}){
  const tool=isTool(row);
  const {record:r,title,postcard,views,source,shelf}=row;
  const path=[...trail,...(row.topic?[[row.topic.name,row.topic.href],[row.titlePath[1],shelf]]:postcard?[['卡片',cardsHref],['明信片',shelf]]:[['散张',shelf]])];
  if(tool)return toolEntry(row,path,permissions);
  const location=photoLocation(row);
  const labels=new Set([...row.titlePath,...location.path.map(([name])=>name)]);
  const subjects=row.tags.filter(t=>!labels.has(t)).map(t=>`<a class="ap-bookmark-tag" href="${imageLibraryHref}&topic=limis&tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('');
  const author=r.authors?.map(a=>[a.title,names(a.roles)].filter(Boolean).join(' · ')).join('；');
  const grouped=row.members.length>1;
  const info=r.inventoryInfo||{};
  const siblings=row.show?limisImages.filter(x=>x.show===row.show):[];
  const showName=({'limis-spindles':'早期纺纱工具 · 纺杆与纺锤','limis-sky':'奥克施泰蒂亚纹样中的天象','limis-harvest':'黑麦收割节','limis-buracas':'巴利斯·布拉恰斯镜头下的民族服饰'})[row.show];
  const exhibit=row.show?field('参展记录',`<a href="#/research/item/${row.show}">${showName} · 第 ${row.page} 图</a>`+
    [siblings[row.page-2],siblings[row.page]].map((t,i)=>t?`　<a href="${t.href}">${i?'下一张':'上一张'}</a>`:'').join('')):'';
  const book=row.sash?field(row.sash.uncertain?'待核图录':'收录图录',row.sash.locators.map(({figure,page})=>
    `<a href="#/asset/WW-BIB-LT-TUMENAS-2002?pdfPage=${page-1}">Tumėnas（2002），${figure}，第 ${page} 页</a>`).join('<br>')):'';
  const facts=book+exhibit+
    field('馆藏号',!r.inventoryNo?'馆录未列，见初始登记号':grouped?views.map(v=>external(v.source,v.member.inventoryNo)).join('<br>'):external(source,r.inventoryNo))+
    field('馆藏类型',esc(row.type)+' · <span lang="lt">'+esc(r.type.title)+'</span>')+
    (row.institution?field('收藏机构',`<a href="#/research/institutions/entries/${row.institution}">${esc(row.museumName)}</a><br><span lang="lt">${esc(r.museum.title)}</span>`):lt('收藏机构',r.museum.title))+lt(row.show?'初始登记号':'总登记号',grouped?'':r.primaryAccountingNo)+lt('馆藏类别',r.fund)+lt('所属藏集',r.set)+
    lt('所属收藏',r.valuableCollection?.parentTitle)+lt('原件与复制',r.authenticity?.title)+
    lt(r.authors?.some(a=>a.roles?.some(role=>role.title==='pateikėjas'))?'相关人物':'作者',author)+lt('创作时间',r.creationDateStr)+lt('创作地点',r.creationLocation?.detailedInfo)+
    (row.place?field(row.place.role,`<a href="${row.place.href}">${esc(row.place.city)}</a>　${external('https://www.openstreetmap.org/search?query='+encodeURIComponent(row.place.address+', '+(row.place.country||'Lithuania')),'地图检索')}`):'')+
    lt('制作方',names(r.manufacturers))+lt('制作时间',r.manufactureDateStr)+lt('制作地点',r.manufactureLocation?.detailedInfo)+
    lt('相关时期',names(r.creationRelatedPeriodEvents))+lt('出版资料',r.publicationInfo?.title)+
    (r.publicationInfo?field('插图标记',r.publicationInfo.illustrated?'是':'否'):'')+
    lt('主题',names(r.themes))+lt('尺寸',grouped?'':r.measurements?.join(' · '))+lt('材料',names(r.materials))+
    lt('技法',names(r.techniques))+lt('保存状况',r.condition?.title)+lt('状况说明',text(r.conditionDescription))+
    lt('权利人',names(r.copyright?.owners))+lt('编目',info.author?.title)+
    field('发布',date(info.publicationDateTime))+field('更新',date(info.updateDateTime))+
    (r.id===542492690?field('参展记录','<a href="#/research/item/limis-weddings">立陶宛民族志博物馆藏婚礼照片 · 第 29 幅</a>'):'')+
    field('原始记录',row.members.map(m=>external('https://www.limis.lt/valuables/e/'+m.museum.id+'/'+m.id,'LIMIS · '+m.id)).join('<br>'));
  const summary=text(r.publicityInformation);
  const citations=row.caption&&!row.show?views.map(v=>{
    const m=v.member;
    return (grouped?'<h3>'+esc(m.inventoryNo)+'</h3>':'')+
      excerpt(v,text(m.publicityInformation),galleryById.get(m.id).caption,'馆藏说明第 1 段','caption',row.accessed);
  }).join(''):row.show?excerpt(views[0],summary.split(/(?<=\.)\s+/).slice(0,r.id===90000004428975?4:r.id===90000004118379?3:1).join(' '),
    row.caption,'馆藏说明及著录项 · '+(info.author?.title||r.museum.title),'caption',row.accessed):translations[r.id]?views.map(v=>{
    const m=v.member;
    const original=text(m.publicityInformation).split(/\n+/).map(s=>s.trim()).filter(Boolean);
    return (grouped?'<h3>'+esc(m.inventoryNo)+'</h3>':'')+
      excerpt(v,grouped?original[0]:original.join('\n'),translations[m.id],m.id===80956049?'说明第 1–2 段':m.id===20000006709394?'说明及题记，Daiva Beliūnienė 撰':'说明第 1 段','caption',row.accessed);
  }).join(''):'';
  const bio=r.id===1301050546?excerpt(views[0],'Benjaminas Pocius (1939 – 2023) – fotožurnalistas, fotomenininkas iš Tauragės.',
    '本雅米纳斯·波丘斯（1939—2023）是来自陶拉格的摄影记者和摄影艺术家。','说明第 2 段首句','bio',row.accessed):'';
  const key='limis-image-'+r.id;
  return {html:albumStyles+`<article class="ich-page stamp-album limis-image" data-limis-id="${r.id}">
    ${breadcrumbHTML(...path,title)}
    <header class="ap-detail-heading"><div class="ap-heading-copy"><div class="ap-title-row">
      <h1 class="page-title"><span data-entry-title>${objectTitle([row.accession,title].filter(Boolean).join(' · '),row.accession)}</span>${additionalNames(title,[{lang:'lt',text:r.title}],{inline:true})}</h1>
    </div><div class="mp-asset-links">${titleTags(path.slice(2))}<a class="ap-bookmark-tag" href="#/research/item/limis">LIMIS</a>${subjects}${geoTags(location.path,location.role)}</div></div></header>
    <div class="limis-layout"><div class="limis-views">${views.map((v,i)=>viewPanel(v,i,views.length,title,grouped)).join('')}</div>
    <dl class="ich-facts">${facts}</dl></div>
    ${row.show&&[90000004428975,284624331].includes(r.id)?exhibitNote(row):''}
    ${citations?`<section data-ai-section="${key}:description" data-content-origin="original-edited" data-origin-url="${source}"><h2>馆方说明与摘译</h2>${citations}${bio?'<h3>摄影者</h3>'+bio:''}</section>`:summary?`<section data-ai-section="${key}:description" data-content-origin="original" data-origin-url="${source}">
      <h2>馆方说明</h2><blockquote class="entry-original" lang="lt" cite="${source}">${esc(summary)}</blockquote>
      <p>${esc(info.author?.title)} · ${external(source,'LIMIS · '+r.inventoryNo)}</p></section>`:''}
    <section data-ai-section="${key}:catalog" data-content-origin="original" data-origin-url="${source}"><h2>数字图版与著录</h2>
      ${views.map(({obj,source},i)=>`<p>${external(source,'#'+obj.id)} · ${esc(obj.title||r.title)} · ${esc(obj.media.originalFile.name)} · ${esc(obj.media.highestQualityImage.resolution)} px</p>`).join('')}
      <details><summary>${row.sash?'馆方著录字段':r.id===90000004118379?'馆方元数据 · 仅展览选用图版':[150000030049408,150000029994450,542492690,1176562640,363432024].includes(r.id)?'馆方元数据 · 仅正面图版':'完整馆方元数据 · LIMIS 原始字段'}</summary><pre>${esc(JSON.stringify(grouped?row.members:r,null,2))}</pre></details>
      <p>${external(source,'LIMIS · '+r.museum.title)} · ${row.accessed} 采录</p></section>
    <template data-source-site><div class="rm-toc-site"><small>馆藏记录</small><a class="rm-site-brand" href="${source}" target="_blank" rel="noopener noreferrer"><span>LIMIS · ${esc(r.inventoryNo||r.primaryAccountingNo||'展览第 '+row.slide+' 页')}</span></a></div></template>
    </article>`,mount(root,signal){
      for(const button of root.querySelectorAll('.limis-zoom')){
        const image=button.querySelector('img');
        const fallback=()=>{
          button.hidden=true;
          if(!button.parentElement.querySelector('.limis-fallback'))button.insertAdjacentHTML('afterend','<p class="limis-fallback">未能加载预览，请从下方 LIMIS 图版链接查看。</p>');
        };
        image.addEventListener('error',fallback,{signal});
        if(image.complete&&!image.naturalWidth)fallback();
        button.addEventListener('click',()=>{
          const caption=document.createElement('div');
          caption.className='limis-caption';
          caption.textContent=(grouped||!row.accession?'':row.accession+' · ')+image.alt;
          openImageReader({thumbs:[image],trigger:button,signal,caption});
        },{signal});
      }
    }};
}
