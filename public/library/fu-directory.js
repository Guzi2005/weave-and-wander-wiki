import {fuDirectory,fuFacets,fuTags,fuTitle,fuHref,fuOrigin,isFu,roomNames} from './fu-index.js';
import {fuPlaces} from './fu-places.js';
import {esc} from './region-entry-cards.js';
import {paragraphNote} from './web-reference.js';
import {breadcrumbHTML} from './breadcrumb.js';

export function fuDirectoryView(records,params){
  const all=records.filter(isFu).map(r=>({r,tags:fuTags(r)}));
  const filters=new URLSearchParams();
  const options=Object.keys(fuFacets).map(key=>{
    const labels=new Set(all.flatMap(row=>row.tags.filter(t=>t.key===key).map(t=>t.label)));
    if(labels.has(params.get(key)))filters.set(key,params.get(key));
    return '<label>'+fuFacets[key]+'<select data-fu="'+key+'"><option value="">全部</option>'+[...labels].map(l=>
      '<option'+(filters.get(key)===l?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
  });
  const matches=all.filter(({tags})=>[...filters].every(([k,l])=>tags.some(t=>t.key===k&&t.label===l))).map(x=>x.r);
  const hit=fuPlaces.find(p=>p.name===filters.get('place'));
  const section=filters.get('room');
  if(section){
    const rank=r=>r.museumObject.links.find(([k])=>roomNames[k]===section)[1];
    matches.sort((a,b)=>rank(a)-rank(b));
  }
  const cards=matches.map(r=>{
    const o=r.museumObject, img=r.media[0];
    return `<a href="#/asset/${r.id}" class="fu-card">
      ${img?`<img loading="lazy" decoding="async" src="${img.thumb}" alt="${esc(r.title)}">`:'<span class="fu-empty">图像待核实</span>'}
      <small>${esc(o.repository||o.actor)}${r.media.length>1?' · '+r.media.length+' 幅':''}</small>
      <strong><bdi class="ap-accession">${esc(o.accession)}</bdi> ${esc(o.accession?r.title.slice(o.accession.length+3):r.title)}</strong>
      <small>${esc([r.place,r.date_text].filter(Boolean).join(' · '))}</small></a>`;
  });
  return {html:`<link rel="stylesheet" href="/library/latgale.css"><link rel="stylesheet" href="/library/fu.css">
    <div class="lg-directory">${breadcrumbHTML(['服饰图鉴','#/assets'],['影像','#/assets?type=images'],fuTitle)}
    <h1>${fuTitle}</h1><div class="lg-links">
    <a href="#/research/exhibitions/entries/livonian-clothing">利沃尼亚传统服饰展</a>
    <a href="#/research/exhibitions/entries/seto-clothing">塞托传统服饰展</a>
    <a href="#/research/websites/entries/fu-dataspace">数据共享空间</a>
    <a href="#/asset/WW-BIB-FU-15668562">数据集说明</a>
    <a href="#/atlas?country=latvia&layer=fu">利沃尼亚海岸地图</a>
    <a href="#/atlas?country=estonia&layer=fu">塞托马地图</a></div>
    <div class="image-filters">${options.join('')}</div>
    <div class="lg-links"><strong>${matches.length} 条记录 · ${matches.reduce((n,r)=>n+r.media.length,0)} 幅影像</strong>
    ${hit?`<a href="${esc(hit.href)}">${esc(hit.name)} 地图</a>`:''}
    ${filters.size?`<a href="${esc(fuHref)}">清除筛选</a>`:''}</div>
    <div class="fu-grid">${cards.join('')||'<p>没有符合全部条件的记录。</p>'}</div></div>`,
    mount(root,signal){
      for(const sel of root.querySelectorAll('select[data-fu]'))sel.addEventListener('change',()=>{
        if(sel.value)filters.set(sel.dataset.fu,sel.value);else filters.delete(sel.dataset.fu);
        location.hash=fuHref+(filters.size?'&'+filters:'');
      },{signal});
    }};
}
export function fuEvidence(record){
  const {museumObject:o,id,citations,media}=record;
  const note=(key,ref,text)=>paragraphNote(id+'-'+key,ref,text);
  const lines=[];
  if(!o.links.length&&o.fu){
    const ref=citations.find(c=>c.url===fuOrigin+'Item:'+o.fu);
    lines.push('<p>数据共享空间 · '+esc(o.fu)+note('collection',ref,o.fu)+'</p>');
  }
  if(o.quote){
    const ref=citations.find(c=>c.url===media[0]?.commons)||citations.find(c=>c.url===fuOrigin+'Item:'+o.fu);
    lines.push('<blockquote lang="'+(o.quoteLang||'en')+'" class="entry-original">'+esc(o.quote)+'</blockquote><p>'+esc(o.translation)+note('quote',ref,o.translation)+'</p>');
  }
  if(o.note){
    const refs=citations.filter(c=>[o.catalogue,fuOrigin+'Item:'+o.fu,media[0]?.commons].includes(c.url));
    lines.push('<p>'+esc(o.note)+refs.map((c,i)=>note('compare'+i,c,o.note)).join('')+'</p>');
  }
  for(const [i,[k,n]] of o.links.entries()){
    const text=roomNames[k]+' · 第 '+n+' 幅';
    lines.push('<p><a href="'+esc(fuDirectory('room',roomNames[k]))+'">'+esc(text)+'</a>'+note('gallery'+i,citations[i],text)+'</p>');
  }
  if(o.page){
    const ref=citations.find(c=>c.url.includes('.pdf#page='));
    lines.push('<p><a href="#/asset/WW-BIB-FU-15668562">利沃尼亚传统服饰数据表</a> · 第 '+o.page+' 页'+note('data',ref,o.accession)+'</p>');
  }
  if(record.related_ids.includes('WW-BIB-FU-15668712'))lines.push('<p><a href="#/asset/WW-BIB-FU-15668712">参阅北库尔泽梅多语地名录</a></p>');
  if(!media.length)lines.push('<p>尚未核实可对应的公开图像。'+note('missing',citations.find(c=>c.url===fuOrigin+'Item:'+o.fu),record.title)+'</p>');
  return '<section data-ai-section="'+id+':sources"><h2>展签与著录依据</h2>'+lines.join('')+'</section>';
}
