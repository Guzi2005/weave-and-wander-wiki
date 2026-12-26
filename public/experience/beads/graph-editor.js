import {TYPES,MAX_NODES,makeNode,parseGraph,toGraph} from './graph.js';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const xy=(x,y)=>({x,y});
const position=(el,node)=>{el.style.left=node.x+'px';el.style.top=node.y+'px';};
const icon=(op,label,d)=>`<button data-op="${op}" title="${label}" aria-label="${label}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg></button>`;

export function graphMarkup(){
  const group=(id,label)=>`<b>${label}</b><div>${Object.entries(TYPES).filter(([,v])=>v.group===id)
    .map(([type,v])=>`<button data-new="${type}">${v.name}</button>`).join('')}</div>`;
  return `<section class="ng" hidden id="material-graph" aria-label="材质节点编辑器">
    <div class="ng-bar">
      <button data-op="add" aria-expanded="false"><strong>＋</strong> 添加节点</button>
      ${icon('undo','撤销节点操作','M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2')}
      ${icon('redo','重做节点操作','m15 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v2')}
      <span class="ng-note" role="status">拖动端口连线 · 拖动空白平移</span>
      ${icon('out','缩小节点','M5 12h14')}<button data-op="fit" title="适配全部节点"></button>${icon('in','放大节点','M5 12h14M12 5v14')}
      <button data-op="collapse">收起</button>
    </div>
    <div class="ng-picker" hidden>${group('texture','纹理')}${group('color','颜色')}${group('math','运算')}</div>
    <div class="ng-view" tabindex="0" aria-label="节点画布"><div class="ng-world">
      <svg class="ng-links" width="1" height="1" aria-hidden="true"></svg><div class="ng-nodes"></div>
    </div></div>
  </section>`;
}
const port=(id,key,label,color)=>`<button type="button" class="ng-port ${color?'ng-rgb':''}" data-pin="${id}:${key}" aria-label="${label}" title="${label}"></button>`;
function markup(n,graph,base){
  const t=TYPES[n.type],out=n.type!=='surface';
  const rows=Object.entries(t.fields).map(([key,f])=>{
    const v=n.values[key],link=n.links[key],input=f.constant?'':port(n.id,key,t.name+' · '+f.name+'输入',f.color);
    const ref='data-field="'+n.id+':'+key+'" aria-label="'+t.name+' · '+f.name+'"';
    const scale=key==='scale',amount=Number((v*(scale?1:100)).toFixed(2));
    const step=scale?.1:Number.isInteger(amount)?1:.01;
    const content=link?`<button class="ng-connected" data-unlink="${n.id}:${key}" title="断开${f.name}">${TYPES[graph.nodes.find(s=>s.id===link).type].name} ×</button>`:
      key==='bump'?'<small>接入高度</small>':f.color?`<input type="color" ${ref} value="${v==='base'?base:v}">`:
      `<span class="ng-num"><input ${ref} type="number" min="${scale?.5:0}" max="${scale?24:key==='transmit'?150:100}" step="${step}" value="${amount}">${scale?'×':'%'}</span>`;
    return `<div class="ng-row">${input}<span>${f.name}</span>${content}</div>`;
  }).join('');
  return `<section data-id="${n.id}" data-kind="${t.group}" class="ng-node">
    <div class="ng-head"><b>${t.name}</b>${out?`<button data-remove="${n.id}" aria-label="删除${t.name}">×</button>`:''}</div>
    ${out?`<div class="ng-out">${t.color?'颜色':'数值'}${port(n.id,'out',t.name+'输出',t.color)}</div>`:''}
    ${rows}</section>`;
}
function cable(a,b,kind){
  const offset=Math.max(42,Math.abs(b.x-a.x)*.46);
  return `<path class="${kind}" d="M${a.x} ${a.y} C${a.x+offset} ${a.y} ${b.x-offset} ${b.y} ${b.x} ${b.y}"/>`;
}

