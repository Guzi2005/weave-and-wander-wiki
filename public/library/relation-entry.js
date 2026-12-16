import {bookLinkTitle} from './book-link-title.js';
import {neighborhood,layoutNeighborhood} from './relation-neighborhood.js';

export const relationHref = focus => focus ? '#/relations?' + new URLSearchParams({focus}) : '#/relations';
const kinds={stamp:'邮票',stampSeries:'邮票系列',book:'图书',region:'地域',ethnic:'民族',ensemble:'套装',component:'部件',topic:'专题',pattern:'纹样',institutions:'机构',websites:'站点',exhibitions:'展览',directory:'栏目',category:'类别'};
const label=n=>n.kind==='book'?bookLinkTitle(n.label):n.label;
function el(tag,cls,text){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(text)e.textContent=text;
  return e;
}
function button(text,title,action){
  const b=el('button','',text);
  b.type='button';b.title=title;b.setAttribute('aria-label',title);
  b.onclick=action;
  return b;
}
let cache,version;
function readGraph(){
  let key='';
  try{key=localStorage.getItem('ww-catalog-change');}catch{}
  if(!cache||key!==version){
    version=key;
    cache=Promise.all([fetch('/api/relations'),import('./relation-loader.js')]).then(async([res,loader])=>{
      if(!res.ok)throw Error('关联读取失败');
      return loader.loadRelationGraph((await res.json()).relations);
    }).catch(error=>{cache=null;throw error;});
  }
  return cache;
}

export function mountRelationEntry(host,focus,{exclude=[]}={}){
  host.querySelector(':scope > .wiki-related')?.remove();
  const section=el('section','wiki-related');
  section.setAttribute('aria-label','页面关联');
  const header=el('header','kg-header');
  header.append(el('h2','','页面关联'));
  const box=el('div','kg-viewport');
  box.append(el('span','kg-status','正在读取关联…'));
  section.append(header,box);
  host.append(section);
  async function load(){
    try{
      const graph=await readGraph();
      if(!section.isConnected)return;
      if(!neighborhood(graph,focus,{depth:1})?.total){section.remove();return;}
      showGraph(section,header,box,graph,focus,exclude);
    }catch{
      if(section.isConnected)box.replaceChildren(button('重试','重新加载关联图谱',load));
    }
  }
  if(!('IntersectionObserver' in window)){void load();return;}
  const observer=new IntersectionObserver(rows=>{
    if(rows.some(r=>r.isIntersecting)){observer.disconnect();void load();}
  },{rootMargin:'450px'});
  observer.observe(section);
}

