// 著录中的目标使用条目路由；图谱的研究资料节点另有统一的内部键。
const standard=/^#\/research\/standards\/(?:getty-aat\?code=3\d{8}|wikidata\?code=Q[1-9]\d{0,14})$/;
export const catalogRoute=hash=>standard.test(hash)?hash:hash.split('?')[0].replace(/^#\/(?:asset|record)\/(?:images-|drawing-)?/,'#/asset/')
  .replace(/^#\/research\/(?:institutions|websites|exhibitions|books)\/entries\//,'#/research/item/');
export function catalogSource(id){
  const book=/^(?:book-text:)?([^:#/]+):catalog$/.exec(id);
  if(book)return '#/asset/'+encodeURIComponent(book[1]);
  return catalogRoute(/^(#\/[^|]+)\|metadata(?:\|\d+)?$/.exec(id)?.[1]||'');
}
export function validLink(link){
  return !!link&&['key','field','text','kind','href'].every(k=>typeof link[k]==='string'&&link[k].trim())&&
    (link.kind==='authority'?standard.test(link.href):
    ['institutions','websites','books','exhibitions','region','ethnic','topic','division','book'].includes(link.kind)&&
    /^#\/(?:research\/(?:institutions|websites|exhibitions|books)\/entries|asset|region|ethnic|culture)\/[^\s?#\\]+$/.test(link.href));
}
// 文本快照供旧版书目和检索使用，关联顺序由 links 决定，不按标点拆分名称。
export const catalogText=links=>links.map(link=>link.text).join('、');
export function rowLinks(extra,key){
  const seen=new Set(),links=[];
  for(const link of extra.links||[]){
    if(!validLink(link)||link.key!==key)continue;
    const target=catalogRoute(link.href);
    if(seen.has(target))continue;
    seen.add(target);links.push(link);
  }
  if(key.startsWith('+')){
    const row=extra.rows?.[key.slice(1)];
    if(!row||links.some(l=>l.field!==row[0])||row[1]!==catalogText(links))return [];
  }
  return links;
}

export function catalogEdges(id,extra){
  const from=catalogSource(id);
  if(!from||!Array.isArray(extra?.links))return [];
  const edges=[];
  for(const key of new Set(extra.links.map(l=>l?.key))){
    if(typeof key!=='string'||!/^([+]\d+$|\d+:)/.test(key)||extra.removed?.includes(key))continue;
    for(const link of rowLinks(extra,key)){
      const to=catalogRoute(link.href);
      if(to!==from)edges.push({from,to,title:extra.title||from,link});
    }
  }
  return edges;
}

export function connectCatalog(graph,edits){
  if(!Array.isArray(edits))return;
  function ensure(href,label,kind){
    if(!graph.has(href))graph.set(href,{href,label,kind,edges:[]});
    return graph.get(href);
  }
  for(const row of edits){
    if(!catalogSource(row?.id))continue;
    try{
      const saved=JSON.parse(row.changes);
      const raw=(saved.changes||saved).find(([i,key])=>i===1000000&&key==='book-fields-v1')?.[2];
      if(!raw)continue;
      for(const {from,to,title,link} of catalogEdges(row.id,JSON.parse(raw))){
        const source=ensure(from,title,'record'),target=ensure(to,link.text,link.kind);
        if(!source.edges.some(e=>e.href===to&&e.label===link.field))
          source.edges.push({href:to,label:link.field,catalogField:true});
        if(!target.edges.some(e=>e.href===from&&e.catalogField))
          target.edges.push({href:from,label:'著录引用 · '+link.field,reverse:true,catalogField:true});
      }
    }catch{/* 单条旧修订不应中断其余图谱。 */}
  }
}

// 反查直接使用同一批公开修订，地域页无需为此加载整张图谱。
export function showCatalogReferences(view,edges){
  const host=view.querySelector('.rm-article,.research-detail');
  if(!host)return;
  const current=catalogRoute(location.hash),sources=new Map();
  for(const {from,to,title,link} of edges){
    if(current!==to)continue;
    if(!sources.has(from))sources.set(from,{title,fields:new Set()});
    sources.get(from).fields.add(link.field);
  }
  const prev=host.querySelector(':scope > .catalog-references');
  const signature=JSON.stringify([...sources].map(([href,x])=>[href,x.title,...x.fields]));
  if(prev?.dataset.items===signature)return;
  prev?.remove();
  if(!sources.size)return;
  const group=document.createElement('nav');
  group.className='catalog-references';group.dataset.items=signature;
  group.setAttribute('aria-label','著录引用');
  const heading=document.createElement('strong');
  heading.textContent='著录引用';group.append(heading);
  for(const [href,{title,fields}] of sources){
    const a=document.createElement('a'),note=document.createElement('span');
    a.href=href;a.textContent=title;note.textContent=[...fields].join('、');
    a.append(note);group.append(a);
  }
  host.insertBefore(group,host.querySelector(':scope > .wiki-related'));
}
