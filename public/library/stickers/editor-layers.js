import {byId,wearAs,wearers,people,fitting,slot,pieceKind} from './plates.js';
import {positions,maxRegions,wearStack,moveLayer} from './layers.js';
import {cut,tile} from './paint.js';
import {outline} from './cutout.js';

// Paint in the original doll's coordinates. A local working bitmap is discarded
// on pointer-up. Only the compact vector contour goes into the plate revision.
export function regionBrush(doll,path,clipInitial=false){
  const [left,top,width,height]=doll.box,x=Math.floor(left)-2,y=Math.floor(top)-2;
  const buffer=document.createElement('canvas');
  const w=buffer.width=Math.ceil(width)+5,h=buffer.height=Math.ceil(height)+5;
  const ctx=buffer.getContext('2d',{willReadFrequently:true});
  ctx.translate(-x,-y);
  const fill=()=>{if(path)ctx.fill(new Path2D(path),'evenodd')};
  if(!clipInitial)fill();
  ctx.clip(new Path2D([doll.path,...doll.holes].join(' ')),'evenodd');
  if(clipInitial)fill();
  ctx.lineCap=ctx.lineJoin='round';
  const prior=ctx.getImageData(0,0,w,h).data;
  let last;
  return {
    stroke(pt,size,erase){
      ctx.globalCompositeOperation=erase?'destination-out':'source-over';
      ctx.lineWidth=size;ctx.beginPath();ctx.moveTo(...(last||pt));
      ctx.lineTo(...pt);ctx.stroke();last=pt;
    },
    trace(){
      const a=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h);
      let changed=false;
      for(let i=w;i<mask.length-w;i++){
        mask[i]=+(a[4*i+3]>=128);
        if(mask[i]!==+(prior[4*i+3]>=128))changed=true;
      }
      if(!changed)return path||'';
      return outline(mask,w,x,y,0,true);
    }
  };
}

