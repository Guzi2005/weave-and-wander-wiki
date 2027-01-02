import {painting} from './ocha.js';
import {japanesePainting} from './japanese-painting.js';
import {referenceHref} from './reference-photos.js';
import {limisImages,looseImages} from './limis-images.js';
import {topicDirectory,limisEntry,looseDirectory} from './limis-image-pages.js';
import {fuDirectoryView} from './fu-directory.js';
import {isFu,fuTitle,fuHref} from './fu-index.js';
import {displayTitle,compactTags} from './title-tags.js';
import {mediaIdentity,sameMedia} from './media-identity.js';
import {objectTitle} from './catalog-type.js';
import {cardView,cardSets,cardPicture,mountCardEditors} from './playing-cards.js';
import {stamps} from './stamps/catalog.js';
import {stampView} from './stamps/pages.js';
import {imageTopics,imageNavigation,imageLibraryHref,illustrationsHref,stampsHref,fdcHref,looseHref,cardsHref,paperDollsHref,dollsHref,textileSamplesHref,isSampler,dollTopics,samplerTopics} from './image-navigation.js';
import {latgaleDirectory} from './latgale-directory.js';
import {latgaleHref,latgaleTitle} from './latgale-tags.js';
import {samplerDirectory} from './sampler-directory.js';
import {dollDirectory,dollKind} from './doll-directory.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {researchEntryHref} from './research-routes.js';
import {withResearchPresets} from './research-presets.js';
import {loadHeritageCatalog} from './ich/catalog-loader.js';
import {classifyImage,imageKindBadge,loadMediaAnnotations} from './image-taxonomy.js';
import {isBookRecord} from './book-subjects.js';
import {illustrationDirectory,illustrationGroups,illustrationOrigin,illustrationSamples} from './illustration-directory.js';

