import {regionCardGrid} from './region-entry-cards.js';
import {workReference} from './cited-works.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref,imageNavigation,isSampler,isPatternModel,samplerPeople,samplerPlace} from './image-navigation.js';
import {mediaIdentity} from './media-identity.js';
import {esc} from './region-entry-cards.js';
import {recordHref} from './geography.js';
import {samplerImages} from './sampler-images.js';
import {samplerReadings} from './sampler-readings.js';
import {museumPaths} from './museum-place-tags.js';

const licenses={
  'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/',
  'Public Domain':'https://creativecommons.org/publicdomain/mark/1.0/',
  'SMM Open Access':'https://smm.org/collections/policy/',
  'CC0 1.0':'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY-NC':'https://creativecommons.org/licenses/by-nc/3.0/tw/'
};
const external=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noreferrer">'+esc(title)+'</a>';
export function samplerImageLinks(record){
  const urls=samplerImages[record.id];
  if(!urls?.length)return '';
  return '　'+urls.map((url,i)=>external(url,'馆图'+(urls.length>1?' '+(i+1):'')+' ↗')).join('　');
}
export function samplerCredit(record){
  const {photographer,imageCredit}=record.museumObject;
  if(!photographer&&!imageCredit)return '';
  const rights=record.source.license;
  const license=licenses[rights]?external(licenses[rights],rights):esc(rights);
  const credit=(photographer?'摄影　':'图像　')+esc(photographer||imageCredit);
  if(record.source.site_id!=='nmp-taiwan')return credit+'　'+license;
  const description=external('https://creativecommons.org/licenses/by/3.0/tw/','CC BY');
  return credit+'　<span>'+license+'（署名、非商业性使用）</span>　<span>馆藏描述　'+description+'</span>';
}

