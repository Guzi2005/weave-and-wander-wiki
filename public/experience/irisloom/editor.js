import {parsePalette} from '../skirt-model.js';
import {assetImagePath} from '../../library/asset-color-source.js';
import {lineIcon} from '../../library/line-icons.js';
import {openDrawer} from './drawer.js';
import {levelBands} from './level.js';
import {scanColors,mergeBands} from './extract.js';
import {rectangle,rectify,validRegion,sampleLine,validLine,moveEdge,centerLine,linePosition,translateSelection} from './region.js';
import {adjustedBand,panelRegions,skirtVertical,skirtProfile,paintRecipe,sleeveRegions,sleeveSample} from './modes.js';
import {panelAt,renderOverlay} from './overlay.js';

const pct=n=>Number(n.toFixed(4)).toString();
const adjustment=band=>band.baseWeight?pct(band.weight/band.baseWeight-1):'0';
// Choose the more legible of black and white for each swatch.
function bandInk(hex){
  const [r,g,b]=[1,3,5].map(i=>{
    const v=parseInt(hex.slice(i,i+2),16)/255;
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b>.179?'#000':'#fff';
}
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
  <div class="il-types" role="group" aria-label="作品模式"><button data-type="general">通用</button><button data-type="bangdian">邦典</button><button data-type="skirt">拼接</button><button data-type="sleeves">色动袖</button></div>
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
        <div class="il-modes il-count" hidden><button data-count="1">1 幅</button><button data-count="2">2 幅</button><button data-count="3">3 幅</button></div>
        <button data-il-act="detect" hidden></button>
        ${action('reset','全图')}
      </header>
      <div class="il-photo">
      <div class="il-reference">
        <button class="il-empty" data-il-act="file">＋ 选择参考图</button>
        <div class="il-frame" hidden>
          <canvas aria-label="拖动框选或拉线，点击取色"></canvas>
          <canvas class="il-overlay" hidden aria-hidden="true"></canvas>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill-rule="evenodd"/><g class="il-peers"></g><polygon/><line class="il-shadow"/><line class="il-trace"/></svg><i class="il-probe" hidden></i>
          ${['上','右','下','左'].map((name,i)=>'<button data-edge="'+i+'" aria-label="移动取样框'+name+'边"></button>').join('')}
          ${['左上','右上','右下','左下'].map((name,i)=>'<button data-corner="'+i+'" aria-label="移动取样框'+name+'角"></button>').join('')}
          <button data-shift title="拖动平移选框或取样线" aria-label="整体平移选框或取样线">✥</button>
          <button data-end="0" aria-label="移动取样线起点">A</button><button data-end="1" aria-label="移动取样线终点">B</button>
        </div>
      </div>
      <div class="il-proof" hidden>
        <div class="il-modes" role="group" aria-label="拼合预览比对">
          <button data-proof="source">原图</button><button data-proof="mix">叠合</button><button data-proof="model">复刻</button><button data-proof="diff" title="越暗表示原图与复刻的颜色越接近">差异</button>
        </div>
        <label>不透明度<input type="range" min="0" max="100" value="50" aria-label="复刻层不透明度"></label>
        <span><input type="number" min="0" max="100" value="50" aria-label="复刻层不透明度数值">%</span>
      </div>
      </div>
      <div class="il-tools">
        <div class="il-line"><span class="il-message" role="status"></span><span class="il-name"></span><span class="il-size">可拖入或粘贴图片</span></div>
        <div class="il-line"><label class="il-threshold">归并<input type="range" min="0" max="100" value="22"><input aria-label="颜色归并数值" type="number" min="0" max="100" value="22"></label><button data-il-act="sequence" hidden></button>
          <div class="il-modes il-analysis">${action('extract','自动')}${action('manual','手动增量')}</div></div>
      </div>
    </section>
    <section class="il-work">
      <header><div class="il-modes"><button data-il-dir="horizontal">横纹</button><button data-il-dir="vertical">竖纹</button></div>
        <button data-il-act="level" aria-pressed="false" title="按选区中线校正倾斜和弯曲的条纹">智能取平</button>
        <button data-il-act="focus" hidden>调整选区</button>
        <div class="il-modes il-zoom" hidden>${[1,2,4,8].map(n=>'<button data-zoom="'+n+'">'+n+'×</button>').join('')}</div>
        <span class="il-note">点图取色 · 拖动分界调宽</span></header>
      <div class="il-compare">
        <canvas class="il-detail" aria-label="矫正的参考图局部，点击取色"></canvas>
        <canvas class="il-partner" aria-label="另一袖的取样，点击切换编辑"></canvas>
        <div class="il-stage"><canvas aria-label="选取条带或拖动分界以调整宽度"></canvas>
          <div class="il-pane-edit"><div class="il-handles"></div><div class="il-guide"></div></div></div>
      </div>
      <div class="il-tools">
        <div class="il-values">
          <span data-il-title></span>
          <label class="il-chip"><input type="color" aria-label="当前条带颜色"></label>
          <input class="il-hex" type="text" aria-label="HEX 色值" maxlength="7" spellcheck="false">
          <label title="0 保持原宽，1 加倍，-0.5 减半">权重<input class="il-weight" type="number" aria-label="条带权重" value="0" step="0.1"></label>
        </div>
      </div>
    </section>
    <section class="il-order">
      <header><h3>色序</h3><span data-il-total></span>${action('reverse','倒序')}</header>
      <div class="il-pieces" hidden></div>
      <div class="il-band-list" role="group" aria-label="选择条带"><div class="il-rows"></div></div>
      <div class="il-line il-actions">${action('back','前移')}${action('forward','后移')}${action('add','插入条带')}${action('remove','移除')}</div>
    </section>
  </div>
</section>`;

export function mountIrisLoom(host,{palette,shelf,hud,current,save,open,download,importJSON,onChange,onSource,sourceImage,sourceName,example=false}){
  const initial=parsePalette(palette);
  let stripes=initial.stripes,vertical=initial.direction==='vertical',selected=0;
  let region=initial.region||rectangle(),pixels=null,detail=null,sourcePath=null,label='';
  let drag=null,selection=null,revision=0,frameId=0;
  let untouchedDemo=example,dirty=false,line=null,messageTimer;
  let level=!!initial.level,manual=!!initial.manual,startNew=false,previewFrame=0,scan=null,filtered=null;
  let focused=manual,zoom=2,mode=initial.mode||'general',active=initial.activePanel||0,projects={};
  const multi=()=>mode==='bangdian'||mode==='sleeves';
  const demos=new Map();
  let demo=null,modeRequest=0,initialLoad;
  let panes=(initial.panels||[initial]).map(p=>({
    stripes:p.stripes,vertical:p.direction==='vertical',region:p.region||rectangle(),line:p.sampleLine||null,
    merge:p.merge??22,manual:!!p.manual,level:!!p.level,startNew:false,selected:0
  }));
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
  const paneEdit=q('.il-pane-edit');
  const partner=q('.il-partner');
  let partnerPanel=null,partnerImage=null;
  const color=q('[type=color]'),hex=q('.il-hex'),weightInput=q('.il-weight'),slider=q('.il-threshold [type=range]'),threshold=q('.il-threshold [type=number]');
  const overlay=q('.il-overlay'),proof=q('.il-proof'),peers=q('.il-peers');
  const opacity=proof.querySelector('[type=range]'),readout=proof.querySelector('[type=number]');
  let view='source',mixOpacity=50,overlayImage=null;
  const livePanes=()=>panes.map((p,i)=>i===active?{stripes,vertical,region,line}:p);
  if(initial.merge!==undefined)slider.value=threshold.value=initial.merge;
  const total=()=>stripes.reduce((sum,b)=>sum+b.weight,0);
  const capture=()=>({stripes:stripes.map(s=>({...s})),selected,vertical,line,region,level,manual,startNew,merge:Number(slider.value)});
  const currentPanes=()=>panes.map((p,i)=>i===active?capture():p);
  let lastCount=mode==='bangdian'?panes.length:3;
  const snapshot=()=>({...capture(),revision,mode,panes,active,projects,lastCount,demo});
  function result(){
    const parts=currentPanes().map(p=>({stripes:p.stripes,level:p.level,manual:p.manual&&!p.startNew,
      direction:p.vertical?'vertical':'horizontal',region:p.region,sampleLine:p.line,merge:p.merge}));
    return parsePalette({...parts[active],mode,panels:parts,activePanel:active,sourceImage:sourcePath,sourceName:label});
  }
  function restore(entry){
    level=entry.level;manual=entry.manual;startNew=entry.startNew;focused=manual;zoom=2;
    vertical=entry.vertical;stripes=entry.stripes.map(s=>({...s}));selected=entry.selected;
    slider.value=threshold.value=entry.merge;
    line=entry.line;region=entry.region;
    updateDetail();
  }
  const history=[snapshot()];
  let cursor=0,editing=false;
  function publish(continuous=false,viewOnly=false){
    if(!viewOnly)untouchedDemo=false;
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
    mode=entry.mode;active=entry.active;panes=entry.panes;lastCount=entry.lastCount;
    if(entry.revision===revision&&entry.demo&&entry.demo!==demo)showDemo(entry.demo);
    projects=entry.revision===revision?entry.projects:{};
    restore(entry.revision===revision?entry:{...entry,region,line});
    dirty=true;
    render();onChange(result());status(step<0?'已撤销。':'已重做。');
  }
  for(const area of [root,bar])listen(area,'keydown',e=>{
    if(e.key==='Escape'&&focused){focused=false;render();return}
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing||e.target.closest('input'))return;
    const k=e.key.toLowerCase();
    if(k==='z'||k==='y'){e.preventDefault();travel(k==='y'||e.shiftKey?1:-1)}
  });
  function select(i){
    editing=false;
    selected=history[cursor].selected=i;
    render();
  }
  // Match the integer column boundaries used by paintRecipe, even at
  // fractional display scales and when the canvas width isn't divisible by 3.
  const paneEdge=i=>Math.round(canvas.width*i/panes.length)/canvas.width;
  function paintOverlay(){
    overlay.hidden=!multi()||!pixels||view==='source';
    if(overlay.hidden||!source.clientWidth||!source.clientHeight)return;
    const scale=Math.min(3,devicePixelRatio||1,1600/Math.max(source.clientWidth,source.clientHeight));
    const w=Math.max(1,Math.round(source.clientWidth*scale)),h=Math.max(1,Math.round(source.clientHeight*scale));
    const ctx=overlay.getContext('2d');
    if(!overlayImage||w!==overlay.width||h!==overlay.height){
      overlay.width=w;overlay.height=h;
      overlayImage=ctx.createImageData(w,h);
    }
    renderOverlay(overlayImage,livePanes());
    ctx.putImageData(overlayImage,0,0);
  }
  function setView(next){
    const wasHidden=overlay.hidden;
    view=next;
    for(const b of proof.querySelectorAll('[data-proof]'))b.setAttribute('aria-pressed',b.dataset.proof===view);
    const amount=view==='mix'?mixOpacity:view==='source'?0:100;
    opacity.value=amount;
    if(document.activeElement!==readout)readout.value=amount;
    overlay.style.opacity=amount/100;
    overlay.style.mixBlendMode=view==='diff'?'difference':'normal';
    if(wasHidden||view==='source')paintOverlay();
  }
  listen(opacity,'input',()=>{mixOpacity=opacity.valueAsNumber;setView('mix')});
  listen(readout,'input',()=>{
    if(!readout.validity.valid||readout.value==='')return;
    mixOpacity=readout.valueAsNumber;setView('mix');
  });
  listen(readout,'change',()=>{readout.value=opacity.value});
  setView('source');
  function paint(){
    const r=Math.min(3,devicePixelRatio||1);
    canvas.width=Math.max(panes.length,Math.round(stage.clientWidth*r));
    canvas.height=Math.max(1,Math.round(stage.clientHeight*r));
    const sum=total();
    // Use the export renderer for the entire cloth, including unsaved edits.
    const parts=panes.map((p,i)=>{
      const pane=i===active?{stripes,vertical}:p;
      return {stripes:pane.stripes,direction:pane.vertical?'vertical':'horizontal'};
    });
    paintRecipe(canvas,{panels:parts});
    paintOverlay();
    paneEdit.style.left=paneEdge(active)*100+'%';
    paneEdit.style.right=(1-paneEdge(active+1))*100+'%';
    let pos=0;
    stripes.forEach((band,i)=>{
      const start=pos/sum;
      pos+=band.weight;
      const end=pos/sum;
      const grip=(i===selected||i===selected-1)&&handles.querySelector('[data-il-seam="'+i+'"]');
      if(grip){
        grip.style.setProperty('--stop',100*end+'%');
        grip.setAttribute('aria-valuenow',pct(100*end));
      }
      if(i===selected){
        root.style.setProperty('--from',100*start+'%');
        root.style.setProperty('--until',100*(1-end)+'%');
      }

    });
    drawRows(sum);
    const band=stripes[selected];
    if(document.activeElement!==weightInput)weightInput.value=adjustment(band);
    if(multi()&&root.classList.contains('il-focus')){
      for(const button of q('.il-pieces').children){
        paintRecipe(button.firstElementChild,parts[button.dataset.pane]);
      }
    }
  }
  // Only mount visible rows plus a small scroll buffer.
  const rows=q('.il-rows'),coarse=matchMedia('(pointer:coarse)');
  let rowHeight,offsets;
  function sizePieces(sum){
    offsets=null;
    if(mode!=='skirt')return;
    const extra=Math.max(0,list.clientHeight-rowHeight*stripes.length);
    if(!extra)return;
    offsets=[0];
    let pos=0;
    for(const b of stripes){
      pos+=b.weight;
      offsets.push(rowHeight*offsets.length+Math.round(extra*pos/sum));
    }
    rows.style.height=offsets.at(-1)+'px';
  }
  function sizeRows(){
    const min=coarse.matches?24:16;
    const available=list.clientHeight||min*stripes.length;
    rowHeight=Math.max(min,Math.min(min+8,Math.floor(available/stripes.length)));
    rows.style.setProperty('--il-row-height',rowHeight+'px');
    rows.style.height=stripes.length*rowHeight+'px';
    if(selected*rowHeight<list.scrollTop||(selected+1)*rowHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=(selected+.5)*rowHeight-list.clientHeight/2;
  }
  function drawRows(sum){
    sizePieces(sum);
    const start=offsets?0:Math.max(0,Math.floor(list.scrollTop/rowHeight)-4);
    const end=Math.min(stripes.length,start+Math.ceil(list.clientHeight/rowHeight)+9);
    const pool=Array.from(rows.children);
    for(let i=start;i<end;i++){
      let btn=pool[i-start];
      if(!btn){
        btn=document.createElement('button');
        btn.innerHTML='<span data-number></span><span class="il-swatch"><code></code><span></span></span>';
        btn.draggable=true;
        rows.append(btn);
      }
      const {color,weight}=stripes[i];
      btn.dataset.ilIndex=i;
      btn.style.top=(offsets?offsets[i]:i*rowHeight)+'px';
      btn.style.height=offsets?(offsets[i+1]-offsets[i])+'px':'';
      btn.children[0].textContent=i+1;
      const swatch=btn.lastElementChild;
      if(swatch.dataset.color!==color){
        swatch.dataset.color=color;
        swatch.style.backgroundColor=color;
        swatch.style.color=bandInk(color);
        swatch.firstElementChild.textContent=color.toUpperCase();
      }
      const share=pct(100*weight/sum)+'%';
      swatch.lastElementChild.textContent=share;
      btn.setAttribute('aria-label','第 '+(i+1)+(mode==='skirt'?' 片，':' 条，')+color.toUpperCase()+'，占比 '+share);
      btn.setAttribute('aria-pressed',i===selected);
    }
    while(rows.childElementCount>Math.max(0,end-start))rows.lastElementChild.remove();
  }
  listen(list,'scroll',()=>drawRows(total()));
  listen(list,'keydown',e=>{
    const index=Number(e.target.dataset.ilIndex);
    if(!Number.isInteger(index))return;
    const to={ArrowUp:index-1,ArrowDown:index+1,Home:0,End:stripes.length-1}[e.key];
    if(to===undefined)return;
    e.preventDefault();select(Math.max(0,Math.min(stripes.length-1,to)));
    rows.querySelector('[data-il-index="'+selected+'"]')?.focus({preventScroll:true});
  });
  function compareSleeves(focus){
    const other=panes[1-active];
    const paired=mode==='sleeves'&&pixels&&!focus&&vertical&&other.vertical;
    root.classList.toggle('il-paired',!!paired);
    if(!paired){partnerPanel=partnerImage=null;return}
    detailCanvas.style.gridColumn=active+1;
    partner.style.gridColumn=2-active;
    if(partnerPanel===other&&partnerImage===pixels)return;
    const axis=other.line||(other.manual?centerLine(other.region,true):null);
    let image=axis?sampleLine(pixels,axis,true):rectify(pixels,other.region,true);
    if(other.level&&!axis)image=levelBands(image,true);
    partner.width=image.width;partner.height=image.height;
    partner.getContext('2d').putImageData(new ImageData(image.data,image.width,image.height),0,0);
    partnerPanel=other;partnerImage=pixels;
  }
  function renderMode(){
    const bang=mode==='bangdian',sleeves=mode==='sleeves',skirt=mode==='skirt',focus=focused&&manual&&!!pixels;
    root.dataset.type=mode;
    root.classList.toggle('il-multi',multi());
    proof.hidden=!multi()||!pixels;
    stage.style.setProperty('--il-panels',panes.length);
    canvas.setAttribute('aria-label',sleeves?'色动袖拼合预览，点击左袖或右袖编辑条带':panes.length>1?'邦典拼合预览，点击任一幅编辑条带':'选取条带或拖动分界以调整宽度');
    root.classList.toggle('il-focus',focus);
    compareSleeves(focus);
    root.style.setProperty('--il-zoom',focus?zoom:1);
    for(const btn of bar.querySelectorAll('[data-type]'))btn.setAttribute('aria-pressed',btn.dataset.type===mode);
    q('.il-presets').hidden=mode!=='general'||sourcePath!==sample;
    q('.il-count').hidden=!bang;
    for(const btn of root.querySelectorAll('[data-count]'))btn.setAttribute('aria-pressed',Number(btn.dataset.count)===panes.length);
    act('detect').hidden=mode==='general';
    act('detect').disabled=!pixels;
    act('detect').textContent=sleeves?'重置双袖':bang?'重新分幅':'识别拼片';
    act('detect').title=sleeves?'恢复两袖取样线并重新分析双袖':bang?'按整图重新识别各幅，替换全部色序':'按选框识别横拼或竖拼，替换当前色序';
    act('level').hidden=manual;
    act('focus').hidden=!manual||!pixels;
    act('focus').textContent=focus?'调整选区':'放大取色';
    q('.il-zoom').hidden=!focus;
    for(const btn of root.querySelectorAll('[data-zoom]'))btn.setAttribute('aria-pressed',Number(btn.dataset.zoom)===zoom);
    q('[data-il-dir=horizontal]').textContent=skirt||sleeves?'横拼':'横纹';
    q('[data-il-dir=vertical]').textContent=skirt||sleeves?'竖拼':'竖纹';
    const pieces=q('.il-pieces');
    pieces.hidden=mode==='general';
    if(skirt)pieces.textContent=line?'A → B':vertical?'左侧 → 右侧':'腰头 → 裙摆';
    if(multi()){
      if(pieces.dataset.mode!==mode||pieces.childElementCount!==panes.length){
        pieces.dataset.mode=mode;
        const names=sleeves?['左袖','右袖']:[[],['单幅'],['左幅','右幅'],['左幅','中幅','右幅']][panes.length];
        pieces.innerHTML=names.map((name,i)=>'<button data-pane="'+i+'"><canvas width="120" height="128"></canvas>'+name+'</button>').join('');
      }
      for(const b of pieces.children)b.setAttribute('aria-pressed',Number(b.dataset.pane)===active);
    }
    q('.il-order h3').textContent=sleeves?(active?'右袖':'左袖')+'色序':skirt?'拼片色序':bang?'第 '+(active+1)+' 幅':'色序';
    act('add').textContent=skirt?'插入拼片':'插入条带';
  }
  function render(){
    renderMode();
    root.classList.toggle('il-manual',manual);
    act('level').disabled=!pixels||!!line||manual;
    act('level').setAttribute('aria-pressed',level&&!act('level').disabled);
    act('level').title=line||manual?'在自动框选模式下取平':'按选区中线校正倾斜和弯曲的条纹';
    act('extract').setAttribute('aria-pressed',!manual);
    act('manual').setAttribute('aria-pressed',manual);
    act('sequence').hidden=!manual;
    act('sequence').textContent=startNew?'接续当前':'从头取色';
    q('.il-note').textContent=manual?(startNew?'点击取色，开始新色序':'点击追加到色序'):mode==='sleeves'?'点选左右袖 · 拖动分界调宽':panes.length>1?'点选各幅 · 拖动分界调宽':'点图取色 · 拖动分界调宽';
    root.dataset.direction=vertical?'vertical':'horizontal';
    for(const btn of root.querySelectorAll('[data-il-dir]'))btn.setAttribute('aria-pressed',btn.dataset.ilDir===root.dataset.direction);
    const band=stripes[selected],count=stripes.length;
    stage.style.setProperty('--il-boundary',bandInk(band.color)==='#fff'?'#ffdc58':'#103e48');
    color.value=band.color.toLowerCase();hex.value=band.color.toUpperCase();
    q('.il-chip').style.background=band.color;
    const unit=mode==='skirt'?' 片':' 条';
    q('[data-il-title]').textContent='第 '+(selected+1)+unit;
    q('[data-il-total]').textContent=count+unit+' · '+new Set(stripes.map(b=>b.color.toLowerCase())).size+' 色';
    for(const [k,off] of Object.entries({undo:!cursor,redo:cursor===history.length-1,back:!selected,forward:selected===count-1,remove:count===1,reverse:count===1,extract:!detail,manual:!detail,reset:!pixels}))act(k).disabled=off;
    handles.replaceChildren();
    rows.style.setProperty('--il-digits',String(count).length);
    sizeRows();
    for(const i of [selected-1,selected]){
      if(i<0||i>=count-1)continue;
      const grip=document.createElement('button');
      grip.dataset.ilSeam=i;
      grip.setAttribute('role','slider');
      grip.setAttribute('aria-orientation',vertical?'horizontal':'vertical');
      grip.setAttribute('aria-label','第 '+(i+1)+'、'+(i+2)+' 条之间的分界');
      handles.append(grip);
    }
    paint();
  }
  function seam(i,weight,pair){
    const min=Math.min(.000001,pair/1000);
    const v=Math.min(10000,pair-min,Math.max(min,pair-10000,weight));
    if(!(v>0&&pair-v>0&&pair-v<=10000))return;
    stripes[i].weight=v;stripes[i+1].weight=pair-v;
    paint();
  }
  function switchPane(next,point){
    if(active===next)return;
    const wasFocused=focused;
    panes=currentPanes();active=next;restore(panes[active]);
    // Keep the assembled view open when returning to a manually sampled panel.
    focused=manual&&wasFocused;
    if(point){
      const t=vertical?(point[0]-paneEdge(active))/(paneEdge(active+1)-paneEdge(active)):point[1];
      let remaining=clamp(t)*total();
      selected=0;
      while(selected+1<stripes.length&&remaining>=stripes[selected].weight){
        remaining-=stripes[selected].weight;
        selected++;
      }
    }
    publish(false,true);
  }
  const fraction=e=>{
    const rect=paneEdit.getBoundingClientRect();
    return vertical?(e.clientX-rect.left)/rect.width:(e.clientY-rect.top)/rect.height;
  };
  listen(stage,'pointerdown',e=>{
    if(drag||selection||e.button!==0)return;
    if(panes.length>1&&!e.target.closest('[data-il-seam]')){
      const at=point(e,canvas);
      let next=0;
      while(next+1<panes.length&&at[0]>=paneEdge(next+1))next++;
      if(next!==active){switchPane(next,at);return}
    }
    const f=fraction(e),sum=total();
    let pos=0,index=0,near=-1,best=Infinity;
    for(let i=0;i<stripes.length;i++){
      if(f>pos)index=i;
      pos+=stripes[i].weight/sum;
      if(i<stripes.length-1&&Math.abs(f-pos)<best){best=Math.abs(f-pos);near=i}
    }
    const button=e.target.closest('[data-il-seam]');
    const i=button?Number(button.dataset.ilSeam):best*(vertical?paneEdit.clientWidth:paneEdit.clientHeight)<5?near:-1;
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
    else if(stripes[i].weight!==start){delete stripes[i].baseWeight;delete stripes[i+1].baseWeight;publish()}
    else if(!e.target.closest('[data-il-seam]'))select(fraction(e)*total()<=stripes.slice(0,i+1).reduce((s,b)=>s+b.weight,0)?i:i+1);
  });
  listen(handles,'keydown',e=>{
    const sign={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];
    if(!sign)return;
    e.preventDefault();
    const i=Number(e.target.dataset.ilSeam);
    seam(i,stripes[i].weight+sign*total()*(e.shiftKey ? .01 : .001),stripes[i].weight+stripes[i+1].weight);
    delete stripes[i].baseWeight;delete stripes[i+1].baseWeight;
    publish();
    handles.querySelector('[data-il-seam="'+i+'"]')?.focus({preventScroll:true});
  });
  function fit(){
    if(!pixels||!box.clientWidth||!box.clientHeight)return;
    const scale=Math.max(0,Math.min((box.clientWidth-18)/pixels.width,(box.clientHeight-18)/pixels.height));
    const w=pixels.width*scale,h=pixels.height*scale;
    source.style.width=w+'px';source.style.height=h+'px';
    const place=(button,[x,y])=>{button.style.left=x*100+'%';button.style.top=y*100+'%'};
    source.dataset.mode=line?'line':'box';
    // Only the active panel has grips. The other outlines never intercept a drag.
    const others=multi()?panes.filter((_,i)=>i!==active):[];
    while(peers.childElementCount>others.length)peers.lastElementChild.remove();
    others.forEach((p,i)=>{
      if(!peers.children[i])peers.append(document.createElementNS(peers.namespaceURI,'polyline'));
      const points=p.line||[...p.region,p.region[0]];
      peers.children[i].setAttribute('points',points.map(([x,y])=>x*100+','+y*100).join(' '));
    });
    for(const button of root.querySelectorAll('[data-method]'))button.setAttribute('aria-pressed',button.dataset.method===source.dataset.mode);
    for(const button of root.querySelectorAll('[data-panel]'))button.setAttribute('aria-pressed',!line&&JSON.stringify(region)===JSON.stringify(panels[button.dataset.panel]));
    const axis=line||centerLine(region,vertical);
    const shift=q('[data-shift]');
    place(shift,axis[0].map((n,i)=>(n+axis[1][i])/2));
    shift.hidden=Math.hypot((axis[0][0]-axis[1][0])*w,(axis[0][1]-axis[1][1])*h)<68;
    for(const l of source.querySelectorAll('line')){
      axis.forEach(([x,y],i)=>{l.setAttribute('x'+(i+1),x*100);l.setAttribute('y'+(i+1),y*100)});
    }
    if(line){
      line.forEach((p,i)=>place(q('[data-end="'+i+'"]'),p));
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
    q('.il-probe').hidden=true;
    const axis=line||(manual?centerLine(region,vertical):null);
    detail=axis?sampleLine(pixels,axis,vertical):rectify(pixels,region,vertical);
    const before=detail;
    if(level&&!axis)detail=levelBands(before,vertical);
    scan=filtered=null;
    detailCanvas.width=detail.width;detailCanvas.height=detail.height;
    detailCanvas.getContext('2d').putImageData(new ImageData(detail.data,detail.width,detail.height),0,0);
    q('.il-size').textContent=(vertical?detail.width:detail.height)+' px · '+(line?'A → B':!axis&&level?(detail===before?'未调整':'已取平'):vertical?'从左至右':'从上至下');
    fit();
  }
  // Preview at most once per frame. Only a completed gesture enters history.
  function analyze(){
    if(!detail||manual)return;
    scan??=scanColors(detail,vertical,full);
    if(!scan.length){
      const prior=history[cursor];
      stripes=prior.stripes.map(s=>({...s}));selected=prior.selected;
      status('取样区域透明，保留原色序');
      return;
    }
    const threshold=Number(slider.value);
    stripes=mergeBands(mode==='skirt'&&threshold?(filtered??=skirtProfile(scan)):scan,threshold);
    selected=0;
    status('');
  }
  function preview(geometry){
    cancelAnimationFrame(previewFrame);
    previewFrame=requestAnimationFrame(()=>{
      previewFrame=0;
      if(geometry)updateDetail();
      analyze();render();
    });
  }
  function changedRegion(){
    cancelAnimationFrame(previewFrame);
    updateDetail();analyze();publish();
  }
  function point(e,node){
    const r=node.getBoundingClientRect();
    return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)];
  }
  function colorAt(data,[x,y]){
    const i=4*(Math.min(data.width-1,Math.floor(x*data.width))+data.width*Math.min(data.height-1,Math.floor(y*data.height)));
    if(!data.data[i+3])return null;
    return '#'+Array.from(data.data.subarray(i,i+3),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function pick(data,at){
    const color=colorAt(data,at);
    if(!color){status('此处透明，请重新取色。');return}
    if(manual){
      if(startNew)stripes=[];
      startNew=false;
      // Give new samples equal weight, keeping any edited ratios intact.
      const weight=stripes.length?stripes.reduce((s,b)=>s+(b.baseWeight??b.weight),0)/stripes.length:1;
      stripes.push({color,weight});selected=stripes.length-1;
    }else stripes[selected].color=color;
    publish();status((manual?'已追加第 ':'已更新第 ')+(selected+1)+' 条 · '+color.toUpperCase());
  }
  function probe(at,fromDetail=false){
    const axis=line||centerLine(region,vertical);
    const t=fromDetail?at[vertical?0:1]:linePosition(axis,at,pixels.width,pixels.height);
    const length=vertical?detail.width:detail.height;
    const index=fromDetail?Math.min(length-1,Math.floor(t*length)):Math.round(t*(length-1));
    const p=vertical?[(index+.5)/detail.width,0]:[0,(index+.5)/detail.height];
    const marker=q('.il-probe');
    const [[a,b],[c,d]]=axis;
    marker.hidden=false;
    marker.style.left=(a+(c-a)*t)*100+'%';
    marker.style.top=(b+(d-b)*t)*100+'%';
    marker.style.background=colorAt(detail,p)||'transparent';
    if(focused)q('.il-note').textContent=(colorAt(detail,p)||'透明').toUpperCase()+' · '+(index+1)+' px';
    return p;
  }
  for(const node of [source,detailCanvas]){
    listen(node,'pointermove',e=>{
      if(manual&&pixels&&!selection)probe(point(e,node),node===detailCanvas);
    });
    listen(node,'pointerleave',()=>{q('.il-probe').hidden=true});
  }
  listen(detailCanvas,'click',e=>{
    if(!detail)return;
    const at=point(e,detailCanvas);
    pick(detail,manual?probe(at,true):at);
  });
  listen(partner,'click',()=>{if(!selection&&!drag)switchPane(1-active)});
  function moveHandles({old,oldLine,corner,edge,end,shift:whole},dx,dy){
    const shift=(points,i)=>points.map((p,j)=>i===j?[clamp(p[0]+dx),clamp(p[1]+dy)]:p);
    if(whole!==undefined){
      if(oldLine)line=translateSelection(oldLine,dx,dy);
      else region=translateSelection(old,dx,dy);
    }else if(end!==undefined){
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
    source.classList.add('il-active');
    e.preventDefault();
    e.target.closest('button')?.focus({preventScroll:true});
    const {corner,edge,end,shift}=e.target.dataset;
    selection={id:e.pointerId,oldVertical:vertical,at:point(e,source),corner,edge,end,shift,old:region,oldLine:line,x:e.clientX,y:e.clientY};
    source.setPointerCapture(e.pointerId);
  });
  listen(source,'pointermove',e=>{
    if(selection?.id!==e.pointerId)return;
    const {corner,edge,end,shift,at,oldLine,x,y}=selection;
    if(Math.hypot(e.clientX-x,e.clientY-y)<3&&!selection.moved)return;
    selection.moved=true;
    const [a,b]=point(e,source);
    if(corner!==undefined||edge!==undefined||end!==undefined||shift!==undefined){
      moveHandles(selection,(e.clientX-x)/source.clientWidth,(e.clientY-y)/source.clientHeight);
    }else if(oldLine){
      if(validLine([at,[a,b]]))line=[at,[a,b]];
    }else{
      const next=rectangle(Math.min(a,at[0]),Math.min(b,at[1]),Math.abs(a-at[0]),Math.abs(b-at[1]));
      if(validRegion(next))region=next;
    }
    if(line&&end===undefined&&shift===undefined)vertical=Math.abs(line[1][0]-line[0][0])*pixels.width>Math.abs(line[1][1]-line[0][1])*pixels.height;
    preview(true);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(source,type,e=>{
    if(selection?.id!==e.pointerId)return;
    source.classList.remove('il-active');
    const {old,oldLine,oldVertical,at,corner,edge,end,shift,moved}=selection;selection=null;
    cancelAnimationFrame(previewFrame);
    if(type!=='pointerup'){
      region=old;line=oldLine;vertical=oldVertical;
      stripes=history[cursor].stripes.map(s=>({...s}));selected=history[cursor].selected;
      updateDetail();render();return;
    }
    if(!moved&&multi()&&corner===undefined&&edge===undefined&&end===undefined&&shift===undefined){
      const next=panelAt(livePanes(),active,at,source.clientWidth,source.clientHeight);
      if(next>=0&&next!==active){switchPane(next);return}
    }
    if(line!==oldLine||region!==old)changedRegion();
    else if(!moved&&manual)pick(detail,probe(at));
    else if(!moved&&corner===undefined&&edge===undefined&&end===undefined)pick(pixels,at);
  });
  listen(source,'keydown',e=>{
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if(!delta||!pixels)return;
    e.preventDefault();
    moveHandles({...e.target.dataset,old:region,oldLine:line},delta[0]/pixels.width,delta[1]/pixels.height);
    changedRegion();
  });
  // Inactive views are immutable snapshots, shared with undo history. Switching
  // a view should never silently analyse and replace its edited stripes.
  const key=()=>mode+panes.length;
  function recognize(count,points){
    const bang=mode==='bangdian',skirt=mode==='skirt',sleeves=mode==='sleeves';
    let areas=[points];
    if(bang){
      if(sourcePath===sample)areas=count===1?[panels[1]]:panels.slice(0,count);
      else areas=pixels?panelRegions(pixels,count):Array.from({length:count},(_,i)=>rectangle(i/count,0,1/count,1));
    }
    if(sleeves)areas=sleeveRegions(sourcePath===sleeveSample);
    const seed=capture(),prior=currentPanes();
    panes=areas.map((region,i)=>{
      const previous=prior[i]||seed;
      if(sleeves){
        const line=centerLine(region,true),merge=sourcePath===sleeveSample?46:32;
        const profile=pixels?scanColors(sampleLine(pixels,line,true),true,full):[];
        const stripes=profile.length?mergeBands(profile,merge):previous.stripes;
        return {region,vertical:true,line,manual:false,startNew:false,level:false,merge,stripes,selected:0};
      }
      if(!pixels)return {...previous,region,line:null};
      const horizontal=rectify(pixels,region,false);
      const vertical=skirt&&skirtVertical(horizontal);
      const level=bang,merge=skirt?32:22;
      const image=vertical?rectify(pixels,region,true):horizontal;
      const profile=scanColors(level?levelBands(image,vertical):image,vertical,full);
      const stripes=profile.length?mergeBands(skirt?skirtProfile(profile):profile,merge):previous.stripes;
      return {region,vertical,line:null,manual:false,startNew:false,level,merge,stripes,selected:0};
    });
    active=bang&&count===3?1:0;
    restore(panes[active]);
    status('');
  }
  // Only the built-in examples change images with the mode. Cache the two
  // original bitmaps so undo and tab switches restore the same sampling space.
  function showDemo(path){
    const image=demos.get(path);
    original.width=image.width;original.height=image.height;
    original.getContext('2d').putImageData(image,0,0);
    pixels=image;sourcePath=demo=path;
    label=path===sample?'三幅彩条':'色动袖';
    q('.il-name').textContent=label;
    onSource?.(path===sample?'三幅彩条 · 中幅':label);
  }
  async function chooseMode(next){
    const request=++modeRequest;
    if(!pixels&&initialLoad)await initialLoad;
    if(request!==modeRequest||signal.aborted)return;
    const path=next==='sleeves'?sleeveSample:sample;
    if(demo&&demo!==path&&!demos.has(path)){
      const image=new Image();
      image.src=path;
      try{await image.decode()}catch{
        if(request===modeRequest)status('示例图加载失败，请重试。');
        return;
      }
      if(request!==modeRequest||signal.aborted||selection||drag)return;
      const temp=document.createElement('canvas');
      temp.width=image.naturalWidth;temp.height=image.naturalHeight;
      const ctx=temp.getContext('2d');
      ctx.drawImage(image,0,0);
      demos.set(path,ctx.getImageData(0,0,temp.width,temp.height));
    }
    switchMode(next,next==='bangdian'?lastCount:next==='sleeves'?2:1,false,demo&&path);
  }
  function switchMode(next,count=1,detect=false,path=null){
    if(!detect&&next===mode&&count===panes.length)return;
    cancelAnimationFrame(previewFrame);
    if(!detect)projects={...projects,[key()]:{active,panes:currentPanes()}};
    if(path&&demo!==path){
      showDemo(path);
      region=path===sample?panels[1]:rectangle();
    }
    mode=next;
    const cached=!detect&&projects[next+count];
    if(cached){
      active=cached.active;panes=cached.panes;restore(panes[active]);
    }else if(!pixels&&count===1){
      panes=[capture()];active=0;
    }else recognize(count,region);
    if(mode==='bangdian')lastCount=count;
    publish(false,!detect);
  }
  async function load(url,name,points,auto,savedLine=null){
    modeRequest++;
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
      demo=auto&&(url===sample||url===sleeveSample)?url:null;
      if(demo)demos.set(demo,pixels);
      q('.il-name').textContent=label;
      source.hidden=false;q('.il-empty').hidden=true;root.classList.add('il-loaded');
      projects={};
      if(auto&&before===history[cursor]&&!drag){
        if(sourcePath&&sourcePath!==sample)onSource?.(label);
        const first=example&&id===1&&before===history[0];
        if(mode==='general'){updateDetail();analyze()}
        else recognize(panes.length,region);
        publish();
        if(first){
          dirty=false;
          history.shift();cursor=0;render();
        }
      }else{
        if(mode==='sleeves'&&!points){
          const regions=sleeveRegions(sourcePath===sleeveSample);
          panes=currentPanes().map((p,i)=>({...p,region:regions[i],line:centerLine(regions[i],p.vertical)}));
          region=panes[active].region;line=panes[active].line;
        }
        updateDetail();render();
        history[cursor]=snapshot();
        if(id!==1)dirty=true;
        onChange(result());status('已载入参考图，保留原有色序。');
      }
      untouchedDemo=!!demo;
      if(scale<1)status('大图已缩至 '+original.width+' × '+original.height+' 像素。');
    }catch(err){if(id===revision)status('图片读取失败，请重新选择。')}
  }
  async function local(file){
    if(!file)return;
    const url=URL.createObjectURL(file);
    try{await load(url,file.name,null,untouchedDemo)}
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
  listen(slider,'input',()=>{threshold.value=slider.value;preview(false)});
  listen(threshold,'input',()=>{
    if(!threshold.validity.valid||threshold.value==='')return;
    slider.value=threshold.value;preview(false);
  });
  for(const input of [slider,threshold])listen(input,'change',()=>{
    cancelAnimationFrame(previewFrame);
    if(input===threshold&&threshold.value!=='')slider.value=threshold.value;
    threshold.value=slider.value;analyze();publish();
  });
  listen(color,'input',()=>{stripes[selected].color=color.value;publish(true)});
  for(const event of ['blur','change'])listen(color,event,()=>{editing=false});
  listen(hex,'change',()=>{
    const value=hex.value.trim().replace(/^#/,'');
    if(!/^[a-f\d]{6}$/i.test(value)){hex.value=stripes[selected].color.toUpperCase();status('请填写六位 HEX 色值。');return}
    stripes[selected].color='#'+value.toLowerCase();publish();
  });
  listen(weightInput,'change',()=>{
    try{stripes[selected]=adjustedBand(stripes[selected],weightInput.valueAsNumber);publish()}
    catch(err){weightInput.value=adjustment(stripes[selected]);status(err.message)}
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
        void load(assetImagePath(row.payload.path),row.name,null,untouchedDemo);
      }
    });
  }
  const json=q('[data-json]');
  listen(json,'change',async()=>{
    const file=json.files[0];json.value='';
    if(file)try{await importJSON(file)}catch(err){status(err.message)}
  });
  function exportImage(){
    const c=document.createElement('canvas'),recipe=result();
    const length=Math.max(4096,vertical?detail?.width||0:detail?.height||0,...(recipe.panels||[recipe]).map(p=>p.stripes.length));
    c.width=mode==='sleeves'?length:recipe.panels?1024*panes.length:vertical?length:1024;
    c.height=mode==='sleeves'||vertical&&!recipe.panels?1024:length;
    paintRecipe(c,recipe);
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
    if(b.dataset.proof){setView(b.dataset.proof);return}
    if(b.dataset.type){
      void chooseMode(b.dataset.type);return;
    }
    if(b.dataset.count){switchMode('bangdian',Number(b.dataset.count));return}
    if(b.dataset.pane!==undefined){switchPane(Number(b.dataset.pane));return}
    if(b.dataset.zoom){
      const view=q('.il-compare'),offset=vertical?'scrollLeft':'scrollTop',size=vertical?view.clientWidth:view.clientHeight;
      const center=(view[offset]+size/2)/zoom;
      zoom=Number(b.dataset.zoom);renderMode();view[offset]=center*zoom-size/2;return;
    }
    if(b.dataset.ilIndex!==undefined){select(Number(b.dataset.ilIndex));return}
    if(b.dataset.panel!==undefined){
      line=null;region=panels[b.dataset.panel];vertical=false;
      onSource?.('三幅彩条 · '+b.textContent);
      changedRegion();return;
    }
    if(b.dataset.method){
      if(!pixels){status('请先上传参考图。');return}
      if((b.dataset.method==='line')===!!line)return;
      line=line?null:centerLine(region,vertical);
      changedRegion();
      if(line)status('拖动取样线，实时预览');
      return;
    }
    if(b.dataset.ilDir){
      const next=b.dataset.ilDir==='vertical';
      if(next!==vertical){vertical=next;changedRegion()}
      return;
    }
    switch(b.dataset.ilAct){
      case 'focus':focused=!focused;render();return;
      case 'detect':switchMode(mode,panes.length,true);return;
      case 'upload':case 'export':
        if(show){popup.lastElementChild.hidden=false;b.setAttribute('aria-expanded','true')}
        return;
      case 'file':file.click();return;
      case 'json':json.click();return;
      case 'example':
        if(mode==='sleeves')void load(sleeveSample,'色动袖',null,true);
        else{manual=false;startNew=false;vertical=false;onSource?.('三幅彩条 · 中幅');void load(sample,'三幅彩条',panels[1],true)}
        return;
      case 'images':drawer(true);return;
      case 'drawer':drawer();return;
      case 'recipe':download();return;
      case 'png':exportImage();return;
      case 'level':level=!level;changedRegion();return;
      case 'reset':line=null;region=rectangle();changedRegion();return;
      case 'extract':manual=false;startNew=false;focused=false;changedRegion();return;
      case 'manual':
        if(!manual){
          manual=true;startNew=true;focused=true;zoom=2;changedRegion();
          status('点放大图取色，或接续当前色序');
        }else{focused=true;render()}
        return;
      case 'sequence':
        startNew=!startNew;render();
        status(startNew?'下一次点击开始新色序':'下一次点击追加到末尾');
        return;
      case 'undo':travel(-1);return;
      case 'redo':travel(1);return;
      case 'back':move(selected,selected-1);return;
      case 'forward':move(selected,selected+1);return;
      case 'reverse':stripes.reverse();selected=stripes.length-1-selected;break;
      case 'add':{
        const band=stripes[selected];
        band.weight/=2;if(band.baseWeight)band.baseWeight/=2;
        stripes.splice(selected+1,0,{...band});selected++;break;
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
    frameId=requestAnimationFrame(()=>{fit();sizeRows();paint()});
  });
  observer.observe(box);observer.observe(stage);
  render();
  if(example)initialLoad=load(sample,'三幅彩条',panels[1],true);
  else if(assetImagePath(sourceImage))initialLoad=load(assetImagePath(sourceImage),sourceName,null,true);
  else if(initial.sourceImage)initialLoad=load(initial.sourceImage,initial.sourceName,initial.region,false,initial.sampleLine);
  return ()=>{revision++;cancelAnimationFrame(previewFrame);clearTimeout(messageTimer);bar.remove();abort.abort();cancelAnimationFrame(frameId);observer.disconnect();root.remove()};
}
