import {parsePalette} from '../skirt-model.js';
import {assetImagePath} from '../../library/asset-color-source.js';
import {lineIcon} from '../../library/line-icons.js';
import {openDrawer} from './drawer.js';
import {extractBands} from './extract.js';
import {rectangle,rectify,validRegion,withShare,sampleLine,validLine,moveEdge} from './region.js';

const pct=n=>Number(n.toFixed(4)).toString();
const clamp=n=>Math.max(0,Math.min(1,n));
const full={x:0,y:0,w:1,h:1};
const action=(key,label)=>'<button type="button" data-il-act="'+key+'">'+label+'</button>';
const sample='/assets/node-styles/irisloom-three-panels.png';
const panels=[
  [[.02,.015],[.302,.015],[.317,.98],[.02,.985]],
  [[.34,.018],[.646,.018],[.654,.984],[.353,.984]],
  [[.69,.014],[.978,.014],[.978,.986],[.69,.986]]
];
const iconButton=(key,label,icon)=>'<button type="button" class="il-icon" data-il-act="'+key+'" title="'+label+'" aria-label="'+label+'">'+lineIcon(icon)+'</button>';
const toolbar=`<strong>IrisLoom</strong>
  <div class="il-history">${iconButton('undo','撤销','arrow-back-up')}${iconButton('redo','重做','arrow-back-up')}</div>
  <div class="il-popup">${iconButton('upload','上传','upload')}
    <div hidden>${action('file','上传图片')}${action('images','从抽屉选图')}${action('json','导入 JSON')}${action('example','恢复示例')}</div></div>
  <div class="il-popup">${iconButton('export','导出','download')}
    <div hidden>${action('recipe','导出 JSON')}${action('png','导出条带 PNG')}</div></div>
  ${iconButton('drawer','抽屉','archive')}`;
const template=`<section class="irisloom" tabindex="-1" aria-label="IrisLoom 条带纹样编辑器">
  <input type="file" hidden accept="image/*" aria-label="选择参考图">
  <input data-json type="file" hidden accept=".json,application/json" aria-label="导入条带">
  <div class="il-body">
    <section class="il-source">
      <header>
        <div class="il-modes"><button data-method="box">框选</button><button data-method="line">沿线</button></div>
        <div class="il-presets" hidden>${['左幅','中幅','右幅'].map((s,i)=>'<button data-panel="'+i+'">'+s+'</button>').join('')}</div>
        ${action('reset','全图')}
      </header>
      <div class="il-reference">
        <button class="il-empty" data-il-act="file">＋ 选择参考图</button>
        <div class="il-frame" hidden>
          <canvas aria-label="拖动框选或拉线，点击取色"></canvas>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill-rule="evenodd"/><polygon/><line class="il-shadow"/><line class="il-trace"/></svg>
          ${['上','右','下','左'].map((name,i)=>'<button data-edge="'+i+'" aria-label="移动取样框'+name+'边"></button>').join('')}
          ${['左上','右上','右下','左下'].map((name,i)=>'<button data-corner="'+i+'" aria-label="移动取样框'+name+'角"></button>').join('')}
          <button data-end="0" aria-label="移动取样线起点">A</button><button data-end="1" aria-label="移动取样线终点">B</button>
        </div>
      </div>
      <div class="il-tools">
        <div class="il-line"><span class="il-message" role="status"></span><span class="il-name"></span><span class="il-size">可拖入或粘贴图片</span></div>
        <div class="il-line"><label class="il-threshold">归并<input type="range" min="0" max="100" value="22"><input aria-label="颜色归并数值" type="number" min="0" max="100" value="22"></label>${action('extract','提取条带')}</div>
      </div>
    </section>
    <section class="il-work">
      <header><div class="il-modes"><button data-il-dir="horizontal">横纹</button><button data-il-dir="vertical">竖纹</button></div>
        <span class="il-note">点图取色 · 拖动分界调宽</span></header>
      <div class="il-compare">
        <canvas class="il-detail" aria-label="矫正的参考图局部，点击取色"></canvas>
        <div class="il-stage"><canvas aria-label="选取条带或拖动分界以调整宽度"></canvas>
          <div class="il-handles"></div></div>
        <div class="il-guide"></div>
      </div>
      <div class="il-tools">
        <div class="il-line il-selected"><strong data-il-title></strong><span data-il-limits></span></div>
        <div class="il-values">
          <label class="il-chip"><input type="color" aria-label="当前条带颜色"></label>
          <input class="il-hex" type="text" aria-label="HEX 色值" maxlength="7" spellcheck="false">
          <label>占比<input class="il-percent" type="number" aria-label="条带占比" min="0" max="100" step="any">%</label>
        </div>
      </div>
    </section>
    <section class="il-order">
      <header><h3>色序</h3><span data-il-total></span>${action('reverse','倒序')}</header>
      <div class="il-band-list" role="group" aria-label="选择条带"></div>
      <div class="il-line il-actions">${action('back','前移')}${action('forward','后移')}${action('add','插入条带')}${action('remove','移除')}</div>
    </section>
  </div>
</section>`;