function showGraph(section,header,box,graph,origin,exclude){
  const plane=el('div','kg-plane'),tools=el('div','kg-tools'),info=el('div','kg-info');
  const title=el('span','kg-selection'),visit=el('a','','查看条目'),more=el('a','','完整图谱');
  let root=origin,selected,depth=2,page=0,model,bounds,x=0,y=0,scale=1;
  const layers=el('select');
  layers.setAttribute('aria-label','关联层数');
  for(const d of [1,2,3])layers.add(new Option(d+' 层',d,false,d===depth));
  layers.onchange=()=>{depth=Number(layers.value);draw();};
  const pager=button('','下一组直接关联',()=>{page=(page+1)%model.pages;draw();});
  const center=button('以此为中心','以选中节点为中心',()=>{root=selected.href;page=0;draw();});
  const reset=button('回到本页','回到本页节点',()=>{root=origin;page=0;draw();});
  const fitButton=button('⊡','适应窗口',fit);
  header.append(layers,pager,reset,more);
  tools.append(button('−','缩小图谱',()=>zoom(.8)),button('+','放大图谱',()=>zoom(1.25)),fitButton);
  info.append(title,center,visit);
  box.replaceChildren(plane,tools);
  section.append(info);
  const nodes=new Map();
  function transform(){
    plane.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  }
  function fit(){
    if(!box.clientWidth)return;
    scale=Math.max(.7,Math.min(1.15,(box.clientWidth-12)/bounds.width,(box.clientHeight-12)/bounds.height));
    x=box.clientWidth/2-(box.clientWidth>bounds.width*scale?bounds.center*scale:0);
    if(box.clientWidth<500)scale=Math.min(scale,(box.clientWidth-8)/488);
    y=box.clientHeight/2;transform();
  }
  function zoom(factor,cx=box.clientWidth/2,cy=box.clientHeight/2){
    const next=Math.min(3,Math.max(.32,scale*factor));
    x=cx-(cx-x)*next/scale;y=cy-(cy-y)*next/scale;scale=next;transform();
  }
  function choose(n){
    selected=n;
    for(const [node,b] of nodes)b.setAttribute('aria-pressed',String(node===n));
    title.textContent=n.path.length?[...n.path,n.via+' · '+label(n)].join(' › '):'中心 · '+label(n);
    visit.href=n.href;
    visit.hidden=n.href===origin;
    center.hidden=n.href===root;
  }
  function draw(){
    model=neighborhood(graph,root,{depth,page,exclude:root===origin?exclude:[]});
    bounds=layoutNeighborhood(model);
    pager.hidden=model.pages===1;
    pager.textContent='换一组 '+(page+1)+'/'+model.pages;
    reset.hidden=root===origin;
    more.href=relationHref(root);
    plane.replaceChildren();nodes.clear();
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');
    plane.append(svg);
    for(const {from:a,to:b,tree} of model.edges){
      const line=document.createElementNS(svg.namespaceURI,'path');
      const mid=(a.x+b.x)/2;
      line.setAttribute('d','M'+a.x+' '+a.y+' C'+mid+' '+a.y+' '+mid+' '+b.y+' '+b.x+' '+b.y);
      if(!tree)line.setAttribute('class','kg-cross');
      if(!tree)line.style.display='none';
      svg.append(line);
    }
    for(const n of model.nodes){
      const name=label(n),kind=kinds[n.kind]||'条目';
      const b=button('',[kind,n.via,name].filter(Boolean).join(' · '),()=>choose(n));
      b.className='kg-node';b.dataset.depth=n.depth;b.dataset.kind=n.kind;
      b.style.left=n.x+'px';b.style.top=n.y+'px';
      b.append(el('small','',n.depth?kind:(root===origin?'本页':'中心')),el('span','',name));
      b.onpointerenter=()=>{for(const [i,e] of model.edges.entries())if(!e.tree)svg.children[i].style.display=e.from===n||e.to===n?'':'none';};
      b.onpointerleave=()=>{for(const line of svg.querySelectorAll('.kg-cross'))line.style.display='none';};
      b.ondblclick=()=>{root=n.href;page=0;draw();};
      b.onfocus=()=>{
        if(!b.matches(':focus-visible'))return;
        x=box.clientWidth/2-n.x*scale;y=box.clientHeight/2-n.y*scale;transform();
      };
      nodes.set(n,b);plane.append(b);
    }
    choose(model.root);fit();
  }
  draw();
  new ResizeObserver(fit).observe(box);
  box.addEventListener('wheel',e=>{
    e.preventDefault();
    const rect=box.getBoundingClientRect();
    zoom(Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*.002),e.clientX-rect.left,e.clientY-rect.top);
  },{passive:false});
  const pointers=new Map();
  let moved=false;
  function gesture(){
    const [a,b=a]=pointers.values(),rect=box.getBoundingClientRect();
    return {x:(a.x+b.x)/2-rect.left,y:(a.y+b.y)/2-rect.top,d:Math.hypot(b.x-a.x,b.y-a.y)};
  }
  box.onpointerdown=e=>{
    if(e.button||e.target.closest('.kg-tools'))return;
    if(!pointers.size)moved=false;
    e.target.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  box.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    const a=gesture(),prev=pointers.get(e.pointerId);
    if(!moved&&pointers.size===1&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<4)return;
    moved=true;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const b=gesture();
    x+=b.x-a.x;y+=b.y-a.y;
    if(a.d&&b.d)zoom(b.d/a.d,b.x,b.y);else transform();
  };
  box.onpointerup=box.onpointercancel=e=>pointers.delete(e.pointerId);
  box.addEventListener('click',e=>{if(moved&&e.detail&&!e.target.closest('.kg-tools'))e.stopPropagation();},true);
}
