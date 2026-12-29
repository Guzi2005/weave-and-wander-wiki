import {titleTags} from './title-tags.js';
import {garmentPlace,placeMap} from './latgale-places.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {esc} from './region-entry-cards.js';
import {facets,garmentTags,groups,isLatgale,latgaleHref,latgaleMap,latgalePhotos,latgaleSource,latgaleTitle} from './latgale-tags.js';

export function latgaleDirectory(records,params){
  const rows=records.filter(isLatgale).map(record=>({record,tags:garmentTags(record)}));
  const choices=Object.keys(facets).map(key=>[key,[...new Set(rows.flatMap(r=>r.tags.filter(t=>t.key===key).map(t=>t.label)))]]);
  const filters=new URLSearchParams();
  for(const [key,labels] of choices)if(labels.includes(params.get(key)))filters.set(key,params.get(key));
  function link(key,label){
    const next=new URLSearchParams(filters);
    if(label)next.set(key,label);
    else next.delete(key);
    return latgaleHref+(next.size?'&'+next:'');
  }
  const matches=rows.filter(({tags})=>[...filters].every(([key,label])=>tags.some(t=>t.key===key&&t.label===label))).map(r=>r.record);
  const photos=matches.filter(r=>r.media.length);
  const linked=matches.filter(r=>r.museumObject.photoReferences?.length);
  const tabs=['',...Object.values(groups)].map(label=>{
    const count=label?rows.filter(({record:r})=>groups[r.museumObject.group]===label).length:rows.length;
    return `<a href="${esc(link('group',label))}" ${(filters.get('group')||'')===label?'aria-current="page"':''}>${label||'全部'} <small>${count}</small></a>`;
  });
  const selectors=choices.slice(1).map(([key,labels])=>{
    const options=labels.map(label=>`<option${filters.get(key)===label?' selected':''}>${esc(label)}</option>`).join('');
    return `<label>${facets[key]}<select data-latgale="${key}"><option value="">全部</option>${options}</select></label>`;
  });
  const locationRef=garmentPlace(filters.get('place'));
  const plates=photos.map(r=>`<a href="#/asset/${esc(r.id)}"><img src="${esc(r.media[0].path)}" alt="${esc(r.media[0].title)}"><span><bdi class="ap-accession">${esc(r.museumObject.accession)}</bdi>${r.media[0].label==='全貌'?'':' · '+esc(r.media[0].label)}</span></a>`);
  const entries=matches.map(r=>{
    const o=r.museumObject;
    return `<a class="lg-row" href="#/asset/${esc(r.id)}"><strong><bdi class="ap-accession">${esc(o.accession)}</bdi>${o.photoReferences?.length?'<small>馆方图版</small>':''}</strong><span>${groups[o.group]} · ${o.use||'用途未注明'}</span>
      <span>${esc(r.date_text)}</span><span>${esc(r.place)}</span><span>${esc([o.material,o.technique].filter(Boolean).join(' · '))}</span></a>`;
  });
  const source=Object.entries({Q141:'总集',...groups}).map(([id,name])=>`<a href="${latgaleSource+id}" target="_blank" rel="noreferrer">${name} ${id} ↗</a>`);
  return {
    html:`<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/latgale.css">
      <div class="lg-directory">${breadcrumbHTML(['服饰图鉴','#/assets'],['影像','#/assets?type=images'],latgaleTitle)}
      <h1>${latgaleTitle}</h1>
      <div class="lg-links"><span class="mp-asset-links">${titleTags([['拉脱维亚','#/region/world-428'],['Latgale',latgaleMap]])}</span><span>19 世纪</span><a href="${esc(locationRef?.href||placeMap)}">${esc(locationRef?.name||'著录地')}地图</a><a href="${esc(latgalePhotos)}">站内照片</a><a href="${esc(link('photo','馆方图版'))}">馆方图版</a></div>
      ${plates.length?`<div class="lg-plates">${plates.join('')}</div><div class="lg-byline">摄影　Ieva Pīgozne　<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></div>`:''}
      <div class="image-toolbar"><nav class="image-tabs" aria-label="服饰分集">${tabs.join('')}</nav>
        <small>${filters.size?'<a href="'+latgaleHref+'">清除筛选</a>　':''}${matches.length} 件 · ${photos.length} 幅站内照片 · ${linked.length} 件有馆方图版</small></div>
      <div class="image-filters">${selectors.join('')}</div>
      ${entries.length?'<div class="lg-row lg-labels"><span>入藏编号</span><span>类别与用途</span><span>年代</span><span>著录地点</span><span>材质与技法</span></div>'+entries.join(''):'<p role="status">没有同时符合这些条件的展品。</p>'}
      <div class="lg-links">Textilebase　${source.join('')}<a href="https://reprexbase.eu/textilebase/index.php?title=Linked_Open_Datasets_on_Garments_from_the_Latgale_Region">数据集说明 ↗</a></div></div>`,
    mount(root,signal){
      for(const select of root.querySelectorAll('[data-latgale]')){
        select.addEventListener('change',()=>{location.hash=link(select.dataset.latgale,select.value);},{signal});
      }
    }
  };
}