export function mountIrisLoom(host,{palette,shelf,hud,current,save,open,download,importJSON,onChange,onSource,sourceImage,sourceName,example=false}){
  const initial=parsePalette(palette);
  let stripes=initial.stripes,vertical=initial.direction==='vertical',selected=0;
  let region=initial.region||rectangle(),pixels=null,detail=null,sourcePath=null,label='';
  let drag=null,selection=null,revision=0,frameId=0;
  let demoVisible=example,dirty=false,line=null,messageTimer;
  const abort=new AbortController(),signal=abort.signal;
  const listen=(target,event,fn)=>target.addEventListener(event,fn,{signal});
  host.innerHTML=template;
  const bar=document.createElement('div');
  bar.className='il-bar';bar.innerHTML=toolbar;
  hud.insertBefore(bar,hud.querySelector('[data-action=fullscreen]'));
  const root=host.firstElementChild,q=s=>root.querySelector(s)||bar.querySelector(s),act=k=>q('[data-il-act="'+k+'"]');
  const status=message=>{
    const out=q('[role=status]');out.textContent=out.title=message;
    clearTimeout(messageTimer);messageTimer=setTimeout(()=>{out.textContent=''},3200);
  };
  const source=q('.il-frame'),original=q('.il-frame canvas'),detailCanvas=q('.il-detail'),box=q('.il-reference');
  const stage=q('.il-stage'),canvas=q('.il-stage canvas'),handles=q('.il-handles'),list=q('.il-band-list');
  const color=q('[type=color]'),hex=q('.il-hex'),percent=q('.il-percent'),slider=q('[type=range]'),threshold=q('.il-threshold [type=number]');
  if(initial.merge!==undefined)slider.value=threshold.value=initial.merge;
  const total=()=>stripes.reduce((sum,b)=>sum+b.weight,0);
  const result=()=>parsePalette({stripes,direction:vertical?'vertical':'horizontal',region,sampleLine:line,merge:Number(slider.value),sourceImage:sourcePath,sourceName:label});
  const snapshot=()=>({stripes:stripes.map(s=>({...s})),selected,vertical,line,region,revision,merge:slider.value});
  const history=[snapshot()];
  let cursor=0,editing=false;
  function publish(continuous=false){
    if(continuous&&editing)history[cursor]=snapshot();
    else{
      history.splice(++cursor,Infinity,snapshot());
      if(history.length>100){history.shift();cursor--}
    }
    editing=continuous;dirty=true;
    onChange(result());
    render();
  }
  function travel(step){
    if(!history[cursor+step]||drag||selection)return;
    editing=false;
    const entry=history[cursor+=step];
    const changed=vertical!==entry.vertical;
    vertical=entry.vertical;stripes=entry.stripes.map(s=>({...s}));selected=entry.selected;
    slider.value=threshold.value=entry.merge;
    if(entry.revision===revision){line=entry.line;region=entry.region;updateDetail()}
    else if(changed)updateDetail();
    dirty=true;
    render();onChange(result());status(step<0?'已撤销。':'已重做。');
  }
  for(const area of [root,bar])listen(area,'keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing||e.target.closest('input'))return;
    const k=e.key.toLowerCase();
    if(k==='z'||k==='y'){e.preventDefault();travel(k==='y'||e.shiftKey?1:-1)}
  });
  function select(i){
    editing=false;
    selected=history[cursor].selected=i;
    render();
  }
  function paint(){
    const r=Math.min(3,devicePixelRatio||1);
    const w=canvas.width=Math.max(1,Math.round(stage.clientWidth*r));
    const h=canvas.height=Math.max(1,Math.round(stage.clientHeight*r));
    const ctx=canvas.getContext('2d'),sum=total(),axis=vertical?w:h;
    let pos=0;
    stripes.forEach((band,i)=>{
      const start=pos/sum;
      pos+=band.weight;
      const end=pos/sum;
      const a=Math.round(start*axis),n=Math.round(end*axis)-a;
      ctx.fillStyle=band.color;
      if(vertical)ctx.fillRect(a,0,n,h);
      else ctx.fillRect(0,a,w,n);
      const grip=handles.querySelector('[data-il-seam="'+i+'"]');
      if(grip){
        grip.style.setProperty('--stop',100*end+'%');
        grip.setAttribute('aria-valuenow',pct(100*end));
      }
      if(i===selected){
        root.style.setProperty('--from',100*start+'%');
        root.style.setProperty('--until',100*(1-end)+'%');
        q('[data-il-limits]').textContent=pct(100*start)+'% – '+pct(100*end)+'%';
      }
      list.children[i].lastElementChild.textContent=pct(100*band.weight/sum)+'%';
    });
    percent.value=pct(100*stripes[selected].weight/sum);
    percent.disabled=stripes.length===1;
  }
  function render(){
    root.dataset.direction=vertical?'vertical':'horizontal';
    for(const btn of root.querySelectorAll('[data-il-dir]'))btn.setAttribute('aria-pressed',btn.dataset.ilDir===root.dataset.direction);
    const band=stripes[selected],count=stripes.length;
    color.value=band.color.toLowerCase();hex.value=band.color.toUpperCase();
    q('.il-chip').style.background=band.color;
    q('[data-il-title]').textContent='第 '+(selected+1)+' / '+count+' 条';
    q('[data-il-total]').textContent=count+' 条 · '+new Set(stripes.map(b=>b.color.toLowerCase())).size+' 色';
    for(const [k,off] of Object.entries({undo:!cursor,redo:cursor===history.length-1,back:!selected,forward:selected===count-1,add:count>=64,remove:count===1,reverse:count===1,extract:!detail,reset:!pixels}))act(k).disabled=off;
    handles.replaceChildren();
    while(list.children.length>count)list.lastElementChild.remove();
    stripes.forEach(({color},i)=>{
      let btn=list.children[i];
      if(!btn){
        btn=document.createElement('button');btn.dataset.ilIndex=i;
        btn.innerHTML='<span>'+(i+1)+'</span><i></i><code></code><span></span>';
        btn.draggable=true;
        list.append(btn);
      }
      btn.children[1].style.background=color;
      btn.children[2].textContent=color.toUpperCase();
      btn.setAttribute('aria-pressed',i===selected);
      if(i===count-1||(i!==selected&&i!==selected-1))return;
      const grip=document.createElement('button');
      grip.dataset.ilSeam=i;
      grip.setAttribute('role','slider');
      grip.setAttribute('aria-orientation',vertical?'horizontal':'vertical');
      grip.setAttribute('aria-label','第 '+(i+1)+'、'+(i+2)+' 条之间的分界');
      handles.append(grip);
    });
    paint();
    const row=list.children[selected];
    if(row.offsetTop<list.scrollTop||row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2;
  }
  function seam(i,weight,pair){
    const min=Math.min(.000001,pair/1000);
    const v=Math.min(10000,pair-min,Math.max(min,pair-10000,weight));
    if(!(v>0&&pair-v>0&&pair-v<=10000))return;
    stripes[i].weight=v;stripes[i+1].weight=pair-v;
    paint();
  }
  const fraction=e=>{
    const rect=canvas.getBoundingClientRect();
    return vertical?(e.clientX-rect.left)/rect.width:(e.clientY-rect.top)/rect.height;
  };
  listen(stage,'pointerdown',e=>{
    if(drag||e.button!==0)return;
    const f=fraction(e),sum=total();
    let pos=0,index=0,near=-1,best=Infinity;
    for(let i=0;i<stripes.length;i++){
      if(f>pos)index=i;
      pos+=stripes[i].weight/sum;
      if(i<stripes.length-1&&Math.abs(f-pos)<best){best=Math.abs(f-pos);near=i}
    }
    const button=e.target.closest('[data-il-seam]');
    const i=button?Number(button.dataset.ilSeam):best*(vertical?stage.clientWidth:stage.clientHeight)<5?near:-1;
    if(i<0){select(index);return}
    if(selected!==i&&selected!==i+1)select(i);
    e.preventDefault();
    drag={id:e.pointerId,i,f,sum,start:stripes[i].weight,pair:stripes[i].weight+stripes[i+1].weight};
    stage.setPointerCapture(e.pointerId);
  });
  listen(stage,'pointermove',e=>{
    if(drag?.id===e.pointerId)seam(drag.i,drag.start+(fraction(e)-drag.f)*drag.sum,drag.pair);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(stage,type,e=>{
    if(drag?.id!==e.pointerId)return;
    const {i,start,pair}=drag;drag=null;
    if(type!=='pointerup')seam(i,start,pair);
    else if(stripes[i].weight!==start)publish();
    else if(!e.target.closest('[data-il-seam]'))select(fraction(e)*total()<=stripes.slice(0,i+1).reduce((s,b)=>s+b.weight,0)?i:i+1);
  });
  listen(handles,'keydown',e=>{
    const sign={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];
    if(!sign)return;
    e.preventDefault();
    const i=Number(e.target.dataset.ilSeam);
    seam(i,stripes[i].weight+sign*total()*(e.shiftKey ? .01 : .001),stripes[i].weight+stripes[i+1].weight);
    publish();
    handles.querySelector('[data-il-seam="'+i+'"]')?.focus({preventScroll:true});
  });
  function fit(){
    if(!pixels)return;
    const scale=Math.max(0,Math.min((box.clientWidth-18)/pixels.width,(box.clientHeight-18)/pixels.height));
    const w=pixels.width*scale,h=pixels.height*scale;
    source.style.width=w+'px';source.style.height=h+'px';
    const place=(button,[x,y])=>{button.style.left=x*100+'%';button.style.top=y*100+'%'};
    source.dataset.mode=line?'line':'box';
    for(const button of root.querySelectorAll('[data-method]'))button.setAttribute('aria-pressed',button.dataset.method===source.dataset.mode);
    q('.il-presets').hidden=sourcePath!==sample;
    for(const button of root.querySelectorAll('[data-panel]'))button.setAttribute('aria-pressed',!line&&JSON.stringify(region)===JSON.stringify(panels[button.dataset.panel]));
    if(line){
      line.forEach((p,i)=>place(q('[data-end="'+i+'"]'),p));
      for(const l of source.querySelectorAll('line')){
        line.forEach(([x,y],i)=>{l.setAttribute('x'+(i+1),x*100);l.setAttribute('y'+(i+1),y*100)});
      }
      return;
    }
    const points=region.map(([x,y],i)=>{
      place(q('[data-corner="'+i+'"]'),[x,y]);
      const edge=q('[data-edge="'+i+'"]'),[u,v]=region[(i+1)%4];
      place(edge,[(u+x)/2,(v+y)/2]);
      edge.style.width=Math.max(0,Math.hypot((u-x)*w,(v-y)*h)-18)+'px';
      edge.style.transform='translate(-50%,-50%) rotate('+Math.atan2((v-y)*h,(u-x)*w)+'rad)';
      return x*100+','+y*100;
    });
    q('.il-frame path').setAttribute('d','M0 0H100V100H0Z M'+points.join(' L')+'Z');
    q('.il-frame polygon').setAttribute('points',points.join(' '));
  }
  function updateDetail(){
    if(!pixels)return;
    detail=line?sampleLine(pixels,line,vertical):rectify(pixels,region,vertical);
    detailCanvas.width=detail.width;detailCanvas.height=detail.height;
    detailCanvas.getContext('2d').putImageData(new ImageData(detail.data,detail.width,detail.height),0,0);
    q('.il-size').textContent=(vertical?detail.width:detail.height)+' px · '+(line?'A → B':vertical?'从左至右':'从上至下');
    fit();
  }
  function changedRegion(){
    updateDetail();publish();
    status(line?'点击「提取条带」应用取样线':'点击「提取条带」应用选区');
  }
  function extract(quiet=false){
    try{
      stripes=extractBands(detail,vertical,Number(slider.value),full);
      selected=0;publish();
      status(quiet?'':stripes.length===64?'已达 64 条，可缩小选区或提高归并值':'已提取 '+stripes.length+' 条');
    }catch(err){publish();status(err.message)}
  }
  function point(e,node){
    const r=node.getBoundingClientRect();
    return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)];
  }
  function pick(data,[x,y]){
    const i=4*(Math.min(data.width-1,Math.floor(x*data.width))+data.width*Math.min(data.height-1,Math.floor(y*data.height)));
    if(!data.data[i+3]){status('此处透明，请重新取色。');return}
    stripes[selected].color='#'+Array.from(data.data.subarray(i,i+3),n=>n.toString(16).padStart(2,'0')).join('');
    publish();status('已为第 '+(selected+1)+' 条取色。');
  }
  listen(detailCanvas,'click',e=>{if(detail)pick(detail,point(e,detailCanvas))});
  function moveHandles({old,oldLine,corner,edge,end},dx,dy){
    const shift=(points,i)=>points.map((p,j)=>i===j?[clamp(p[0]+dx),clamp(p[1]+dy)]:p);
    if(end!==undefined){
      const next=shift(oldLine,Number(end));
      if(validLine(next))line=next;
    }else if(edge!==undefined){
      region=moveEdge(old,Number(edge),dx,dy,pixels.width,pixels.height);
    }else if(corner!==undefined){
      const next=shift(old,Number(corner));
      if(validRegion(next))region=next;
    }
  }
  listen(source,'pointerdown',e=>{
    if(selection||!pixels||e.button!==0)return;
    const {corner,edge,end}=e.target.dataset;
    selection={id:e.pointerId,at:point(e,source),corner,edge,end,old:region,oldLine:line,x:e.clientX,y:e.clientY};
    source.setPointerCapture(e.pointerId);
  });
  listen(source,'pointermove',e=>{
    if(selection?.id!==e.pointerId)return;
    const {corner,edge,end,at,oldLine,x,y}=selection;
    if(Math.hypot(e.clientX-x,e.clientY-y)<3&&!selection.moved)return;
    selection.moved=true;
    const [a,b]=point(e,source);
    if(corner!==undefined||edge!==undefined||end!==undefined){
      moveHandles(selection,(e.clientX-x)/source.clientWidth,(e.clientY-y)/source.clientHeight);
    }else if(oldLine){
      if(validLine([at,[a,b]]))line=[at,[a,b]];
    }else{
      const next=rectangle(Math.min(a,at[0]),Math.min(b,at[1]),Math.abs(a-at[0]),Math.abs(b-at[1]));
      if(validRegion(next))region=next;
    }
    fit();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(source,type,e=>{
    if(selection?.id!==e.pointerId)return;
    const {old,oldLine,at,corner,edge,end}=selection;selection=null;
    if(type!=='pointerup'){region=old;line=oldLine;fit();return}
    if(line!==oldLine){
      if(end===undefined)vertical=Math.abs(line[1][0]-line[0][0])*pixels.width>Math.abs(line[1][1]-line[0][1])*pixels.height;
      updateDetail();extract();
    }else if(region!==old)changedRegion();
    else if(corner===undefined&&edge===undefined&&end===undefined)pick(pixels,at);
  });
  listen(source,'keydown',e=>{
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if(!delta||!pixels)return;
    e.preventDefault();
    moveHandles({...e.target.dataset,old:region,oldLine:line},delta[0]/pixels.width,delta[1]/pixels.height);
    changedRegion();
  });
  async function load(url,name,points,auto,savedLine=null){
    const id=++revision,before=history[cursor];
    status('正在读取图片…');
    try{
      const image=new Image();
      image.src=url;await image.decode();
      if(id!==revision||signal.aborted)return;
      const w=image.naturalWidth,h=image.naturalHeight;
      const scale=Math.min(1,10000/Math.max(w,h),Math.sqrt(16000000/(w*h)));
      original.width=Math.max(1,Math.round(w*scale));original.height=Math.max(1,Math.round(h*scale));
      const g=original.getContext('2d',{willReadFrequently:true});
      g.drawImage(image,0,0,original.width,original.height);
      pixels=g.getImageData(0,0,original.width,original.height);
      line=savedLine;region=points||rectangle();sourcePath=assetImagePath(url);label=name||'参考图';
      q('.il-name').textContent=label;
      source.hidden=false;q('.il-empty').hidden=true;root.classList.add('il-loaded');
      updateDetail();render();
      if(auto&&before===history[cursor]&&!drag){
        if(sourcePath&&sourcePath!==sample)onSource?.(label);
        const first=example&&id===1&&before===history[0];
        extract(first);
        if(first){
          dirty=false;
          history.shift();cursor=0;render();
        }
      }else{
        if(id===1)history[cursor]=snapshot();
        else dirty=true;
        onChange(result());status('已载入参考图，保留原有色序。');
      }
      demoVisible=sourcePath===sample;
      if(scale<1)status('大图已缩至 '+original.width+' × '+original.height+' 像素。');
    }catch(err){if(id===revision)status('图片读取失败，请重新选择。')}
  }
  async function local(file){
    if(!file)return;
    const url=URL.createObjectURL(file);
    try{await load(url,file.name,null,demoVisible&&!dirty&&!cursor)}
    finally{URL.revokeObjectURL(url)}
    if(!signal.aborted&&pixels&&!sourcePath&&label===file.name)onSource?.(file.name.replace(/\.[^.]+$/,''));
  }
  const file=q('[type=file]');
  listen(file,'change',()=>{void local(file.files[0]);file.value=''});
  listen(root,'dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
  listen(root,'drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();void local(e.dataTransfer.files[0])}});
  listen(document,'paste',e=>{
    const item=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith('image/'));
    if(item&&!document.querySelector('.il-drawer[open]')&&!e.target.closest('input,textarea')){e.preventDefault();void local(item)}
  });
  listen(slider,'input',()=>threshold.value=slider.value);
  listen(slider,'change',()=>{publish()});
  listen(threshold,'change',()=>{slider.value=threshold.value;threshold.value=slider.value;publish()});
  listen(color,'input',()=>{stripes[selected].color=color.value;publish(true)});
  for(const event of ['blur','change'])listen(color,event,()=>{editing=false});
  listen(hex,'change',()=>{
    const value=hex.value.trim().replace(/^#/,'');
    if(!/^[a-f\d]{6}$/i.test(value)){hex.value=stripes[selected].color.toUpperCase();status('请填写六位 HEX 色值。');return}
    stripes[selected].color='#'+value.toLowerCase();publish();
  });
  listen(percent,'change',()=>{
    try{stripes=withShare(stripes,selected,percent.valueAsNumber);publish();status('其余条带按原比例分配。')}
    catch(err){paint();status(err.message)}
  });
  function move(from,to){
    if(from===to||from<0||to<0||to>=stripes.length)return;
    stripes.splice(to,0,...stripes.splice(from,1));
    selected=to;publish();
  }
  let moving=null;
  const rowAt=e=>e.target.closest('[data-il-index]');
  listen(list,'dragstart',e=>{
    if(!rowAt(e))return;
    moving=Number(rowAt(e).dataset.ilIndex);e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('text/plain',String(moving));
  });
  listen(list,'dragover',e=>{if(moving!==null&&rowAt(e)){e.preventDefault();rowAt(e).classList.add('il-over')}});
  listen(list,'dragleave',e=>rowAt(e)?.classList.remove('il-over'));
  listen(list,'dragend',()=>{moving=null;list.querySelectorAll('.il-over').forEach(b=>b.classList.remove('il-over'))});
  listen(list,'drop',e=>{
    if(moving===null||!rowAt(e))return;
    e.preventDefault();move(moving,Number(rowAt(e).dataset.ilIndex));
  });
  function drawer(images=false){
    openDrawer({shelf,signal,images,current:()=>({...current(),dirty}),open,
      save:(name,copy)=>{save(name,copy);dirty=false;status('已存入抽屉。')},
      reference:row=>{
        shelf.use(row);onSource?.(row.name);
        void load(assetImagePath(row.payload.path),row.name,null,demoVisible&&!dirty&&!cursor);
      }
    });
  }
  const json=q('[data-json]');
  listen(json,'change',async()=>{
    const file=json.files[0];json.value='';
    if(file)try{await importJSON(file)}catch(err){status(err.message)}
  });
  function exportImage(){
    const c=document.createElement('canvas'),g=c.getContext('2d');
    c.width=vertical?4096:1024;c.height=vertical?1024:4096;
    const sum=total();
    let from=0,end=0;
    for(const b of stripes){
      end+=b.weight;
      const stop=Math.round(end*4096/sum);
      g.fillStyle=b.color;
      if(vertical)g.fillRect(from,0,stop-from,c.height);
      else g.fillRect(0,from,c.width,stop-from);
      from=stop;
    }
    const a=document.createElement('a');
    a.download=current().name+'.png';a.href=c.toDataURL();a.click();
  }
  function closeMenus(){
    for(const menu of bar.querySelectorAll('.il-popup')){
      menu.lastElementChild.hidden=true;
      menu.firstElementChild.setAttribute('aria-expanded','false');
    }
  }
  closeMenus();
  listen(document,'pointerdown',e=>{if(!bar.contains(e.target))closeMenus()});
  listen(document,'focusin',e=>{if(!bar.contains(e.target))closeMenus()});
  listen(bar,'keydown',e=>{
    if(e.key==='Escape'){
      const button=bar.querySelector('[aria-expanded=true]');
      if(button){e.preventDefault();closeMenus();button.focus()}
    }
  });
  function command(e){
    const b=e.target.closest('button');
    if(!b||b.disabled||drag||selection)return;
    const popup=b.closest('.il-popup'),show=popup?.lastElementChild.hidden;
    closeMenus();
    if(b.dataset.ilIndex!==undefined){select(Number(b.dataset.ilIndex));return}
    if(b.dataset.panel!==undefined){
      line=null;region=panels[b.dataset.panel];vertical=false;
      onSource?.('三幅彩条 · '+b.textContent);
      updateDetail();extract();return;
    }
    if(b.dataset.method){
      if(!pixels){status('请先上传参考图。');return}
      if((b.dataset.method==='line')===!!line)return;
      if(line)line=null;
      else{
        const middle=(i,j)=>region[i].map((p,k)=>(p+region[j][k])/2);
        line=vertical?[middle(0,3),middle(1,2)]:[middle(0,1),middle(3,2)];
      }
      changedRegion();
      if(line)status('拖出一条线，松开后取色');
      return;
    }
    if(b.dataset.ilDir){
      const next=b.dataset.ilDir==='vertical';
      if(next!==vertical){vertical=next;updateDetail();publish();if(!line&&pixels)status('点击「提取条带」按新方向读取。')}
      return;
    }
    switch(b.dataset.ilAct){
      case 'upload':case 'export':
        if(show){popup.lastElementChild.hidden=false;b.setAttribute('aria-expanded','true')}
        return;
      case 'file':file.click();return;
      case 'json':json.click();return;
      case 'example':vertical=false;onSource?.('三幅彩条 · 中幅');void load(sample,'三幅彩条',panels[1],true);return;
      case 'images':drawer(true);return;
      case 'drawer':drawer();return;
      case 'recipe':download();return;
      case 'png':exportImage();return;
      case 'reset':line=null;region=rectangle();changedRegion();return;
      case 'extract':extract();return;
      case 'undo':travel(-1);return;
      case 'redo':travel(1);return;
      case 'back':move(selected,selected-1);return;
      case 'forward':move(selected,selected+1);return;
      case 'reverse':stripes.reverse();selected=stripes.length-1-selected;break;
      case 'add':{
        const band=stripes[selected];
        band.weight/=2;stripes.splice(selected+1,0,{...band});selected++;break;
      }
      case 'remove':stripes.splice(selected,1);selected=Math.min(selected,stripes.length-1);break;
      default:return;
    }
    publish();
  }
  listen(root,'click',command);
  listen(bar,'click',command);
  const observer=new ResizeObserver(()=>{
    cancelAnimationFrame(frameId);
    frameId=requestAnimationFrame(()=>{fit();paint()});
  });
  observer.observe(box);observer.observe(stage);
  render();
  if(example)void load(sample,'三幅彩条',panels[1],true);
  else if(assetImagePath(sourceImage))void load(assetImagePath(sourceImage),sourceName,null,true);
  else if(initial.sourceImage)void load(initial.sourceImage,initial.sourceName,initial.region,false,initial.sampleLine);
  return ()=>{revision++;clearTimeout(messageTimer);bar.remove();abort.abort();cancelAnimationFrame(frameId);observer.disconnect();root.remove()};
}
