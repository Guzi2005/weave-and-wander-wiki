import {expansionOf,expansionMode} from './relation-expansion.js';

// 逐层扩展，层内轮流从每个父节点取一条边，避免大目录占满视窗。
// 图鉴分面与它指向的同名民族、地域条目在局部图中合并，避免“蒙古族 → 蒙古族”。
function canonical(graph,href){
  const target=href.replace(/^#\/atlas\/(ethnic|region)\//,'#/$1/');
  return graph.has(target)?target:href;
}
function adjacent(graph,href,lessImportant,automatic=false){
  const distinct=new Map();
  const priority=e=>(graph.get(e.href)?.motifOf===href?-3:e.direction?-2:e.label==='地方支系'?-1:e.relation?0:e.label==='所属栏目'?4:lessImportant.has(e.href)?3:1);
  const target=canonical(graph,href),facet=target.replace(/^#\/(ethnic|region)\//,'#/atlas/$1/');
  const links=[...(graph.get(target)?.edges||[])];
  if(facet!==target)links.push(...(graph.get(facet)?.edges||[]));
  for(const raw of links){
    if(/^(被关联 · )?收录[在于]本站$/.test(raw.label))continue;
    const edge={...raw,href:canonical(graph,raw.href)};
    if(edge.href===target)continue;
    if(!graph.has(edge.href)||edge.href===href)continue;
    const policy=expansionOf(graph.get(target),graph.get(edge.href),edge);
    edge.mode=expansionMode(policy);
    // Focusing a node or opening it explicitly counts as a manual visit.
    if(edge.mode==='blocked'||edge.mode==='bridge'||automatic&&edge.mode==='manual')continue;
    if(!distinct.has(edge.href)||priority(edge)<priority(distinct.get(edge.href)))distinct.set(edge.href,edge);
  }
  return [...distinct.values()].sort((a,b)=>priority(a)-priority(b));
}

// The bookshelf has both a semantic directory and a navigation tab.
const bookshelf=n=>n.href==='#/research/books'||n.href==='#/relations?group=book';

export function neighborhood(graph,focus,{depth=2,page=0,limit=10,secondaryLimit=limit,exclude=[],branches=new Map(),catalogPages=new Map(),capacity=Infinity,imageCapacity=capacity}={}){
  if(!graph.has(focus))return null;
  if(graph.get(focus).catalog)return catalogNeighborhood(graph,focus,depth,branches,catalogPages,capacity,imageCapacity);
  const first=adjacent(graph,focus,new Set(exclude));
  if(bookshelf(graph.get(focus))||graph.get(focus).motifFamily)limit=Math.max(limit,first.length);
  else if(Number.isFinite(imageCapacity)&&first.every(e=>['image','record'].includes(graph.get(e.href)?.kind))){
    limit=Math.max(limit,imageCapacity);
  }
  const pages=Math.max(1,Math.ceil(first.length/limit));
  const root={...graph.get(focus),depth:0,children:[],path:[]};
  const nodes=[root],seen=new Set([focus,...first.map(e=>e.href)]);
  function child(parent,edge){
    const node={...graph.get(edge.href),depth:parent.depth+1,via:edge.label,children:[],path:[...parent.path,parent.label]};
    if(edge.mode==='one-hop')node.contextOnly=true;
    nodes.push(node);
    parent.children.push(node);
    seen.add(node.href);
    return node;
  }
  const offset=(page%pages)*limit;
  let layer=first.slice(offset,offset+limit).map(edge=>child(root,edge));
  for(let d=2;d<=depth&&layer.length;d++){
    const next=[],queues=layer.map(parent=>(parent.contextOnly?[]:adjacent(graph,parent.href,new Set(),true)).values());
    // A complete plate already supplies its siblings. Keep one context
    // branch per source, with the rest accessible by explicit expansion.
    const rounds=root.motifFamily&&first.length>12?1:3;
    for(let round=0;round<rounds&&next.length<secondaryLimit;round++){
      for(let j=0;j<layer.length&&next.length<secondaryLimit;j++){
        let edge;
        do{edge=queues[j].next().value;}while(edge&&seen.has(edge.href));
        if(edge)next.push(child(layer[j],edge));
      }
    }
    // Finish the shelf outside the shared budget so other branches keep
    // their turns. Reuse the iterator and skip already visible books.
    for(const [j,parent] of layer.entries()){
      if(!bookshelf(parent)||branches.get(parent.href)===false)continue;
      for(const edge of queues[j])if(!seen.has(edge.href))next.push(child(parent,edge));
    }
    layer=next;
  }
  // Keep the original parent of a shared node even when its branch
  // closes. Otherwise a distant branch immediately reopens the same node.
  if(branches.size){
    const byHref=new Map(nodes.map(n=>[n.href,n]));
    for(const [href,open] of branches){
      const parent=byHref.get(href);
      if(!open||!parent)continue;
      const complete=parent.motifFamily||bookshelf(parent);
      const manualOnly=parent.children.length&&!complete;
      let added=0;
      for(const edge of adjacent(graph,href,new Set())){
        if(seen.has(edge.href)||manualOnly&&edge.mode!=='manual')continue;
        const n=child(parent,edge);
        byHref.set(n.href,n);
        if(++added>=secondaryLimit&&!complete)break;
      }
    }
  }
  const shown=[];
  function reveal(n){
    shown.push(n);
    const closed=branches.get(n.href)===false;
    const pending=adjacent(graph,n.href,new Set()).filter(e=>!seen.has(e.href));
    n.expandable=n.children.length>0||pending.length>0;
    n.partial=n.motifFamily&&!closed&&n.edges.some(e=>graph.get(e.href)?.motifOf===n.href&&!seen.has(e.href));
    if(!closed&&n.children.length&&!branches.has(n.href)&&pending.some(e=>e.mode==='manual'))n.partial=true;
    if(closed)n.children=[];
    for(const c of n.children)reveal(c);
  }
  reveal(root);
  const retained=new Set(shown);
  const visibleNodes=nodes.filter(n=>retained.has(n));
  // Complete only chains between visible endpoints. Context nodes do
  // not participate in this or subsequent automatic breadth-first steps.
  const endpoints=new Map(visibleNodes.map(n=>[n.href,n]));
  for(const endpoint of visibleNodes.slice()){
    const path=[],visited=new Set([endpoint.href]);
    let source=endpoint;
    while(source){
      const up=source.edges.find(e=>{
        const target=graph.get(e.href);
        if(!target)return false;
        const policy=expansionOf(source,target,e);
        return policy.expansion.mode==='bridge'&&policy.traversal==='up';
      });
      if(!up||visited.has(up.href))break;
      visited.add(up.href);
      if(endpoints.has(up.href)){
        let parent=endpoints.get(up.href);
        for(const row of path.reverse()){
          const edge=parent.edges.find(e=>e.href===row.href);
          const n=child(parent,edge||{href:row.href,label:''});
          n.contextOnly=true;
          n.connector=true;
          endpoints.set(n.href,n);
          visibleNodes.push(n);
          parent=n;
        }
        break;
      }
      source=graph.get(up.href);
      path.push(source);
    }
  }
  const pairs=new Set(),edges=[];
  for(const n of visibleNodes){
    for(const c of n.children){
      pairs.add([n.href,c.href].sort().join('\n'));
      edges.push({from:n,to:c,tree:true});
    }
  }
  const visible=new Map(visibleNodes.map(node=>[node.href,node]));
  for(const n of visibleNodes)for(const edge of n.edges){
    if(n.members)continue;
    if(/^(被关联 · )?收录[在于]本站$/.test(edge.label))continue;
    const target=visible.get(edge.href);
    if(!target||target===n)continue;
    const key=[n.href,target.href].sort().join('\n');
    if(!pairs.has(key)){pairs.add(key);edges.push({from:n,to:target,tree:false});}
  }
  return {nodes:visibleNodes,edges,root,pages,total:first.length};
}

// 将每个子树的叶节点连续排布，两边分别居中。
export function layoutNeighborhood({root,nodes}){
  function size(node){
    node.rows=Math.max(1,node.children.reduce((n,c)=>n+size(c),0));
    return node.rows;
  }
  function place(node,side,top){
    node.x=side*node.depth*174;
    node.y=(top+node.rows/2)*53;
    for(const c of node.children){place(c,side,top);top+=c.rows;}
  }
  root.x=root.y=0;
  const sides=[[],[]],counts=[0,0];
  for(const n of root.children){
    const i=counts[0]<=counts[1]?0:1;
    counts[i]+=size(n);
    sides[i].push(n);
  }
  sides.forEach((list,i)=>{
    let top=-counts[i]/2;
    for(const n of list){place(n,i?-1:1,top);top+=n.rows;}
  });
  const xs=nodes.map(n=>n.x);
  return {width:Math.max(...xs)-Math.min(...xs)+158,height:Math.max(...counts)*53+18,center:(Math.min(...xs)+Math.max(...xs))/2};
}

// In the directory a click opens exactly one complete sibling set. The
// root counts as the first level, so three levels reach the secondary tabs.
function catalogNeighborhood(graph,focus,depth,branches,catalogPages,capacity,imageCapacity){
  const nodes=[],edges=[],shown=new Map();
  function visit(source,parent){
    const existing=shown.get(source.href);
    if(existing){
      edges.push({from:parent,to:existing,tree:false});
      return;
    }
    const n={...source,children:[],depth:parent?parent.depth+1:0,
      path:parent?[...parent.path,parent.label]:[],via:''};
    shown.set(n.href,n);nodes.push(n);
    if(parent){
      parent.children.push(n);
      edges.push({from:parent,to:n,tree:true});
    }
    const siblings=n.members||(n.motifFamily?n.edges.map(e=>graph.get(e.href)).filter(m=>m?.motifOf===n.href):[]);
    n.expandable=siblings.length>0;
    const open=branches.get(n.href)??(n.depth+1<depth);
    if(open){
      const words=siblings.some(c=>['region','ethnoRegion','ethnic','division','ichCountry'].includes(c.kind));
      const shortNames=words&&siblings.every(c=>c.kind==='ethnic');
      const images=n.href==='#/relations?group=images'||siblings.every(c=>c.kind==='image'||c.kind==='record');
      const limit=n.exhaustive||bookshelf(n)?Infinity:words?Math.max(12,Math.floor(capacity/(shortNames?2:4))):images?imageCapacity:capacity;
      if(siblings.length>limit){
        const pages=Math.ceil(siblings.length/limit);
        const page=(catalogPages.get(n.href)||0)%pages;
        n.pageInfo={pages,page};
        for(const next of siblings.slice(page*limit,(page+1)*limit))visit(next,n);
      }else for(const next of siblings)visit(next,n);
    }
    return n;
  }
  const root=visit(graph.get(focus));
  return {root,nodes,edges,pages:1,total:root.members.length};
}
