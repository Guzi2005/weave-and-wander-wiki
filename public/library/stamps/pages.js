import {adminCountries,divisionHref} from '../adm1.js';
import {breadcrumbHTML} from '../breadcrumb.js';
import {namedTitle,additionalNames,webReference} from '../web-reference.js';
import {topic,stamps,series,clothing,directoryClothing,stampById} from './catalog.js';
import {heritageFor} from './heritage.js';
import {relationHref} from '../relation-entry.js';

// Only use catalog values in HTML. URL parameters select records by exact ID.
const link=(href,title)=>`<a href="${href}">${title}</a>`;
const wikiLink=(href,title)=>`<a class="wiki-link" href="${href}">${title}</a>`;
const tag=(href,title,community=false)=>`<a class="ap-bookmark-tag${community?' ap-community-tag':''}" data-primary-tag href="${href}">${title}</a>`;
const entry=row=>link(row.href,row.title);
const dressById=new Map(clothing.map(d=>[d.id,d]));
const section=(id,key,title,body)=>`<section data-ai-section="${id}:${key}"><h2>${title}</h2>${body}</section>`;
const imagePath=[['服饰图鉴','#/assets'],['影像','#/assets?type=images']];
const albumPath=[...imagePath,['民族服饰邮票',topic]];
const researchPath=[['研究资料','#/research'],['技艺与目录','#/research/techniques']];
const crumb=row=>[row.title,row.href];
function heading(path,{title,names},tags=''){
  return breadcrumbHTML(...path,title)+
    `<header class="ap-detail-heading"><div class="ap-heading-copy"><div class="ap-title-row"><h1 class="page-title"><span data-entry-title>${namedTitle(title,names)}</span>${additionalNames(title,names,{inline:true})}</h1></div>${tags?`<div class="mp-asset-links">${tags}</div>`:''}</div></header>`;
}
const related=(...rows)=>`<div class="stamp-actions">${rows.map(entry).join('')}</div>`;
function heritageSection(row,id){
  const projects=heritageFor(row);
  if(!projects.length)return '';
  const links=projects.map(p=>`<a class="stamp-heritage" href="${p.href}">
    <small>${p.context?'延伸对照':'相关项目'} · ${p.year} 年 · UNESCO ${p.id}</small>
    <strong>${p.title}</strong><span>${p.note}</span></a>`).join('');
  return section(id,'heritage','世界非遗名录',links+
    `<div class="stamp-actions">${link(relationHref(row.href),'查看关系图')}</div>`);
}
const pictures=rows=>`<div class="stamp-grid">${rows.map(s=>`<a href="${s.href}">
  <img src="${s.cover}" alt="" loading="lazy"><strong>${s.title}</strong>
  <small>${s.date.slice(0,4)} · ${s.value}${s.ethnic?' · '+s.id.slice(3)+'/56':s.group.id==='ua'?' · № '+s.id.slice(3):''}</small></a>`).join('')}</div>`;
