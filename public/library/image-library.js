import {catalogText} from './catalog-type.js';
import {researchEntryHref} from './research-routes.js';
import {withResearchPresets} from './research-presets.js';
import {loadHeritageCatalog} from './ich/catalog-loader.js';

export const imageLibraryHref='#/assets?type=images';
export const imageTag='representation-2';
export const isBookRecord=record=>Boolean(record?._bookFormatIds?.length || record?._tagIds?.some(id=>id.startsWith('book-format-')) || record?.tagIds?.some(id=>id.startsWith('book-format-')));
const pageSize=48;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function collectedImage(record,entry,index){
  if(!entry.path)return false;
  const tagged=entry.category==='图像' || entry.tagIds?.includes(imageTag) || ['image','plate','scan'].includes(entry.role);
  if(!tagged && entry.role && entry.role!=='source')return false;
  const upload=record._files?.find(file=>file.path===entry.path);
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
  return record._files?.find(file=>file.path===entry.path)?.id||entry.path;
}
export function recordImages(records){
  const byPath=new Map();
  for(const record of records){
    const entries=(record.media||[]).filter((entry,index)=>collectedImage(record,entry,index));
    for(const entry of entries){
      const media=mediaKey(record,entry);
      // A single-image catalogue record owns its gallery link even when a garment also displays the photo.
      const plate=record.category==='图像' && entries.length===1;
      if(byPath.has(entry.path) && (!plate || byPath.get(entry.path).plate))continue;
      const href='#/asset/'+encodeURIComponent(record.id);
      byPath.set(entry.path,{plate,cover:entry.path,title:plate?record.title:entry.title || (entries.length>1 && entry.label ? entry.label : record.title),
        width:entry.width,height:entry.height,source:record.source?.site_id || 'records',
        href:plate?href:href+'?media='+encodeURIComponent(media)});
    }
  }
  return [...byPath.values()];
}
function exhibitionImages(resources){
  return resources.flatMap(resource=>{
    const imageRow=(path,label)=>({cover:path,title:resource.title+' · '+label,source:'exhibitions',
      href:researchEntryHref(resource)+'?photo='+encodeURIComponent(path)});
    return [...(resource.gallery||[]).map((path,i)=>imageRow(path,'展览图 '+(i+1))),
      ...(resource.articleBlocks||[]).filter(block=>block.image).map((block,i)=>imageRow(block.image,block.caption||'图 '+(i+1)))];
  });
}
export function heritageImages(photos,entries){
  const rows=[];
  for(const entry of entries){
    for(const [i,photo] of (photos[entry.id]||[]).entries()){
      rows.push({cover:'/assets/ich-photos/images/'+photo.id+'.webp',title:(entry.titleZh||entry.title)+' · '+(i+1),
        source:'unesco',href:'#/research/techniques/element/'+encodeURIComponent(entry.id)+'?photo='+encodeURIComponent(photo.id)});
    }
  }
  return rows;
}
let heritage;
function loadHeritageImages(){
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
    if(seen.has(row.cover))return false;
    seen.add(row.cover);return true;
  });
}
function galleryHref(source,page=1){
  const params=new URLSearchParams({type:'images'});
  if(source)params.set('source',source);
  if(page>1)params.set('page',String(page));
  return '#/assets?'+params;
}
export function imageLibrary(data,params=new URLSearchParams(),items=[]){
  const resources=withResearchPresets(data.researchResources);
  const records=new Map(data.records.map(record=>[record.id,record]));
  // Some model and recipe references, including the Lhasa photographs, are catalogued with the asset.
  for(const {record} of items)if(record?.id && !records.has(record.id))records.set(record.id,record);
  const rows=[...recordImages(records.values()),...exhibitionImages(resources)];
  const sources=new Map([['','全部'],['records','馆藏与资料'],['exhibitions','馆方展图'],['unesco','UNESCO']]);
  for(const site of resources.filter(r=>r.kind==='websites' && rows.some(image=>image.source===r.id)))sources.set(site.id,site.title);
  const source=sources.has(params.get('source'))?params.get('source'):'';
  function results(extra=[]){
    const matches=unique([...rows,...extra].filter(row=>!source||row.source===source));
    const numPages=Math.max(1,Math.ceil(matches.length/pageSize));
    const page=Math.max(1,Math.min(numPages,parseInt(params.get('page'),10)||1));
    const cards=matches.slice((page-1)*pageSize,page*pageSize).map(({cover,title,href,width,height})=>
      `<a class="ap-card ap-kind-images" href="${esc(href)}"><div class="ap-card-image"><img loading="lazy" decoding="async" src="${esc(cover)}" alt="" ${width>0&&height>0?`width="${Number(width)}" height="${Number(height)}"`:''}></div><div class="ap-card-caption"><span>${catalogText(title)}</span></div></a>`).join('');
    const link=(target,text)=>`<a href="${esc(galleryHref(source,target))}">${text}</a>`;
    const paging=numPages>1?`<nav class="ap-image-pages" aria-label="影像分页">${page>1?link(page-1,'上一页'):''}<span>第 ${page} / ${numPages} 页</span>${page<numPages?link(page+1,'下一页'):''}</nav>`:'';
    return `<div class="lr-masonry ap-filter-results">${cards}</div>${paging}`;
  }
  return {
    html:`<section class="ap-image-library"><h1>影像</h1><nav class="ap-image-sources" aria-label="按图像来源筛选">${[...sources].map(([id,name])=>`<a href="${esc(galleryHref(id))}"${source===id?' aria-current="page"':''}>${esc(name)}</a>`).join('')}</nav><div data-gallery-results>${source==='unesco'?'<p role="status">正在加载照片…</p>':results()}</div></section>`,
    async mount(root,signal){
      if(source && source!=='unesco')return;
      const target=root.querySelector('[data-gallery-results]');
      if(!target)return;
      try{
        const extra=await loadHeritageImages();
        if(!signal.aborted)target.innerHTML=results(extra);
      }catch{
        if(signal.aborted)return;
        const retry=document.createElement('button');
        retry.type='button';retry.textContent='重新加载非遗照片';
        retry.onclick=()=>{retry.remove();this.mount(root,signal);};
        target.querySelector('[role="status"]')?.remove();target.append(retry);
      }
    }
  };
}