export function samplerDetails(record){
  const details=samplerReadings(record);
  if(!details.length)return '';
  const {path,width,height,originalUrl}=record.media[0];
  const image='<image href="'+esc(path)+'" width="'+width+'" height="'+height+'"/>';
  const figures=details.map(({box,label,note})=>{
    const [x,y,w,h]=box;
    return '<figure><a href="'+esc(originalUrl)+'" rel="noreferrer" target="_blank" aria-label="'+esc(label+'，打开原图')+'">'+
      '<svg class="sampler-crop" role="img" aria-label="'+esc(label)+'" viewBox="'+box.join(' ')+'">'+image+'</svg></a>'+
      '<figcaption><svg class="sampler-locator" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="局部在原图中的位置">'+image+
      ['white','#b53423'].map((color,i)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="'+color+'" stroke-width="'+(i?2:4)+'" vector-effect="non-scaling-stroke"/>').join('')+'</svg>'+
      '<strong>'+esc(label)+'</strong><span>'+esc(note)+'</span></figcaption></figure>';
  }).join('');
  const source=(record.id.startsWith('WW-MIA-')&&record.citations?.[0]?.url)||record.source.url;
  return '<link rel="stylesheet" href="/library/sampler-directory.css">'+
    '<section class="ap-detail-section sampler-readings" data-ai-section="'+esc(record.id)+':details" data-origin-url="'+esc(source)+'"><h2>局部讲解</h2>'+
    '<div>'+figures+'</div><p class="ap-caption">原图局部放大　'+external(source,record.museumObject.figure?'核对原文':'核对馆录')+'　'+external(originalUrl,'查看原图')+'</p></section>';
}

function provenance(record){
  const culture=record.place&&record.culture?.text;
  return [samplerPeople(record),culture&&'文化归属 '+culture,samplerPlace(record)].filter(Boolean).map(esc).join(' · ');
}

function picture(record,back){
  const reverse=record.media.find(m=>m.label==='背面');
  const view=back&&reverse||record.media[0];
  const href=recordHref(record.id)+(view===record.media[0]?'':'?media='+encodeURIComponent(mediaIdentity(view.path)));
  const object=record.museumObject;
  const summary=[isPatternModel(record)&&'母花',object.figure||object.type,record.date_text,record.title!==object.accession&&object.accession,!object.figure&&back&&!reverse&&(view.label==='全貌'?'仅全貌':'未标背面'),samplerReadings(record).length&&'局部讲解'];
  return '<a class="sampler-piece" href="'+esc(href)+'">'+
    '<img loading="lazy" decoding="async" src="'+esc(view.thumbnail||view.path)+'" alt="'+esc([record.title,object.accession,view.label].filter(Boolean).join(' · '))+'" width="'+Number(view.width)+'" height="'+Number(view.height)+'">'+
    '<strong>'+esc(record.title)+'</strong><span>'+provenance(record)+'</span><small>'+summary.filter(Boolean).map(esc).join(' · ')+'</small></a>';
}

function register(record){
  const o=record.museumObject;
  const label=o.sourceLabel||(o.figure?'原文图例':'馆方看图');
  const url=o.sourceLabel==='查看原图'?record.citations[0].url:record.source.url;
  const info=[isPatternModel(record)&&'母花',o.figure||o.type,record.date_text,record.title!==o.accession&&o.accession].filter(Boolean).join(' · ');
  return '<li><a href="'+esc(recordHref(record.id))+'">'+esc(record.title)+'</a>'+
    '<span>'+provenance(record)+'</span><small>'+esc(info)+'</small>'+
    '<a href="'+esc(url)+'" target="_blank" rel="noreferrer" aria-label="'+esc(record.title+' '+info+'，'+label)+'">'+label+' ↗</a></li>';
}

const study='https://www.cnacs.net.cn/14/';
function guide(){
  return '<section class="sampler-guide" data-ai-section="samplers:shidong"><h2>施洞苗族的母花本</h2>'+
    '<p>在贵州<a href="#/region/522630">台江县</a><a href="#/region/522630101">施洞镇</a>，绣娘把花样挑绣在布上，留下可反复查用的母花本，也叫老母花。织锦时，她先数绣样里一针跨过几根经线，再在织机上挑起相应的经线。彩色小花常用在衣领、衣襟，素色大花常用在围腰。</p>'+
    '<details><summary>从柱子花到衣袖，从母花本到围腰</summary>'+
    '<p>这里收录的苗族绣样包括记录衣饰花纹的刺绣样本和教人织花的绣片。馆方推测的采集地已在各条目标明。</p>'+
    workReference(study+'202303/4712.html')+workReference(study+'202401/5644.html')+
    '<p>剑河锡绣也用「老母花」这个名称。绣娘先在黑布上用白丝线挑出底样，再沿底样缀锡片。可对照'+
    external('https://lanmama.lib.hku.hk/items/show/44','贵州兰妈妈多彩衣妆苗绣博物馆藏背饰 1574 ↗')+'。</p>'+
    '<p>国家级非遗名录</p>'+regionCardGrid([{href:'#/research/techniques/china/13991',title:'台江苗绣'},
      {href:'#/research/techniques/china/14494',title:'苗族织锦技艺'}])+'</details></section>';
}

const peoples=new Map([
  ['普泰人（ผู้ไท）','pu-thai'],['宾夕法尼亚德裔（阿米什社群）','amish'],
  ['纳瓦霍人（Diné）','dine'],['胡楚尔人（Гуцули）','hutsul'],['埃维人（Ewe）','ewe'],['巴勒斯坦人','palestinian'],
  ['玛雅人（馆录 Tzotal Maya）','maya'],['宾夕法尼亚德裔（Pennsylvania Dutch）','pennsylvania-dutch'],
  ['苗族','miao'],['阿伊努人','ainu'],['毛利人（Māori）','maori'],['玛雅人（Tzotzil Maya）','maya'],['民族未注明','unspecified']
]);
function area(r){
  const o=r.museumObject;
  if(r.source.regionHref?.startsWith('#/region/52'))return '贵州';
  if(r.source.regionHref?.startsWith('#/region/53'))return '云南';
  return r.source.regionLabel||o.acquisitionPlace||o.usePlace||r.place||'地域未注明';
}
const kind=r=>r.museumObject.figure?'figures':r.museumObject.comparison||'samples';
const tab=(url,label,selected)=>'<a href="'+url+'"'+(selected?' aria-current="page"':'')+'>'+esc(label)+'</a>';

export function samplerDirectory(records,params,topic){
  const all=records.filter(isSampler);
  const locality=params.get('locality');
  const filtered=locality?all.filter(r=>museumPaths(r).some(path=>path.some(([name])=>name===locality))):[];
  const rows=filtered.length?filtered:all;
  const back=params.get('side')==='back';
  const group=r=>peoples.get(samplerPeople(r))||samplerPeople(r);
  const choices=[
    ['purpose','用途',r=>isPatternModel(r)?'model':'other',new Map([['model','母花'],['other','其他样本']])],
    ['group','民族',group,new Map(rows.map(r=>[group(r),group(r)==='maya'?'玛雅人（Maya）':samplerPeople(r)]))],
    ['area','地域',area,new Map([...new Set(rows.map(area))].map(label=>[label,label]))],
    ['kind','类别',kind,new Map([['samples','绣样与织样'],['figures','文献图例'],['darning','织补样布']])],
    ['detail','图解',r=>samplerReadings(r).length?'1':'0',new Map([['1','有局部讲解']])]
  ];
  const selected=new Map(choices.map(([key,,read,labels])=>{
    const value=key==='kind'&&params.get('group')==='darning'?'darning':params.get(key);
    return [key,labels.has(value)&&(key==='purpose'||rows.some(r=>read(r)===value))?value:''];
  }));
  function href(key,value){
    const query=new URLSearchParams();
    if(filtered.length)query.set('locality',locality);
    for(const [field,current] of [...selected,['side',back?'back':'']]){
      const next=key===field?value:current;
      if(next)query.set(field,next);
    }
    return topic.href+(query.size?'&'+query:'');
  }
  const matches=(r,skip)=>choices.every(([key,,read])=>key===skip||!selected.get(key)||selected.get(key)===read(r));
  const filters=choices.map(([key,title,read,labels])=>{
    const candidates=rows.filter(r=>matches(r,key));
    const counts=Map.groupBy(candidates,read);
    const value=selected.get(key);
    if(!value&&counts.size<2)return '';
    if(key==='area'){
      const options=[['','全部'],...labels].filter(([id])=>!id||counts.has(id)||id===value);
      return '<label class="sampler-area">地域<select data-sampler-area>'+options.map(([id,label])=>
        '<option value="'+esc(href(key,id))+'"'+(id===value?' selected':'')+'>'+esc(label)+
        ' '+(id?(counts.get(id)?.length||0):candidates.length)+'</option>').join('')+'</select></label>';
    }
    const tabs=[tab(href(key,''),'全部 '+candidates.length,!value)];
    for(const [id,label] of labels){
      const count=counts.get(id)?.length||0;
      if(count||id===value)tabs.push(tab(href(key,id),label+' '+count,id===value));
    }
    return '<nav class="sampler-filters" aria-label="'+title+'"><b>'+title+'</b>'+tabs.join('')+'</nav>';
  }).join('');
  const items=rows.filter(r=>matches(r));
  // Interleave regions so a single large holding cannot fill the first screen.
  const regions=Map.groupBy(items.filter(r=>r.media?.length),area);
  const illustrated=[];
  const longest=Math.max(0,...[...regions.values()].map(entries=>entries.length));
  for(let i=0;i<longest;i++){
    for(const entries of regions.values())if(entries[i])illustrated.push(entries[i]);
  }
  const others=items.filter(r=>!r.media?.length);
  const figures=items.filter(r=>r.museumObject.figure).length;
  const counts=[items.length>figures&&(items.length-figures)+' 件馆藏',figures&&figures+' 则文献图例'].filter(Boolean);
  const credits=[...new Set(illustrated.map(samplerCredit).filter(Boolean))];
  const sides=illustrated.some(r=>r.media.some(m=>m.label==='背面'))||back?
    '<nav class="sampler-sides" aria-label="查看样布正反面">'+tab(href('side',''),'正面',!back)+tab(href('side','back'),'背面',back)+'</nav>':'';
  const list=entries=>'<ul class="sampler-register">'+entries.map(register).join('')+'</ul>';
  const grid=illustrated.length?'<div class="sampler-grid">'+illustrated.map(row=>picture(row,back)).join('')+'</div>':'';
  const notes=credits.length?'<details class="sampler-credit"><summary>图像署名与许可</summary>'+
    credits.map(credit=>'<p>'+credit+'</p>').join('')+'</details>':'';
  return {
    html:'<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/sampler-directory.css">'+
      '<article class="ap-image-library sampler-directory">'+breadcrumbHTML(['服饰图鉴','#/assets'],['影像',imageLibraryHref],topic.name)+
      '<h1 class="image-heading">'+topic.name+'</h1><div class="image-toolbar">'+imageNavigation(topic.href)+'</div>'+
      '<div class="sampler-controls">'+filters+'</div><div class="sampler-heading"><small>'+(counts.join(' · ')||'暂无符合条件的样本')+'</small>'+
      (filtered.length?'<span>'+esc(locality)+'</span>':'')+(items.length<all.length?tab(topic.href,'清除筛选',false):'')+sides+'</div>'+
      grid+(others.length?list(others):'')+notes+
      (items.some(r=>isPatternModel(r)&&r.museumObject.people==='苗族'&&area(r)==='贵州'&&!r.museumObject.figure)?guide():'')+'</article>',
    mount(root,signal){
      const area=root.querySelector('[data-sampler-area]');
      area?.addEventListener('change',()=>{location.hash=area.value},{signal});
    }
  };
}
