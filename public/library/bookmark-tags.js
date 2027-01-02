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
  if(parents.has(key))return parents.get(key);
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

export function joinBookmarks(root,nodes=[]){
  let hierarchy;
  for(const row of root.querySelectorAll('.mp-asset-links, .mp-card-tags')){
    if(row.hasAttribute('data-doll-bookmarks'))continue;
    splitBookmarks(row);
    const tags=[...row.querySelectorAll(':scope > .ap-bookmark-tag')];
    if(tags.length<2)continue;
    const keys=tags.map(tag=>tag.dataset.tagId?'tag:'+tag.dataset.tagId:tag.getAttribute('href')||'');
    if(!hierarchy&&keys.some(key=>key.startsWith('tag:')))hierarchy=tagHierarchy(nodes);
    for(const group of bookmarkChains(keys,hierarchy)){
      const chain=document.createElement('span');
      chain.className='ap-bookmark-chain';
      tags[Math.min(...group)].before(chain);
      chain.append(...group.map(i=>tags[i]));
    }
  }
}
