import {heritageReference} from './article-toc.js';
import {calendarSpot} from './calendar-art.js';

const worldPrefix='#/research/techniques/element/';
const external={target:'_blank',rel:'noopener noreferrer'};

// A single date can involve more than one inscription. Only use local gallery
// cards for projects with their own Wiki record, never construct a missing one.
export function worldReferences(entry){
  const local=entry.nodeRefs.filter(h=>h.startsWith(worldPrefix)).map(href=>({
    href,id:href.slice(worldPrefix.length),title:entry.title
  }));
  const other=[];
  for(const [label,href] of entry.sources||[]){
    const id=/^https:\/\/ich\.unesco\.org\/\w+\/(?:RL|USL)\/[^?]+-(\d{5})(?:\?|$)/.exec(href)?.[1];
    if(id&&![...local,...other].some(p=>p.id===id))other.push({href,id,label});
  }
  return {local,other};
}

export function appendCalendarRail(el,page,entry,inventory,world){
  function group(children,attributes={}){
    const fragment=el('template',{'data-source-site':''});
    fragment.content.append(el('div',{class:'rm-toc-site wc-rail',...attributes},children));
    page.append(fragment);
  }
  const documented=entry.places.filter(p=>p.url);
  if(documented.length){
    const title=inventory?.slug==='luxembourg'?'活动地点（旧区划）':documented.length===1?documented[0].role:'活动地点';
    const href=inventory?.href||documented[0].href;
    group([el('small',{text:title}),el('a',{href,class:'wc-locator','aria-label':title+'，查看名录地图',text:entry.country})],
      {'data-weave-locator':documented[0].locator,'data-calendar-areas':documented.map(p=>p.locator).join(' '),'data-calendar-country':entry.regionId.slice(6)});
  }else for(const place of entry.places){
    if(!place.locator)continue;
    const label=place.role==='关联国家'?place.role:place.role+' · '+entry.country;
    const map=el('a',{href:place.href,class:'wc-locator',text:place.label});
    group([el('small',{text:label}),map],{'data-weave-locator':place.locator,'data-calendar-country':entry.regionId.slice(6)});
  }
  if(entry.places.length>1&&!documented.length)group([el('small',{text:'关联国家'}),...entry.places.map(p=>el('a',{href:p.href,text:p.label}))]);
  if(inventory){
    const {source,project}=inventory.rows.find(row=>row.entry===entry);
    const samples=new Map();
    for(const item of [entry,...inventory.rows.map(row=>row.entry)]){
      const src=calendarSpot(item);
      if(!samples.has(src))samples.set(src,item.title);
      if(samples.size===3)break;
    }
    group([el('small',{text:'国家非遗目录'}),
      el('a',{class:'wc-register',href:inventory.href},[
        el('span',{class:'wc-samples','aria-hidden':'true'},Array.from(samples,([src,title])=>el('img',{src,title,alt:'',loading:'lazy'}))),
        el('strong',{text:inventory.title})
      ]),
      el('a',{class:'wc-original',href:source[1],title:source[0],text:project+' ↗',...external})
    ]);
  }
  if(world.local.length)page.insertAdjacentHTML('beforeend',heritageReference(world.local));
  for(const {href,id,label} of world.other){
    const title=id==='00647'?'二十四节气':id==='01991'?'巨型风筝制作技艺':entry.title;
    group([el('small',{text:'世界非遗名录'}),
      el('a',{class:'wc-original wc-world-source',href,title:label,...external},[
        el('img',{src:calendarSpot(entry),alt:'',title:'日历插画 · '+entry.title,loading:'lazy'}),
        el('span',{},[el('strong',{text:title}),el('small',{text:'UNESCO '+id+' ↗'})])
      ])]);
  }
}
