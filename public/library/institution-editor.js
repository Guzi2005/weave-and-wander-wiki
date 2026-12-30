import {compositionValues,institutionScene,layerOrder,limits,maskStyle,paintLogo,svgNode} from './institution-composition.js';
import {compositionLayers} from './institution-layers.js';
import {measure} from './institution-bounds.js';
import {layerGeometry,framedView,pickLayer,scaledLayer,corners,cornerFactor,outlineSelection} from './institution-stage.js';
import {lineIcon} from './line-icons.js';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const round=x=>Math.round(x*1000)/1000;

export function editComposition(el,entry,row,save){
  let state=compositionValues(row,entry),layer=1,cut=false,selected=-1,svg,busy=false;
  const names=['标志',entry.nonArchitectural?'主图':'建筑'];
  const sources=[entry.backdropLogo||entry.logo,entry.cover];
  const files=new Map(),past=[],future=[],pointers=new Map();
  const originalRatios=[...state.ratios],metrics=[null,null];
  let zoom=1,cx=50,cy=50,drag,geometry,viewBox,wheelEnd=0,pinching=false;

  const dialog=el('dialog',{class:'institution-dialog','aria-label':'机构封面抠图与排版'});
  const group=(name,label)=>el('div',{class:'composition-'+name,role:'group','aria-label':label});
  const history=group('history','编辑历史'),confirm=group('confirm','封面操作');
  const heading=el('div',{class:'composition-title'},[
    el('strong',{text:entry.nonArchitectural?'机构封面':'馆舍封面'}),el('span',{text:entry.title})
  ]);
  const header=el('div',{class:'composition-header'},[heading,history,confirm]);
  const canvas=el('div',{class:'composition-canvas',tabindex:0,'aria-label':'封面画布'});
  const hint=el('div',{class:'composition-status',role:'status'});
  const loading=el('div',{class:'composition-status composition-loading',role:'status'});
  const tabs=group('modes','编辑模式'),tools=group('tools','当前图层'),size=group('size','缩放');
  const footer=el('div',{class:'composition-footer'},[tabs,tools,size]);
  const layers=compositionLayers(el,names,sources,i=>chooseLayer(i,false),i=>chooseLayer(i,true));
  const workspace=el('div',{class:'composition-workspace'},[layers.panel,canvas,loading,hint]);
  dialog.append(header,workspace,footer);
  document.body.append(dialog);
  dialog.onclose=()=>{
    resize.disconnect();
    for(const url of files.keys())URL.revokeObjectURL(url);
    dialog.remove();
  };
  dialog.oncancel=e=>{if(busy)e.preventDefault()};

  function resetView(){zoom=1;cx=cy=50;selected=-1;wheelEnd=0}
  function remember(){
    past.push(structuredClone(state));
    if(past.length>60)past.shift();
    future.length=0;
    wheelEnd=0;
  }
  function restore(from,to){
    if(!from.length)return;
    to.push(state);state=from.pop();selected=-1;wheelEnd=0;
  }
  function chooseLayer(i,reorder){
    if(busy||pointers.size||i===layer&&!reorder)return;
    hint.textContent='';
    if(i!==layer){layer=i;resetView()}
    if(reorder){remember();state.front=!state.front}
    draw();
  }
  function button(parent,text,action,icon){
    const b=el('button',{type:'button','aria-label':text});
    if(icon){b.title=text;b.innerHTML=lineIcon(icon)}
    else b.textContent=text;
    b.onclick=()=>{if(!busy&&!pointers.size){hint.textContent='';action();draw()}};
    parent.append(b);
    return b;
  }
  const undo=button(history,'撤销',()=>restore(past,future),'arrow-back-up');
  const redo=button(history,'重做',()=>restore(future,past),'arrow-back-up');
  undo.title='撤销 Ctrl Z';redo.title='重做 Ctrl Shift Z';
  dialog.onkeydown=e=>{
    if(e.defaultPrevented||busy||pointers.size||!(e.ctrlKey||e.metaKey))return;
    const key=e.key.toLowerCase();
    if(key!=='z'&&key!=='y')return;
    e.preventDefault();
    (e.shiftKey||key==='y'?redo:undo).click();
  };
  button(confirm,'恢复预设',()=>{remember();state=compositionValues(null,entry);viewBox=null;resetView()},'restore');
  button(confirm,'取消',()=>dialog.close());
  const commit=button(confirm,'保存',()=>{});
  const modes=['排版','描轮廓'].map((text,i)=>button(tabs,text,()=>{cut=!!i;resetView()}));
  const up=button(tools,'上移一层',()=>{remember();state.front=layer===0},'chevron-right');
  const down=button(tools,'下移一层',()=>{remember();state.front=layer!==0},'chevron-right');
  const edit=button(tools,'编辑图片',async()=>{
    const i=layer;
    busy=true;
    hint.textContent='正在打开图片编辑器…';
    edit.setAttribute('aria-busy','true');
    try{
      const {editImage}=await import('./image-tools.js');
      if(!dialog.open)return;
      await editImage(state.processed[i]||sources[i],(file,ratio)=>{
        if(!dialog.open)return;
        const url=URL.createObjectURL(file);
        remember();
        files.set(url,file);
        state.processed[i]=url;state.ratios[i]=ratio;
        // A previous silhouette would conceal changes to the logo's colours.
        if(!i)state.logoColor=null;
        state.masks[i]=null;cut=false;viewBox=null;resetView();draw();
        hint.textContent=names[i]+'已更新，保存后同步到条目';
      },hint,{applyToLayer:true});
      if(hint.textContent==='正在打开图片编辑器…')hint.textContent='';
    }catch{hint.textContent='图片编辑器打开失败，请重试'}
    finally{busy=false;edit.removeAttribute('aria-busy');draw()}
  },'images');
  edit.append(el('span',{text:'编辑图片'}));
  const redraw=button(tools,'重画',()=>{remember();state.masks[layer]=[];selected=-1},'pencil');
  const remove=button(tools,'删点',()=>{remember();state.masks[layer].splice(selected,1);selected=-1},'trash');
  const clear=button(tools,'用原图',()=>{
    remember();state.masks[layer]=null;state.processed[layer]=null;
    if(!layer)state.logoColor=null;
    state.ratios[layer]=originalRatios[layer];selected=-1;
  },'restore');
  const smaller=button(size,'缩小',()=>scale(.85),'minus');
  const percent=el('output',{'aria-label':'缩放比例'});
  size.append(percent);
  const larger=button(size,'放大',()=>scale(1/.85),'plus');
  button(size,'适应画布',()=>{if(cut)resetView();else viewBox=null},'maximize');

  const ink=group('ink','标志剪影');
  ink.append(el('strong',{text:'标志剪影'}));
  layers.panel.append(ink);
  function setInk(value,snapshot=true){
    if(layer!==0){layer=0;resetView()}
    if(value===state.logoColor)return;
    if(snapshot)remember();
    state.logoColor=value;
  }
  const swatches=[[null,'原色'],['#000000','黑色'],['#ffffff','白色']].map(([value,label])=>{
    const b=button(ink,label,()=>setInk(value));
    if(value){
      const chip=el('i',{'aria-hidden':'true'});
      chip.style.backgroundColor=value;b.prepend(chip);
    }
    return {value,b};
  });
  const picker=el('input',{type:'color',value:'#217b72','aria-label':'自定义标志剪影颜色'});
  const custom=el('label',{title:'自定义标志剪影颜色'},[picker,el('span',{text:'自定义'})]);
  ink.append(custom);
  let picking=false;
  picker.oninput=()=>{
    if(busy||pointers.size)return;
    setInk(picker.value,!picking);picking=true;draw();
  };
  picker.onchange=picker.onblur=()=>{picking=false};

  function ratio(i){return state.processed[i]?state.ratios[i]:originalRatios[i];}
  function artwork(i){
    const src=state.processed[i]||sources[i];
    if(metrics[i]?.src!==src){
      const image=new Image();
      const item=metrics[i]={src};
      image.onload=()=>{
        if(!dialog.open||item!==metrics[i]||!image.naturalHeight)return;
        item.data=measure(image,true);
        if(src===sources[i])originalRatios[i]=item.data.ratio;
        if(!pointers.size)draw();
      };
      image.onerror=()=>{
        if(!dialog.open||item!==metrics[i])return;
        item.failed=true;draw();
      };
      image.src=src;
    }
    return metrics[i].data;
  }
  commit.onclick=async()=>{
    if(busy)return;
    busy=true;
    dialog.setAttribute('aria-busy','true');
    commit.setAttribute('aria-busy','true');
    commit.disabled=true;
    for(const part of [header,footer,canvas,layers.panel])part.inert=true;
    hint.textContent='正在保存封面…';
    commit.textContent='保存中…';
    try{
      const result=structuredClone(state);
      result.masks=result.masks.map((m,i)=>{
        if(!m?.length)return null;
        result.ratios[i]=ratio(i);return m;
      });
      await save(result,files,text=>hint.textContent=text);
      dialog.close();
    }catch(e){hint.textContent=e.message}
    finally{
      busy=false;
      for(const part of [header,footer,canvas,layers.panel])part.inert=false;
      dialog.removeAttribute('aria-busy');commit.removeAttribute('aria-busy');
      commit.textContent='保存';
      if(dialog.open)draw();
    }
  };
  function draw(){
    const info=[artwork(0),artwork(1)];
    const ratios=[ratio(0),ratio(1)];
    const mask=state.masks[layer]||[];
    const pending=names.filter((_,i)=>!info[i]&&!metrics[i].failed);
    const failed=names.filter((_,i)=>metrics[i].failed);
    const needsMask=state.logoColor&&info[0]?.solid&&!state.masks[0]?.length;
    const message=pending.length?'正在加载'+pending.join('和')+'…':failed.length?failed.join('和')+'加载失败，请重新打开编辑器':
      needsMask?'标志没有透明背景，请先描轮廓或用「编辑图片」抠图':'';
    loading.toggleAttribute('data-pending',!!pending.length);
    if(loading.textContent!==message)loading.textContent=message;
    if(failed.length&&!busy)hint.textContent='';
    canvas.setAttribute('aria-busy',String(!!pending.length));
    for(const {value,b} of swatches)b.setAttribute('aria-pressed',String(value===state.logoColor));
    const customInk=!swatches.some(s=>s.value===state.logoColor);
    custom.classList.toggle('selected',customInk);
    if(customInk)picker.value=state.logoColor;
    modes.forEach((b,i)=>b.setAttribute('aria-pressed',!!i===cut));
    layers.update(state,layer);
    edit.disabled=busy||!sources[layer]||!info[layer];
    up.hidden=down.hidden=edit.hidden=cut;
    up.disabled=layerOrder(state)[0]===layer;
    down.disabled=!up.disabled;
    redraw.hidden=remove.hidden=!cut;clear.hidden=!cut&&!state.processed[layer]&&(layer!==0||!state.logoColor);
    remove.disabled=selected<0;
    undo.disabled=!past.length;redo.disabled=!future.length;
    commit.disabled=busy||!!pending.length||!!failed.length||state.masks.some((m,i)=>m?.length&&(!ratios[i]||m.length<3));
    const value=cut?zoom*100:state.layers[layer][2];
    smaller.disabled=value<=(cut?100:limits[2][0]);
    larger.disabled=value>=(cut?2000:limits[2][1]);
    percent.textContent=Math.round(value)+'%';
    size.setAttribute('aria-label',cut?'轮廓视图缩放':names[layer]+'缩放');
    canvas.classList.toggle('is-cut',cut);
    if(!cut){
      svg=institutionScene(entry,row,{autoFit:false},{...state,ratios});
      svg.setAttribute('preserveAspectRatio','xMidYMid meet');
      geometry=info.map((data,i)=>{
        const image=svg.querySelector('[data-layer="'+i+'"]');
        const rect=['x','y','width','height'].map(k=>image[k].baseVal.value);
        return layerGeometry(rect,data||{ratio:ratios[i]||rect[2]/rect[3],box:[0,0,1,1]},state.masks[i],state.layers[i]);
      });
      // Keep a stable camera while moving or scaling artwork. Fit again only on request.
      const frame=viewBox||framedView(geometry);
      if(info.every(Boolean))viewBox=frame;
      svg.setAttribute('viewBox',frame);
    }else{
      const h=1000/(ratio(layer)||1);
      const span=1.08/zoom;
      svg=svgNode('svg',{viewBox:[(cx-50*span)*10,(cy-50*span)*h/100,1000*span,h*span].join(' ')});
      const photo=svgNode('image',{href:state.processed[layer]||sources[layer],width:1000,height:h});
      if(mask.length>=3){
        const ghost=photo.cloneNode();ghost.setAttribute('opacity',.23);svg.append(ghost);
        photo.style.clipPath=maskStyle(mask)+' fill-box';
      }
      svg.append(photo);
      if(!layer&&(!info[0]?.solid||mask.length>=3))paintLogo(photo,state.logoColor);
      const pts=mask.map(([x,y])=>[x*10,y*h/100]);
      const unit=Math.max(1000/canvas.clientWidth,h/canvas.clientHeight)*span;
      if(pts.length)svg.append(svgNode('polygon',{points:pts.join(' '),fill:'none',stroke:'#008777','stroke-width':unit*2}));
      pts.forEach(([x,y],i)=>svg.append(svgNode('circle',{cx:x,cy:y,r:unit*(i===selected?6:4),fill:i===selected?'#f98c36':'#fff',stroke:'#006354','stroke-width':unit*1.5,'data-point':i})));
    }
    canvas.replaceChildren(svg);
    if(!cut&&svg.getScreenCTM()?.a)outlineSelection(svg,geometry[layer]);
  }
  function point(e){
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return cut?[p.x/10,p.y*(ratio(layer)||1)/10]:[p.x,p.y];
  }
  function scale(f,anchor,snapshot=true){
    if(cut){
      const k=zoom;zoom=clamp(zoom*f,1,20);
      if(anchor){cx+=(anchor[0]-cx)*(1-k/zoom);cy+=(anchor[1]-cy)*(1-k/zoom)}
      if(zoom===1)resetView();
    }else{
      if(snapshot)remember();
      const g=geometry[layer], [l,t,r,b]=g.box||g.full;
      state.layers[layer]=scaledLayer(state.layers[layer],g.origin,f,anchor||[(l+r)/2,(t+b)/2]);
    }
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    if(pointers.size||!e.deltaY)return;
    const now=performance.now(),anchor=point(e);
    const first=now>wheelEnd;
    if(!cut&&first){
      const i=pickLayer(state,geometry,anchor);
      if(i>=0)layer=i;
    }
    scale(Math.exp(-clamp(e.deltaY,-150,150)*.002),anchor,first);
    wheelEnd=now+300;
    draw();
  },{passive:false});
  function distance(){
    const [a,b]=pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  canvas.onpointerdown=e=>{
    if(busy||e.button!==0||pointers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
    wheelEnd=0;
    if(pointers.size===2){drag=null;pinching=false;return}
    const start=point(e);
    const corner=e.target.closest('[data-corner]');
    if(!cut&&!corner&&!e.target.hasAttribute('data-border')){
      const hit=pickLayer(state,geometry,start);
      if(hit<0){drag=null;return}
      layer=hit;
    }
    selected=Number(e.target.dataset.point??-1);
    drag={start,moved:false,x:e.clientX,y:e.clientY,initial:[...state.layers[layer]]};
    if(corner){
      const g=geometry[layer];
      drag.anchor=corners(g.box||g.full)[(Number(corner.dataset.corner)+2)%4];
    }
    draw();
  };
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId)){
      if(!cut&&!pointers.size&&e.pointerType!=='touch'){
        canvas.classList.toggle('is-over',pickLayer(state,geometry,point(e))>=0);
      }
      return;
    }
    if(pointers.size===2){
      const d=distance();pointers.set(e.pointerId,e);
      const [a,b]=pointers.values();
      if(d&&distance()){
        scale(distance()/d,point({clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2}),!pinching);
        pinching=true;
        draw();
      }
      return;
    }
    pointers.set(e.pointerId,e);
    if(!drag)return;
    const p=point(e);
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3){
      drag.moved=true;
      if(!cut||selected>=0)remember();
    }
    if(!drag.moved)return;
    if(drag.anchor){
      const f=cornerFactor(drag.start,p,drag.anchor);
      state.layers[layer]=scaledLayer(drag.initial,geometry[layer].origin,f,drag.anchor);
    }else if(!cut){
      for(const i of [0,1])state.layers[layer][i]=round(clamp(drag.initial[i]+p[i]-drag.start[i],...limits[i]));
    }else if(selected>=0)state.masks[layer][selected]=p.map(x=>round(clamp(x,0,100)));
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
        m.splice(selected,0,p);state.masks[layer]=m;
      }
    }
    drag=null;
    if(!pointers.size)draw();
  };
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null;draw()};
  const resize=new ResizeObserver(()=>{if(dialog.open&&!pointers.size)draw()});
  dialog.showModal();
  draw();
  resize.observe(canvas);
}
