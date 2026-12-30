import {masiTopic} from './masi-topic.js';
import {indexId,indexSources,japaneseIndex,mountJapaneseIndex} from './japanese-motif-index.js';
import {textiles,exhibition} from './japan-textiles.js';
import {karaori} from '../experience/sansheng/palettes.js';
import {lineIcon} from './line-icons.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {matchEvidence,pages,skosDocument,areas,china,japan,evidence,names} from './motif-vocabulary.js';
import {studyRecipe,motifStudies} from '../experience/sansheng/recipe.js';
import {patternSvg} from '../experience/sansheng/render.js';

const plural='#/asset/WW-PAT-PLUM',jp=plural+'-JP',nej='#/asset/WW-PAT-NEJIUME',kg='#/asset/WW-PAT-KAGOME';
const link=(href,title)=>'<a href="'+href+'">'+title+'</a>';
const art=(i,label)=>'<span class="mi-crest mi-no-'+i+'" role="img" aria-label="'+label+'"></span>';
const studyHref=id=>'#/experience/sansheng?study='+id;
const section=(page,key,title,body)=>'<section class="ap-detail-section" data-ai-section="'+page+':'+key+'"><h2>'+title+'</h2>'+body+'</section>';
const terada='WW-BIB-TERADA-UME-2013',kobayashi='WW-BIB-KOBAYASHI-UME-2007',atlas='WW-BIB-HQS-2021';
const relatedTopics=o=>o.owner==='mak'?[plural,jp,nej]:[kg];
function references(id,reference){
  const current='#/asset/'+id;
  const group=(name,items)=>items.length?'<template data-source-site><div class="rm-toc-site node-object"><small>'+name+'</small>'+items.join('')+'</div></template>':'';
  const card=(href,title,src)=>'<a href="'+href+'"'+(href.startsWith('https:')?' target="_blank" rel="noreferrer"':'')+'>'+
    (src?'<img loading="lazy" src="'+src+'" alt="">':'')+'<span>'+title+'</span></a>';
  const cards=[];
  if(current===plural)cards.push(reference({record_id:atlas,title:'中国经典纹样图鉴',pages:'156–159'}));
  if(current===jp||current===nej)cards.push(reference({record_id:terada,title:'日本人的衣着与梅',page:'331',pdfPage:5}));
  if(current===nej)cards.push(reference({record_id:kobayashi,title:'春日纹样 · 梅',page:'35'}));
  if(current!==kg)cards.push(reference({website_id:'black-silk',language:'ja',title:'梅（うめ）',url:'https://www.black-silk.com/crest-list/crest-plum-blossom/'}));
  cards.push(group('参考藏品',textiles.filter(o=>relatedTopics(o).includes(current)).map(o=>card(o.href,o.title+' · '+o.accession,o.media?.[0].path))));
  if(current===nej)cards.push(group('展品目录',[card(exhibition,'国立能乐堂 · 第 28 号','/assets/research/japan-textiles/ntj.svg')]));
  const designs=current===kg?['1000','1680']:current===plural?[]:['260'];
  if(designs.length)cards.push(group('现代设计参考',designs.map(n=>card('https://bg-patterns.com/?p='+n,'BG-patterns · '+n,n===designs[0]?'/assets/research/japan-textiles/bg-logo.gif':''))));
  if(current===plural)cards.push(group('词表与标准',[card('https://vocabularies.unesco.org/en/','UNESCO 通用叙词表'),
    card('https://www.w3.org/TR/skos-reference/','W3C SKOS'),card('https://www.w3.org/TR/skos-reference/skos-xl.html','W3C SKOS-XL')]));
  return cards.join('');
}

// Primary tags share the entry heading and tag picker with other pattern pages.
const tag=(title,href)=>href
  ?'<a class="ap-bookmark-tag" data-primary-tag href="'+href+'">'+title+'</a>'
  :'<span class="ap-bookmark-tag" data-primary-tag>'+title+'</span>';