function circles(rows){
  return `<div class="ich-craft-windows">${rows.map(d=>`<a class="ich-craft-window" href="${d.href}">
    <span class="ich-craft-aperture"><img src="${d.cover}" style="object-position:${d.focus}" alt=""></span>${d.title}</a>`).join('')}</div>`;
}
function references(id,examples){
  const sources=new Map();
  for(const s of examples){
    const commons=s.source.startsWith('https://commons.wikimedia.org/');
    const title=commons?decodeURIComponent(s.source.split('/wiki/')[1]).replaceAll('_',' '):s.group.title;
    sources.set(s.source,{url:s.source,title,site:s.credit||(commons?'Wikimedia Commons':s.group.issuer)});
    if(s.reference)sources.set(s.reference,{url:s.reference,title:s.referenceTitle||'乌克兰邮政 · 库尔斯克全张'});
  }
  const items=[...sources.values()].map(source=>`<li>${webReference(source)}</li>`).join('');
  return `<section class="ap-detail-section entry-references" data-ai-section="${id}:sources"><h2>资料来源</h2><ol>${items}</ol></section>`;
}
function dressPage(d){
  const parents=[];
  for(let p=dressById.get(d.parent);p;p=dressById.get(p.parent))parents.unshift(p);
  const children=clothing.filter(row=>row.parent===d.id);
  const id='dress-'+d.id;
  const group=d.examples[0].group;
  const lineage=[...parents,d];
  const root=lineage.findIndex(row=>directoryClothing.includes(row));
  const path=root<0?[...albumPath,[group.title+'邮票',group.href],...parents.map(crumb)]:[...researchPath,...parents.slice(root).map(crumb)];
  const more=[{...group,title:'查看系列邮票'}];
  if(root>0)more.unshift(lineage[root-1]);
  return heading(path,d)+
    (d.note?section(id,'detail','穿戴与形制',`<p>${d.note}</p>`):'')+
    (children.length?section(id,'parts',d.id==='kebaya'?'款式':d.parent?'服装部件':'相关服饰',circles(children)):'')+
    heritageSection(d,id)+section(id,'stamps','相关邮票',pictures(d.examples)+related(...more))+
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
  const tags=tag('#/assets?type=images','图像')+tag(topic,'民族服饰邮票')+
    (s.ethnic?tag('#/ethnic/'+s.ethnic,s.title,true):'');
  const facts=field('系列',wikiLink(g.href,g.title))+field('组别',s.edition)+
    field('发行地',wikiLink(g.region==='china'?'#/regions':'#/region/'+g.region,g.country))+
    field('发行者',g.issuer)+field('发行时间',s.date)+
    field('面值',s.value)+field('编号',s.number|| (g.id==='fo'?'FO '+s.id.slice(3):g.id==='ua'?'№ '+s.id.slice(3):null))+
    field('描绘地区',s.depicts?wikiLink('#/region/'+s.depicts,s.place):s.place)+field('现代地域索引',s.area?.map(district).join(' '))+
    field('设计',g.id==='fo'?'Edward Fuglø':s.artist)+
    field('服饰类别',examples.length?`<div class="mp-asset-links">${examples.map(d=>tag(d.href,d.title)).join('')}</div>`:'');
  const members=stamps.filter(row=>row.group===g);
  const start=Math.max(0,Math.min(members.length-7,members.indexOf(s)-3));
  const nearby=(members.length>13?members.slice(start,start+7):members).filter(row=>row!==s);
  return heading([...albumPath,crumb(g)],s,tags)+
    section('stamp-'+s.id,'issue','发行档案',`<div class="stamp-detail"><a href="${s.cover}" target="_blank" rel="noopener" aria-label="查看完整票图"><img src="${s.cover}" alt="${s.title}，${s.value}"></a><dl class="ich-facts">${facts}</dl></div>`)+
    heritageSection(s,'stamp-'+s.id)+section('stamp-'+s.id,'related','同系列邮票',pictures(nearby))+
    references('stamp-'+s.id,[s]);
}
function album(group){
  const selection=group?[group]:series;
  const nav=[{href:topic,country:'全部'},...series].map(g=>{
    const count=g.id?stamps.filter(s=>s.group===g).length:stamps.length;
    return `<a href="${g.href}"${g.id===group?.id?' aria-current="page"':''}>${g.country}<small>${count}</small></a>`;
  }).join('');
  return heading(group?albumPath:imagePath,group||{title:'民族服饰邮票'})+
    `<nav class="stamp-tabs" aria-label="按发行地浏览">${nav}</nav>`+
    selection.map(g=>{
      const rows=stamps.filter(s=>s.group===g);
      const sets=[...new Set(rows.map(s=>s.edition))];
      const dresses=clothing.filter(d=>!d.parent&&d.examples[0].group===g);
      const label=group?'系列邮票':entry(g);
      const body=`<div class="stamp-meta"><span>${g.country} · ${g.issuer} · ${rows.length} 枚</span>${dresses.map(entry).join('')}</div>`+
        sets.map(set=>`<h3>${set}</h3>`+pictures(rows.filter(s=>s.edition===set))).join('');
      return section(group?'series-'+g.id:'stamp-album',g.id,label,body)+(group?heritageSection(g,'series-'+g.id):'');
    }).join('');
}
export function stampView(params){
  const stamp=stampById.get(params.get('stamp'));
  const dress=dressById.get(params.get('dress'));
  const group=series.find(g=>g.id===params.get('series'));
  const html=stamp?stampPage(stamp):dress?dressPage(dress):album(group);
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css"><article class="ich-page stamp-album">${html}</article>`,mount(){}};
}
