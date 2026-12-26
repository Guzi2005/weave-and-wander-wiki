import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref,imageNavigation,isSampler,samplersHref} from './image-navigation.js';
import {mediaIdentity} from './media-identity.js';
import {esc} from './region-entry-cards.js';
import {recordHref} from './geography.js';
import {researchEntryHref} from './research-routes.js';
import {mek} from './mek-berlin.js';

const license='https://creativecommons.org/licenses/by-sa/4.0/';
export function samplerCredit(record){
  const {photographer}=record.museumObject;
  if(!photographer)return '';
  const rights=record.source.license;
  return '摄影　'+esc(photographer)+'　'+(rights==='CC BY-SA 4.0'?
    '<a href="'+license+'" target="_blank" rel="noreferrer">'+rights+'</a>':esc(rights));
}

function picture(record,back){
  const view=back&&record.media.find(m=>m.label==='背面')||record.media[0];
  const href=recordHref(record.id)+(view===record.media[0]?'':'?media='+encodeURIComponent(mediaIdentity(view.path)));
  return '<a class="sampler-piece" href="'+esc(href)+'">'+
    '<img loading="lazy" decoding="async" src="'+esc(view.path)+'" alt="'+esc(view.label)+'" width="'+Number(view.width)+'" height="'+Number(view.height)+'">'+
    '<strong>'+esc(record.title)+'</strong><small>'+esc(record.date_text||'年代未详')+'</small></a>';
}

function register(record){
  return '<li><span>'+esc(record.date_text)+'</span><a href="'+esc(recordHref(record.id))+'">'+esc(record.title)+'</a>'+
    '<small>'+esc(record.museumObject.accession)+'</small>'+
    '<a href="'+esc(record.source.url)+'" target="_blank" rel="noreferrer" aria-label="'+esc(record.title)+'，馆方看图">馆方看图 ↗</a></li>';
}

export function samplerDirectory(records,params){
  const rows=records.filter(isSampler);
  const pictured=rows.filter(row=>row.media?.length),others=rows.filter(row=>!row.media?.length);
  const back=params.get('side')==='back';
  const credits=[...new Set(pictured.map(samplerCredit))];
  const side=(label,reverse)=>'<a href="'+samplersHref+(reverse?'&side=back':'')+'"'+(reverse===back?' aria-current="page"':'')+'>'+label+'</a>';
  return {
    html:'<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/sampler-directory.css">'+
      '<article class="ap-image-library sampler-directory">'+breadcrumbHTML(['服饰图鉴','#/assets'],['影像',imageLibraryHref],'母花')+
      '<h1 class="image-heading">母花</h1><div class="image-toolbar">'+imageNavigation(samplersHref)+
      '<small>'+rows.length+' 件藏品</small></div>'+
      '<div class="sampler-heading"><h2>织补样布</h2><a href="'+researchEntryHref(mek)+'">'+mek.title+'</a>'+
      '<nav class="sampler-sides" aria-label="查看样布正反面">'+side('正面',false)+side('背面',true)+'</nav></div>'+
      '<div class="sampler-grid">'+pictured.map(row=>picture(row,back)).join('')+'</div>'+
      credits.map(credit=>'<p class="sampler-credit">'+credit+'</p>').join('')+
      (others.length?'<h2>馆方图录</h2><ul class="sampler-register">'+others.map(register).join('')+'</ul>':'')+
      '</article>',
    mount(){}
  };
}
