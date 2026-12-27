import {compositionValues,institutionScene,limits,maskStyle,svgNode} from './institution-composition.js';
import {compositionLayers} from './institution-layers.js';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const round=x=>Math.round(x*1000)/1000;

export function editComposition(el,entry,row,save){
  let state=compositionValues(row,entry),layer=1,cut=false,selected=-1,svg,busy=false;
  const dialog=el('dialog',{class:'institution-dialog','aria-label':'机构封面抠图与排版'});
  const bar=el('div',{class:'composition-tools'}),actions=bar.cloneNode();
  const canvas=el('div',{class:'composition-canvas'});
  const hint=el('small',{'aria-live':'polite'});
  const names=['标志',entry.nonArchitectural?'主图':'建筑'];
  const files=new Map();
  dialog.onclose=()=>{
    for(const url of files.keys())URL.revokeObjectURL(url);
    dialog.remove();
  };
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  const sources=[entry.backdropLogo||entry.logo,entry.cover];
  const originalRatios=[...state.ratios],past=[],future=[],pointers=new Map();
  let zoom=1,cx=50,cy=50,drag;
  function resetView(){zoom=1;cx=cy=50;selected=-1}
  function remember(){
    past.push(structuredClone(state));
    if(past.length>60)past.shift();
    future.length=0;
  }
  function restore(from,to){
    if(!from.length)return;
    to.push(state);state=from.pop();selected=-1;
  }
  function button(parent,text,action){
    const b=el('button',{type:'button',text});
    b.onclick=()=>{if(!busy){action();draw()}};
    parent.append(b);
    return b;
  }
  const modes=['排版','描轮廓'].map((text,i)=>button(bar,text,()=>{cut=!!i;resetView()}));
  const layers=compositionLayers(el,names,sources,i=>chooseLayer(i,false),i=>chooseLayer(i,true));
  function chooseLayer(i,reorder){
    if(busy||pointers.size)return;
    if(i===layer&&!reorder)return;
    if(i!==layer){layer=i;resetView()}
    if(reorder){
      remember();
      state.front=!state.front;
    }
    draw();
  }
  const workspace=el('div',{class:'composition-workspace'},[canvas,layers.panel]);
  dialog.append(bar,workspace,hint,actions);
  document.body.append(dialog);
  const tools=button(bar,'编辑图片',async()=>{
    const {editImage}=await import('./image-tools.js');
    const i=layer;
    editImage(state.processed[i]||sources[i],(file,ratio)=>{
      remember();
      const url=URL.createObjectURL(file);
      files.set(url,file);
      state.processed[i]=url;state.ratios[i]=ratio;
      state.masks[i]=null;cut=false;resetView();draw();
    },hint);
  });
  const redraw=button(bar,'重画',()=>{remember();state.masks[layer]=[];selected=-1});
  const clear=button(bar,'用原图',()=>{remember();state.masks[layer]=null;state.processed[layer]=null;state.ratios[layer]=originalRatios[layer];selected=-1});
  const remove=button(bar,'删点',()=>{remember();state.masks[layer].splice(selected,1);selected=-1});
  const undo=button(actions,'撤销',()=>restore(past,future));
  const redo=button(actions,'重做',()=>restore(future,past));
  button(actions,'恢复预设',()=>{remember();state=compositionValues(null,entry);resetView()});
  button(actions,'−',()=>scale(.85));
  button(actions,'＋',()=>scale(1/.85));
  const confirm=el('div',{class:'composition-confirm'});
  actions.append(confirm);
  button(confirm,'取消',()=>dialog.close());
  const commit=button(confirm,'保存',()=>{});
  function ratio(i){return state.processed[i]?state.ratios[i]:originalRatios[i];}
  commit.onclick=async()=>{
    busy=true;dialog.inert=true;
    try{
      const result=structuredClone(state);
      result.masks=result.masks.map((m,i)=>{
        if(!m?.length)return null;
        result.ratios[i]=ratio(i);return m;
      });
      await save(result,files);dialog.close();
    }catch(e){hint.textContent=e.message}
    finally{busy=false;dialog.inert=false}
  };
  function draw(){
    const ratios=[ratio(0),ratio(1)];
    const mask=state.masks[layer]||[];
    tools.disabled=!sources[layer];
    modes.forEach((b,i)=>b.setAttribute('aria-pressed',!!i===cut));
    layers.update(state,layer);
    redraw.hidden=remove.hidden=!cut;clear.hidden=!cut&&!state.processed[layer];
    remove.disabled=selected<0;
    undo.disabled=!past.length;redo.disabled=!future.length;
    commit.disabled=state.masks.some((m,i)=>m?.length&&(!ratios[i]||m.length<3));
    if(!cut){
      const frozen=pointers.size&&svg?.getAttribute('viewBox');
      svg=institutionScene(entry,row,{}, {...state,ratios});
      if(frozen){svg.dataset.dragging='true';svg.setAttribute('viewBox',frozen)}
      svg.setAttribute('preserveAspectRatio','xMidYMid meet');
      hint.textContent='拖动'+names[layer]+'调整位置，滚轮或双指缩放。';
    }else{
      const h=1000/(ratio(layer)||1);
      svg=svgNode('svg',{viewBox:[(cx-50/zoom)*10,(cy-50/zoom)*h/100,1000/zoom,h/zoom].join(' ')});
      const photo=svgNode('image',{href:state.processed[layer]||sources[layer],width:1000,height:h});
      if(mask.length>=3){
        const ghost=photo.cloneNode();ghost.setAttribute('opacity',.23);svg.append(ghost);
        photo.style.clipPath=maskStyle(mask)+' fill-box';
      }
      svg.append(photo);
      const pts=mask.map(([x,y])=>[x*10,y*h/100]);
      const unit=Math.max(1000/canvas.clientWidth,h/canvas.clientHeight)/zoom;
      if(pts.length)svg.append(svgNode('polygon',{points:pts.join(' '),fill:'none',stroke:'#008777','stroke-width':unit*2}));
      pts.forEach(([x,y],i)=>svg.append(svgNode('circle',{cx:x,cy:y,r:unit*(i===selected?6:4),fill:i===selected?'#f98c36':'#fff',stroke:'#006354','stroke-width':unit*1.5,'data-point':i})));
      hint.textContent=names[layer]+'轮廓 · '+pts.length+' 点。沿边点选，点线段插点，拖节点修边。拖空白平移，滚轮或双指放大。';
    }
    canvas.replaceChildren(svg);
  }
  function point(e){
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return cut?[p.x/10,p.y*(ratio(layer)||1)/10]:[p.x,p.y];
  }
  function move(x,y){
    const l=state.layers[layer];
    l[0]=round(clamp(l[0]+x,...limits[0]));l[1]=round(clamp(l[1]+y,...limits[1]));
  }
  function scale(f,anchor){
    if(cut){
      const k=zoom;zoom=clamp(zoom*f,1,20);
      if(anchor){cx+=(anchor[0]-cx)*(1-k/zoom);cy+=(anchor[1]-cy)*(1-k/zoom)}
      if(zoom===1)resetView();
    }else{
      remember();
      const image=svg.querySelector('[data-layer="'+layer+'"]'),l=state.layers[layer];
      const next=round(clamp(l[2]*f,...limits[2]));
      const x=image.x.baseVal.value+l[0],y=image.y.baseVal.value+l[1];
      const [a,b]=anchor||[x+image.width.baseVal.value*l[2]/200,y+image.height.baseVal.value*l[2]/200];
      move((a-x)*(1-next/l[2]),(b-y)*(1-next/l[2]));l[2]=next;
    }
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();scale(Math.exp(-clamp(e.deltaY,-150,150)*.002),point(e));draw();
  },{passive:false});
  function distance(){
    const [a,b]=pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
    if(pointers.size===2){drag=null;return}
    const start=point(e);
    selected=Number(e.target.dataset.point??-1);
    drag={start,last:start,moved:false,x:e.clientX,y:e.clientY};

    draw();
  };
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    if(pointers.size===2){
      const d=distance();pointers.set(e.pointerId,e);
      const [a,b]=pointers.values();
      if(d&&distance())scale(distance()/d,point({clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2}));
      draw();return;
    }
    pointers.set(e.pointerId,e);
    if(!drag)return;
    const p=point(e);
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3){
      drag.moved=true;
      if(!cut||selected>=0)remember();
    }
    if(!drag.moved)return;
    if(!cut){move(p[0]-drag.last[0],p[1]-drag.last[1]);drag.last=p}
    else if(selected>=0)state.masks[layer][selected]=p.map(x=>round(clamp(x,0,100)));
    else{
      cx=clamp(cx+drag.start[0]-p[0],0,100);
      cy=clamp(cy+drag.start[1]-p[1],0,100);
    }
    draw();
  };
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if(cut&&drag&&!drag.moved&&selected<0&&ratio(layer)){
      const p=point(e).map(round),m=state.masks[layer]||[];
      if(m.length<600&&p.every(x=>x>=0&&x<=100)){
        remember();
        const screen=([x,y])=>new DOMPoint(x*10,y*10/ratio(layer)).matrixTransform(svg.getScreenCTM());
        let best=8;selected=m.length;
        if(m.length>=3)m.forEach((pt,i)=>{
          const a=screen(pt),b=screen(m[(i+1)%m.length]),dx=b.x-a.x,dy=b.y-a.y;
          const t=clamp(((e.clientX-a.x)*dx+(e.clientY-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
          const d=Math.hypot(e.clientX-a.x-t*dx,e.clientY-a.y-t*dy);
          if(d<best){best=d;selected=i+1}
        });
        m.splice(selected,0,p);state.masks[layer]=m;draw();
      }
    }
    drag=null;
    if(!cut&&!pointers.size)draw();
  };
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null;if(!cut)draw()};
  dialog.showModal();draw();
  sources.forEach((src,i)=>{
    const img=new Image();
    img.onload=()=>{if(dialog.open&&img.naturalHeight){originalRatios[i]=img.naturalWidth/img.naturalHeight;draw()}};
    img.src=src;
  });
}
