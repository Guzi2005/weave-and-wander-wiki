import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref,imageNavigation,isSampler,samplersHref} from './image-navigation.js';
import {mediaIdentity} from './media-identity.js';
import {esc} from './region-entry-cards.js';
import {recordHref} from './geography.js';
import {researchEntryHref} from './research-routes.js';

const licenses={
  'CC0 1.0':'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY-NC':'https://creativecommons.org/licenses/by-nc/3.0/tw/'
};
const external=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noreferrer">'+esc(title)+'</a>';
export function samplerCredit(record){
  const {photographer,imageCredit}=record.museumObject;
  if(!photographer&&!imageCredit)return '';
  const rights=record.source.license;
  const license=licenses[rights]?external(licenses[rights],rights):esc(rights);
  return (photographer?'摄影　':'图像　')+esc(photographer||imageCredit)+'　'+license+
    (record.source.site_id==='nmp-taiwan'?'（署名、非商业性使用）　馆藏描述　'+external('https://creativecommons.org/licenses/by/3.0/tw/','CC BY'):'');
}

function picture(record,back){
  const reverse=record.media.find(m=>m.label==='背面');
  const view=back&&reverse||record.media[0];
  const href=recordHref(record.id)+(view===record.media[0]?'':'?media='+encodeURIComponent(mediaIdentity(view.path)));
  const summary=record.date_text||record.museumObject.accession;
  return '<a class="sampler-piece" href="'+esc(href)+'">'+
    '<img loading="lazy" decoding="async" src="'+esc(view.path)+'" alt="'+esc(view.label)+'" width="'+Number(view.width)+'" height="'+Number(view.height)+'">'+
    '<strong>'+esc(record.title)+'</strong><small>'+esc(summary)+(back&&!reverse?' · 仅全貌':'')+'</small></a>';
}

function register(record){
  return '<li><span>'+esc(record.date_text||record.museumObject.dimensions||'')+'</span><a href="'+esc(recordHref(record.id))+'">'+esc(record.title)+'</a>'+
    '<small>'+esc(record.museumObject.accession)+'</small>'+
    '<a href="'+esc(record.source.url)+'" target="_blank" rel="noreferrer" aria-label="'+esc(record.title)+'，馆方看图">馆方看图 ↗</a></li>';
}

const shelves=[
  ['miao-samplers','苗族绣样','miao'],
  ['mek-samplers','柏林欧洲文化博物馆','darning'],
  ['met-samplers','大都会艺术博物馆','darning']
];
const study='https://www.cnacs.net.cn/14/';
function guide(){
  return '<section class="sampler-guide" data-ai-section="samplers:shidong"><h2>施洞苗族的母花本</h2>'+
    '<p>在贵州<a href="#/region/522630">台江县</a>施洞，绣娘把花样挑绣在布上，留下可反复查用的母花本，也叫老母花。织锦时，她先数绣样里一针跨过几根经线，再在织机上挑起相应的经线。彩色小花常用在衣领、衣襟，素色大花常用在围腰。</p>'+
    '<details><summary>从柱子花到衣袖，从母花本到围腰</summary>'+
    '<p>下列苗族绣样包括记录衣饰花纹的刺绣样本和教人织花的绣片。馆方推测的采集地已在各条目标明。织补样布另列，可对照各地练习针法的方式。</p>'+
    '<p>谭晓宁《纹的秩序与人的秩序》　'+external(study+'202303/4712.html','图 1、2 · 素色和彩色母花本 ↗')+'</p>'+
    '<p>谭晓宁、徐东升《施洞苗族母花纹样的生成与转化研究》　'+
    external(study+'202401/5644.html','上篇图 6–8 · 柱子花与衣袖 ↗')+'　'+
    external(study+'202401/5641.html','下篇图 10、15–16 · 围腰与挑经数纱 ↗')+'</p>'+
    '<p>剑河锡绣也用「老母花」这个名称。绣娘先在黑布上用白丝线挑出底样，再沿底样缀锡片。可对照'+
    external('https://lanmama.lib.hku.hk/items/show/44','贵州兰妈妈多彩衣妆苗绣博物馆藏背饰 1574 ↗')+'。</p>'+
    '<p>国家级非遗名录　<a href="#/research/techniques/china/13991">台江苗绣</a>　<a href="#/research/techniques/china/14494">苗族织锦技艺</a></p></details></section>';
}

function collection(title,records,back){
  const pictured=records.filter(r=>r.media?.length),others=records.filter(r=>!r.media?.length);
  const credits=[...new Set(pictured.map(samplerCredit).filter(Boolean))];
  return '<section class="sampler-collection"><div class="sampler-heading"><h2>'+title+'</h2><small>'+records.length+' 项</small></div>'+
    (pictured.length?'<div class="sampler-grid">'+pictured.map(row=>picture(row,back)).join('')+'</div>':'')+
    credits.map(credit=>'<p class="sampler-credit">'+credit+'</p>').join('')+
    (others.length?'<ul class="sampler-register">'+others.map(register).join('')+'</ul>':'')+'</section>';
}

function museum(id,title){
  return '<a href="'+researchEntryHref({kind:'institutions',id})+'">'+esc(title)+'</a>';
}
function miaoShelves(records,back){
  const groups=Map.groupBy(records,r=>r.source.site_id);
  return guide()+[...groups].map(([id,rows])=>{
    const name=({'fju-chinese-costume-culture-center':'辅仁大学中华服饰文化中心','nmp-taiwan':'国立台湾史前文化博物馆'})[id]||rows[0].source.site;
    return collection(id?museum(id,name):esc(rows[0].museumObject.repository),rows,back);
  }).join('');
}

export function samplerDirectory(records,params){
  const rows=records.filter(isSampler);
  const group=params.get('group'),back=params.get('side')==='back';
  const active=['miao','darning'].includes(group)?group:'';
  const href=(key,reverse)=>samplersHref+(key?'&group='+key:'')+(reverse?'&side=back':'');
  const tab=(url,label,selected)=>'<a href="'+url+'"'+(selected?' aria-current="page"':'')+'>'+label+'</a>';
  const groups=Map.groupBy(rows,r=>r.collection_id);
  const miao=groups.get('miao-samplers')?.length||0;
  const filters=miao?'<nav class="sampler-filters" aria-label="样布用途">'+
    tab(href('',back),'全部 '+rows.length,!active)+tab(href('miao',back),'苗族绣样 '+miao,active==='miao')+
    tab(href('darning',back),'织补样布 '+(rows.length-miao),active==='darning')+'</nav>':'';
  const content=shelves.map(([key,title,kind])=>{
    const items=groups.get(key);
    if(!items?.length||active&&kind!==active)return '';
    if(kind==='miao')return miaoShelves(items,back);
    const label=(key==='met-samplers'?'荷兰织补样布':'织补样布')+'　'+museum(items[0].source.site_id,title);
    return collection(label,items,back);
  }).join('');
  return {
    html:'<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/sampler-directory.css">'+
      '<article class="ap-image-library sampler-directory">'+breadcrumbHTML(['服饰图鉴','#/assets'],['影像',imageLibraryHref],'母花')+
      '<h1 class="image-heading">母花</h1><div class="image-toolbar">'+imageNavigation(samplersHref)+
      '<small>'+rows.length+' 项馆藏</small></div>'+
      '<div class="sampler-heading">'+filters+'<nav class="sampler-sides" aria-label="查看样布正反面">'+
      tab(href(active,false),'正面',!back)+tab(href(active,true),'背面',back)+'</nav></div>'+content+'</article>',
    mount(){}
  };
}
