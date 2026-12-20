import {imagePageCapacity} from './relation-packing.js';
import {bookLinkTitle} from './book-link-title.js';
import {wall} from './relation-wall.js';
import {arrange,defaultForces,growBranch} from './relation-layout.js';
import {neighborhood} from './relation-neighborhood.js';

export const relationHref = focus => focus ? '#/relations?' + new URLSearchParams({focus}) : '#/relations';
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
  section.setAttribute('aria-label','知识图谱');
  const header=el('header','kg-header');
  header.append(el('h2','','知识图谱'));
  const box=el('div','kg-viewport');
  box.append(el('span','kg-status','正在读取关联…'));
  section.append(header,box);
  host.append(section);
  async function load(){
    try{
      const graph=await readGraph();
      if(!section.isConnected)return;
      if(!graph.has(focus)&&focus.includes('?no='))focus=[...graph.values()].find(n=>n.plateHref===focus)?.href||focus;
      if(!graph.has(focus))focus=focus.split('?')[0].replace('#/asset/images-','#/asset/');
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

export function mountPanorama(host,graph,origin,header,finder){
  const section=el('section','wiki-related kg-workspace'),box=el('div','kg-viewport');
  section.append(box);host.append(section);
  showGraph(section,header,box,graph,origin,[],finder);
}

function showGraph(section,header,box,graph,origin,exclude,finder){
  const full=!!finder;
  const plane=el('div','kg-plane'),tools=el('div','kg-tools'),info=el('div','kg-info');
  const title=el('span','kg-selection'),visit=el('a','','查看条目'),more=el('a','','完整图谱');
  let manualCamera=false;
  let root=origin,selected,depth=1,page=0,model,bounds,x=0,y=0,scale=1;
  const branches=new Map();
  const iconButton=(icon,name,action)=>{
    const control=button('',name,action),img=el('img');
    control.className='kg-icon';
    img.src='/library/icons/tabler/'+icon+'.svg';img.alt='';
    control.prepend(img);return control;
  };
  function resizeDepth(change){
    const last=Math.max(1,...model.nodes.map(n=>n.connector?0:n.depth));
    if(model.root.catalog){
      for(const n of model.nodes){
        if(n.expandable&&n.depth===(change>0?last:last-1))branches.set(n.href,change>0);
      }
      draw(true);return;
    }
    if(change<0&&branches.size){
      for(const n of model.nodes)if(n.depth===last-1&&n.children.some(c=>!c.connector))branches.set(n.href,false);
      draw(true);return;
    }
    depth=Math.max(1,last+change);
    branches.clear();draw(true);
  }
  const layers=el('div','kg-depth'),counter=el('output');
  counter.setAttribute('aria-live','polite');
  const less=iconButton('minus','收缩一层',()=>resizeDepth(-1));
  layers.append(less,counter,iconButton('plus','扩展一层',()=>resizeDepth(1)));
  const catalogPages=new Map(),forces={...defaultForces};
  const pagers=el('div','kg-pagers');
  function pagination(){
    pagers.replaceChildren();
    for(const node of model.nodes){
      const info=node.pageInfo||(node===model.root&&model.pages>1?{page,pages:model.pages}:null);
      if(!info)continue;
      const bar=el('div','kg-page kg-tools');
      bar.setAttribute('aria-label',node.label+'分页');
      const turn=dir=>{
        const next=(info.page+dir+info.pages)%info.pages;
        if(node.pageInfo)catalogPages.set(node.href,next);
        else{page=next;branches.clear()}
        draw(true,node.href);
      };
      bar.append(iconButton('arrow-left','上一组'+node.label,()=>turn(-1)),el('span','',(info.page+1)+' / '+info.pages),
        iconButton('arrow-right','下一组'+node.label,()=>turn(1)));
      pagers.append(bar);
      bar.anchor=node;
      bar.sector=bounds.sectors.find(s=>s.hub===node&&!s.unpainted);
    }
  }
  function placePages(){
    for(const bar of pagers.children){
      const tail=bar.anchor.children.at(-1)||bar.anchor;
      const tx=x+tail.x*scale,ty=y+tail.y*scale;
      const w=bar.offsetWidth,h=bar.offsetHeight,pad=tail.r*scale+10;
      let best=Infinity;
      const s=bar.sector;
      if(s){
        // Follow the visible rib, including local fans and off-centre
        // parents on concentric rings. Keep the page number upright.
        const origin=s.concentric?model.root:s.hub,a=s.ribAngle??s.start;
        const hx=x+s.hub.x*scale,hy=y+s.hub.y*scale;
        const dx=x+(origin.x+s.outer*Math.cos(a))*scale-hx;
        const dy=y+(origin.y+s.outer*Math.sin(a))*scale-hy;
        const length=Math.hypot(dx,dy),u=dx/length,v=dy/length;
        const angle=Math.atan2(u<0?-v:v,Math.abs(u));
        const halfW=(Math.abs(u)*w+Math.abs(v)*h)/2,halfH=(Math.abs(v)*w+Math.abs(u)*h)/2;
        const side=a===s.start?-1:1;
        for(const sign of [side,-side]){
          for(let d=length-w/2-6;d>w/2+24;d-=10){
            const cx=hx+u*d-v*sign*(h/2+5),cy=hy+v*d+u*sign*(h/2+5);
            if(cx<halfW+4||cx>box.clientWidth-halfW-4||cy<halfH+4||cy>box.clientHeight-halfH-4)continue;
            let cost=cy+halfH>box.clientHeight-65&&cx-halfW<135?10:0;
            for(const n of model.nodes){
              const nx=x+(n.x+(n.shift||0))*scale-cx,ny=y+n.y*scale-cy;
              const r=Math.max(n.textWidth/2||n.r,n.textHeight/2||n.r)*scale;
              if(Math.abs(nx*u+ny*v)<w/2+r&&Math.abs(ny*u-nx*v)<h/2+r)cost++;
            }
            if(cost<best){
              best=cost;bar.style.left=cx-w/2+'px';bar.style.top=cy-h/2+'px';
              bar.style.transform='rotate('+angle+'rad)';
            }
            if(!best)break;
          }
          if(!best)break;
        }
        if(best<Infinity)continue;
      }
      bar.style.transform='';
      for(const [px,py] of [[tx,ty+pad+h/2],[tx+pad+w/2,ty],[tx-pad-w/2,ty],[tx,ty-pad-h/2]]){
        const left=Math.max(6,Math.min(box.clientWidth-w-6,px-w/2));
        const top=Math.max(6,Math.min(box.clientHeight-h-6,py-h/2));
        let cost=top>box.clientHeight-65&&left<135?10:0;
        for(const n of model.nodes){
          if(Math.abs(x+n.x*scale-left-w/2)<w/2+(n.textWidth/2||n.r)*scale&&
             Math.abs(y+n.y*scale-top-h/2)<h/2+(n.textHeight/2||n.r)*scale)cost++;
        }
        if(cost<best){bar.style.left=left+'px';bar.style.top=top+'px';best=cost}
        if(!cost)break;
      }
    }
  }
  function recenter(n){root=n.href;depth=1;page=0;branches.clear();draw()}
  const center=button('以此为中心','以选中节点为中心',()=>recenter(selected));
  const reset=button('回到本页','回到本页节点',()=>recenter(graph.get(origin)));
  const fitButton=iconButton('maximize','适应窗口',fit);
  const mode=el('select'),round=el('input'),tint=el('input');
  mode.setAttribute('aria-label','图谱布局');
  for(const [value,name] of [['auto','自动布局'],['fan','扇形'],['ring','圆环'],['classic','经典图谱']])mode.add(new Option(name,value));
  mode.value=full?'classic':'auto';
  const settings=el('div','kg-settings');
  function settingLabel(icon,name){
    const label=el('label'),image=el('img');
    image.src='/library/icons/tabler/'+icon+'.svg';image.alt='';
    label.append(image,el('span','',name));
    return label;
  }
  const layout=settingLabel('hierarchy','图谱视图');
  layout.append(mode);settings.append(layout);
  for(const [input,name] of [[round,'切圆'],[tint,'着色']]){
    const tag=settingLabel(input===round?'circle':'palette',name);
    input.type='checkbox';input.setAttribute('role','switch');input.checked=full&&input===round;
    tag.append(input);settings.append(tag);
    input.onchange=()=>draw(true);
  }
  const groupToggle=settingLabel('hierarchy','圆环组名'),groupNames=el('input');
  groupNames.type='checkbox';groupNames.checked=true;groupNames.setAttribute('role','switch');
  groupNames.onchange=()=>plane.classList.toggle('kg-hide-groups',!groupNames.checked);
  groupToggle.append(groupNames);settings.append(groupToggle);
  const physics=el('details','kg-forces'),sliders=[];
  physics.append(el('summary','','力学'));
  let pending;
  const redraw=()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>draw())};
  for(const [key,text] of [['center','向心力'],['repel','斥力'],['link','连线引力'],['distance','连线长度']]){
    const row=el('label','',text),input=el('input');
    input.type='range';input.min='.5';input.max='1.8';input.step='.05';input.value=forces[key];
    input.oninput=()=>{forces[key]=input.valueAsNumber;redraw()};
    sliders.push(input);row.append(input);physics.append(row);
  }
  physics.append(button('重置','重置力学参数',()=>{
    Object.assign(forces,defaultForces);
    for(const slider of sliders)slider.value=1;
    redraw();
  }));
  physics.hidden=mode.value!=='classic';
  mode.onchange=()=>{physics.hidden=mode.value!=='classic';draw()};
  settings.append(physics);
  header.append(reset,layers);
  function popup(icon,name,panel){
    const trigger=iconButton(icon,name,null);
    trigger.popoverTargetElement=panel;
    trigger.setAttribute('aria-expanded','false');
    panel.popover='auto';
    panel.setAttribute('aria-label',name);
    panel.classList.add('kg-popup');
    const position=()=>{
      const rect=trigger.getBoundingClientRect();
      panel.style.right=Math.max(10,Math.min(innerWidth-rect.right,innerWidth-panel.offsetWidth-10))+'px';
      const above=innerHeight-rect.bottom<panel.offsetHeight+12&&rect.top>innerHeight-rect.bottom;
      panel.style.top=Math.max(8,above?rect.top-6-panel.offsetHeight:rect.bottom+6)+'px';
    };
    const placement=new ResizeObserver(position);
    panel.onbeforetoggle=e=>{
      const open=e.newState==='open';
      trigger.setAttribute('aria-expanded',String(open));
      if(open){
        placement.observe(panel);
        placement.observe(header.parentElement);
      }else placement.disconnect();
    };
    header.append(trigger,panel);
  }
  popup('menu-2','图谱设置',settings);
  if(finder){
    finder.querySelector('input').autofocus=true;
    popup('search','搜索图谱',finder);
  }
  if(!full){more.className='kg-complete';header.querySelector('h2').after(more)}
  tools.append(iconButton('zoom-out','缩小图谱',()=>zoom(.8)),iconButton('zoom-in','放大图谱',()=>zoom(1.25)),fitButton);
  info.append(title,center,visit);
  box.replaceChildren(plane,tools,pagers);
  section.append(info);
  let artwork;
  function transform(){
    plane.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    if(artwork&&artwork.scale!==scale)artwork.paint();
    placePages();
  }
  function fit(){
    manualCamera=false;
    if(!box.clientWidth||!bounds)return;
    let {width,height,cx,cy}=bounds;
    if(artwork&&bounds.anchors){
      // Measure the settled positions for an explicit fit after a local expansion.
      const left=Math.min(...model.nodes.map(n=>n.px+(n.shift||0)-(n.textWidth/2||n.r)));
      const right=Math.max(...model.nodes.map(n=>n.px+(n.shift||0)+(n.textWidth/2||n.r)));
      const top=Math.min(...model.nodes.map(n=>n.py-(n.textHeight/2||n.r)));
      const bottom=Math.max(...model.nodes.map(n=>n.py+(n.textHeight/2||n.r)));
      cx=(left+right)/2;cy=(top+bottom)/2;
      width=right-left+34;height=bottom-top+34;
    }
    if(bounds.layout==='圆环'&&groupNames.checked){
      let left=cx-width/2,right=cx+width/2,top=cy-height/2,bottom=cy+height/2;
      for(const sector of bounds.sectors){
        if(sector.unpainted||(!sector.concentric&&sector.hub!==model.root))continue;
        for(const {start,span,outer} of sector.bands||[sector]){
          const angles=[start,start+span],quarter=Math.PI/2;
          for(let i=Math.ceil(start/quarter);i*quarter<start+span;i++)angles.push(i*quarter);
          for(const a of angles){
            const px=model.root.x+outer*Math.cos(a),py=model.root.y+outer*Math.sin(a);
            left=Math.min(left,px-6);right=Math.max(right,px+6);
            top=Math.min(top,py-6);bottom=Math.max(bottom,py+6);
          }
        }
      }
      width=right-left;height=bottom-top;cx=(left+right)/2;cy=(top+bottom)/2;
    }
    scale=Math.min(1.12,(box.clientWidth-12)/width,(box.clientHeight-12)/height);
    x=box.clientWidth/2-cx*scale;
    y=box.clientHeight/2-cy*scale;transform();
  }
  function zoom(factor,cx=box.clientWidth/2,cy=box.clientHeight/2){
    manualCamera=true;
    const next=Math.min(3,Math.max(Math.min(.32,scale),scale*factor));
    x=cx-(cx-x)*next/scale;y=cy-(cy-y)*next/scale;scale=next;transform();
  }
  function choose(n){
    selected=n;
    for(const node of model.nodes){
      const state=String(node===n);
      if(node.b.getAttribute('aria-pressed')!==state)node.b.setAttribute('aria-pressed',state);
    }
    title.textContent=n.path.length?[...n.path,(n.via?n.via+' · ':'')+label(n)].join(' › '):'中心 · '+label(n);
    visit.href=n.landing||(full&&origin.startsWith('#/relations')&&!n.href.startsWith('#/relations')?relationHref(n.href):n.href);
    visit.textContent=n.landing?'打开页面':n.members?'浏览全部':visit.href.includes('#/relations?focus')?'查看图谱':'查看条目';
    visit.hidden=n.href===origin&&(!full||origin.startsWith('#/relations'));
    center.hidden=n.href===root;
  }
  function toggle(n){
    if(n.href===root||!n.expandable){choose(n);return false}
    branches.set(n.href,n.partial||!n.children.some(c=>!c.connector));
    draw(true,n.href);
    return true;
  }
  function draw(animate=false,clicked){
    const oldX=x,oldY=y;
    const width=box.clientWidth;
    if(!width)return;
    const area=width*(full?box.clientHeight:Math.min(innerHeight*.72,690));
    const capacity=Math.max(160,Math.floor(area/2400));
    const imageCapacity=imagePageCapacity(area);
    const limit=Math.max(36,Math.floor(area/6000));
    const before=animate&&model?new Map(model.nodes.map(n=>[n.href,{x:n.px*scale,y:n.py*scale,r:n.r*n.mag*scale,node:n}])):null;
    const previous=selected?.href,priorModel=model;
    drag=null;artwork?.stop();
    const secondaryLimit=Math.max(6,Math.min(18,Math.floor(limit*.48)));
    model=neighborhood(graph,root,{depth:depth+(graph.get(root).catalog?1:0),page,limit,secondaryLimit,branches,catalogPages,capacity,imageCapacity,exclude:root===origin?exclude:[]});
    const last=Math.max(1,...model.nodes.map(n=>n.connector?0:n.depth));
    counter.value=last+' 层';less.disabled=last<=1;
    page%=model.pages;
    bounds=before?growBranch(model,priorModel,bounds,clicked,{x,y,scale,width,height:box.clientHeight,automatic:mode.value==='auto'}):
      arrange(model,width,mode.value,forces);
    if(!full&&!before)box.style.height=Math.max(320,Math.min(690,bounds.height+64))+'px';
    groupToggle.hidden=bounds.layout!=='圆环';
    pagination();
    reset.hidden=root===origin;
    more.href=relationHref(root);
    artwork=null;
    if(before&&bounds.anchors&&(bounds.reflow?manualCamera:clicked||bounds.layout==='经典'))transform();
    else fit();
    if(before){
      for(const p of before.values()){p.x+=oldX-x;p.y+=oldY-y}
    }
    artwork=wall(plane,model,bounds,{round:round.checked,tint:tint.checked,label,choose,
      center:recenter,toggle,before,clicked,forces,scale:()=>scale});
    const chosen=model.nodes.find(n=>n.href===(clicked||before&&previous))||model.root;
    choose(chosen);
    if(clicked&&document.activeElement!==chosen.b&&document.activeElement?.matches(':focus-visible'))chosen.b.focus({preventScroll:true});
  }
  let lastWidth=0,lastHeight=0,lastWorkspaceHeight=0;
  const observer=new ResizeObserver(()=>{
    if(!section.isConnected){observer.disconnect();return}
    if(full){
      const top=section.getBoundingClientRect().top+scrollY;
      section.style.setProperty('--kg-top',Math.ceil(top)+'px');
    }
    const resized=lastWidth!==box.clientWidth;
    const heightChanged=lastHeight!==box.clientHeight;
    // Showing the selection controls can shorten the viewport without
    // resizing the workspace. Keep the branch anchored through that change.
    const workspaceChanged=lastWorkspaceHeight!==section.clientHeight;
    lastWorkspaceHeight=section.clientHeight;
    lastWidth=box.clientWidth;lastHeight=box.clientHeight;
    if(resized)draw();
    else if(full&&heightChanged&&(!bounds?.anchors||workspaceChanged))fit();
  });
  observer.observe(box);
  if(full){
    observer.observe(header.parentElement);
    const masthead=document.querySelector('body > header');
    if(masthead)observer.observe(masthead);
  }
  box.addEventListener('click',e=>{if(!moved&&e.target===box)artwork?.clear()});
  box.addEventListener('keydown',e=>{if(e.key==='Escape')artwork?.clear()});
  box.addEventListener('wheel',e=>{
    if(!artwork||(!full&&!e.ctrlKey))return;
    e.preventDefault();
    const rect=box.getBoundingClientRect();
    zoom(Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*.002),e.clientX-rect.left,e.clientY-rect.top);
  },{passive:false});
  const pointers=new Map();
  let moved=false,drag;
  function gesture(){
    const [a,b=a]=pointers.values(),rect=box.getBoundingClientRect();
    return {x:(a.x+b.x)/2-rect.left,y:(a.y+b.y)/2-rect.top,d:Math.hypot(b.x-a.x,b.y-a.y)};
  }
  box.onpointerdown=e=>{
    if(e.button||e.target.closest('.kg-tools'))return;
    if(!pointers.size){
      moved=false;
      const button=e.target.closest('.kg-art');
      const node=button&&model.nodes.find(n=>n.b===button);
      if(node&&(full||node!==model.root))drag={node,x:node.px,y:node.py};
    }else if(drag){
      artwork.release();drag=null;
    }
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
    if(drag){
      drag.x+=(b.x-a.x)/scale;drag.y+=(b.y-a.y)/scale;
      artwork.drag(drag.node,drag.x,drag.y);
      if(bounds.layout==='圆环')placePages();
      return;
    }
    manualCamera=true;
    x+=b.x-a.x;y+=b.y-a.y;
    if(a.d&&b.d)zoom(b.d/a.d,b.x,b.y);else transform();
  };
  box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(drag&&moved)artwork.release();
    drag=null;
  };
  box.addEventListener('click',e=>{if(moved&&e.detail&&!e.target.closest('.kg-tools'))e.stopPropagation();},true);
}
