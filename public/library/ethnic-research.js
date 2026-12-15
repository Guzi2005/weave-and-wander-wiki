import {bookSubjectIds,isBookRecord} from './book-subjects.js';
import {bookLinkTitle} from './book-link-title.js';
import {researchEntryHref} from './research-routes.js';
import {regionCardGrid} from './region-entry-cards.js';
import {techniques} from './technique-catalog.js';
import {worldPeoples} from './world-peoples.js';

const headings={books:'相关图书',exhibitions:'相关展览',techniques:'相关技艺',institutions:'相关机构',websites:'相关站点',objects:'相关馆藏'};

export function ethnicOptions(knowledge){
  return [...knowledge.ethnicities,...worldPeoples,{id:'ethnic-buryat',name:'布里亚特蒙古族'}]
    .map(({id,name})=>['#/atlas/ethnic/'+id,name]);
}

export function ethnicResearchHTML(id,data,resources,existing=new Set()){
  const href='#/ethnic/'+id,facet='#/atlas/ethnic/'+id;
  const tagged=r=>[r.ethnicities,r.tagIds,r._tagIds].some(tags=>tags?.includes(id))
    ||r.nodeRefs?.some(ref=>ref===href||ref===facet)||r.relatedLinks?.some(link=>link.href===href);
  const groups=new Map(),seen=new Set(existing);
  function add(kind,card){
    if(!Object.hasOwn(headings,kind)||seen.has(card.href))return;
    seen.add(card.href);
    if(!groups.has(kind))groups.set(kind,[]);
    groups.get(kind).push(card);
  }
  for(const r of data.records){
    const book=isBookRecord(r);
    if(!tagged(r)&&!(book&&(bookSubjectIds(r).includes(id)||r.source?.branchHref===href)))continue;
    const cover=r._previewCover||r.thumbnail||data.assets?.[r.id]?.cover||r.media?.[0]?.path;
    add(book?'books':'objects',{title:book?bookLinkTitle(r.title):r.title,cover,href:'#/asset/'+encodeURIComponent(r.id)});
  }
  for(const r of [...resources,...techniques.map(t=>({...t,kind:'techniques'}))]){
    if(tagged(r))add(r.kind,{title:r.title,href:researchEntryHref(r),cover:r.cover||r.logo||r.images?.[0]?.path});
  }
  return Object.entries(headings).filter(([kind])=>groups.has(kind)).map(([kind,title])=>
    `<section class="rm-knowledge-section ethnic-research" data-research-kind="${kind}" data-toc-title="${title}"><h2>${title}</h2>${regionCardGrid(groups.get(kind))}</section>`).join('');
}
