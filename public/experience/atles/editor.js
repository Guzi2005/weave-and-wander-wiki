import {pendingFabric,sendFabric} from '../fabric-layout/transfer.js';
import {canvas,recipe,parseAtles,axes,names,tile,repeatSize} from './fabric.js';
import {labels,evidence} from './labels.js';
import {align,baseAlign,baseCut,cuts,flat} from './layout.js';

export function sliders(rows,values){
  return Object.entries(rows).map(([k,[name,min,max]])=>{
    const props=' min="'+min+'" max="'+max+'" value="'+values[k]+'" data-key="'+k+'"';
    return '<label><span>'+name+'</span><input type="range" aria-label="'+name+'"'+props+'><input type="number" aria-label="'+name+'数值"'+props+'></label>';
  }).join('');
}
export function editValue(root,e,values){
  const k=e.target.dataset.key;if(!Object.hasOwn(values,k))return false;
  const el=e.target;if(el.value===''||!el.validity.valid)return false;
  values[k]=el.valueAsNumber;
  for(const field of root.querySelectorAll('[data-key="'+k+'"]'))if(field!==el)field.value=el.value;
  return true;
}
export function currentStudy(){
  try{
    const encoded=new URLSearchParams(location.hash.split('?')[1]).get('studyData');
    const state=JSON.parse(encoded||sessionStorage.getItem('ww-atles-cut'));
    const p=parseAtles(state.pattern);
    const shift={...baseAlign},cut={...baseCut};
    for(const [key,[,lo,hi]] of Object.entries({...align,...cuts})){
      const obj=Object.hasOwn(align,key)?shift:cut,v=state[key];
      if(Number.isInteger(v)&&v>=lo&&v<=hi)obj[key]=v;
    }
    return {p,shift,cut};
  }catch{return {p:recipe(),shift:{...baseAlign},cut:{...baseCut}}}
}
export function saveStudy(p,shift,cut){
  sessionStorage.setItem('ww-atles-cut',JSON.stringify({pattern:p,...shift,...cut}));
}
const options=(rows)=>Object.entries(rows).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
export function mountAtles({root,frame,shelf,drawing,preset,signal,notice,download}){
  const row=drawing?shelf.list().find(r=>r.id===drawing):null;
  let {p,shift,cut}=preset==='current'?currentStudy():{p:row?parseAtles(row.payload):recipe(Object.hasOwn(names,preset)?preset:'chapan'),shift:{...baseAlign},cut:{...baseCut}};
  if(preset==='layout'&&pendingFabric()?.data?.schema==='ww-atles')p=parseAtles(pendingFabric().data);
  let id=row?.id,view='fabric';
  const link=(path,title)=>'<a class="ap-bookmark-tag" href="#/'+path+'">'+title+'</a>';
  const views={fabric:'连续纹样',unit:'单循环',front:'正面',back:'背面',wear:'试穿'};
  const panels={pattern:'花样',warp:'经线',match:'对花',cut:'平裁'};
  const buttons=(items,attr)=>Object.entries(items).map(([k,v])=>'<button data-'+attr+'="'+k+'">'+v+'</button>').join('');
  let active=Object.keys(panels)[0],live,liveTimer,version=0;
  frame(`<link rel="stylesheet" href="/library/node-range.css"><link rel="stylesheet" href="/experience/atles/editor.css">
    <section class="atles">
      <div class="at-bar">
        <strong data-name></strong>
        <div class="at-tabs">${buttons(views,'view')}</div>
        <div class="at-actions"><button data-reset>还原</button><button data-save>存入抽屉</button>
        <details class="at-download"><summary>下载</summary><div>
          <label>宽度 <select aria-label="输出宽度"><option>1024</option><option>2048</option><option>4096</option></select> px</label>
          <button data-png>PNG · <span></span></button><button data-json>配方 JSON</button>
        </div></details></div>
      </div>
      <div class="at-rolls" aria-label="布样">${Object.entries(names).map(([k,n])=>'<button data-select="'+k+'" aria-label="'+n+'" title="'+n+'"><canvas width="92" height="120"></canvas></button>').join('')}</div>
      <main>
        <div class="at-stage"><canvas data-paper aria-label="艾德莱斯试样"></canvas><div class="at-live" hidden></div></div>
        <div class="at-motion" hidden><button data-fit>回正</button><label>抬臂 <input type="range" min="0" max="58" value="26" aria-label="抬臂"><output>26°</output></label><button data-pause>暂停</button></div>
        <small class="at-caption"></small>
      </main>
      <aside>
        <select aria-label="选择花样" data-pattern>${options(names)}</select>
        <div class="at-colors"></div>
        <div class="at-tools">${buttons(panels,'panel')}</div>
        <section data-pane="cut"><h3>裁片比例 <small>%</small></h3><div class="at-fields" data-cut>${sliders(cuts,cut)}</div></section>
        <section data-pane="match"><h3>分片对花</h3><div class="at-fields" data-match>${sliders(align,shift)}</div></section>
        <section data-pane="pattern"><h3>花形与排列</h3><div class="at-fields" data-layout></div></section>
        <section data-pane="warp"><h3>经线 <button data-seed>换一组</button></h3><div class="at-fields" data-yarn></div></section>
        <details data-labels><summary>展签分类 · 13</summary><small>${evidence}</small>
          ${labels.map(([key,name,en,photos,note])=>'<div class="at-label"><button data-select="'+key+'" '+(!photos.length?'disabled':'')+'>'+name+'</button><small>'+en+(note?' · '+note:'')+'</small>'+'</div>').join('')}
        </details>
        <nav>${link('experience/fabric-layout?preset=current',preset==='layout'?'返回设计稿':'送到纸样配布')}</nav>
        <small class="at-note"></small>
      </aside>
    </section>`);
  const box=root.querySelector('.atles'),q=s=>box.querySelector(s),stage=q('[data-paper]'),c=stage.getContext('2d');
  if(row?.payload?.layout){
    const saved=parseAtles(row.payload).layout;
    for(const k of Object.keys(shift))shift[k]=saved[k];
    for(const k of Object.keys(cut))cut[k]=saved[k];
  }
  const liveHost=q('.at-live');
  let paused=false;
  function motion(){
    const angle=+q('.at-motion input').value;
    q('.at-motion output').textContent=angle+'°';
    live?.pose([angle,angle]);
  }
  function fail(){
    notice('试穿暂不可用，已切回正面。可再次点试穿。',true);
    view='front';draw();
  }
  async function dress(token){
    try{
      const [{preview},{atayalBlock},{chapanRecipe}]=await Promise.all([import('../flat-cut/preview.js'),import('../flat-cut/graph.js'),import('../flat-cut/chapan.js')]);
      if(signal.aborted||version!==token||view!=='wear')return;
      live??=preview(liveHost,signal,()=>{},notice,()=>motion());
      live.update(atayalBlock(chapanRecipe({p,shift,cut})));
      live.setLayers(new Map(),'doll',false,['current'],new Set());
      live.physics('pause',paused);motion();
    }catch(error){console.error(error);fail()}
  }
  liveHost.addEventListener('webglcontextlost',fail,{capture:true,signal});
  signal.addEventListener('abort',()=>clearTimeout(liveTimer),{once:true});
  q('[data-pause]').onclick=e=>{
    paused=!paused;live?.physics('pause',paused);e.currentTarget.textContent=paused?'继续':'暂停';
  };
  q('[data-fit]').onclick=()=>live?.fit();
  q('.at-motion input').oninput=motion;
  function switchPanel(){
    box.querySelectorAll('[data-pane]').forEach(el=>el.hidden=el.dataset.pane!==active);
    box.querySelectorAll('[data-panel]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.panel===active));
  }
  switchPanel();
  for(const b of box.querySelectorAll('.at-rolls button')){
    const t=tile(recipe(b.dataset.select),112);
    const ctx=b.firstElementChild.getContext('2d');
    ctx.drawImage(t,0,0,92,120);
  }
  function controls(){
    q('[data-name]').textContent=names[p.key];
    q('[data-cut]').innerHTML=sliders(cuts,cut);
    q('[data-match]').innerHTML=sliders(align,shift);
    box.querySelectorAll('.at-rolls button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.select===p.key)));
    q('[data-pattern]').value=p.key;
    q('.at-colors').innerHTML=p.colors.map((col,i)=>'<label><input aria-label="'+(i?'花色 '+i:'地色')+'" data-color="'+i+'" type="color" value="'+col+'"><small>'+col+'</small></label>').join('');
    const layout=['pitch','height','spread','stretch'];
    if(!['khan','flood','rain','digits','peony','pear','piano'].includes(p.key))layout.push('offset');
    if(!['diamond','peacock','peony','khan','flood'].includes(p.key))layout.push('teeth');
    const subset=keys=>Object.fromEntries(keys.map(k=>[k,axes[k]]));
    q('[data-layout]').innerHTML=sliders(subset(layout),p);
    q('[data-yarn]').innerHTML=sliders(subset(['ends','bundle','drift','kasuri','ribs','seed']),p);
    q('.at-note').textContent=p.key==='chapan'?'据北京服装学院民族服饰博物馆藏喀什袷袢正背照试配，纹名待考。':p.key==='diamond'?'菱形错列 · 经线效果练习':'展签花式的构成练习，配色据图试拟。';
    draw();
  }
  function draw(){
    const wearing=view==='wear',unit=view==='unit',all=view==='fabric',back=view==='back';
    liveHost.hidden=!wearing;stage.hidden=wearing;q('.at-motion').hidden=!wearing;
    q('.at-caption').textContent=wearing?'拖动旋转 · 滚轮缩放 · 抬臂观察接袖':all||unit?'经向 ↑　'+names[p.key]:'据图试拟 · 比例非实测';
    clearTimeout(liveTimer);const token=++version;

    box.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
    q('[data-png] span').textContent=all?'无缝单元':wearing?'正面平展':views[view];
    if(wearing){liveTimer=setTimeout(()=>dress(token),live?135:0);return}
    const cloth=tile(p);
    stage.width=all?1440:unit?cloth.width:1500;stage.height=all?1170:unit?cloth.height:1040;
    if(all){
      const [w,h]=repeatSize(p);c.scale(2*w/cloth.width,2*h/cloth.height);
      c.fillStyle=c.createPattern(cloth,'repeat');c.fillRect(0,0,stage.width*cloth.width/(2*w),stage.height*cloth.height/(2*h));return;
    }
    const m=unit?cloth:flat(p,back,cut,shift,1.5,cloth);
    c.drawImage(m,0,0);
  }
  function change(key){
    p=recipe(key);
    controls();
  }
  box.addEventListener('input',e=>{
    const t=e.target;
    if(t.matches('[data-pattern]'))return change(t.value);
    if(t.matches('[data-color]')){p.colors[t.dataset.color]=t.value;t.nextElementSibling.textContent=t.value}
    else if(![p,shift,cut].some(obj=>editValue(box,e,obj)))return;
    draw();
  },{signal});
  box.addEventListener('click',e=>{
    const b=e.target.closest('button,a');if(!b)return;
    const d=b.dataset;
    try{
      if(b.closest('nav')){
        if(preset==='layout'&&b.href.includes('fabric-layout')){
          e.preventDefault();sendFabric(parseAtles(p),'艾德莱斯 · '+names[p.key],true);return;
        }
        saveStudy(p,shift,cut);
      }
      if(d.view){view=d.view;draw()}
      if(d.panel){active=d.panel;switchPanel();if(['cut','match'].includes(active)&&['fabric','unit'].includes(view)){view='front';draw()}}
      if(d.select)change(d.select);
      if('reset' in d){shift={...baseAlign};cut={...baseCut};change(p.key)}
      if('seed' in d){p.seed=(p.seed+1+Math.floor(Math.random()*9998))%10000;controls()}
      const name='艾德莱斯 · '+names[p.key];
      if('save' in d){id=shelf.put({id,name,kind:'drawing',payload:parseAtles({...p,layout:{...cut,...shift}})}).id;notice('已存入抽屉')}
      if('json' in d)download(name+'.json',{...p,layout:{...cut,...shift}});
      if('png' in d){
        const w=+q('.at-download select').value,output=['unit','fabric'].includes(view)?tile(p,Math.min(w,Math.floor(14900*repeatSize(p)[0]/repeatSize(p)[1]))):flat(p,view==='back',cut,shift,w/1000);
        const a=document.createElement('a');a.download=name+'.png';a.href=output.toDataURL();a.click();
      }
      if('png' in d||'json' in d)q('.at-download').open=false;
    }catch(err){notice(err.message,true)}
  },{signal});
  controls();
}
