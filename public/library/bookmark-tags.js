import {regionByName,regionById,regionByHref,regionParent,regionTrail,regionLocator} from './region-bookmarks.js';
import {simunaHref,estoniaHref} from './estonian-locality.js';
import {clothing,topic as stampTopic} from './stamps/catalog.js';
import {ethnicBranches} from './ethnic-branches.js';

import {places,placeTrail} from './scottish-places.js';
const parents=new Map(ethnicBranches.map(({id,parent})=>['#/ethnic/'+id,'#/ethnic/'+parent]));

for(const p of places)parents.set(p.href,placeTrail(p.parent).at(-1).href);
parents.set(simunaHref,estoniaHref);
for(const item of clothing){
  if(item.parent)parents.set(item.href,stampTopic+'&dress='+item.parent);
}

function parentKey(key){
  const trail=regionTrail(regionByHref(key));
  if(trail.length>1)return trail.at(-2).href;
  if(parents.has(key))return parents.get(key);
  const locality=key.match(/^(#\/region\/world-\d{3})-(?:place-.+|\d{2})$/);
  if(locality)return locality[1];
  const country=key.match(/^(#\/region\/world-\d{3})\/adm1\/[a-z]{2}-[a-z0-9]+$/i);
  if(country)return country[1];
  const code=key.match(/^#\/region\/(\d{6}(?:\d{3})?)$/)?.[1];
  if(code?.length===9)return '#/region/'+code.slice(0,6);
  if(code&&!code.endsWith('0000')){
    return '#/region/'+(code.endsWith('00')?code.slice(0,2)+'0000':code.slice(0,4)+'00');
  }
  if(key.startsWith('#/assets?')){
    const query=new URLSearchParams(key.slice(9));
    if(query.get('topic')==='illustrations'&&query.has('origin'))return '#/assets?type=images&topic=illustrations';
    if(query.get('topic')==='cards'&&query.has('category'))return '#/assets?type=images&topic=cards';
    if(query.has('type')&&query.has('topic'))return '#/assets?type='+encodeURIComponent(query.get('type'));
  }
}

// Follow only unambiguous paths. Never put two siblings in succession.
function tagHierarchy(nodes){
  return new Map(nodes.map(n=>['tag:'+n.id,n.parentId?'tag:'+n.parentId:null]));
}

export function bookmarkChains(keys,hierarchy=new Map()){
  if(Array.isArray(hierarchy))hierarchy=tagHierarchy(hierarchy);
  const index=new Map(keys.map((key,i)=>[key,i]));
  const children=new Map();
  keys.forEach((key,i)=>{
    const seen=new Set([key]);
    let nearest;
    while(key){
      key=hierarchy.get(key)??parentKey(key);
      if(seen.has(key))return;
      seen.add(key);
      if(nearest===undefined&&index.has(key))nearest=index.get(key);
    }
    if(nearest!==undefined)children.set(nearest,children.has(nearest)?null:i);
  });
  const attached=new Set(children.values());
  const groups=[];
  keys.forEach((_,i)=>{
    if(attached.has(i)||!children.has(i))return;
    const group=[i];
    while(children.get(i)!=null){
      i=children.get(i);
      group.push(i);
    }
    if(group.length>1)groups.push(group);
  });
  return groups;
}

export function splitBookmarks(row){
  row?.querySelectorAll(':scope > .ap-bookmark-chain:not([data-title-path])').forEach(chain=>chain.replaceWith(...chain.children));
}

// A linked ethnicity or subject can share its name with a region.
function tagRegion(tag){
  const href=tag.getAttribute('href');
  if(href?.startsWith('#/region/'))return regionByHref(href);
  if(href?.startsWith('#/ethnic/')||tag.closest('[data-geo-path]'))return;
  return regionById(tag.dataset.tagId)||(!tag.classList.contains('ap-community-tag')&&regionByName(tag.textContent.trim()));
}

function normalizeRow(row){
  const seen=new Map(),labels=new Map();
  const explicit=new Set([...row.querySelectorAll('[data-geo-path] a[href^="#/region/"]')].map(a=>a.getAttribute('href')));
  for(let tag of row.querySelectorAll(':scope > .ap-bookmark-tag:not(button),:scope > .ap-bookmark-chain > .ap-bookmark-tag:not(button)')){
    const name=tag.textContent.trim().normalize('NFKC').replace(/\s+/g,' ');
    if(!name||tag.hasAttribute('aria-pressed'))continue;
    const original=tag.getAttribute('href');
    const fixed=original?.startsWith('#/region/');
    const p=tagRegion(tag);
    const href=fixed?original:p?.href;
    const key=href||name;
    const prior=seen.get(key)||labels.get(name);
    if(prior){
      if(!prior.hasAttribute('href')&&(original||href))prior.replaceWith(tag);
      else {tag.remove();continue;}
    }
    labels.set(name,tag);
    if(fixed||p)tag.dataset.geoTag='';
    if(href&&!row.closest('a')){
      if(tag.tagName!=='A'){
        const link=document.createElement('a');
        for(const attr of tag.attributes)link.setAttribute(attr.name,attr.value);
        link.append(...tag.childNodes);tag.replaceWith(link);tag=link;
      }
      tag.setAttribute('href',href);
    }
    seen.set(key,tag);
  }
  for(const group of row.querySelectorAll(':scope > .ap-bookmark-chain')){
    if(group.childElementCount<2)group.replaceWith(...group.children);
  }
  for(const tag of [...seen.values()]){
    if(tag.parentNode!==row)continue;
    const p=tagRegion(tag);
    for(const parent of regionTrail(p).slice(0,-1)){
      if(seen.has(parent.href)||explicit.has(parent.href))continue;
      const a=document.createElement(row.closest('a')?'span':'a');
      a.className='ap-bookmark-tag';a.textContent=parent.label;
      if(a.tagName==='A')a.setAttribute('href',parent.href);
      a.dataset.tagId=parent.id;
      a.dataset.geoTag='';
      tag.before(a);seen.set(parent.href,a);
    }
  }
}

// Only a country standing on its own gets a broader M49 location. Keep
// curated paths (including historical divisions) and sibling branches intact.
function finishLocations(row){
  if(!row.matches('.mp-asset-links')||row.closest('a'))return;
  const tags=[...row.querySelectorAll(':scope > [data-geo-tag],:scope > .ap-bookmark-chain > [data-geo-tag]')];
  const parents=new Set(tags.flatMap(t=>regionTrail(tagRegion(t)).slice(0,-1).map(p=>p.id)));
  const used=new Set(tags.map(t=>t.getAttribute('href')));
  for(const tag of tags){
    if(tag.parentNode!==row)continue;
    const place=tagRegion(tag);
    if(place?.dimension!=='country'||parents.has(place.id))continue;
    const area=regionParent(place);
    if(!area?.id.startsWith('area-')||used.has(area.href))continue;
    used.add(area.href);
    const chain=document.createElement('span'),link=document.createElement('a');
    chain.className='ap-bookmark-chain';chain.dataset.titlePath='';
    link.className='ap-bookmark-tag';link.dataset.geoTag='';link.href=area.href;link.textContent=area.label;
    tag.before(chain);chain.append(link,tag);
  }
}

export function addBookmarkMaps(root){
  const article=root.querySelector('h1')?.closest('article')||root;
  const row=article.querySelector('.ap-detail-heading .mp-asset-links,h1 + .mp-asset-links,.by-plate > .mp-asset-links,.mp-asset-links[data-managed],.by-heading + .mp-asset-links');
  if(!row||row.closest('a')||article.querySelector('.national-location,.lt-map-location,.ap-source-map'))return;
  const templates=[...root.querySelectorAll('template[data-source-site]')];
  if(templates.some(t=>t.content.querySelector('[data-weave-locator],.lt-map-location,.ap-source-map,[data-distribution-map]')))return;
  const targets=[...row.querySelectorAll('a.ap-bookmark-tag[href^="#/region/"]')];
  const used=new Set();
  for(const tag of targets.reverse()){
    const href=tag.getAttribute('href'),p=regionLocator(href);
    if(!p||used.has(p.id))continue;
    if(tag.closest('.ap-bookmark-chain')&&tag.nextElementSibling&&regionLocator(tag.nextElementSibling.getAttribute('href')))continue;
    const template=document.createElement('template'),box=document.createElement('div'),link=document.createElement('a');
    template.dataset.sourceSite='';
    box.className='rm-toc-site';box.dataset.weaveLocator=p.id;
    if(p.country)box.dataset.adminCountry=p.country;
    link.href=p.parent?.href||href;link.textContent=p.parent?.label||tag.textContent;
    box.append(link);template.content.append(box);article.append(template);used.add(p.id);
  }
}
export function joinBookmarks(root,nodes=[]){
  let hierarchy;
  for(const row of root.querySelectorAll('.mp-asset-links, .mp-card-tags')){
    if(row.classList.contains('cloth-filter'))continue;
    splitBookmarks(row);
    normalizeRow(row);
    const tags=[...row.querySelectorAll(':scope > .ap-bookmark-tag')];
    if(tags.length<2||row.hasAttribute('data-doll-bookmarks')){finishLocations(row);continue;}
    const keys=tags.map(tag=>{
      const href=tag.getAttribute('href');
      if(href?.startsWith('#/region/'))return href;
      const p=tagRegion(tag);
      return p?.href||(tag.dataset.tagId?'tag:'+tag.dataset.tagId:href||'');
    });
    if(!hierarchy&&keys.some(key=>key.startsWith('tag:')))hierarchy=tagHierarchy(nodes);
    for(const group of bookmarkChains(keys,hierarchy)){
      const chain=document.createElement('span');
      chain.className='ap-bookmark-chain';
      tags[Math.min(...group)].before(chain);
      chain.append(...group.map(i=>tags[i]));
    }
    finishLocations(row);
  }
}
