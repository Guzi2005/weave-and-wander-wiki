import {kaszubianEntries} from '../../library/kashubian.js';
import {frames,framePath,frameName,frameButtons,validFrame} from './frames.js';
import {bindNumbers} from './numbers.js';
import {setupPicker} from './picker.js';
import {stampInfo,placed,stampScale,plateEntries} from './catalog.js';
import {dock,toolButton as button,relabel,layerPanel,syncLayers,shiftLayers,toolbar} from './layers.js';
import {packRecipe} from '../recipe-node.js';
import {checkerLayer,openLayers,saveLayers,gridView} from './unit.js';
import {reviewTools,trackTools,reviewLayer,syncReview,hitCell,trackSelection,syncTracks,tuneTrack} from './review.js';
import {lineTemplates,plateUnit,templateUnit} from './templates.js';
import {regularTracks} from './lattice.js';
import {lineIcon} from '../../library/line-icons.js';
import {sendUnit} from './transfer.js';
import {freshUnit,parseUnit,snapLine,artwork,unitSvg,reflection} from './unit.js';
import {nameDrawing} from '../drawing-name.js';

const tools=[
  ['grid','九宫格','M3 3H21V21H3Z M9 3V21M15 3V21M3 9H21M3 15H21'],
  ['move','选择','M5 3L20 13L13 14L10 21Z'],
  ['line','直线尺','M4 18L18 4L21 7L7 21Z M9 14L11 16M13 10L15 12M17 6L19 8'],
  ['axis','对称轴','M12 2V6M12 9V15M12 18V22M8 6L2 17H8ZM16 6L22 17H16Z'],
  ['leaf','柳叶笔','M3 21Q2 4 21 3Q20 20 3 21ZM3 21L15 9']
];
const fields=[
  ['nx','列数',3,60],['ny','行数',3,60],['inset','格间留白',0,80],
  ['size','笔宽',1,150],['bend','柳叶弯度',-100,100]
];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const copy=u=>structuredClone(u);
const shape=(type,color,size,bend,points,group=0)=>({type,color,size,bend,points,group});
function sample(u){
  u.grid=false;
  u.axis=[u.w/2,0,u.w/2,u.h];
  const X=u.w/2,H=u.h;
  u.marks=[[.18,.14,.51,.10],[.07,.39,.70,.13],[.14,.66,.86,.11]].map(([a,b,start,depth])=>{
    const dx=u.w*a-X,dy=H*(b-start);
    const points=Array.from({length:17},(_,i)=>{
      const t=i/16,offset=depth*Math.sin(Math.PI*t);
      return [X+dx*t-dy*offset,H*start+dy*t+dx*offset];
    }).flat();
    return {type:'willow',mode:'symmetric',points,color:u.colors[1],group:1};
  });
  u.marks.push(shape('line',u.colors[2],6,0,[X,H*.92,X,H*.14],1));
}
export function mountStudio({root,frame,shelf,drawing,preset,signal,notice,download,initial,finish}){
  let u=freshUnit(),saved,warning='';
  if(initial)u=parseUnit(initial);
  else if(drawing)try{
    const row=shelf.list().find(item=>item.id===drawing);
    u=parseUnit(row?.payload);saved=row;
  }catch{warning='无法打开此纹样，已载入新的棋盘格。'}
  else if(preset==='by1953-16'||Object.hasOwn(lineTemplates,preset))u=templateUnit(preset);
  else if(kaszubianEntries.has(preset)||plateEntries.has(preset)){u.grid=false;u.marks.push(placed(u,preset,92));}
  else if(preset==='leaf')sample(u);
  else if(preset!=='checker')u.grid=false;
  const past=[],future=[];
  const params=new URLSearchParams(location.hash.split('?')[1]);
  const review={mix:!finish&&params.has('review')?50:0,outline:false,zoom:1,dx:0,dy:0};
  let cell=0,locked=null;
  if(!finish&&!drawing&&u.plateStep&&/^[1-5]$/.test(params.get('step')))u=plateUnit(+params.get('step'));
  u=openLayers(u);
  let mode=u.marks[0]?.type==='checker'?'grid':u.marks.length?'move':'line',selection=u.marks.length?[0]:[],size=u.reference?u.marks[0]?.size??26:26,bend=12,step=15,drag,editing,multi=false,willow='chord';
  frame(`<main class="mu">
    <div class="mu-left"><nav aria-label="绘制工具">${tools.slice(1).map(([k,label,d])=>`<button type="button" data-tool="${k}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${d}"/></svg></button>`).join('')}${dock}</nav>${layerPanel}</div>
    <div class="mu-desk">
      <div class="mu-surface"><svg class="mu-canvas" aria-label="纹样单元画布" tabindex="0"></svg></div>
      <output class="mu-read"></output><div class="mu-help"></div>
    </div>
    <aside>
      <div class="mu-row mu-title"><h2>单元轮廓</h2><span></span></div>
      <div class="mu-frames">${frameButtons()}</div>
      <div class="mu-dims">${['宽','高'].map((name,i)=>`<label>${name}<input type="number" min="180" max="960" aria-label="单元${name}" data-dim="${i?'h':'w'}"></label>`).join('')}</div>
      ${reviewTools}
      <h2 class="mu-label"></h2>
      <div class="mu-stamp" hidden>
        <div class="mu-field">大小 %<input type="range" min="1" max="400" step=".1" data-scale aria-label="纹样大小"><input type="number" min="1" max="400" step=".1" data-scale aria-label="纹样大小数值"></div>
        <button type="button" data-mu="paper">保留图版底色</button>
      </div>
      ${fields.map(([k,name,min,max])=>`<div class="mu-field" data-field="${k}">${name}${['range','number'].map(t=>`<input type="${t}" aria-label="${name}${t==='number'?'数值':''}" min="${min}" max="${max}" step="${k==='size' ? .01 : 1}">`).join('')}</div>`).join('')}
      <div class="mu-row" data-tools="grid"><span class="mu-caption">变格</span>${button('even','均分')}${button('variant','中心放大')}${button('visible','隐藏棋盘')}</div>
      ${trackTools}
      <div class="mu-row mu-willow" data-tools="leaf"><span class="mu-caption">闭合</span>${button('chord','单弧成叶')}${button('symmetric','对称双弧')}</div>
      <div class="mu-row mu-snap" data-tools="line axis" role="group" aria-label="角度吸附"><span class="mu-caption">吸附</span>${[0,5,15,30,45,90].map(v=>`<button type="button" data-step="${v}">${v?v+'°':'自由'}</button>`).join('')}</div>
      <div class="mu-row" data-tools="axis leaf line move"><span class="mu-caption">对称轴</span>${button('vertical','竖直对称轴')}${button('horizontal','水平对称轴')}${button('off','移除对称轴')}</div>
      <div class="mu-angle" hidden>
        <label class="mu-row">方向角 °<input aria-label="方向角" type="number" min="-360" max="360" step="any"></label>
        <div class="mu-row"><span class="mu-caption">复制</span>${button('parallel','沿此方向画线')}${button('array','等距平行复制')}</div>
        <div class="mu-repeat">
          <div class="mu-field">总条数<input data-repeat="count" aria-label="总条数" type="range" min="2" max="32"><input data-repeat="count" aria-label="总条数数值" type="number" min="2" max="32"></div>
          <div class="mu-field">间距 px<input data-repeat="pitch" aria-label="复制间距" type="range" min="1" max="720" step=".1"><input data-repeat="pitch" aria-label="复制间距数值" type="number" min=".01" max="10000" step="any"></div>
          <div class="mu-dims">${['dx','dy'].map((k,i)=>`<label>${i?'纵移':'横移'}<input data-repeat="${k}" aria-label="${i?'纵移':'横移'}" type="number" min="-10000" max="10000" step="any"></label>`).join('')}</div>
          <div class="mu-row"><span class="mu-caption">方向</span>${button('across','水平')}${button('verticalPitch','竖直')}${button('normal','垂直于线')}${button('reverse','反向')}</div>
        </div>
      </div>
      <div class="mu-row" data-tools="line"><span class="mu-direction"></span>${button('unlock','解除定向')}</div>
      <div data-tools="move" class="mu-arrange">
        <div class="mu-row"><span class="mu-caption">选择</span>${button('multi','多选')}${button('group','组合')}${button('split','拆分')}</div>
        <div class="mu-row"><span class="mu-caption">编辑</span>${button('copy','复制')}${button('rotate','旋转 45°')}${button('remove','删除')}</div>
      </div>
      <div class="mu-row mu-title mu-palette"><h2>配色</h2><button type="button" data-mu="clear" title="切换透明底">透明底</button></div><div class="mu-colors">${['底色','格色','笔色'].map((name,i)=>`<label><input aria-label="${name}" type="color" data-color="${i}">${name}</label>`).join('')}${button('swap','互换底格')}</div>
      <div class="mu-row mu-start"><span class="mu-caption">新建</span>${button('blank','新建空白')}${button('flower','花枝示例')}</div>
    </aside></main>`);
  const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)],btn=k=>q('[data-mu="'+k+'"]');
  if(!finish){
    const shelfLink=q('.xp-hud-shelf');
    shelfLink.innerHTML=lineIcon('archive');shelfLink.setAttribute('aria-label','抽屉');shelfLink.title='抽屉';
  }
  q('.xp-hud-caption').outerHTML=toolbar(finish);
  const main=q('.mu'),compact=matchMedia('(max-width:900px)');
  function panel(key=''){
    main.dataset.openPanel=key;
    for(const b of all('[data-panel][aria-expanded]'))b.ariaExpanded=String(b.dataset.panel===key);
  }
  compact.addEventListener('change',()=>panel(),{signal});
  const menus=all('.mu-download,.mu-add');
  document.addEventListener('click',e=>{
    for(const menu of menus)if(!menu.querySelector('summary').contains(e.target))menu.open=false;
  },{signal});
  const canvas=q('.mu-canvas'),desk=q('.mu-surface');
  const tracks=q('.mu-tracks');
  const link=q('[data-link-holes]');
  link.onclick=()=>{link.ariaPressed=String(link.ariaPressed!=='true');render()};
  const samples=q('.mu-samples');
  samples.innerHTML=Object.entries(lineTemplates).map(([key,t])=>`<option value="${key}">${t.label}</option>`).join('');
  if(finish||drawing)samples.disabled=true;
  const drafts=new Map();
  samples.onchange=()=>{
    drafts.set(u.reference,{u,saved,past:past.splice(0),future:future.splice(0)});
    const draft=drafts.get(samples.value);
    u=draft?.u??openLayers(templateUnit(samples.value));
    saved=draft?.saved;
    const query=new URLSearchParams({preset:samples.value});
    if(params.has('review'))query.set('review','1');
    history.replaceState(null,'','#/experience/pattern?'+query);
    if(draft){past.push(...draft.past);future.push(...draft.future)}
    selection=u.marks.length?[0]:[];mode='move';multi=false;locked=null;
    Object.assign(review,{dx:0,dy:0,zoom:1});render();
  };
  tracks.ontoggle=()=>paint();
  const chosen=()=>selection.map(i=>u.marks[i]).filter(Boolean);
  const grid=()=>selection.length===1&&chosen()[0]?.type==='checker'?chosen()[0]:null;
  const view=()=>gridView(u,grid());
  function selectLayer(i,extend=false){
    const m=u.marks[i];
    if(!m)return;
    if(m.type==='checker'){
      selection=[i];mode='grid';cell=0;multi=false;
    }else{
      if(extend&&!grid())selection=selection.includes(i)?selection.filter(j=>j!==i):[...selection,i];
      else selection=[i];
      mode='move';size=m.size??size;bend=m.bend??bend;
      if(m.type==='willow')willow=m.mode;
    }
  }
  function remember(old){
    if(JSON.stringify(old)===JSON.stringify(u))return;
    past.push(old);if(past.length>60)past.shift();future.length=0;
  }
  function resize(w,h){
    const scale=p=>p.map((v,i)=>v*(i%2?h/u.h:w/u.w));
    for(const m of u.marks){
      if(m.type==='checker')continue;
      m.points=scale(m.points);
      if(m.repeat)[m.repeat.dx,m.repeat.dy]=scale([m.repeat.dx,m.repeat.dy]);
    }
    if(u.axis)u.axis=scale(u.axis);
    u.w=w;u.h=h;
  }
  function paint(){
    const W=desk.clientWidth,H=desk.clientHeight;
    const hasSource=u.plateStep||u.reference;
    const reviewing=hasSource&&(review.mix>0||review.outline);
    const w=reviewing?Math.max(u.reference?720:345,u.w):u.w,h=reviewing?Math.max(u.reference?720:380,u.h):u.h;
    const zoom=drag?.scale??Math.max(.05,Math.min((W-66)/w,(H-64)/h,1.6))*(hasSource?review.zoom:1);
    const left=drag?.left??(W/zoom-w)/2+(hasSource?review.dx:0),top=drag?.top??(H/zoom-h)/2+(hasSource?review.dy:0);
    canvas.setAttribute('viewBox',[-left,-top,W/zoom,H/zoom].join(' '));
    const r=6/zoom;
    const guides=[];
    if(drag?.line){
      const [x,y,a,b]=drag.line,t=Math.atan2(b-y,a-x),l=32/zoom;
      const ax=x+l*Math.cos(t),ay=y+l*Math.sin(t);
      guides.push(`<g class="mu-ruler" pointer-events="none">
        <path d="M${x+l*1.5} ${y}H${x}L${a} ${b}M${x+l} ${y}A${l} ${l} 0 0 ${t>0?1:0} ${ax} ${ay}"/>
        <circle cx="${x}" cy="${y}" r="${r*.6}"/><circle cx="${a}" cy="${b}" r="${r*.6}"/></g>`);
    }
    if(mode==='grid'&&grid()&&!grid().hidden&&tracks.open)guides.push(trackSelection(view(),cell,link.ariaPressed==='true'));
    if(mode==='grid'&&grid()&&!grid().hidden&&!tracks.open)for(const k of ['x','y'])grid()[k].forEach((v,i)=>{
      const x=k==='x'?u.w*v:u.w/2,y=k==='x'?u.h/2:u.h*v;
      const d=k==='x'?'M'+x+' 0V'+u.h:'M0 '+y+'H'+u.w;
      guides.push(`<g data-seam="${k}${i}" style="cursor:${k==='x'?'ew':'ns'}-resize"><path d="${d}" class="mu-guide" clip-path="url(#mu-clip)"/><path d="${d}" stroke="transparent" stroke-width="${r*3}"/><rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" class="mu-dot"/></g>`);
    });
    if(u.axis){
      const [x,y,a,b]=u.axis,t=Math.atan2(b-y,a-x),dx=2000*Math.cos(t),dy=2000*Math.sin(t);
      guides.push(`<path d="M${x-dx} ${y-dy}L${x+dx} ${y+dy}" class="mu-guide" clip-path="url(#mu-clip)" pointer-events="none"/>`);
    }
    if(mode==='grid')guides.push(`<rect class="mu-dot" data-size="both" style="cursor:nwse-resize" x="${u.w-r}" y="${u.h-r}" width="${r*2.4}" height="${r*2.4}"/>`);
    const tile=16/zoom;
    const preview=u.transparent?`<rect width="${u.w}" height="${u.h}" fill="url(#mu-alpha)"/>`:'';
    canvas.innerHTML=`<defs><pattern id="mu-alpha" patternUnits="userSpaceOnUse" width="${tile}" height="${tile}"><rect width="${tile}" height="${tile}" fill="#fff"/><path fill="#eee" d="M0 0h${tile/2}v${tile/2}H0ZM${tile/2} ${tile/2}h${tile/2}v${tile/2}H${tile/2}Z"/></pattern><clipPath id="mu-clip"><path d="${framePath(u.frame,u.w,u.h)}"/></clipPath></defs><g clip-path="url(#mu-clip)">${preview}${artwork(u,reviewing?[]:selection)}</g>${reviewLayer(u,review)}${reviewing&&!tracks.open?'':guides.join('')}`;
    const key=frameName(u);
    q('.mu-title span').textContent=frames.find(([id])=>id===key)[1];
    for(const b of all('[data-frame]'))b.ariaPressed=String(b.dataset.frame===key);
  }
  function render(active){
    if(mode==='grid'&&!grid())mode='move';
    if(grid()&&cell>=grid().nx*grid().ny)cell=0;
    if(!drag)syncLayers(q('.mu-layers'),u,selection);
    syncReview(q,u,review,active);
    tracks.hidden=mode!=='grid'||!grid();
    if(!tracks.hidden)syncTracks(tracks,view(),cell,active);
    const stamp=selection.length===1&&chosen()[0]?.type==='stamp'?chosen()[0]:null;
    q('.mu-stamp').hidden=!stamp;
    if(stamp){
      for(const el of all('[data-scale]'))if(active!==el)el.value=stampScale(u,stamp);
      btn('paper').hidden=!stampInfo(stamp).paper;
      btn('paper').ariaPressed=String(!!stamp.paper);
    }
    btn('clear').ariaPressed=String(!!u.transparent);
    q('[data-color="0"]').closest('label').classList.toggle('mu-clear',!!u.transparent);
    const line=selection.length===1&&chosen()[0]?.type==='line'?chosen()[0]:null;
    q('.mu-angle').hidden=!line;
    const repeat=line?.repeat;
    q('.mu-repeat').hidden=!repeat;
    btn('array').ariaPressed=String(!!repeat);
    relabel(btn('array'),repeat?'取消平行复制':'等距平行复制');
    if(repeat)for(const el of all('[data-repeat]'))if(active!==el)el.value=+(el.dataset.repeat==='pitch'?
      Math.hypot(repeat.dx,repeat.dy):repeat[el.dataset.repeat]).toFixed(3);
    for(const id of ['vertical','horizontal']){
      const j=id==='vertical'?0:1;
      btn(id).ariaPressed=String(!!u.axis&&u.axis[j]===u.axis[j+2]);
    }
    if(line&&active!==q('.mu-angle input')){
      const [a,b,c,d]=line.points;
      q('.mu-angle input').value=+(Math.atan2(b-d,c-a)*180/Math.PI).toFixed(3);
    }
    q('.mu-direction').textContent=locked==null?'':'定向 '+(+locked.toFixed(3))+'°';
    btn('unlock').hidden=locked==null;
    paint();
    for(const k of ['chord','symmetric'])btn(k).ariaPressed=String(willow===k);
    btn('checker').disabled=u.marks.length>=1000||u.marks.filter(m=>m.type==='checker').length>=16;
    for(const b of all('[data-tool]'))b.ariaPressed=String(mode===b.dataset.tool);
    for(const row of all('[data-tools]'))row.hidden=!row.dataset.tools.split(' ').includes(mode);
    q('.mu-willow').hidden=mode!=='leaf'&&!chosen().some(m=>m.type==='willow');
    for(const input of all('[data-dim]'))if(input!==active)input.value=u[input.dataset.dim];
    for(const input of all('[data-color]')){
      const i=+input.dataset.color;
      input.closest('label').hidden=i===1&&!grid()||i===2&&(!!grid()||stamp&&(stampInfo(stamp).project||stamp.pixels?.mode==='rgba'));
      input.value=i===1&&grid()?grid().color:i===2&&!grid()&&selection.length?chosen()[0].color:u.colors[i];
    }
    btn('swap').hidden=!grid()||!!u.transparent;
    q('.mu-label').textContent=stamp?stampInfo(stamp).name:tools.find(([k])=>k===mode)[1]+(!grid()&&selection.length?' · 已选 '+selection.length+' 层':'');
    for(const el of all('[data-field]')){
      const k=el.dataset.field;
      el.hidden=k==='size'?mode!=='line'&&!chosen().some(m=>m.type==='leaf'||m.type==='line'):
        k==='bend'?!chosen().some(m=>m.type==='leaf'):mode!=='grid'||!grid();
      for(const input of el.querySelectorAll('input'))if(input!==active)input.value=k==='size'?+(line?.size??size).toFixed(2):k==='bend'?bend:grid()?.[k]??u[k];
    }
    for(const b of all('[data-step]'))b.ariaPressed=String(+b.dataset.step===step);
    relabel(btn('visible'),grid()?.hidden?'显示棋盘':'隐藏棋盘',grid()?.hidden?'hide':'eye');
    btn('undo').disabled=!past.length;btn('redo').disabled=!future.length;
    btn('off').disabled=!u.axis;btn('multi').ariaPressed=String(multi);
    for(const k of ['remove','copy','rotate'])btn(k).disabled=!selection.length;
    btn('group').disabled=selection.length<2;btn('split').disabled=!chosen().some(m=>m.group);
    q('.mu-help').textContent=(u.plateStep||u.reference)&&review.zoom>1?'拖动画布查看局部 · 全图恢复原位':
      u.plateStep&&(review.mix||review.outline)?'图版 16 · 扫描第 24 页 · 切回数字稿可拖动格线':({
      grid:!grid()?.hidden?'拖动四条分界线变格 · 拖右下角改变宽高':'拖动右下角改变宽高',
      move:'拖动移位 · Shift 点选多笔 · Delete 删除',
      line:'拖出直线 · 按住 Alt 自由取角',
      leaf:'画一条弧线，松手闭合 · 双弧沿首尾连线对称',
      axis:'拖出对称轴 · 所有笔画实时镜像'
    })[mode];
  }
  function switchTool(next){
    mode=next;selection=[];multi=false;q('.mu-read').textContent='';
    if(compact.matches)requestAnimationFrame(()=>{
      const pane=q('.mu aside');
      if(pane)pane.scrollTop=0;
    });
  }
  const pick=setupPicker(q('.mu'),(key,pixels)=>{
    if(u.marks.length>=1000||u.marks.filter(m=>m.type==='stamp').length>=64)return notice('单元最多放置 64 枚库纹样或 1000 层',true);
    const old=copy(u);
    review.mix=0;review.outline=false;
    u.marks.push(placed(u,key,72,pixels));
    try{saveLayers(u)}catch(error){u=old;return notice(error.message,true)}
    selectLayer(u.marks.length-1);multi=false;
    remember(old);render();q('.mu-stack').scrollTop=0;
    const pane=q('.mu aside');
    pane.scrollTop=compact.matches?q('.mu-stamp').getBoundingClientRect().top-pane.getBoundingClientRect().top+pane.scrollTop-36:0;
  });
  function action(k){
    if(k==='library')return pick();
    const old=copy(u);
    q('.mu-read').textContent='';
    try{
      if(k==='cancel')return finish();
      if(k==='apply')return finish(saveLayers(u));
      if(k==='sansheng'||k==='ribbon')return sendUnit(k,saveLayers(u));
    }catch(error){return notice(error.message,true)}
    if(k==='parallel'){
      const [a,b,c,d]=chosen()[0].points;
      locked=Math.atan2(b-d,c-a)*180/Math.PI;switchTool('line');
    }
    if(k==='unlock')locked=null;
    if(k==='chord'||k==='symmetric'){
      willow=k;
      for(const m of chosen())if(m.type==='willow')m.mode=k;
    }
    if(k==='undo'||k==='redo'){
      const undo=k==='undo',stack=undo?past:future;
      if(!stack.length)return;
      (undo?future:past).push(old);u=stack.pop();selection=[];
    }else{
      if(k==='clear'){if(u.transparent)delete u.transparent;else u.transparent=true}
      if(k==='paper'){const m=chosen()[0];if(m.paper)delete m.paper;else m.paper=true}
      if(k==='segment'||k==='petal'){
        if(u.marks.length>=1000)return notice('图层数量已达上限',true);
        const {w,h}=u;
        u.marks.push(k==='segment'?shape('line',u.colors[2],size,0,[.25*w,.75*h,.75*w,.25*h]):
          {type:'willow',mode:'symmetric',group:0,color:u.colors[2],points:[.25*w,.75*h,.3*w,.3*h,.75*w,.25*h]});
        selectLayer(u.marks.length-1);
      }
      if(k==='checker'){
        const m=checkerLayer(freshUnit());
        m.color=u.colors[1];u.marks.push(m);selectLayer(u.marks.length-1);
        tracks.open=false;
      }
      if(k==='up'||k==='down')selection=shiftLayers(u.marks,selection,k==='up'?1:-1);
      if(k==='delete')k='remove';
      if(k==='duplicate'){
        if(grid()){
          if(btn('checker').disabled||u.marks.length>=1000)return notice('图层数量已达上限',true);
          const i=selection[0]+1;
          u.marks.splice(i,0,copy(grid()));selectLayer(i);
        }else k='copy';
      }
      if(k==='blank'||k==='flower'){
        delete u.plateStep;delete u.reference;delete u.tracks;review.zoom=1;
      }
      if(k==='blank'){u.transparent=true;u.grid=false;u.marks=[];u.axis=null;switchTool('line')}
      if(k==='flower'){sample(u);willow='symmetric';switchTool('leaf')}
      if(k==='swap')[u.colors[0],grid().color]=[grid().color,u.colors[0]];
      if(k.startsWith('frame-')){
        const key=k.slice(6),ratio=frames.find(([id])=>id===key)[2];
        if(key==='circle')u.frame='oval';
        else if(validFrame(key))u.frame=key;
        else delete u.frame;
        const side=Math.max(Math.ceil(180*Math.max(ratio,1/ratio)),u.w,u.h);
        resize(Math.round(side*Math.min(1,ratio)),Math.round(side*Math.min(1,1/ratio)));
      }
      if(k==='visible')grid().hidden=!grid().hidden;
      if(k==='even'||k==='variant'){
        const ratio=k==='even'?1/3:.21;
        grid().x=[ratio,1-ratio];grid().y=[ratio,1-ratio];
      }
      if(k==='vertical')u.axis=[u.w/2,0,u.w/2,u.h];
      if(k==='horizontal')u.axis=[0,u.h/2,u.w,u.h/2];
      if(k==='off')u.axis=null;
      if(k==='array'){
        const m=chosen()[0];
        if(m.repeat)delete m.repeat;
        else{
          const [x,y,a,b]=m.points;
          m.repeat={count:3,dx:Math.abs(b-y)>=Math.abs(a-x)?48:0,dy:Math.abs(b-y)<Math.abs(a-x)?48:0};
        }
      }
      if(['across','verticalPitch','normal','reverse'].includes(k)){
        const {points:[x,y,a,b],repeat:r}=chosen()[0];
        const pitch=Math.hypot(r.dx,r.dy)||48,length=Math.hypot(a-x,b-y)||1;
        [r.dx,r.dy]=k==='across'?[pitch,0]:k==='verticalPitch'?[0,pitch]:k==='reverse'?[-r.dx,-r.dy]:
          [(y-b)*pitch/length,(a-x)*pitch/length];
      }
      if(k==='multi')multi=!multi;
      const nextGroup=()=>Math.max(0,...u.marks.map(m=>m.group))+1;
      if(k==='group'||k==='split'){
        const group=k==='group'?nextGroup():0;
        for(const m of chosen())m.group=group;
      }
      if(k==='remove'){u.marks=u.marks.filter((_,i)=>!selection.includes(i));selection=[]}
      if(k==='copy'&&u.marks.length+selection.length>1000)return notice('图层数量已达上限',true);
      if(k==='copy'){
        const group=selection.length>1?nextGroup():0;
        selection=chosen().map(m=>u.marks.push({...copy(m),points:m.points.map(v=>v+14),group})-1);
      }
      if(k==='rotate'){
        const list=chosen(),points=list.flatMap(m=>m.points);
        for(const {repeat:r} of list)if(r)[r.dx,r.dy]=[(r.dx-r.dy)*Math.SQRT1_2,(r.dx+r.dy)*Math.SQRT1_2];
        const mid=a=>{const vs=points.filter((_,i)=>i%2===a);return (Math.min(...vs)+Math.max(...vs))/2};
        const x=mid(0),y=mid(1);
        for(const m of list)for(let i=0;i<m.points.length;i+=2){
          const a=m.points[i]-x,b=m.points[i+1]-y;
          m.points[i]=x+(a-b)*Math.SQRT1_2;m.points[i+1]=y+(a+b)*Math.SQRT1_2;
        }
      }
      if(k==='copy'||k==='checker'||k==='segment'||k==='petal'||k==='duplicate'){
        try{saveLayers(u)}catch{u=old;selection=[];render();return notice('图层或采样点过多，无法继续添加',true)}
      }
      if(k==='json'){
        const name=saved?.name||'纹样单元';
        download(name+'.node.json',JSON.stringify(packRecipe({name,payload:saveLayers(u)})),'application/json');
      }
      if(k==='export')download((saved?.name||'纹样单元')+'.svg',unitSvg(u),'image/svg+xml');
      if(k==='save')nameDrawing(root,signal,saved?.name||'纹样单元',name=>{
        saved=shelf.put({kind:'drawing',name,id:name===saved?.name?saved.id:undefined,payload:saveLayers(u)});
        history.replaceState(null,'','#/experience/pattern?drawing='+encodeURIComponent(saved.id));
        notice('已存入本机抽屉');
      });
      remember(old);
    }
    render();
  }
  root.addEventListener('click',e=>{
    if(drag)return;
    const toggle=e.target.closest('button[data-panel]');
    if(toggle){
      const key=toggle.dataset.panel;
      panel(main.dataset.openPanel===key?'':key);
      if(main.dataset.openPanel==='layers')q('.mu-layer[aria-current=true]')?.scrollIntoView({block:'nearest'});
      return;
    }
    const create=e.target.closest('[data-create]');
    if(create)return action(create.dataset.create);
    if(e.target.dataset.step!=null){step=+e.target.dataset.step;render();return}
    const frame=e.target.closest('[data-frame]');
    if(frame)return action('frame-'+frame.dataset.frame);
    const item=e.target.closest('[data-pick],[data-eye]');
    if(item){
      const old=copy(u);
      if(item.dataset.eye!=null){
        const m=u.marks[+item.dataset.eye];m.hidden=!m.hidden;remember(old);
      }else selectLayer(+item.dataset.pick,e.shiftKey||multi);
      render();return;
    }
    const data=e.target.dataset;
    if(data.phase){
      const old=u;
      u=openLayers(plateUnit(+data.phase));cell=0;selection=[0];mode='grid';tracks.open=false;
      remember(old);render();return;
    }
    if(data.mix!=null){
      review.outline=data.mix==='edge';review.mix=review.outline?100:+data.mix;
      tracks.open=false;render();return;
    }
    if(data.magnify){
      review.zoom=+data.magnify;review.dx=review.dy=0;render();return;
    }
    const b=e.target.closest('[data-tool],[data-mu]');
    if(b?.dataset.tool){
      if(compact.matches&&main.dataset.openPanel==='layers')panel();
      switchTool(b.dataset.tool);render();
    }
    if(b?.dataset.mu)action(b.dataset.mu);
  },{signal});
  for(const input of all('.mu aside input')){
    input.oninput=()=>{
      if(!input.validity.valid||!input.value)return;
      if(input.closest('.mu-review')){
        review.mix=input.valueAsNumber;review.outline=false;render(input);return;
      }
      editing??=copy(u);
      const k=input.closest('[data-field]')?.dataset.field,n=input.valueAsNumber;
      if(input.hasAttribute('data-scale'))stampScale(u,chosen()[0],n);
      else if(input.dataset.repeat==='pitch'){
        const r=chosen()[0].repeat,len=Math.hypot(r.dx,r.dy);
        [r.dx,r.dy]=len?[r.dx*n/len,r.dy*n/len]:[n,0];
      }else if(input.dataset.repeat)chosen()[0].repeat[input.dataset.repeat]=n;
      else if(input.closest('.mu-angle')){
        const m=chosen()[0],[x,y,a,b]=m.points,r=Math.hypot(a-x,b-y),t=n*Math.PI/180;
        m.points=[x,y,x+r*Math.cos(t),y-r*Math.sin(t)];
      }else if(input.dataset.track!=null){
        grid().tracks??=regularTracks(grid().nx,grid().ny);
        tuneTrack(view(),cell,+input.dataset.track,n,link.ariaPressed==='true');
      }else if(input.dataset.dim)resize(input.dataset.dim==='w'?n:u.w,input.dataset.dim==='h'?n:u.h);
      else if(input.dataset.color){
        if(input.dataset.color==='0')delete u.transparent;
        u.colors[input.dataset.color]=input.value;
        if(input.dataset.color==='1'&&grid())grid().color=input.value;
        if(input.dataset.color==='2'&&!grid())for(const m of chosen())m.color=input.value;
      }else if(k==='size'||k==='bend'){
        if(k==='size')size=n;else bend=n;
        for(const m of chosen())if(m.type==='line'||m.type==='leaf')m[k]=n;
      }else{
        if((k==='nx'||k==='ny')&&grid()[k]!==n)delete grid().tracks;
        grid()[k]=n;
      }
      render(input);
    };
    input.onchange=input.onblur=()=>{if(editing)remember(editing);editing=null;render()};
  }
  bindNumbers(q('.mu aside'),signal);
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(canvas.getScreenCTM().inverse());
  canvas.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    const {x,y}=point(e),box=canvas.viewBox.baseVal;
    if((u.plateStep||u.reference)&&review.zoom>1&&(!tracks.open||e.altKey)){
      drag={pan:true,id:e.pointerId,px:e.clientX,py:e.clientY,dx:review.dx,dy:review.dy,scale:canvas.getScreenCTM().a};
      canvas.setPointerCapture(e.pointerId);return;
    }
    const seam=e.target.closest('[data-seam]')?.dataset.seam,resize=!!e.target.closest('[data-size]');
    if(u.frame&&!seam&&!resize&&!q('#mu-clip path').isPointInFill(new DOMPoint(x,y)))return;
    if(mode==='grid'&&grid()&&!grid().hidden&&tracks.open&&x>=0&&y>=0&&x<u.w&&y<u.h){
      cell=hitCell(view(),x,y);render();return;
    }
    if(!resize&&(x<0||y<0||x>u.w||y>u.h))return;
    const reflected=!!e.target.closest('[data-reflected]');
    if(mode==='move'){
      const i=Number(e.target.closest('[data-mark]')?.dataset.mark),m=u.marks[i];
      if(!m){selection=[];render();return}
      if(m.type==='checker'){selectLayer(i);render();return}
      const ids=u.marks.flatMap((s,j)=>j===i||m.group&&m.group===s.group?[j]:[]);
      if(e.shiftKey||multi)selection=selection.includes(i)?selection.filter(j=>!ids.includes(j)):[...selection,...ids];
      else if(!selection.includes(i))selection=ids;
      size=m.size??size;bend=m.bend??bend;if(m.type==='willow')willow=m.mode;
    }
    if(mode==='grid'&&!seam&&!resize)return;
    if(['leaf','line'].includes(mode)&&u.marks.length>=1000)return notice('单元最多容纳 1000 笔',true);
    drag={x,y,trail:[x,y],old:copy(u),id:e.pointerId,seam,resize,reflected,scale:canvas.getScreenCTM().a,left:-box.x,top:-box.y};
    canvas.setPointerCapture(e.pointerId);render();
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(drag.pan){
      review.dx=drag.dx+(e.clientX-drag.px)/drag.scale;
      review.dy=drag.dy+(e.clientY-drag.py)/drag.scale;
      paint();return;
    }
    const {x,y}=point(e),d=drag;
    u=copy(d.old);
    if(d.resize)resize(clamp(Math.round(x),180,960),clamp(Math.round(y),180,960));
    else if(d.seam){
      const [key,j]=d.seam,axis=grid()[key];
      const v=key==='x'?x/u.w:y/u.h;
      axis[j]=j==='0'?clamp(v,.04,Math.min(.91,axis[1]-.04)):clamp(v,axis[0]+.04,.96);
    }else if(mode==='move'){
      let dx=x-d.x,dy=y-d.y;
      if(d.reflected){
        const [a,b,c,f]=reflection(u.axis).split(' ').map(Number);
        [dx,dy]=[a*dx+c*dy,b*dx+f*dy];
      }
      for(const m of chosen())m.points=m.points.map((v,i)=>v+(i%2?dy:dx));
    }else if(mode==='leaf'){
      const t=d.trail;
      for(const event of [...(e.getCoalescedEvents?.()??[]),e]){
        const p=point(event);
        if(Math.hypot(p.x-t.at(-2),p.y-t.at(-1))*d.scale>=1.5)t.push(p.x,p.y);
      }
      if(t.length>=6)u.marks.push({type:'willow',mode:willow,color:u.colors[2],points:t.slice(),group:0});
    }else{
      const p=snapLine([d.x,d.y,x,y],e.altKey?0:step);
      if(mode==='line'&&locked!=null&&!e.altKey){
        const angle=locked*Math.PI/180,dx=Math.cos(angle),dy=-Math.sin(angle),dist=(x-d.x)*dx+(y-d.y)*dy;
        p[2]=d.x+dist*dx;p[3]=d.y+dist*dy;
      }
      d.line=p;
      const length=Math.hypot(p[2]-d.x,p[3]-d.y);
      const angle=Math.atan2(d.y-p[3],p[2]-d.x)*180/Math.PI;
      q('.mu-read').textContent=+angle.toFixed(1)+'°  ·  '+length.toFixed(1)+' px';
      if(length>1){
        if(mode==='axis')u.axis=p;
        else u.marks.push(shape(mode,u.colors[2],size,bend,p));
      }
    }
    render();
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(drag.pan){drag=null;paint();return}
    if(e.type==='pointerup'){
      if(mode==='leaf'){
        canvas.onpointermove(e);
        try{saveLayers(u)}catch{u=drag.old;notice('笔画采样点过多，请分开绘制',true)}
      }
      if(u.marks.length>drag.old.marks.length)q('.mu-stack').scrollTop=0;
      remember(drag.old);
    }else u=drag.old;
    drag=null;render();
  };
  window.addEventListener('keydown',e=>{
    if(root.querySelector('dialog[open]')||e.target.matches('input,select'))return;
    if(e.key==='Escape'&&compact.matches&&main.dataset.openPanel&&!drag&&!menus.some(m=>m.open)){
      e.preventDefault();panel();return;
    }
    if(e.key==='Escape'){if(menus.some(m=>m.open)){for(const m of menus)m.open=false;e.preventDefault();return}if(drag?.old)u=drag.old;drag=null;selection=[];render();return}
    if(drag)return;
    if(e.key==='Delete')action('remove');
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();action(e.shiftKey?'redo':'undo')}
  },{signal});
  const observer=new ResizeObserver(paint);
  observer.observe(desk);signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  render();if(warning)notice(warning,true);
}