export function layerEditor({page,q,button,action,press,current,snapshot,record,select,tell,redraw,changeMode}){
  const list=q('[data-regions]'),name=q('[data-layer-name]'),actor=q('[data-layer-actor] select');
  const pen=q('[data-control=diameter]');
  button('layer-front').title='让选区盖在衣装上';
  button('layer-back').title='衣装遮住选区，衣装外的部分仍然可见';
  button('layer-hide').title='穿这件衣装时隐藏整个选区';
  button('layer-auto').title='恢复这件衣装原有的遮挡关系';
  const selected=new Map();
  let erase=false,queued='front';
  const doll=()=>byId(page,current().actor);
  const order=q('[data-stack-list]');
  let sorting=true,wornOnly=false,dragged;
  const eligible=()=>people(page).filter(d=>page.pieces.some(p=>fitting(p,d.id)));
  action('stack-mode',()=>{sorting=true;changeMode()});
  action('region-mode',()=>{sorting=false;changeMode()});
  action('stack-worn',()=>{wornOnly=!wornOnly;refresh()});
  function arrange(id,target,above){
    update(()=>moveLayer(page,doll(),id,target,above));
  }
  function refreshOrder(){
    const {item,look,image}=current(),body=doll();
    const stack=wearStack(page,body,wornOnly?look:null).reverse();
    const at=stack.indexOf(item);
    press('stack-worn',wornOnly);
    for(const [key,to] of [['top',0],['up',at-1],['down',at+1],['bottom',stack.length-1]]){
      button('stack-'+key).disabled=at<0||to===at||to<0||to>=stack.length;
      action('stack-'+key,()=>arrange(item.id,stack[to].id,to<at));
    }
    button('stack-reset').disabled=!body.stack;
    order.replaceChildren();
    for(const part of stack){
      const row=document.createElement('button'),c=document.createElement('canvas');
      const label=document.createElement('span'),tag=document.createElement('small');
      const active=part===body||look[slot(part)]===part.id;
      row.type='button';row.dataset.stackId=part.id;
      row.setAttribute('aria-pressed',String(part===item));
      row.toggleAttribute('data-worn',active);
      row.title=part.name+' · '+pieceKind(part);
      label.textContent=part.name;tag.textContent=part===body?'底偶':active?'已穿':pieceKind(part);
      tile(c,image,part,3);row.append(c,label,tag);
      row.onclick=()=>select(part,false,body.id);
      row.draggable=true;
      row.ondragstart=e=>{dragged=part.id;e.dataTransfer.setData('text/plain',part.id);e.dataTransfer.effectAllowed='move'};
      const before=e=>{
        const r=row.getBoundingClientRect();
        return getComputedStyle(order).display==='flex'?e.clientX<r.x+r.width/2:e.clientY<r.y+r.height/2;
      };
      row.ondragover=e=>{
        if(!dragged||dragged===part.id)return;
        e.preventDefault();row.dataset.drop=before(e)?'before':'after';
      };
      row.ondragleave=()=>{delete row.dataset.drop};
      row.ondragend=()=>{dragged=null};
      row.ondrop=e=>{
        e.preventDefault();delete row.dataset.drop;
        if(dragged&&dragged!==part.id)arrange(dragged,part.id,before(e));
        dragged=null;
      };
      order.append(row);
    }
    order.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  action('stack-reset',()=>update(()=>{delete doll().stack}));
  const index=()=>Math.min(selected.get(doll().id)||0,Math.max(0,(doll().layers?.length||0)-1));
  const region=()=>doll().layers?.[index()];
  const placement=()=>region()?region().wear[current().item.id]||'auto':queued;
  function setPen(on){
    erase=on;press('layer-paint',!on);press('layer-erase',on);
  }
  function tools(){
    const layers=doll().layers||[];
    button('layer-up').disabled=index()===0;
    button('layer-down').disabled=index()>=layers.length-1;
    button('layer-remove').disabled=!region();
    button('layer-add').disabled=layers.length>=maxRegions;
    name.disabled=!region();
    name.value=region()?.name||'';
    for(const pos of Object.keys(positions))press('layer-'+pos,placement()===pos);
    setPen(erase&&!!region());
  }
  function refresh(){
    const {item,actor:id,image}=current(),body=doll();
    const actors=sorting?eligible():wearers(page,item);
    actor.replaceChildren(...actors.map(d=>new Option(d.name,d.id,false,d.id===id)));
    actor.parentElement.hidden=actors.length<2;
    press('stack-mode',sorting);press('region-mode',!sorting);
    if(sorting)return refreshOrder();
    list.replaceChildren();
    for(const [i,layer] of (body.layers||[]).entries()){
      const b=document.createElement('button'),c=document.createElement('canvas');
      const title=document.createElement('span'),tag=document.createElement('small');
      b.type='button';b.setAttribute('aria-pressed',String(i===index()));
      title.textContent=layer.name;tag.textContent=positions[layer.wear[item.id]||'auto'];
      c.width=c.height=64;
      if(layer.path){
        const v=layer.path.match(/-?\d+(?:\.\d+)?/g).map(Number);
        const xs=v.filter((_,i)=>i%2===0),ys=v.filter((_,i)=>i%2);
        const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
        const scale=60/Math.max(w,h,1),ctx=c.getContext('2d');
        ctx.translate(32,32);ctx.scale(scale,scale);ctx.translate(-l-w/2,-t-h/2);
        ctx.clip(new Path2D(layer.path),'evenodd');cut(ctx,image,body);
      }
      b.append(c,title,tag);
      b.onclick=()=>{selected.set(body.id,i);refresh();redraw()};
      list.append(b);
    }
    if(!region())list.textContent='在底偶上涂出第一个图层';
    tools();
    list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  actor.onchange=()=>select(sorting?byId(page,actor.value):current().item,true,actor.value);
  function update(fn){
    const before=snapshot();fn();refresh();redraw();record(before);
  }
  function create(){
    const d=doll(),layers=d.layers??=[];
    let n=1;
    while(layers.some(layer=>layer.name==='局部 '+n))n++;
    const layer={name:'局部 '+n,path:'',wear:{}};
    if(queued!=='auto')layer.wear[current().item.id]=queued;
    layers.unshift(layer);selected.set(d.id,0);queued='front';erase=false;
    return layer;
  }
  action('layer-add',()=>{update(create);name.focus();name.select()});
  action('layer-remove',()=>{
    const layer=region();
    if(Object.keys(layer.wear).length>1&&!confirm('从这位纸偶的所有衣装中删除「'+layer.name+'」图层？'))return;
    update(()=>doll().layers.splice(index(),1));
  });
  for(const [id,step] of [['up',-1],['down',1]])action('layer-'+id,()=>update(()=>{
    const i=index(),layers=doll().layers;
    layers.splice(i+step,0,...layers.splice(i,1));selected.set(doll().id,i+step);
  }));
  for(const pos of Object.keys(positions))action('layer-'+pos,()=>{
    if(!region()){queued=pos;tools();return}
    update(()=>{
      const id=current().item.id;
      if(pos==='auto')delete region().wear[id];else region().wear[id]=pos;
    });
  });
  name.oninput=()=>{
    if(!name.value.trim())return;
    const before=snapshot();
    region().name=name.value.trim();
    list.children[index()].querySelector('span').textContent=region().name;
    record(before,'layer-name-'+doll().id+'-'+index());
  };
  name.onblur=()=>{name.value=region()?.name||''};
  action('layer-paint',()=>setPen(false));action('layer-erase',()=>setPen(true));

  function draw(ctx,guides,scale){
    const {image,item,actor}=current(),body=doll();
    ctx.clearRect(0,0,page.width,page.height);
    cut(ctx,image,body);
    const outfit=wearAs(item,actor);
    const [x,y,w,h]=outfit.box;
    ctx.save();ctx.translate(outfit.fit[0]+w/2,outfit.fit[1]+h/2);
    ctx.rotate((outfit.angle||0)*Math.PI/180);
    ctx.scale(outfit.printScale||1,outfit.printScale||1);
    ctx.translate(-x-w/2,-y-h/2);
    ctx.globalAlpha=.18;cut(ctx,image,outfit);ctx.restore();
    if(!region()?.path)return;
    guides.save();guides.clip(new Path2D([body.path,...body.holes].join(' ')),'evenodd');
    const path=new Path2D(region().path);
    guides.fillStyle='#15807d66';guides.fill(path,'evenodd');
    guides.strokeStyle='#005c59';guides.lineWidth=1.6/scale;guides.stroke(path);guides.restore();
  }
  function hover(ctx,point,scale,ruler=1){
    redraw();
    ctx.save();ctx.beginPath();ctx.arc(...point,Number(pen.value)*ruler/2,0,Math.PI*2);
    ctx.strokeStyle='#fff';ctx.lineWidth=3/scale;ctx.stroke();
    ctx.strokeStyle=erase?'#b73640':'#185d58';ctx.lineWidth=1.6/scale;ctx.stroke();ctx.restore();
  }
  function start(point,project){
    if(erase&&!region()?.path)return {};
    const d=doll(),before=snapshot(),prev=before.pieces.find(item=>item.id===d.id).layers;
    const prior=index(),id=current().item.id;
    const brush=regionBrush(d,region()?.path);
    const layer=region()||create();
    const oldPath=layer.path;
    const size=Number(pen.value);
    let animation;
    function cancel(){
      cancelAnimationFrame(animation);
      if(prev)d.layers=prev;else delete d.layers;
      selected.set(d.id,prior);refresh();redraw();
    }
    function paint(){
      animation=null;
      layer.path=brush.trace();
      if(!erase&&!layer.wear[id])layer.wear[id]='front';
      redraw();
    }
    function move(pos){
      brush.stroke(project(pos),size,erase);
      if(!animation)animation=requestAnimationFrame(()=>{try{paint()}catch{/* Report complex contours on release. */}});
    }
    move(point);
    return {move,cancel,end(pos){
      move(pos);cancelAnimationFrame(animation);
      try{paint()}catch(error){cancel();tell(error.message);return}
      if(oldPath===layer.path){cancel();return}
      refresh();record(before);
    }};
  }
  return {refresh,draw,hover,start,index,sorting:()=>sorting,restore:i=>selected.set(doll().id,i)};
}