export {imageLibraryHref};
export const imageTag='representation-2';
export {isBookRecord};
const pageSize=48;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function collectedImage(record,entry,index){
  if(!entry.path)return false;
  const tagged=entry.category==='图像' || entry.tagIds?.includes(imageTag) || ['image','plate','scan'].includes(entry.role);
  if(!tagged && entry.role && entry.role!=='source')return false;
  const upload=record._files?.find(file=>sameMedia(file.path,entry.path));
  const mime=upload?.type||entry.type||'';
  const filename=upload?.name||entry.path.split(/[?#]/)[0];
  const imageFile=/\.(?:avif|apng|png|jpe?g|jfif|webp|gif|svg|bmp|ico)$/i.test(filename);
  if(mime && mime!=='application/octet-stream'){
    if(!mime.startsWith('image/'))return false;
  }else if(!imageFile && !(tagged && !/\.\w+$/.test(filename)))return false;
  if(!tagged && /封面$|书影$|book cover$/i.test(entry.label||''))return false;
  if(!isBookRecord(record) && !['costume_books','bibliography'].includes(record.collection_id))return true;
  if(tagged)return true;
  return index>0 || /图版|图像|插图|内页|扫描页|照片/.test(entry.label||'') || Boolean(entry.originalUrl);
}
export const hasSourceImages=record=>record?.media?.some((entry,index)=>collectedImage(record,entry,index));

export function mediaKey(record,entry){
  return record._files?.find(file=>sameMedia(file.path,entry.path))?.id||mediaIdentity(entry.path);
}
function imageHeading(title,record){
  const base=record.title;
  if(base&&title.startsWith(base+' · ')){
    const shown=displayTitle(base,record);
    return {title,leaf:title.slice(base.length+3),titlePath:[...shown.path,shown.title]};
  }
  const shown=displayTitle(title,record);
  return {title,leaf:shown.title,titlePath:shown.path};
}
export function recordImages(records,annotations={},assets={}){
  const byPath=new Map();
  for(const record of records){
    const entries=(record.media||[]).filter((entry,index)=>collectedImage(record,entry,index));
    for(const entry of entries){
      const media=mediaKey(record,entry);
      // A single-image catalogue record owns its gallery link even when a garment also displays the photo.
      const shared=sameMedia(assets[record.id]?.referencePhoto?.path,entry.path);
      const plate=shared || record.category==='图像' && entries.length===1;
      if(byPath.has(mediaIdentity(entry.path)) && (!plate || byPath.get(mediaIdentity(entry.path)).plate))continue;
      const archive=record.museumObject?.limis||record.museumObject?.dimu;
      const href=shared?referenceHref(record.id):'#/asset/'+(archive?'images-':'')+encodeURIComponent(record.id);
      const baseTitle=plate?record.title:entry.title || (entries.length>1 && entry.label ? entry.label : record.title);
      const source=record.collection_id==='latgale'?'textilebase':record.source?.site==='Pinterest'?'pinterest':record.source?.site_id || 'records';
      const meta=classifyImage({record,entry,source,path:entry.path,title:baseTitle,label:entry.label,annotation:annotations[mediaIdentity(entry.path)]});
      byPath.set(mediaIdentity(entry.path),{plate,cover:entry.path,...imageHeading(meta.titleOverride||baseTitle,record),recordId:record.id,recordTitle:record.title,accession:record.museumObject?.accession,
        width:entry.width,height:entry.height,source,imageKind:meta.imageKind,photoTone:meta.photoTone,
        festivalIds:meta.festivalIds,note:meta.note,annotated:meta.annotated,
        href:plate?href:href+'?media='+encodeURIComponent(media)});
    }
  }
  return [...byPath.values()];
}
export function exhibitionImages(resources,annotations={}){
  return resources.flatMap(resource=>{
    const imageRow=(path,label)=>{
      const baseTitle=label;
      const meta=classifyImage({source:'exhibitions',path,title:baseTitle,label,annotation:annotations[mediaIdentity(path)]});
      return {cover:path,title:meta.titleOverride||baseTitle,titlePath:[resource.title],source:'exhibitions',
        imageKind:meta.imageKind,photoTone:meta.photoTone,festivalIds:meta.festivalIds,note:meta.note,annotated:meta.annotated,
        href:researchEntryHref(resource)+'?photo='+encodeURIComponent(path)};
    };
    return [...(resource.gallery||[]).map((path,i)=>imageRow(path,'展览图 '+(i+1))),
      ...(resource.articleBlocks||[]).filter(block=>block.image).map((block,i)=>imageRow(block.image,block.caption||'图 '+(i+1)))];
  });
}
export function heritageImages(photos,entries,annotations={}){
  const rows=[];
  for(const entry of entries){
    for(const [i,photo] of (photos[entry.id]||[]).entries()){
      const path='/assets/ich-photos/images/'+photo.id+'.webp';
      const baseTitle=entry.titleZh||entry.title;
      const meta=classifyImage({source:'unesco',path,title:baseTitle,annotation:annotations[mediaIdentity(path)]});
      rows.push({cover:path,title:meta.titleOverride||baseTitle,titlePath:['图 '+(i+1)],
        source:'unesco',imageKind:meta.imageKind,photoTone:meta.photoTone,festivalIds:meta.festivalIds,note:meta.note,annotated:meta.annotated,
        href:'#/research/techniques/element/'+encodeURIComponent(entry.id)+'?photo='+encodeURIComponent(photo.id)});
    }
  }
  return rows;
}
let heritage;
export function loadHeritageImages(){
  if(!heritage)heritage=Promise.all([
    fetch('/assets/ich-photos/photos.json').then(response=>{
      if(!response.ok)throw new Error('非遗照片目录未能加载');
      return response.json();
    }),loadHeritageCatalog()
  ]).then(([photos,catalog])=>heritageImages(photos,catalog.entries)).catch(error=>{heritage=null;throw error;});
  return heritage;
}
function unique(rows){
  const seen=new Set();
  return rows.filter(row=>{
    const key=row.card?row.href:mediaIdentity(row.cover);
    if(seen.has(key))return false;
    seen.add(key);return true;
  });
}
const KIND_FILTERS=[
  ['','全部类型'],
  ['photo','照片'],
  ['photo-color','彩色照片'],
  ['photo-mono','单色照片'],
  ['pattern','纹样'],
  ['drawing','图纸'],
];
const KIND_SET=new Set(KIND_FILTERS.map(([k])=>k));
function matchesKind(row,kind){
  if(!kind)return true;
  if(kind==='photo')return row.imageKind==='photo';
  if(kind==='photo-color')return row.imageKind==='photo' && row.photoTone!=='monochrome';
  if(kind==='photo-mono')return row.imageKind==='photo' && row.photoTone==='monochrome';
  return row.imageKind===kind;
}
function galleryHref(source,kind='',page=1){
  const params=new URLSearchParams({type:'images'});
  if(source)params.set('source',source);
  if(kind)params.set('kind',kind);
  if(page>1)params.set('page',String(page));
  return '#/assets?'+params;
}
function applyAnnotations(rows,annotations){
  if(!annotations||!Object.keys(annotations).length)return rows;
  return rows.map(row=>{
    const ann=annotations[mediaIdentity(row.cover)];
    if(!ann)return row;
    const meta=classifyImage({source:row.source,path:row.cover,title:row.title,annotation:ann});
    return {...row,...(meta.titleOverride?{title:meta.titleOverride,leaf:meta.titleOverride,titlePath:[]}:{}),imageKind:meta.imageKind,photoTone:meta.photoTone,
      festivalIds:meta.festivalIds,note:meta.note,annotated:meta.annotated};
  });
}
export function imageCatalog(data,items=[]){
  const resources=withResearchPresets(data.researchResources);
  const records=new Map(data.records.map(record=>[record.id,record]));
  // Some model and recipe references, including the Lhasa photographs, are catalogued with the asset.
  for(const {record} of items)if(record?.id && !records.has(record.id))records.set(record.id,record);
  const rows=[...recordImages([...records.values()].filter(record=>!isSampler(record)),{},data.assets),...exhibitionImages(resources)];
  for(const set of cardSets)for(const pic of set.images){
    const title=pic.title;
    const titlePath=set.postalCover?['首日封']:['卡片',set.category?.name,set.title!==title&&set.title].filter(Boolean);
    const meta=classifyImage({source:'cards',path:pic.cover,title});
    if(set.photoTone)meta.photoTone=set.photoTone;
    rows.push({...meta,title,titlePath,source:set.postalCover?'first-day-covers':'cards',card:pic,cover:pic.cover,href:pic.href});
  }
  rows.push({title:painting.id+' · '+painting.title,titlePath:['画作','日本画'],cover:painting.cover,accession:painting.id,
    href:painting.href,width:320,height:400,imageKind:'image',source:'paintings'});
  for(const row of limisImages){
    const {width,height}=row.views[0];
    rows.push({title:[row.accession,row.title].filter(Boolean).join(' · '),titlePath:row.titlePath,cover:row.cover,href:row.href,accession:row.accession,width,height,
      imageKind:row.topic?'image':row.postcard?'postcard':'photo',
      photoTone:row.record.techniques?.some(t=>t.title==='nespalvotoji fotografija')?'monochrome':undefined,
      source:row.topic?.id|| (row.postcard?'cards':'loose')});
  }
  return {resources,rows};
}
export function galleryImages(rows,extra=[],annotations={}){
  return applyAnnotations(unique([...rows,...extra]),annotations);
}
function imageShelves(records,rows){
  const scans=paths=>paths.filter(Boolean).map(path=>`<img src="${esc(path)}" alt="" decoding="async">`).join('');
  function samples(matches){
    return scans(records.filter(r=>matches(r)&&r.media?.[0]?.path).slice(0,3).map(r=>r.media[0].path));
  }
  const prints=['golly-misfitz','postcard-quimerch','ethnographic'].map(id=>cardSets.find(s=>s.id===id))
    .filter(Boolean).map(s=>cardPicture(s.coverFaces?.at(-1)??s.faces[0])).join('');
  return imageNavigation(imageLibraryHref,new Map([
    [illustrationsHref,scans(illustrationGroups(records,rows).filter(g=>!g.remote).slice(0,3).map(g=>illustrationSamples(g)[0]))],
    [stampsHref,scans(stamps.slice(0,3).map(s=>s.cover))],
    [fdcHref,scans(cardSets.filter(s=>s.postalCover).slice(0,3).map(s=>s.faces[0].cover))],
    [cardsHref,prints],
    ...imageTopics.map(t=>[t.href,scans(limisImages.filter(r=>r.topic===t).map(r=>r.cover))]),
    [looseHref,scans(looseImages.slice(0,3).map(r=>r.cover))],
    [paperDollsHref,samples(r=>r.collection_id==='paper-sheets')],
    [dollsHref,samples(r=>{const kind=dollKind(r);return kind&&!kind.paper;})],
    [textileSamplesHref,samples(r=>isSampler(r)&&r.media?.[0]?.path?.startsWith('/assets/research/samplers/'))]
  ]));
}
export function imageLibrary(data,params=new URLSearchParams(),items=[],permissions={}){
  if(params.get('topic')==='illustrations'){
    const records=data.records.filter(illustrationOrigin);
    const rows=recordImages(records,{},data.assets);
    return illustrationDirectory(data.records,rows,params);
  }
  if(params.get('topic')==='fu')return fuDirectoryView(data.records,params);
  if(params.get('topic')==='latgale')return latgaleDirectory(data.records,params);
  if(params.get('topic')==='limis')return looseDirectory(params.get('tag'));
  const section=imageTopics.find(t=>t.id===params.get('topic'));
  if(section){
    if(section.id==='paintings'&&params.get('item')===painting.id)return japanesePainting();
    const rows=limisImages.filter(r=>r.topic===section);
    const item=rows.find(r=>String(r.record.id)===params.get('item'));
    return item?limisEntry(item,permissions):topicDirectory(section,rows,params.get('category'),params.get('tag'),permissions);
  }
  if(params.get('topic')==='loose'){
    const row=looseImages.find(r=>r.members.some(m=>String(m.id)===params.get('item')));
    return row?limisEntry(row):looseDirectory();
  }
  if(['cards','first-day-covers'].includes(params.get('topic')))return cardView(params,permissions);
  if(params.get('topic')==='stamps'){
    if(params.get('series')==='set-lt020-2015'&&!params.has('stamp')&&!params.has('dress'))
      return cardView(new URLSearchParams('topic=first-day-covers&cover=lt-2015'),permissions);
    return stampView(params,permissions);
  }
  const topic=dollTopics.find(row=>row.id===params.get('topic'));
  if(topic)return dollDirectory(params,items,data.records,topic,permissions.canEditPictures);
  if(params.get('topic')==='samplers'){
    params=new URLSearchParams(params);
    params.set('topic','textile-samples');
    params.set('purpose','model');
  }
  const samples=samplerTopics.find(row=>row.id===params.get('topic'));
  if(samples)return samplerDirectory(data.records,params,samples);
  const {resources,rows}=imageCatalog(data,items);
  const sources=new Map([['','全部'],['records','馆藏与资料'],['cards','卡片'],['first-day-covers','首日封'],['loose','散张'],...imageTopics.map(t=>[t.id,t.name]),['exhibitions','馆方展图'],['unesco','UNESCO']]);
  if(rows.some(image=>image.source==='textilebase'))sources.set('textilebase','Textilebase · 拉特加莱');
  if(rows.some(image=>image.source==='pinterest'))sources.set('pinterest','Pinterest');
  for(const site of resources.filter(r=>['websites','institutions'].includes(r.kind) && rows.some(image=>image.source===r.id)))sources.set(site.id,site.title);
  const source=sources.has(params.get('source'))?params.get('source'):'';
  const kind=KIND_SET.has(params.get('kind'))?params.get('kind'):'';
  function results(extra=[],annotations={}){
    const merged=galleryImages(rows,extra,annotations);
    const matches=merged.filter(row=>(!source||row.source===source) && matchesKind(row,kind));
    const numPages=Math.max(1,Math.ceil(matches.length/pageSize));
    const page=Math.max(1,Math.min(numPages,parseInt(params.get('page'),10)||1));
    const cards=matches.slice((page-1)*pageSize,page*pageSize).map(({cover,title,leaf,titlePath,href,width,height,imageKind,photoTone,card,accession})=>{
      const badge=imageKindBadge(imageKind,photoTone);
      const badgeHtml=badge?`<em class="ap-img-badge is-${esc(imageKind)}${photoTone?' is-'+esc(photoTone):''}">${esc(badge)}</em>`:'';
      const content=`<div class="ap-card-image">${card?cardPicture(card,true):`<img loading="lazy" decoding="async" src="${esc(cover)}" alt="" ${width>0&&height>0?`width="${Number(width)}" height="${Number(height)}"`:''}>`}</div><div class="ap-card-caption"><span>${objectTitle(leaf||title,accession)}${compactTags(titlePath)}</span>${badgeHtml}</div>`;
      if(card)return `<div class="ap-card ap-kind-images" data-card-edit="${card.key}"><a href="${esc(href)}">${content}</a></div>`;
      return `<a class="ap-card ap-kind-images" href="${esc(href)}">${content}</a>`;
    }).join('');
    const link=(target,text)=>`<a href="${esc(galleryHref(source,kind,target))}">${text}</a>`;
    const paging=numPages>1?`<nav class="ap-image-pages" aria-label="影像分页">${page>1?link(page-1,'上一页'):''}<span>第 ${page} / ${numPages} 页</span>${page<numPages?link(page+1,'下一页'):''}</nav>`:'';
    return `<div class="lr-masonry ap-filter-results">${cards||'<p class="ap-empty">当前筛选条件下暂无图像。</p>'}</div>${paging}`;
  }
  const overview=!source&&!kind&&Number(params.get('page')||1)===1;
  const options=(entries,current)=>[...entries].map(([id,label])=>
    `<option value="${esc(id)}"${id===current?' selected':''}>${esc(label)}</option>`).join('');
  return {
    html:`<link rel="stylesheet" href="/library/stamps/pages.css"><section class="ap-image-library">
      ${breadcrumbHTML(['服饰图鉴','#/assets'],'影像')}
      <h1 class="image-heading">影像</h1>
      <div class="image-toolbar">${overview?imageShelves(data.records,rows):imageNavigation()}
        <div class="image-filters">
          ${overview?data.records.filter(r=>r.externalPhotos?.length).map(r=>'<a href="#/asset/'+encodeURIComponent(r.id)+'">'+esc(r.title)+'（'+r.externalPhotos.length+' 张外链）</a>').join(''):''}
          ${data.records.some(isFu)?'<a href="'+fuHref+'">'+fuTitle+'</a>':''}
          ${source==='textilebase'?'<a href="'+latgaleHref+'">'+latgaleTitle+'总目</a>':''}
          <label>来源<select data-gallery-filter>${options(sources,source)}</select></label>
          <label>类型<select data-gallery-filter>${options(KIND_FILTERS,kind)}</select></label>
        </div>
      </div><div data-gallery-results>${source==='unesco'?'<p role="status">正在加载照片…</p>':results()}</div></section>`,
    async mount(root,signal){
      const filters=root.querySelectorAll('[data-gallery-filter]');
      for(const select of filters){
        select.addEventListener('change',()=>{
          location.hash=galleryHref(filters[0].value,filters[1].value);
        },{signal});
      }
      const target=root.querySelector('[data-gallery-results]');
      if(!target)return;
      const needHeritage=!source || source==='unesco';
      try{
        const [annotations,extra]=await Promise.all([
          loadMediaAnnotations().catch(()=>({})),
          needHeritage?loadHeritageImages():Promise.resolve([]),
        ]);
        if(!signal.aborted)target.innerHTML=results(extra,annotations);
      }catch{
        if(signal.aborted)return;
        const retry=document.createElement('button');
        retry.type='button';retry.textContent='重新加载非遗照片';
        retry.onclick=()=>{retry.remove();this.mount(root,signal);};
        target.querySelector('[role="status"]')?.remove();target.append(retry);
      }finally{
        if(!signal.aborted)mountCardEditors(target,signal,permissions.canEditPictures);
      }
    }
  };
}