export function mountGraph(root,signal,change){
  const q=s=>root.querySelector(s),view=q('.ng-view'),world=q('.ng-world'),nodes=q('.ng-nodes'),wires=q('.ng-links');
  const note=q('.ng-note'),hint=note.textContent,menu=q('.ng-picker');
  const find=id=>bead.finish.nodes.find(n=>n.id===id);
  const pin=key=>q('[data-pin="'+key+'"]');
  const node=id=>q('[data-id="'+id+'"]');
  const op=cmd=>q('[data-op="'+cmd+'"]');
  let bead,scale=1,tx=0,ty=0,drag,pending,selected,editing,auto=true;
  const past=[],future=[];
  let pinch;
  function feedback(message){
    note.textContent=message;note.classList.toggle('ng-warning',message!==hint);
  }
  const snapshot=()=>({finish:structuredClone(bead.finish),color:bead.color});
  function historyButtons(){op('undo').disabled=!past.length;op('redo').disabled=!future.length;}
  function record(before=snapshot()){
    past.push(before);if(past.length>50)past.shift();future.length=0;historyButtons();
  }
  function undo(redo){
    const [from,to]=redo?[future,past]:[past,future];if(!from.length)return;
    to.push(snapshot());Object.assign(bead,from.pop());draw();change();
  }
  function transform(){
    world.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')';
    view.style.backgroundPosition=tx+'px '+ty+'px';
    view.style.backgroundSize=20*scale+'px '+20*scale+'px';
    op('fit').textContent=Math.round(scale*100)+'%';
  }
  function zoom(f,x=view.clientWidth/2,y=view.clientHeight/2){
    const next=clamp(scale*f,.22,2.4);auto=false;
    tx=x-(x-tx)*next/scale;ty=y-(y-ty)*next/scale;scale=next;transform();
  }
  function fit(){
    if(!bead||!view.clientWidth||!view.clientHeight)return;
    const entries=bead.finish.nodes;
    const left=Math.min(...entries.map(n=>n.x)),right=Math.max(...entries.map(n=>n.x+node(n.id).offsetWidth));
    const top=Math.min(...entries.map(n=>n.y)),bottom=Math.max(...entries.map(n=>n.y+node(n.id).offsetHeight));
    scale=clamp(Math.min((view.clientWidth-38)/(right-left),(view.clientHeight-24)/(bottom-top)),.22,1.18);
    tx=(view.clientWidth-(right+left)*scale)/2;ty=(view.clientHeight-(bottom+top)*scale)/2;auto=true;transform();
  }
  function plane(x,y){
    const r=view.getBoundingClientRect();
    return xy((x-r.left-tx)/scale,(y-r.top-ty)/scale);
  }
  function at(key){
    const r=pin(key).getBoundingClientRect();return plane(r.x+r.width/2,r.y+r.height/2);
  }
  function paint(){
    let html='';
    for(const n of bead.finish.nodes)for(const [key,id] of Object.entries(n.links)){
      const end=n.id+':'+key;
      if(drag?.moved&&drag.pin===end)continue;
      html+=cable(at(id+':out'),at(end),TYPES[find(id).type].color?'rgb':'scalar');
    }
    if(drag?.pin&&drag.moved){
      const a=at(drag.pin),b=drag.point;
      html+=drag.pin.endsWith(':out')?cable(a,b,'draft'):cable(b,a,'draft');
    }
    wires.innerHTML=html;
  }
  function pick(id){
    if(selected)node(selected)?.classList.remove('selected');
    selected=id;if(id)node(id)?.classList.add('selected');
  }
  function arm(key){
    if(pending)pin(pending)?.classList.remove('armed');
    pending=key;if(key)pin(key).classList.add('armed');
    feedback(key?'选择另一端口 · Esc 取消':hint);
  }
  function draw(){
    arm(null);editing=null;const graph=bead.finish;
    nodes.innerHTML=graph.nodes.map(n=>markup(n,graph,bead.color)).join('');
    for(const n of graph.nodes)position(node(n.id),n);
    pick(selected);historyButtons();if(auto)fit();paint();
  }
  function link(first,second){
    const [a,k]=first.split(':'),[b,l]=second.split(':');
    if((k==='out')===(l==='out')){arm(null);feedback('请连接一个输出和一个输入');return;}
    const [dest,key,source]=k==='out'?[find(b),l,a]:[find(a),k,b];
    const before=snapshot();
    dest.links[key]=source;
    try{parseGraph(bead.finish);}
    catch(e){bead.finish=before.finish;draw();feedback(e.message);return;}
    record(before);draw();change();
  }
  function disconnect(key){
    const [id,field]=key.split(':');if(!find(id).links[field])return;
    record();delete find(id).links[field];draw();change();
  }
  function remove(id){
    if(!find(id)||find(id).type==='surface')return;
    record();bead.finish.nodes=bead.finish.nodes.filter(n=>n.id!==id);
    for(const n of bead.finish.nodes)for(const [key,src] of Object.entries(n.links))if(src===id)delete n.links[key];
    draw();change();
  }
  function add(type){
    if(bead.finish.nodes.length>=MAX_NODES){feedback('每个材质最多 '+MAX_NODES+' 个节点');return;}
    record();let index=0;while(find('n'+index))index++;
    const graph=bead.finish,box=view.getBoundingClientRect(),center=plane(box.x+box.width/2,box.y+box.height/2);
    const height=62+28*Object.keys(TYPES[type].fields).length;
    const boxes=graph.nodes.map(p=>({x:p.x,y:p.y,w:node(p.id).offsetWidth,h:node(p.id).offsetHeight}));
    const xs=[center.x-86,...boxes.flatMap(p=>[p.x,p.x-218,p.x+p.w+46])];
    const output=graph.nodes.find(p=>p.type==='surface');
    const ys=[center.y-height/2,...boxes.flatMap(p=>[p.y,p.y+p.h+18,p.y-height-18])];
    let best=Infinity,pos=center;
    for(const x of xs)for(const y of ys){
      if(Math.abs(x)>10000||Math.abs(y)>10000||boxes.some(p=>
        x<p.x+p.w+24&&x+196>p.x&&y<p.y+p.h+12&&y+height+12>p.y))continue;
      const score=Math.hypot(x+86-center.x,(y+height/2-center.y)*1.75)+(x>=output.x?160:0);
      if(score<best){best=score;pos={x,y};}
    }
    const n=makeNode(type,'n'+index,clamp(Math.round(pos.x),-10000,10000),clamp(Math.round(pos.y),-10000,10000));
    graph.nodes.push(n);selected=n.id;draw();
    if(!auto){
      tx=clamp(tx,16-n.x*scale,Math.max(16-n.x*scale,view.clientWidth-16-(n.x+172)*scale));
      ty=clamp(ty,12-n.y*scale,Math.max(12-n.y*scale,view.clientHeight-12-(n.y+height)*scale));
      transform();
    }
    change();feedback('拖动新节点右侧端口进行连接');
  }
  function toggleMenu(show){
    menu.hidden=!show;op('add').setAttribute('aria-expanded',String(show));
  }
  function choose(key){
    if(pending&&pending!==key)link(pending,key);
    else arm(pending===key?null:key);
  }
  root.addEventListener('click',e=>{
    e.stopPropagation();
    const btn=e.target.closest('button');if(!btn)return;
    const d=btn.dataset;
    if(d.pin){if(e.detail===0)choose(d.pin);return;}
    if(d.op==='add')return toggleMenu(menu.hidden);
    toggleMenu(false);
    if(d.new)return add(d.new);
    if(d.unlink)return disconnect(d.unlink);
    if(d.remove)return remove(d.remove);
    if(d.op==='undo'||d.op==='redo')undo(d.op==='redo');
    if(d.op==='fit')fit();
    if(d.op==='in'||d.op==='out')zoom(d.op==='in'?1.2:1/1.2);
    if(d.op==='collapse'){
      root.hidden=true;
      const trigger=root.parentElement.querySelector('.ml-graph-open');
      trigger.setAttribute('aria-expanded','false');trigger.focus();
    }
  },{signal});
  view.addEventListener('wheel',e=>{
    e.preventDefault();const r=view.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-r.x,e.clientY-r.y);
  },{passive:false,signal});
  function touchPair(e){
    const [a,b]=e.touches,r=view.getBoundingClientRect();
    return {x:(a.clientX+b.clientX)/2-r.x,y:(a.clientY+b.clientY)/2-r.y,
      dist:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  view.addEventListener('touchstart',e=>{
    if(e.touches.length!==2)return;
    // Retain the original event targets throughout a pinch. Replacing the
    // node elements here would send later touch events to detached elements.
    if(drag?.n&&drag.before){
      Object.assign(drag.n,drag.start);position(node(drag.n.id),drag.n);
    }
    drag=null;arm(null);paint();pinch=touchPair(e);
  },{passive:true,signal});
  view.addEventListener('touchmove',e=>{
    if(!pinch||e.touches.length!==2)return;
    e.preventDefault();const next=touchPair(e);
    tx+=next.x-pinch.x;ty+=next.y-pinch.y;
    zoom(next.dist/pinch.dist,next.x,next.y);pinch=next;
  },{passive:false,signal});
  for(const event of ['touchend','touchcancel'])view.addEventListener(event,()=>{pinch=null;},{signal});
  view.addEventListener('pointerdown',e=>{
    if(pinch||drag||!e.isPrimary||e.button!==0)return;
    toggleMenu(false);
    const el=e.target.closest('.ng-node'),socket=e.target.closest('[data-pin]')?.dataset.pin;
    pick(el?.dataset.id);
    if(!socket&&e.target.closest('input,button'))return;
    e.preventDefault();view.focus({preventScroll:true});
    if(!socket)arm(null);
    const n=el&&find(el.dataset.id);
    drag={id:e.pointerId,pin:socket,x:e.clientX,y:e.clientY,tx,ty,n,before:n&&!socket?snapshot():null,
      start:n&&xy(n.x,n.y)};
    view.setPointerCapture(e.pointerId);
  },{signal});
  view.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<4)return;
    drag.moved=true;
    if(drag.pin){
      drag.point=plane(e.clientX,e.clientY);paint();
    }else if(drag.n){
      auto=false;
      drag.n.x=clamp(Math.round(drag.start.x+dx/scale),-10000,10000);
      drag.n.y=clamp(Math.round(drag.start.y+dy/scale),-10000,10000);
      position(node(drag.n.id),drag.n);paint();
    }else{auto=false;tx=drag.tx+dx;ty=drag.ty+dy;transform();}
  },{signal});
  view.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const d=drag;drag=null;
    if(d.pin){
      if(!d.moved)return choose(d.pin);
      let target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pin]');
      if(!target){
        let radius=e.pointerType==='touch'?23:13;
        for(const el of nodes.querySelectorAll('[data-pin]')){
          if(el.dataset.pin.endsWith(':out')===d.pin.endsWith(':out'))continue;
          const r=el.getBoundingClientRect(),dist=Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2);
          if(dist<radius){target=el;radius=dist;}
        }
      }
      arm(null);
      if(target)link(d.pin,target.dataset.pin);
      else if(!d.pin.endsWith(':out'))disconnect(d.pin);
      paint();
    }else if(d.n&&d.moved){record(d.before);change(false);}
    else if(d.n&&scale<.76&&e.pointerType==='touch'){
      const el=node(d.n.id);
      auto=false;scale=Math.min(1.2,(view.clientHeight-18)/el.offsetHeight);
      tx=view.clientWidth/2-(d.n.x+el.offsetWidth/2)*scale;
      ty=view.clientHeight/2-(d.n.y+el.offsetHeight/2)*scale;transform();
    }
  },{signal});
  view.addEventListener('lostpointercapture',e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.before)bead.finish=drag.before.finish;
    drag=null;draw();
  },{signal});
  function edit(input,field){
    if(!field||!input.validity.valid||!input.value)return;
    const [id,key]=field.split(':'),target=find(id);
    if(!target||target.links[key])return;
    if(editing!==input){record();editing=input;}
    const v=target.values;
    if(input.type==='color'){
      if(v[key]==='base'){
        bead.color=input.value;
        for(const el of nodes.querySelectorAll('input[type=color]')){
          const [i,k]=el.dataset.field.split(':');if(find(i).values[k]==='base')el.value=bead.color;
        }
      }else v[key]=input.value;
    }else v[key]=input.valueAsNumber/(key==='scale'?1:100);
  }
  view.addEventListener('input',e=>{
    edit(e.target,e.target.dataset.field);change();
  },{signal});
  view.addEventListener('focusout',e=>{
    editing=null;
    const el=e.target;if(!el.dataset.field||el.type!=='number'||(el.validity.valid&&el.value))return;
    const [id,key]=el.dataset.field.split(':');
    if(find(id))el.value=find(id).values[key]*(key==='scale'?1:100);
  },{signal});
  root.addEventListener('keydown',e=>{
    if(e.isComposing||drag||e.target.matches('input'))return;
    if(e.key==='Escape'){if(menu.hidden)op('collapse').click();arm(null);toggleMenu(false);}
    else if(e.key==='Delete'&&selected)remove(selected);
    else if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
      e.preventDefault();undo(e.shiftKey||e.key.toLowerCase()==='y');
    }
  },{signal});
  const observer=new ResizeObserver(()=>{if(auto)fit();});
  observer.observe(view);signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  return {reveal(){fit();paint();view.focus();},editMaterial(input){
    const field=input.dataset.materialField;
    edit(input,field);
    const twin=nodes.querySelector('[data-field="'+field+'"]');
    if(twin)twin.value=input.value;
  },endEdit(){editing=null;},syncTransmission(){
    const surface=bead.finish.nodes.find(n=>n.type==='surface');
    const el=nodes.querySelector('input[data-field$=":transmit"]');
    if(el)el.value=String(Math.round(surface.values.transmit*100));
  },syncColor(){
    for(const el of nodes.querySelectorAll('input[type=color][data-field]')){
      const [i,k]=el.dataset.field.split(':');
      if(find(i).values[k]==='base')el.value=bead.color;
    }
  },load(next){
    drag=null;editing=null;bead=next;bead.finish=toGraph(bead.finish);selected=null;auto=true;
    past.length=future.length=0;toggleMenu(false);draw();
  }};
}
