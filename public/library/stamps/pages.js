import {adminCountries,divisionHref} from '../adm1.js';
import {topic,stamps,series,clothing,stampById} from './catalog.js';

// Only use catalog values in HTML. URL parameters select records by exact ID.
const link=(href,title)=>`<a href="${href}">${title}</a>`;
const entry=row=>link(row.href,row.title);
const dressById=new Map(clothing.map(d=>[d.id,d]));
const section=(id,key,title,body)=>`<section data-ai-section="${id}:${key}"><h2>${title}</h2>${body}</section>`;
const trail=(...parts)=>`<nav class="ap-image-sources" aria-label="当前位置">${parts.join(' / ')}</nav>`;
const back=link(topic,'民族服饰邮票');
const pictures=rows=>`<div class="stamp-grid">${rows.map(s=>`<a href="${s.href}">
  <img src="${s.cover}" alt="" loading="lazy"><strong>${s.title}</strong>
  <small>${s.date.slice(0,4)} · ${s.value}${s.group.id==='ua'?' · № '+s.id.slice(3):''}</small></a>`).join('')}</div>`;
function circles(rows){
  return `<div class="ich-craft-windows">${rows.map(d=>`<a class="ich-craft-window" href="${d.href}">
    <span class="ich-craft-aperture"><img src="${d.cover}" style="object-position:${d.focus}" alt=""></span>${d.title}</a>`).join('')}</div>`;
}
function dressPage(d){
  const parents=[];
  for(let p=dressById.get(d.parent);p;p=dressById.get(p.parent))parents.unshift(entry(p));
  const children=clothing.filter(row=>row.parent===d.id);
  const id='dress-'+d.id;
  return trail(link('#/research/techniques','服饰类别'),...parents,d.title)+`<h1>${d.title}</h1>`+
    (d.note?section(id,'detail','穿戴与形制',`<p>${d.note}</p>`):'')+
    (children.length?section(id,'parts',d.parent?'服装部件':'相关服饰',circles(children)):'')+
    section(id,'stamps','相关邮票',pictures(d.examples)+trail(back,entry(d.examples[0].group)));
}
function district(code){
  const country=code.startsWith('by')?'112':'643';
  const row=adminCountries[country].rows.find(r=>r.id.toLowerCase()===code);
  return link(divisionHref(country,row),row.name);
}
function stampPage(s){
  const g=s.group;
  const examples=clothing.filter(d=>d.examples.includes(s));
  const field=(title,value)=>value?`<dt>${title}</dt><dd>${value}</dd>`:'';
  const facts=field('系列',entry(g)+' · '+g.original)+field('组别',s.edition)+
    field('发行者',link('#/region/'+g.region,g.country)+' '+g.issuer)+field('发行时间',s.date)+
    field('主题','民族服饰 · '+examples.at(-1).title)+
    field('票面面值',s.value)+field('编号',g.id==='fo'?'FO '+s.id.slice(3):g.id==='ua'?'№ '+s.id.slice(3):null)+
    field('图案题名',s.original)+field('描绘地区',s.place||g.country)+field('现代地域索引',s.area?.map(district).join(' '))+
    field('设计',g.id==='fo'?'Edward Fuglø':s.artist)+field('服饰类别',examples.map(entry).join(' '))+
    field('图像来源',link(s.source,s.credit||'Wikimedia Commons · 文件与署名'))+
    field('发行资料',s.reference&&link(s.reference,'乌克兰邮政 · 库尔斯克全张'));
  const others=stamps.filter(row=>row.group===g&&row!==s);
  return trail(back,entry(g),s.title)+`<h1>${s.title}</h1>`+
    section('stamp-'+s.id,'issue','发行档案',`<div class="stamp-detail"><a href="${s.cover}" target="_blank" rel="noopener" aria-label="查看完整票图"><img src="${s.cover}" alt="${s.title}，${s.value}"></a><dl class="ich-facts">${facts}</dl></div>`)+
    section('stamp-'+s.id,'related','同系列邮票',pictures(others));
}
function album(group){
  const selection=group?[group]:series;
  const nav=[{href:topic,title:'全部'},...series.map(g=>({...g,title:g.country}))].map(g=>
    `<a href="${g.href}"${g.id===group?.id?' aria-current="page"':''}>${g.title}</a>`).join('');
  return trail(link('#/assets?type=images','影像'),...(group?[back]:[]))+
    `<h1>${group?.title||'民族服饰邮票'}</h1><nav class="ap-image-sources" aria-label="按发行地浏览">${nav}</nav>`+
    selection.map(g=>{
      const rows=stamps.filter(s=>s.group===g);
      const sets=[...new Set(rows.map(s=>s.edition))];
      const dress=clothing.find(d=>!d.parent&&d.examples[0].group===g);
      const heading=group?g.original:entry(g);
      const body=`<p>${g.country} · ${g.issuer} · 收录 ${rows.length} 枚　${link(dress.href,'查看服饰类别')}</p>`+
        sets.map(set=>`<h3>${set}</h3>`+pictures(rows.filter(s=>s.edition===set))).join('');
      return section(group?'series-'+g.id:'stamp-album',g.id,heading,body);
    }).join('');
}
export function stampView(params){
  const stamp=stampById.get(params.get('stamp'));
  const dress=dressById.get(params.get('dress'));
  const group=series.find(g=>g.id===params.get('series'));
  const html=stamp?stampPage(stamp):dress?dressPage(dress):album(group);
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css"><article class="ich-page stamp-album">${html}</article>`,mount(){}};
}
