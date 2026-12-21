import {ethnicBranches,branchWearables} from './ethnic-branches.js';
import {bookSubjectIds,isBookRecord} from './book-subjects.js';
import {bookLinkTitle} from './book-link-title.js';
import {researchEntryHref} from './research-routes.js';
import {esc,regionCardGrid} from './region-entry-cards.js';
import {techniques} from './technique-catalog.js';
import {authorities} from './authority.js';

const headings={looks:'相关套装',styles:'相关节点样式',photos:'相关影像',books:'相关图书',exhibitions:'相关展览',techniques:'相关技艺',institutions:'相关机构',websites:'相关站点',objects:'相关馆藏'};

export function wearableSection(look,styles){
  if(!look)return '';
  const title='套装与节点样式';
  const photo=look.photo?'<span class="ap-model-hero-ref"><img loading="lazy" alt="穿着参考" src="'+esc(look.photo)+'"></span>':'';
  const hero=`<a class="ap-model-hero${photo?' has-ref-photo':''}" href="${esc(look.href)}">
    <span class="ap-model-hero-frame"><span class="ap-model-hero-stage"><img loading="lazy" alt="套装模型" src="${esc(look.cover)}"></span>${photo}</span>
    <span>${esc(look.title)}</span></a>`;
  const parts=styles.map(card=>`<a class="ethnic-part" href="${esc(card.href)}">
    <span class="ethnic-part-image"><img loading="lazy" src="${esc(card.cover)}" alt=""></span>
    <span>${card.alternative?'<small>另款</small>':''}${esc(card.title)}</span></a>`);
  return `<section class="rm-knowledge-section ethnic-research" data-research-kind="wearables" data-toc-title="${title}"><h2>${title}</h2>
    <div class="ethnic-outfit">${hero}<div>${parts.filter((_,i)=>i%2===0).join('')}</div><div>${parts.filter((_,i)=>i%2===1).join('')}</div></div></section>`;
}

export function ethnicOptions(knowledge){
  return [...knowledge.ethnicities,...authorities.filter(r=>r.kind==='支系'||(r.kind==='民族'&&!r.refs.some(ref=>ref.system==='GB')))]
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
  const branch=ethnicBranches.find(b=>b.collection&&(b.id===id||b.parent===id));
  if(branch)for(const card of branchWearables(data,branch.collection))add(card.kind,card);
  for(const r of data.records){
    const book=isBookRecord(r);
    const photo=branch&&branch.collection===r.collection_id;
    if(!photo&&!tagged(r)&&!(book&&(bookSubjectIds(r).includes(id)||r.source?.branchHref===href)))continue;
    const cover=r._previewCover||r.thumbnail||data.assets?.[r.id]?.cover||r.media?.[0]?.path;
    add(book?'books':photo?'photos':'objects',{title:book?bookLinkTitle(r.title):r.title,publication:book?'book':null,year:book?r.source?.year:null,cover,href:'#/asset/'+encodeURIComponent(r.id)});
  }
  for(const r of [...resources,...techniques.map(t=>({...t,kind:'techniques'}))]){
    if(tagged(r))add(r.kind,{title:r.title,href:researchEntryHref(r),cover:r.cover||r.logo||r.images?.[0]?.path});
  }
  const outfit=wearableSection(groups.get('looks')?.[0],groups.get('styles')||[]);
  if(outfit){groups.delete('looks');groups.delete('styles');}
  return outfit+Object.entries(headings).filter(([kind])=>groups.has(kind)).map(([kind,title])=>
    `<section class="rm-knowledge-section ethnic-research" data-research-kind="${kind}" data-toc-title="${title}"><h2>${title}</h2>${regionCardGrid(groups.get(kind))}</section>`).join('');
}
