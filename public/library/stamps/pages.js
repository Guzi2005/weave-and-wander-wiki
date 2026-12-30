import {lineIcon} from '../line-icons.js';
import {cover2015,coverHref,postalSidebar} from '../lt-postal.js';
import {stampTitle,titleTags,compactTags} from '../title-tags.js';
import {workReference,citedWork} from '../cited-works.js';
import {refreshFootnotes} from '../section-sources.js';
import {documentation} from '../russian-costume.js';
import {sarafanArticle} from './sarafan-article.js';
import {families,familyFor} from './families.js';
import {heritageReference} from '../article-toc.js';
import {wnsCard,wnsTrigger,mountWnsCards} from './wns-card.js';
import {joinBookmarks} from '../bookmark-tags.js';
import {adminCountries,divisionHref} from '../adm1.js';
import {breadcrumbHTML} from '../breadcrumb.js';
import {imageNavigation} from '../image-navigation.js';
import {namedTitle,additionalNames,webReference} from '../web-reference.js';
import {topic,stamps,series,clothing,directoryClothing,stampById} from './catalog.js';
import {heritageFor,formatStampTerms} from './heritage.js';
import {openImageReader} from '../image-reader.js';

// Only use catalog values in HTML. URL parameters select records by exact ID.
const wikiLink=(href,title)=>`<a class="wiki-link" href="${href}">${title}</a>`;
const tag=(href,title,community=false)=>`<a class="ap-bookmark-tag${community?' ap-community-tag':''}" data-primary-tag href="${href}">${title}</a>`;
const dressById=new Map(clothing.map(d=>[d.id,d]));
const section=(id,key,title,body)=>`<section data-ai-section="${id}:${key}"><h2>${title}</h2>${body}</section>`;
const imagePath=[['服饰图鉴','#/assets'],['影像','#/assets?type=images']];
const albumPath=[...imagePath,['民族服饰邮票',topic]];
const researchPath=[['研究资料','#/research'],['技艺与目录','#/research/techniques']];
const crumb=row=>[row.title,row.href];
const flags={cn:'🇨🇳',hk:'🇭🇰',mo:'🇲🇴',tw:'🇨🇳',sg:'🇸🇬',dz:'🇩🇿',pe:'🇵🇪',us:'🇺🇸',fo:'🇫🇴',by:'🇧🇾',ru:'🇷🇺',ua:'🇺🇦'};
const issuers=[...new Map(stamps.map(({group:g})=>[g.region,g])).values()];
function regionPicker(group){
  const emoji=g=>g?.issuerHref?'':g?.prefix?Array.from(g.prefix==='XJ'?'BA':g.prefix,c=>String.fromCodePoint(127397+c.charCodeAt(0))).join(''):'🌐';
  const flag=g=>`<span class="entry-language-flag" aria-hidden="true">${flags[g?.region==='china'?'cn':g?.code==='112'?'by':g?.id]||emoji(g)}</span>`;
  const nav=[null,...issuers].map(g=>{
    const href=g?topic+'&issuer='+g.region:topic;
    return `<a href="${href}"${g?.region===group?.region?' aria-current="page"':''}>${flag(g)}${g?.country||'全部发行地'}</a>`;
  }).join('');
  return `<details class="stamp-picker"><summary aria-label="按发行地筛选邮票，当前为${group?.country||'全部发行地'}" title="按发行地筛选邮票">${flag(group)}</summary><nav class="stamp-regions" aria-label="邮票发行地区">${nav}</nav></details>`;
}
function seriesName(g){
  const original=g.names.find(n=>!n.lang.startsWith('zh'));
  return '《'+g.title+'》'+(original?` <i lang="${original.lang}">${original.text}</i>`:'');
}
const variant=s=>s.motif||s.number||s.value;
function heading(path,row,tags='',group){
  const {names,issueTitle}=row;
  const {title}=stampTitle(row);
  const displayTitle=issueTitle?'《'+title+'》':title;
  const main=`<span data-entry-title>${namedTitle(displayTitle,names)}</span>`;
  const caption=row.district?`<span>《${main}》 · ${row.district.name}</span>`:main;
  return breadcrumbHTML(...path,row.district?row.district.name:issueTitle?variant(row):title)+
    `<header class="ap-detail-heading"><div class="ap-heading-copy"><div class="ap-title-row">${group?regionPicker(group):''}<h1 class="page-title">${caption}${additionalNames(title,names,{inline:true})}</h1></div>${tags?`<div class="mp-asset-links">${tags}</div>`:''}</div></header>`;
}
const related=(...rows)=>`<div class="mp-asset-links">${rows.map(r=>tag(r.href,r.title)).join('')}</div>`;
const heritageSection=row=>heritageReference(heritageFor(row));
const pictures=rows=>`<div class="stamp-grid">${rows.map(s=>`<a href="${s.href}">
  <img src="${s.cover}" alt="" loading="lazy"><strong>${s.district?.name||stampTitle(s).title}</strong>${compactTags(stampTitle(s).path)}
  <small>${s.date.slice(0,4)}</small>${s.wnsOnly?'<small>'+s.number+'</small>':s.issueTitle||s.group.code==='112'?'<small class="stamp-variant">'+variant(s)+'</small>':''}</a>`).join('')}</div>`;