const topic=href=>tag(pages[href.slice('#/asset/'.length)].title,href);
const tagRow=tags=>'<div class="mp-asset-links mi-tags">'+tags.join('')+'</div>';
function heading(id){
  const current='#/asset/'+id;
  const tags=[tag('纹样','#/assets?type=motifs')];
  if(current===kg)tags.push(tag('几何纹'));
  else tags.push(tag('植物纹'),tag('花卉纹'));
  if(current!==plural)tags.push(tag('日本','#/region/world-'+areas.JP.m49));
  if(current===plural)tags.push(topic(jp),topic(nej));
  if(current===jp)tags.push(topic(nej));
  if(current===nej)tags.push(topic(jp));
  return '<header class="ap-detail-heading"><div class="ap-heading-copy"><h1>'+pages[id].title+
    (current===jp?' <small lang="ja">梅の文様</small>':'')+'</h1>'+tagRow(tags)+'</div></header>';
}
function specimen(row){
  const image=row.number?art(row.number,row.title):'<img src="'+(row.photo||'/assets/patterns/pattern-038-'+row.plate+'.jpg')+'" alt="">';
  return '<a href="'+row.href+'" class="mi-example"><div>'+image+'</div><span>'+row.title+'</span><small>'+
    areas[row.region].label+' · '+row.medium+' '+(row.photo?row.source:row.number||'图 '+Number(row.plate))+'</small></a>';
}
function results(rows){
  return rows.length?'<div class="mi-gallery">'+rows.map(specimen).join('')+'</div>':
    '<p>没有符合这些条件的图例。可清除筛选，再用原题或编号查找。</p>';
}
function recipe(id,text){
  return '<div class="mi-recipe"><a class="mi-preview" href="'+studyHref(id)+'" aria-label="试做 '+id+'">'+
    patternSvg(studyRecipe(id),3).replaceAll('tile','study'+id+'tile')+'</a><div><b>'+motifStudies[id]+'　'+id+
    '</b><p>'+text+'</p><div class="mi-actions">'+link(studyHref(id),'用三生万物编辑')+
    '<small>BG-patterns 原站配色</small></div></div></div>';
}
function search(){
  const filter=(k,label,options)=>'<select data-filter="'+k+'" aria-label="'+label+'"><option value="">'+label+'</option>'+
    Object.entries(options).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select>';
  const filterViews=Object.fromEntries([...new Set(matchEvidence().map(r=>r.view))].map(v=>[v,v]));
  return '<div class="mi-filter" role="search" aria-label="图例筛选"><label class="mi-search">'+lineIcon('search')+
    '<input type="search" placeholder="搜捻梅、ねじ梅、0396…" data-filter="text" aria-label="检索梅纹图例"></label>'+
    filter('region','全部地域',{CN:'中国',JP:'日本'})+filter('view','全部构图',filterViews)+
    '<button type="button" data-mi-reset disabled>清除筛选</button><span role="status" data-count>'+matchEvidence().length+' 例</span></div>'+
    '<div data-mi-results>'+results(matchEvidence())+'</div>';
}
function download(extended){
  const json=JSON.stringify(skosDocument({extendLabels:extended}),null,2);
  return '<a download="ww-motifs'+(extended?'-xl':'')+'.jsonld" href="data:application/ld+json;charset=utf-8,'+
    encodeURIComponent(json)+'">'+lineIcon('download')+(extended?'SKOS-XL · 含名称出处':'SKOS · 题材词表')+'</a>';
}
function vocabulary(){
  return '<details><summary>词表与数据</summary>'+
    '<p>「捻梅」的上位概念是「梅纹」。检索「'+names('twisted').join('」「')+'」可以找到同一题材。SKOS 记录各语言的首选名和别名，SKOS-XL 还为每种日文写法分别标注出处。首选写法由本站选定。</p>'+
    tagRow([tag('纹样 Pattern','#/research/techniques/concept/vocabulary_ich_146'),tag('花卉 Flowers','#/research/techniques/concept/vocabulary_ich_986')])+
    '<p>以上是非遗词表中的相关概念。UNESCO 通用叙词表的 Flowers（concept10945）指植物产品，和「花卉纹」仅作相关映射。中国（concept5114）与日本（concept835）用于地域对照。这些映射由本站编者提出，不代表 UNESCO 对图例的认证。</p>'+
    '<div class="mi-actions">'+download(false)+download(true)+'<small>JSON-LD</small></div>'+
    '</details>';
}
function indexPage(id){
  return section(id,'compare','中日图例对照','<p>从单花、带枝或组合构图入手，比较花瓣、花心和枝条。图例保留各自的原名。形态相似的两例，可能有不同用途和来历。</p>'+search())+
    section(id,'origin','题材与地域','<p>《中国经典纹样图鉴》的梅花纹图版沿用原条目的待考证标记。日本家纹保留京の黒染屋的图号。地域按资料讨论的范围标注，收藏地不作为起源依据。</p>'+vocabulary());
}
function japanPage(id){
  return section(id,'frames','从一朵花到一树梅','<p>梅纹可以只取花朵，也可以把枝干画进来，甚至让整株梅树横贯衣面。寺田朋代讨论和服时，将这三种取景分别称作「梅花文」「枝梅」和「梅樹文」。这套分法用于阅读文中的例子。</p>'+
    '<div class="mi-gallery">'+['0375','0376','0396','0458'].map(no=>specimen(evidence.find(r=>r.number===no))).join('')+'</div>')+
    section(id,'forms','先看花瓣，再看枝势','<p>光琳梅以弧线点出花蕊。梅鉢把花瓣简化为五个分离的圆。捻梅（ねじ梅）的五瓣围绕花心朝同一个方向旋合，辨认时可以顺着瓣与瓣之间的弯线看。</p>'+
    '<p>槍梅以向上伸展的新枝取势，枝梅把花与枝条画在一起。梅寄せ把花朵、花苞聚在一处。作者还举出江户时代从新年到早春穿着梅纹衣裳的例子。这个时段不宜推广为所有梅纹的穿用规则。</p>')+
    section(id,'studio','从捻梅到连续散花',recipe('260','将五枚等大的圆片每隔 72° 排开，让相邻圆片依次相压，首尾相接。隔行错开半个周期，编辑器保留原站的五套配色。'));
}
function nejiume(id){
  return section(id,'petals','五瓣如何旋合','<p>日文写作「ねじ梅」，家纹目录也写作「捻じ梅」。从花心向外追踪，五片花瓣的边界沿同一个方向弯转。对照三款家纹与一张染型纸，可以看到外轮廓、花心和花蕊的不同处理。</p>'+
    results(matchEvidence({topic:'twisted'})))+
    section(id,'catalogues','同一花形的不同写法',
      '<p>维也纳应用艺术博物馆收藏的日本三重染型纸，把「ねじ梅」与花苞列在一起。型纸上还刻有七宝、雪轮和青海波。纸的褐色无法说明衣料染成后的颜色。</p>'+
      '<p>寺田朋代写作「ねじ梅（捻ジ梅）」。小林彩子把「捻じ梅」列为家纹用例，配图展示的则是梅格子。国立能乐堂展品目录第 28 号的题名中另有「変捻梅」的写法。</p>')+
    section(id,'studio','五片圆如何相叠',recipe('260','同一圆片每隔 72° 重复一次。选「环列」调大圆心距可拆开五片，反转叠向可看交界弧线换向。点编号可单改一片的大小、位置或主色。精确圆片、无花心和错列是本次复原网页的画法，配色尚无同款实物依据。'));
}
function kagome(id){
  return section(id,'construction','三向编带的交点','<p>横带与两组斜带在交点轮流穿过对方，围成三角形和六角形的空隙。线数、色条宽度与穿插方向按现代设计分别试做。</p>'+
    '<p>东京国立博物馆藏厚板在白色横段织出籠目，淡红地唐织则在籠目上织出秋草与花丸。火消半纏的外侧用型染表现籠目。</p>')+
    section(id,'collection','从染型纸看六角纹',
      '<p>汉堡工艺美术博物馆收藏的日本染型纸将这种六角纹称为「籠目」。对照刻空的形状，可以看清六角形之间的小三角。</p>')+
    section(id,'karaori','唐织上的单宽带','<p>东博 I-2027 背面的浅红地上，竖向与两组斜向的带子各为一整条。三生万物从三色带合并带内分条，再转向并调整宽度。花丸与秋草覆盖在底纹上，此处只试做露出的籠目。</p>'+
      tagRow([tag('东博 I-2027 · 背面局部','#/asset/WW-TNM-I-2027?section=palette'),tag('试做单宽带',studyHref('I-2027'))]))+
    section(id,'studio','两种穿插与分色',recipe('1000','灰蓝底透过五道白线之间的空隙。右上斜带压住横带。可改变条数、线宽和间隙。')+recipe('1680','红、深绿和赭黄三条色带相接，居中的深绿较宽。横带压住右上斜带。可反转全部穿插，也可只反转一个交点。'));
}
const renderers={'WW-PAT-PLUM':indexPage,'WW-PAT-PLUM-JP':japanPage,'WW-PAT-NEJIUME':nejiume,'WW-PAT-KAGOME':kagome};
export function motifSubject(id,reference=()=>''){
  if(id===indexId)return breadcrumbHTML(['服饰图鉴','#/assets'],['纹样','#/assets?type=motifs'],pages[id].title)+japaneseIndex(reference,download);
  if(id==='WW-PAT-MASI')return masiTopic();
  if(!Object.hasOwn(renderers,id))return '';
  const parent=[jp,nej].includes('#/asset/'+id)?[['梅纹',plural]]:[];
  return breadcrumbHTML(['服饰图鉴','#/assets'],['纹样','#/assets?type=motifs'],...parent,pages[id].title)+
    '<article class="mi-page" data-pattern-browser>'+heading(id)+renderers[id](id)+references(id,reference)+'</article>';
}
export function textilePalette(record){
  const {source,imageNumber,detail,samples}=karaori;
  if(record?.id!==source||record.museumObject?.imageNumber!==imageNumber)return '';
  const photo=record.media?.find(m=>m.path==='/assets/research/japan-textiles/'+imageNumber+'.jpg');
  if(!photo||photo.width!==936||photo.height!==1250)return '';
  const swatches=samples.map(({label,hex},i)=>
    `<button type="button" data-sample-index="${i}" aria-pressed="false" title="在局部图上标出${label}的取色位置">
      <svg viewBox="0 0 80 28" preserveAspectRatio="none" aria-hidden="true"><rect width="80" height="28" fill="${hex}"/></svg>
      <span>${label}</span><code>${hex.toUpperCase()}</code></button>`).join('');
  const link=tag('籠目 · 单宽带',studyHref('I-2027'));
  return section(source,'palette','背面局部与取色',
    `<div class="mi-sampled">
      <figure><svg class="mi-crop" role="img" aria-label="唐织背面露出的浅红地和籠目单宽带" viewBox="${detail.join(' ')}">
        <image href="${photo.path}" width="${photo.width}" height="${photo.height}"/>
        <circle class="mi-sample-mark" r="2" fill="none" stroke="white" stroke-width=".45" visibility="hidden"/>
      </svg><figcaption class="ap-caption">东京国立博物馆提供 · ${imageNumber} 背面局部　<button type="button" class="mi-zoom-toggle" aria-pressed="false">看较大范围</button></figcaption></figure>
      <div><div class="mi-samples" role="group" aria-label="选择颜色查看取色位置">${swatches}</div>
      <p><b>籠目底纹</b>　看深蓝花朵左边的浅色竖带。每股只有一条宽带，带宽约为相邻竖带中心距的四分之一。遮挡处的走向按可见部分推定。</p>
      <p>点选色块查看取色点。两色分别取自浅红地与宽带，按照片中 3 × 3 像素的 RGB 各通道中位数计算，受拍摄光线影响。</p>
      <nav class="mp-asset-links mi-tags mi-browse" aria-label="在三生万物中试色"><span>三生万物试做</span>${link}</nav></div>
    </div>`);
}
export function mountTextilePalette(root,signal){
  const detail=root.querySelector('.mi-sampled');
  if(!detail)return;
  const mark=detail.querySelector('.mi-sample-mark');
  const toggle=detail.querySelector('.mi-zoom-toggle');
  toggle.addEventListener('click',()=>{
    const wide=toggle.getAttribute('aria-pressed')!=='true';
    toggle.setAttribute('aria-pressed',String(wide));
    toggle.textContent=wide?'放大籠目':'看较大范围';
    detail.querySelector('.mi-crop').setAttribute('viewBox',(wide?karaori.crop:karaori.detail).join(' '));
    mark.setAttribute('r',wide?7:2);
    mark.setAttribute('stroke-width',wide?1.5:.45);
  },{signal});
  const buttons=detail.querySelectorAll('[data-sample-index]');
  for(const button of buttons)button.addEventListener('click',()=>{
    const active=button.getAttribute('aria-pressed')!=='true';
    const {x,y}=karaori.samples[button.dataset.sampleIndex];
    for(const other of buttons)other.setAttribute('aria-pressed',String(active&&other===button));
    mark.setAttribute('cx',x+.5);
    mark.setAttribute('cy',y+.5);
    mark.setAttribute('visibility',active?'visible':'hidden');
  },{signal});
  if(new URLSearchParams(location.hash.split('?')[1]).get('section')==='palette'){
    requestAnimationFrame(()=>{if(!signal.aborted)detail.closest('section').scrollIntoView({block:'start'})});
  }
}
export function subjectLinks(source){
  const item=textiles.find(o=>o.id===source);
  const links=!source?[plural,jp,nej,kg,'#/asset/WW-PAT-MASI','#/asset/'+indexId]:indexSources.includes(source)?['#/asset/'+indexId]:/^WW-NMP-20110800\d{3}$/.test(source)?['#/asset/WW-PAT-MASI']:item?relatedTopics(item):
    source===atlas?[plural]:source===kobayashi?[nej]:source===terada?[jp,nej]:
    [china,japan].includes('images-'+source)?[plural,jp,nej]:[];
  if(!links.length)return '';
  return '<nav class="mp-asset-links mi-tags mi-browse" aria-label="纹样题材"><span>按题材浏览</span>'+links.map(topic).join('')+'</nav>';
}
export function mountSubjects(ui,signal){
  if(ui.querySelector('[data-jp-filter]'))return mountJapaneseIndex(ui,signal);
  const bar=ui.querySelector('.mi-filter');
  if(!bar)return;
  const fields=[...bar.querySelectorAll('[data-filter]')];
  const reset=bar.querySelector('[data-mi-reset]');
  function filter(){
    reset.disabled=!fields.some(f=>f.value);
    const matches=matchEvidence(Object.fromEntries(fields.map(el=>[el.dataset.filter,el.value])));
    ui.querySelector('[data-mi-results]').innerHTML=results(matches);
    bar.querySelector('[data-count]').textContent=matches.length+' 例';
  }
  bar.addEventListener('input',filter,{signal});
  reset.addEventListener('click',()=>{for(const f of fields)f.value='';filter();fields[0].focus()},{signal});
}