// Plate numbers refer to positions in this view, not the issuing post's numbering.
function plate(rows){
  const dates=[...new Set(rows.map(s=>s.date))].sort();
  const group=rows[0].group;
  const period=dates.length===1?dates[0]:dates[0]+' – '+dates.at(-1);
  const count=group.setKey?'全套 '+group.setSize+' 枚'+(rows.length<group.setSize?' · 收录 '+rows.length+' 枚':''):rows.length+' 枚';
  const registration=group.setKey?wikiLink('#/research/standards/wns?code='+group.setKey,'WNS '+group.setKey):'';
  return `<div class="plate-sheet">
    <div class="plate-imprint"><span>${group.country}　${period}</span>${registration}<span>${count}</span></div>
    <div class="plate-studies">${rows.map((s,i)=>{
      const label=s.district?.name||stampTitle(s).title;
      const detail=s.issueTitle||s.group.code==='112'?variant(s):'';
      const serial=s.number||s.wns?.join(' · ');
      const imprint=[dates.length>1?s.date:'',s.value,serial].filter(value=>value&&value!==detail).join(' · ');
      return `<figure><a href="${s.href}">
        <span class="plate-art"><img src="${s.cover}" alt="${label}" loading="${i<6?'eager':'lazy'}"></span>
        <span class="plate-caption"><b>${String(i+1).padStart(2,'0')}</b> ${label}</span>
        ${s.district?`<i lang="lt">${s.district.lt}</i>`:compactTags(stampTitle(s).path)}
        ${detail?'<small class="stamp-variant">'+detail+'</small>':''}
        ${imprint?'<small>'+imprint+'</small>':''}
        </a><button type="button" data-plate-zoom aria-haspopup="dialog" aria-label="放大第 ${i+1} 枚 · ${label}" title="放大票图">${lineIcon('maximize')}</button></figure>`;
    }).join('')}</div></div>`;
}
function circles(rows){
  return `<div class="ich-craft-windows">${rows.map(d=>`<a class="ich-craft-window" href="${d.href}">
    <span class="ich-craft-aperture"><img src="${d.cover}" style="object-position:${d.focus}" alt=""></span>${d.title}</a>`).join('')}</div>`;
}
function references(id,examples,reading){
  const sources=new Map();
  for(const s of examples){
    const commons=s.source.startsWith('https://commons.wikimedia.org/');
    const title=commons?decodeURIComponent(s.source.split('/wiki/')[1]).replaceAll('_',' '):s.sourceTitle||s.title;
    if(!s.wnsOnly&&(examples.length===1||s.credit!=='Belarussian Collection'))sources.set(s.source,{url:s.source,title,site:s.credit||(commons?'Wikimedia Commons':s.group.issuer)});
    for(const code of s.wns||[]){
      const url='https://www.wnsstamps.post/Home/GetStamp?wnsNumber='+code+'&lang=en';
      sources.set(url,{url,title:'万国邮联 WNS 登记簿 '+code});
    }
    if(s.group.setKey&&s.group.reading)sources.set(s.group.reading.url,s.group.reading);
    if(s.group.setKey){
      const url=s.group.source;
      sources.set(url,{url,title:'万国邮联 WNS 套票成员表 '+s.group.setKey+'（全套 '+s.group.setSize+' 枚）'});
    }
    if(s.scanSource)sources.set(s.scanSource.url,s.scanSource);
    if(s.numberSource&&s.source!==s.numberSource.url)sources.set(s.numberSource.url,s.numberSource);
    if(s.reading)sources.set(s.reading.url,s.reading);
    if(s.reference)sources.set(s.reference,{url:s.reference,title:s.referenceTitle||s.title});
  }
  if(reading)sources.set(reading.url,reading);
  const cards=[...sources.values()].map(s=>workReference(s.url)).join('');
  const items=[...sources.values()].filter(s=>!citedWork(s.url)).map(source=>`<li>${webReference(source)}</li>`).join('');
  if(!items)return cards;
  return cards+`<section class="ap-detail-section entry-references" data-ai-section="${id}:sources"><h2>资料来源</h2><ol>${items}</ol></section>`;
}
function dressPage(d){
  if(d.id==='rubakha'||d.id==='povoynik'){
    return heading(researchPath,d,tag('#/region/world-643','俄罗斯'))+
      '<a class="sar-type" href="#/asset/node-'+d.id+'"><img width="180" src="'+d.cover+'" alt="'+d.title+'">试穿与调节 ↗</a>'+
      documentation(d.id,'dress')+related(dressById.get('sarafan'));
  }
  if(d.id==='sarafan')return heading(researchPath,d,tag('#/region/world-643','俄罗斯'))+sarafanArticle(pictures(d.examples));
  const parents=[];
  for(let p=dressById.get(d.parent);p;p=dressById.get(p.parent))parents.unshift(p);
  const children=clothing.filter(row=>row.parent===d.id);
  const id='dress-'+d.id;
  const group=d.examples[0].group;
  const lineage=[...parents,d];
  const root=lineage.findIndex(row=>directoryClothing.includes(row));
  const shared=group.href&&d.examples.every(s=>s.group===group);
  const path=root<0?[...albumPath,...(shared?[crumb(group)]:[]),...parents.map(crumb)]:[...researchPath,...parents.slice(root).map(crumb)];
  const more=shared?[{...group,title:group.setKey?'查看同套邮票':'查看系列邮票'}]:[];
  if(root>0)more.unshift(lineage[root-1]);
  return heading(path,d)+
    (d.note?section(id,'detail','穿戴与形制',`<p>${d.note}</p>`):'')+
    (children.length?section(id,'parts',d.id==='kebaya'?'款式':d.parent?'服装部件':'相关服饰',circles(children)):'')+
    heritageSection(d)+section(id,'stamps','相关邮票',pictures(d.examples)+related(...more))+
    references(id,d.examples);
}
function district(code){
  const country=code.startsWith('by')?'112':'643';
  const row=adminCountries[country].rows.find(r=>r.id.toLowerCase()===code);
  return wikiLink(divisionHref(country,row),row.name);
}
function stampPage(s){
  const g=s.group;
  const examples=clothing.filter(d=>d.examples.includes(s));
  const field=(title,value)=>value?`<dt>${title}</dt><dd>${value}</dd>`:'';
  const depicted=s.places||(s.depicts?[[s.depicts,s.place]]:[]);
  const tags=titleTags([['图像','#/assets?type=images'],['民族服饰邮票',topic],...(!g.single?[[g.title,g.href]]:[])])+titleTags(stampTitle(s).path)+
    (depicted.length?depicted.map(([id,name])=>tag('#/region/'+id,name)).join(''):tag(g.region==='china'?'#/regions':'#/region/'+g.region,g.country))+
    (s.district?tag(s.district.href,s.district.name):'')+
    (s.ethnic?tag('#/ethnic/'+s.ethnic,s.ethnicName||s.title,true):'');
  const membership=g.single?'':g.setKey?field('套票',wikiLink(g.href,'《'+g.title+'》')+'（'+(g.titleBasis?'':'WNS 题名节译，')+'全套 '+g.setSize+' 枚）'):field('系列',wikiLink(g.href,seriesName(g)));
  const facts=membership+(s.accession?field('馆藏登录号',wikiLink('#/asset/images-WW-NMP-'+s.accession,s.accession)):'')+field('组别',s.issueGroup)+
    field('发行地',wikiLink(g.issuerHref||(g.region==='china'?'#/regions':'#/region/'+g.region),g.country))+
    field('发行者',s.issuer||g.issuer)+field('发行时间',s.date)+
    (s.holding?field('馆藏号',`<a class="wiki-link" href="${s.reference}" target="_blank" rel="noopener noreferrer"><code class="archive-badge">${s.holding}</code></a>`)+
      field('收藏机构',wikiLink('#/research/item/'+s.museum.id,s.museum.title)+ ' · '+wikiLink('#/research/item/'+s.portal,'LIMIS'))+
      field('邮政编号',s.localNumber)+field('印制',s.printing):'')+
    field('题名依据',s.titleBasis)+field('著录差异',s.catalogNote)+(s.district?field('民族志区域',wikiLink(s.district.href,s.motif)):field('票面图案',s.motif))+
    field('面值',s.value)+field('版式',s.format)+(s.wnsOnly?'':field(g.code==='112'?'本国目录号':'原始编号',s.number))+
    field('WNS',s.wns?.map(wnsTrigger).join(' '))+
    field('描绘地区',depicted.length?'':s.place)+field('现代地域索引',s.area?.map(district).join(' '))+
    field('邮票尺寸',s.size)+field('小型张尺寸',s.sheetSize)+
    field('发行量',s.volume?s.volume+' 万枚':'')+field('原画',s.artwork)+field('设计',g.id==='fo'?'Edward Fuglø':s.artist)+
    field('服饰类别',examples.length?`<div class="mp-asset-links">${examples.map(d=>tag(d.href,d.title)).join('')}</div>`:'');
  const members=g.single?[]:stamps.filter(row=>row.group===g);
  const relatedIssues=(s.relatedIds||[]).map(id=>stampById.get(id)).filter(row=>!members.includes(row));
  const start=Math.max(0,Math.min(members.length-7,members.indexOf(s)-3));
  const nearby=(members.length>13?members.slice(start,start+7):members).filter(row=>row!==s);
  return heading(g.single?albumPath:[...seriesPath(g),crumb(g)],s,tags,g)+
    `<div class="stamp-issue"><div class="stamp-detail"><button class="stamp-zoom" type="button" aria-haspopup="dialog" aria-label="查看完整票图"><img src="${s.cover}" alt="${s.title}，${s.value}"></button><dl class="ich-facts">${facts}</dl></div></div>`+
    (s.district?postalSidebar('关联首日封',coverHref,cover2015.title,cover2015.scansByFace[0].original):'')+
    (s.wns||[]).map(wnsCard).join('')+
    (s.description?section('stamp-'+s.id,'custom',s.subject,`<p>${s.description}</p>`):'')+
    heritageSection(s)+(nearby.length?section('stamp-'+s.id,'related',g.setKey?'同套邮票':'同系列邮票',pictures(nearby)):'')+
    (relatedIssues.length?section('stamp-'+s.id,'other-issues','其他发行中的同题邮票',pictures(relatedIssues)):'')+
    references('stamp-'+s.id,[s]);
}
const familyHref=f=>topic+'&family='+f.id;
function seriesPath(group){
  const f=familyFor(group);
  return f?[...albumPath,[f.title,familyHref(f)]]:albumPath;
}
function seriesCard(g){
  if(g.group?.single||g.date)return `<a href="${g.href}" class="stamp-series-card stamp-single">
    <span class="stamp-samples"><img src="${g.cover}" alt="" loading="lazy"></span>
    <strong>${stampTitle(g).title}</strong>${compactTags(stampTitle(g).path)}<small>${g.group.country}${g.date?' · '+g.date:''}${g.number?' · '+g.number:''}</small></a>`;
  const rows=stamps.filter(s=>s.group===g);
  const years=[...new Set(rows.map(s=>s.date.slice(0,4)))].sort();
  const period=years.length===1?years[0]:years[0]+'–'+years.at(-1);
  const samples=rows.length<=3?rows:[rows[0],rows[Math.floor(rows.length/2)],rows.at(-1)];
  return `<a href="${g.href}" class="stamp-series-card">
    <span class="stamp-samples">${samples.map(s=>`<img src="${s.cover}" alt="" loading="lazy">`).join('')}</span>
    <strong>《${g.title}》</strong><small>${g.country} · ${period} · ${g.setKey?'WNS 题名节译 · '+rows.length+'/'+g.setSize:rows.length+' 条'}</small></a>`;
}
function catalogue(items,only){
  const cards=[],seen=new Set();
  for(const item of items){
    const f=familyFor(item);
    if(!f){cards.push(seriesCard(item));continue;}
    if(seen.has(f))continue;
    seen.add(f);
    const members=f.keys.map(key=>items.find(g=>(g.setKey||g.id)===key)).filter(Boolean);
    const heading=only?'':`<h3><a href="${familyHref(f)}">${f.title}<small>${members.length} 组 ›</small></a></h3>`;
    cards.push(`<div class="stamp-family">${heading}<div class="stamp-series-grid">${members.map(seriesCard).join('')}</div></div>`);
  }
  return '<div class="stamp-series-grid">'+cards.join('')+'</div>';
}
function album(group,issuer,cross){
  if(!group){
    const rows=issuer?stamps.filter(s=>s.group.region===issuer.region):stamps;
    const foreign=rows.filter(s=>s.places?.some(([region])=>region!==s.group.region)||
      (s.depicts?.startsWith('world-')&&s.depicts!==s.group.region));
    const base=topic+(issuer?'&issuer='+issuer.region:'');
    const toggle=foreign.length?`<a href="${base}${cross?'':'&cross=1'}">${cross?'返回全部':'跨地区题材（'+foreign.length+'）'}</a>`:'';
    if(cross&&foreign.length)return breadcrumbHTML(...imagePath,crumb({title:'民族服饰邮票',href:base}),'跨地区题材')+
      '<h1 class="image-heading">跨地区题材</h1><div class="image-toolbar">'+toggle+'</div>'+
      pictures(foreign);
    const cards=catalogue([...new Set(rows.map(s=>s.group.single?s:s.group))]);

    return breadcrumbHTML(...imagePath,'民族服饰邮票')+
      '<h1 class="image-heading">民族服饰邮票</h1>'+
      `<div class="image-toolbar">${imageNavigation(topic)}${toggle}<a href="#/research/standards/wns">WNS 编码</a><small>${rows.length} 条</small></div>`+
      section('stamp-album','series',issuer?issuer.country+'邮票':'邮票目录',
        regionPicker(issuer)+cards);
  }
  const family=familyFor(group);
  const regionOf=g=>stamps.find(s=>s.group===g)?.depicts;
  const siblings=family?family.keys.map(k=>series.find(g=>(g.setKey||g.id)===k)).filter(g=>g&&g!==group&&
    (family.id!=='regions'||regionOf(g)===regionOf(group))):[];
  const other=siblings.length?section('series-'+group.id,'siblings',family.id==='regions'?'同一自治区的其他周年邮票':family.title,
    '<div class="stamp-series-grid stamp-siblings">'+siblings.map(seriesCard).join('')+'</div>'):'';
  const rows=stamps.filter(s=>s.group===group);
  if(group.code==='112'||group.prefix)rows.sort((a,b)=>a.date.localeCompare(b.date));
  if(group.setKey){
    const seriesInfo=group.seriesTitle?`<dt>发行系列</dt><dd>《${group.seriesTitle}》 <i lang="ru">${group.seriesOriginal}</i></dd><dt>发行主题</dt><dd>${group.theme}</dd>`:'';
    return heading(seriesPath(group),group,'',group)+
      heritageSection(group)+
      (group.setKey==='LT020.2015'?postalSidebar('关联首日封',coverHref,cover2015.title,cover2015.scansByFace[0].original):'')+
      section('set-'+group.setKey,'members','同套邮票',plate(rows))+
      `<dl class="ich-facts plate-catalogue">${seriesInfo}<dt>题名依据</dt><dd>${group.titleBasis||'WNS 登记题名节译'}</dd></dl>`+
      other+references('set-'+group.setKey,rows);
  }
  const sets=[...new Set(rows.map(s=>s.edition))];
  const dresses=clothing.filter(d=>!d.parent&&d.examples[0]?.group===group);
  const tags=dresses.map(d=>tag(d.href,d.title)).join('');
  return heading(seriesPath(group),group,tags,group)+
    sets.map(set=>{
      const plates=rows.filter(s=>s.edition===set);
      if(group.code==='112')plates.sort((a,b)=>a.number.localeCompare(b.number,'en',{numeric:true}));
      const label=group.code==='112'?(group.selection?'选录 · ':'')+set+'　'+plates.map(s=>s.number).join('、'):set||'本套邮票';
      return section('series-'+group.id,'issue-'+plates[0].id,label,plate(plates));
    }).join('')+
    (group.introduction?section('series-'+group.id,'customs','中式婚嫁礼仪',`<p>${group.introduction}</p>`):'')+
    heritageSection(group)+other+
    (group.reading||rows.some(s=>s.numberSource||s.sourceTitle)?references('series-'+group.id,rows,group.reading):'');
}
export function stampView(params,{canEditPictures=false}={}){
  const stamp=stampById.get(params.get('stamp'));
  const dress=dressById.get(params.get('dress'));
  const group=series.find(g=>g.id===params.get('series'));
  const region=params.get('issuer');
  const issuer=issuers.find(g=>g.region===region);
  if(!stamp&&!dress&&params.has('series')&&!group)return {html:breadcrumbHTML(...albumPath,'未找到套票')+'<h1>未找到套票</h1>',mount(){}};
  const family=families.find(f=>f.id===params.get('family'));
  const members=family?series.filter(g=>familyFor(g)===family):[];
  const html=stamp?stampPage(stamp):dress?dressPage(dress):family?
    heading(albumPath,{title:family.title,names:[]},'',members[0])+catalogue(members,family):
    album(group,issuer,params.get('cross')==='1');
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css"><article class="ich-page stamp-album" data-stamp-view="${stamp?'issue':dress?'dress':group?'plate':'index'}">${html}</article>`,mount(root,signal){
    joinBookmarks(root);
    mountWnsCards(root,signal);
    formatStampTerms(root);
    if((dress?.id==='sarafan'&&!stamp)||stamp?.description?.includes('data-section-cite'))refreshFootnotes(root);
    if(group&&!stamp&&!dress)root.addEventListener('click',event=>{
      const trigger=event.target.closest('[data-plate-zoom]');
      if(!trigger)return;
      const image=trigger.closest('figure').querySelector('img');
      openImageReader({thumbs:[image],trigger,signal});
    },{signal});
    const zoom=root.querySelector('.stamp-zoom');
    zoom?.addEventListener('click',()=>openImageReader({thumbs:[zoom.querySelector('img')],trigger:zoom,signal}),{signal});
    // Direct links can render before the account session finishes loading.
    if(stamp&&zoom)Promise.resolve(canEditPictures).then(async allowed=>{
      if(!allowed||signal.aborted)return;
      const {mountPictureEditor}=await import('./picture-editor.js');
      if(!signal.aborted&&root.contains(zoom))mountPictureEditor(zoom,stamp,signal);
    }).catch(console.error);
    const picker=root.querySelector('.stamp-picker');
    if(!picker)return;
    document.addEventListener('click',e=>{
      if(!picker.contains(e.target)||e.target.closest('a'))picker.open=false;
    },{signal});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&picker.open){
        picker.open=false;
        picker.querySelector('summary').focus();
      }
    },{signal});
  }};
}
