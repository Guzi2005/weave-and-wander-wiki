import {skirtPresets} from './skirt-presets.js';
import {mountStudio} from './pattern/studio.js';
import {mountRibbon} from './ribbon/editor.js';
import {fabricPicker} from './sansheng/fill.js';
import {mountSansheng} from './sansheng/editor.js';
import {icon,appNames} from './app-icons.js';
import {parsePattern} from './sansheng/recipe.js';
import {recipeEditor,packRecipe,unpackRecipe,readRecipe} from './recipe-node.js';
import {nameDrawing} from './drawing-name.js';
import {mountSwatches,parseColorSet,swatchThumbnail} from './swatches.js';
import {workThumbnail} from './work-thumbnails.js';
import {mountWoodblock} from './woodblock/editor.js';
import {mountMaterialLab} from './beads/lab.js';
import {mountBeads} from './beads/editor.js';
import {parseStrand} from './beads/model.js';
import {mountAigala} from './aigala/editor.js';
import {parseAigala} from './aigala/model.js';
import {mountHemEditor} from './skirt-hem-editor.js';
import {skirtDrawer,refreshStripes,drawerPages,toolIcon,layerDrawing} from './skirt-controls.js';
import {yanchuan} from '../library/ich/yanchuan.js';
import {parseWeave} from './beads/weave-model.js';
import {weaveTitle,weaveTitleHTML} from '../library/word-gloss.js';
import {mountWorkshopPages} from './workshop-pages.js';
import {mountShelf} from './shelf-room.js';
import {createShelf} from './shelf-store.js';
import {profileRadius,effectiveDrape,defaultSkirt,parseSkirt,defaultPalette,parsePalette,paintLayer,layerRanges,exportSkirtSvg,referenceSkirt,applySkirtBands} from './skirt-model.js';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let skirt=defaultSkirt(),palette=defaultPalette(),skirtName='彝族百褶裙 · 黑蓝',paletteName='',skirtId=null,paletteId=null;
export function mountExperience(root,{user=null,onUserChange=()=>{},app='home',drawing=null,preset=null,skirtBands=null,sourceImage=null,sourceName='',onNavigate=()=>{}}={}){
  function newSkirt(key){
    skirt=referenceSkirt(key);skirtId=null;
    skirtName='彝族百褶裙 · '+skirtPresets[key];
  }
  const fromPlate=app==='skirt'&&!drawing&&Object.hasOwn(skirtPresets,preset);
  if(fromPlate){
    newSkirt(preset);
    if(skirtBands&&preset==='meigu'){
      try{skirt=applySkirtBands(skirt,skirtBands)}catch{skirt=referenceSkirt(preset)}
    }
  }
  let personLook={};
  const abort=new AbortController();let closeLoom=null;let shelf,hemEditor=null,preview=null,disposed=false,generation=0,selectedLayer=1,viewMode='skirt',turntable=false,seated=false,fullscreenOwned=false,toolsOpen=false,drawerPage='layer',skirtBackground='white';
  if(fromPlate){viewMode='flat';toolsOpen=innerWidth>=940;}
  let initialLoomImage=app==='palette'?sourceImage:null;
  if(initialLoomImage){paletteId=null;paletteName=((sourceName||'参考图')+' · 条带').slice(0,100);palette=defaultPalette();}
  document.body.classList.toggle('workshop-app',app!=='home'&&app!=='gallery');
  try{shelf=createShelf();const origin=drawing||(app==='skirt'?skirtId:app==='palette'?paletteId:null);
    if(origin&&!shelf.begin(origin)){drawing=null;app='shelf';}}catch(error){shelf={list(){throw error;},put(){throw error;},usage(){throw error;}};}
  const notice=(message,error=false)=>{const node=root.querySelector('.xp-status');if(node){node.textContent=message;node.classList.toggle('is-error',error);}};
  const entries=()=>{try{return shelf.list();}catch(e){notice(e.message,true);return [];}};
  const download=(name,payload,type='application/json')=>{const blob=new Blob([typeof payload==='string'?payload:JSON.stringify(payload,null,2)],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  function frame(body){
    if(app==='gallery'){
      root.innerHTML=`<section class="xp-launch wg-page">
        <header class="xp-launch-heading"><h1 class="page-title">公共作品库</h1>
          <a href="#/experience">工坊体验</a><a class="xp-shelf-entry" href="#/experience/shelf">${icon('shelf')}抽屉</a>
          <button type="button" data-action="fullscreen" title="全屏" aria-label="切换全屏"><img src="/library/icons/tabler/maximize.svg" width="18" height="18" alt=""></button>
        </header><p class="xp-status" role="status"></p>${body}</section>`;
      return;
    }
    if(app!=='home'){
      root.innerHTML=`<section class="xp xp-app-shell" data-app="${escape(app)}"><header class="xp-hud"><a class="xp-back" href="#/experience" aria-label="返回工坊桌面" title="返回工坊桌面"><span aria-hidden="true" class="xp-back-arrow"></span></a><span class="xp-hud-icon">${icon(app)}</span><h1>${appNames[app]||'工坊体验'}</h1><span class="xp-hud-caption" aria-hidden="true"></span>${app==='shelf'?'':`<a class="xp-hud-shelf" href="#/experience/shelf">${icon('shelf')}<span>抽屉</span></a>`}<button data-action="fullscreen" aria-label="切换全屏" title="全屏"><span class="xp-maximize"></span></button></header><p class="xp-status" role="status"></p><div class="xp-workarea">${body}</div></section>`;
      // Reserve space in the embedded editor's own action row for navigation.
      const embedded=root.querySelector('.xp-cut-frame');
      if(embedded)embedded.addEventListener('load',()=>{
        const doc=embedded.contentDocument;
        if(!doc)return;
        const style=doc.createElement('link');
        style.rel='stylesheet';
        style.href='/experience/embedded-tools.css';
        doc.head.append(style);
      },{signal:abort.signal});
      return;
    }
    root.innerHTML=`<section class="xp-launch"><header class="xp-launch-heading"><h1 class="page-title">工坊体验</h1><a href="#/guide?section=workshop-design">工坊设计指南</a><a class="xp-shelf-entry" href="/experience/receipt/">小票机</a><a class="xp-shelf-entry" href="#/experience/gallery">公共作品库</a><a href="#/experience/shelf" class="xp-shelf-entry">${icon('shelf')}抽屉</a></header><p class="xp-status" role="status"></p>${body}</section>`;
  }
  function thumbnail(row) {
    if (row.payload?.schema==='ww-color-set') {
      try {return swatchThumbnail(row.payload);} catch { /* Older backups may contain invalid payloads. */ }
    }
    return workThumbnail(row,true);
  }
  const editable=row=>!row.material&&(row.payload?.schema==='ww-tape'||['ww-flat-cut-1','ww-flat-cut-2'].includes(row.payload?.schema)||!!recipeEditor(row.payload)||row.kind==='palette'||row.payload?.schema==='ww-layered-skirt'||['ww-bead-strand','ww-bead-weave'].includes(row.payload?.schema)||row.payload?.schema==='ww-ethnic-pendant'||row.payload?.format==='weave-papercut');
  function home(){
    const recent=entries().filter(editable).sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).slice(0,3);
    const tool=(key,title,desc,metaTitle)=>{
      const art=key==='skirt'?'<picture><source media="(prefers-reduced-motion: no-preference)" srcset="/experience/icons/folk-dance.webp"><img src="/experience/icons/folk-dance-poster.webp" alt=""></picture>':icon(key);
      const meta=metaTitle!==undefined?` title="${escape(metaTitle)}" aria-label="${escape(metaTitle)}"`:'';
      const link=`<a class="xp-app ws-link" href="${key==='palm'?'/experience/palm/':'#/experience/'+key}"${meta}>${art}<span>${title}</span><small>${desc}</small></a>`;
      return key==='cut'?`<div class="xp-credited-tool">${link}<a class="xp-art-credit" href="${yanchuan.href}" aria-label="图源 小红书 ${yanchuan.studio}（${yanchuan.account}），查看${yanchuan.title}词条">图源 <img src="/experience/icons/xiaohongshu.png" alt="小红书" width="16" height="16"> <strong>${yanchuan.studio}</strong>（${yanchuan.account}）</a></div>`:link;
    };
    const pane=(key,tools)=>`<section class="ws-pane" data-pane="${key}" id="ws-${key}" role="tabpanel" aria-labelledby="ws-tab-${key}">
      <div class="ws-tools">${tools.map(t=>tool(...t)).join('')}</div>
    </section>`;
    frame(`<div class="ws-pages">
      <div class="ws-tabs" role="tablist" aria-label="工坊分区">
        <button role="tab" id="ws-tab-recipes" aria-controls="ws-recipes" aria-selected="true">配方制作</button>
        <button role="tab" id="ws-tab-works" aria-controls="ws-works" aria-selected="false" tabindex="-1">作品创作</button>
      </div>
      <div class="ws-split">
      ${pane('recipes',[
        ['swatches','色彩分析','从图片提取颜色，整理色卡'],
        ['palette','IrisLoom 条带纹样','对照图片局部，复刻条带颜色与占比'],
        ['ribbon','织带生成器','选择带样，定长拼接'],
        ['plaid','色织编辑器','编排经纬色序与织法'],
        ['pattern','纹样编辑器','绘制、变形与组合纹样单元'],
        ['sansheng','三生万物','编辑原型与连续纹样'],
        ['atles','艾德莱斯','设计经线错位、花形与配色'],
        ['material-lab','材质实验室','调节珠型、纹理与透光']
      ])}
      ${pane('works',[
        ['tape','纸胶带创作','组合纹样，设计循环胶带'],
        ['knots','结艺编辑器','走线、挑压与编结'],
        ['fabric-layout','纸样配布','分片配布、对花，绘制服装设计稿'],
        ['flat-cut','传统平裁','编辑纸样、配缝与试穿'],
        ['skirt','百褶裙','调整裙片与褶数，试穿配色'],
        ['beads','珠串','手串与项链'],
        ['beads?preset=weave',weaveTitleHTML(),'珠织图纸、逐珠读图与试戴',weaveTitle],
        ['aigala','爱情之眼','绕线、串珠与流苏'],
        ['cut','剪贴','剪出形状，叠成图纸'],
        ['woodblock','木模戳','在布面排印纹样'],
        ['palm','掌心小人','把小人托在手心']
      ])}
      </div>
    </div><section class="xp-recent">
      ${recent.length?`<header><h2>最近编辑</h2></header><ul>${recent.map(row=>`<li><button type="button" data-open="${escape(row.id)}">${thumbnail(row)}<span>${escape(row.name)}</span></button></li>`).join('')}</ul>`:''}
    </section>`);
    mountWorkshopPages(root.querySelector('.ws-pages'),abort.signal);
  }
  let room;
  window.addEventListener('ww-shelf-refresh',()=>{
    if(room)room.refresh(entries());
    else if(app==='home')home();
  },{signal:abort.signal});
  function shelfView(){
    if(room){room.refresh(entries());return;}
    room=mountShelf({root,frame,rows:entries(),editable,notice,signal:abort.signal,user,onUserChange});
  }

  function cut(){const url='/experience/papercut/index.html'+(drawing?'?drawing='+encodeURIComponent(drawing):'');frame(`<iframe class="xp-cut-frame" src="${escape(url)}" title="剪贴编辑器" allow="clipboard-write" sandbox="allow-scripts allow-same-origin allow-downloads allow-modals"></iframe>`);}
  function plaid(){
    window.addEventListener('message',e=>{
      if(e.origin===location.origin&&e.source===root.querySelector('.xp-cut-frame')?.contentWindow&&e.data?.type==='ww-layout-cloth')
        onNavigate('fabric-layout?preset=cloth');
    },{signal:abort.signal});
    frame('<iframe class="xp-cut-frame" src="/experience/plaid/index.html'+(drawing?'?drawing='+encodeURIComponent(drawing):preset?'?preset='+encodeURIComponent(preset):'')+'" title="色织编辑器与格纹图鉴" allow="clipboard-write" sandbox="allow-scripts allow-same-origin allow-downloads allow-modals allow-forms"></iframe>');}
  function paletteOptions(key,index){
    if(key==='print')return fabricPicker(entries(),'skirt',skirt.layers[index].pattern);
    const palettes=entries().filter(row=>row.kind==='palette' && row.payload?.schema!=='ww-color-set');
    if(!palettes.length)return '';
    const caption=key==='trim'?'饰边色卡':'主体色卡';
    const options=palettes.map(row=>{
      const {stripes}=parsePalette(row.payload);
      const total=stripes.reduce((sum,stripe)=>sum+stripe.weight,0);
      let x=0;
      const bars=stripes.map(({color,weight})=>{
        const start=x;x+=100*weight/total;
        return `<rect x="${start}" width="${x-start}" height="20" fill="${color}"/>`;
      }).join('');
      return `<label title="${escape(row.name)}"><input type="radio" name="palette-${key}-${index}" data-layer-palette="${key}" value="${escape(row.id)}" aria-label="${escape(row.name)}"><svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">${bars}</svg></label>`;
    });
    return `<div class="xp-palette-picks" role="radiogroup" aria-label="${caption}"><span>${caption}</span><div>${options.join('')}</div></div>`;
  }
  function clearPalettePick(layer,key){
    for(const input of layer.querySelectorAll(`[data-layer-palette="${key}"]`))input.checked=false;
  }
  function syncLayerDrawing(){
    const diagram=root.querySelector('.xp-layer-drawing');
    if(diagram)diagram.innerHTML=layerDrawing(skirt.layers,selectedLayer);
  }
  let diagramDrag=null;
  root.addEventListener('pointerdown',event=>{
    const svg=event.target.closest('.xp-layer-drawing');
    if(!svg||event.button!==0||diagramDrag)return;
    const seam=event.target.closest('[data-seam]');
    if(!seam){
      const piece=event.target.closest('[data-piece]');
      if(piece){
        const i=Number(piece.dataset.piece);
        selectLayer(i);
        diagramDrag={id:event.pointerId,svg,i,startX:event.clientX,pleats:skirt.layers[i].pleats};
        svg.setPointerCapture(event.pointerId);
      }
      return;
    }
    const i=Number(seam.dataset.seam);
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    diagramDrag={id:event.pointerId,svg,i,y:point.y,upper:skirt.layers[i].height,lower:skirt.layers[i+1].height,
      total:skirt.layers.reduce((sum,l)=>sum+l.height,0)};
    svg.setPointerCapture(event.pointerId);
  },{signal:abort.signal});
  root.addEventListener('pointermove',event=>{
    if(diagramDrag?.id!==event.pointerId)return;
    const {svg,i,y,upper,lower,total}=diagramDrag;
    if(diagramDrag.startX!==undefined){
      const steps=Math.trunc((event.clientX-diagramDrag.startX)/3);
      const start=diagramDrag.pleats===0?0:diagramDrag.pleats-7;
      const index=Math.max(0,Math.min(153,start+steps));
      const count=index?index+7:0;
      if(skirt.layers[i].pleats===count)return;
      skirt.layers[i].pleats=count;
      root.querySelectorAll(`[data-layer="${i}"] :is([data-param=pleats],[data-range=pleats])`).forEach(input=>input.value=count);
      paint();return;
    }
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const delta=Math.max(1-upper,lower-100,Math.min(100-upper,lower-1,Math.round((point.y-y)*total/12)/10));
    for(const [index,height] of [[i,upper+delta],[i+1,lower-delta]]){
      skirt.layers[index].height=Number(height.toFixed(4));
      root.querySelectorAll(`[data-layer="${index}"] :is([data-param=height],[data-range=height])`).forEach(input=>input.value=skirt.layers[index].height);
    }
    paint();
  },{signal:abort.signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,event=>{
    if(diagramDrag?.id===event.pointerId)diagramDrag=null;
  },{signal:abort.signal});
  function selectLayer(index){
    selectedLayer=Math.max(0,Math.min(index,skirt.layers.length-1));
    syncLayerDrawing();
    root.querySelectorAll('[data-layer]').forEach(node=>{node.hidden=Number(node.dataset.layer)!==selectedLayer;});
    root.querySelectorAll('[data-select-layer]').forEach(node=>node.setAttribute('aria-pressed',String(Number(node.dataset.selectLayer)===selectedLayer)));
  }
  function setView(mode){
    const model=root.querySelector('.xp-model');
    const fallback=model.dataset.unavailable==='true';
    viewMode=fallback?'flat':mode;
    model.hidden=fallback;
    root.querySelector('.xp-plan-stage').hidden=!fallback;
    for(const button of root.querySelectorAll('[data-view-mode]')){
      button.setAttribute('aria-pressed',String(button.dataset.viewMode===viewMode));
      button.disabled=fallback&&button.dataset.viewMode!=='flat';
    }
    root.querySelector('[data-action=seated]').hidden=viewMode!=='skirt';
    root.querySelector('[data-action=turntable]').hidden=viewMode!=='skirt';
    root.querySelector('[data-action=reset-view]').hidden=fallback;
    preview?.setView(viewMode);
  }
  function skirtView(){
    const currentGeneration=generation;selectedLayer=Math.min(selectedLayer,skirt.layers.length-1);
    frame(`<div class="xp-studio${toolsOpen?' tools-open':''}"><div class="xp-model" aria-label="分层百褶裙预览"></div><div class="xp-plan-stage" hidden><canvas class="xp-plan" width="1000" height="720" aria-label="百褶裙分层展开图"></canvas><p>配色展开 · 不含褶内布量与缝份</p></div><div class="xp-stage-tools" aria-label="预览控制"><button data-view-mode="skirt" aria-pressed="true">立体</button><button data-view-mode="flat" aria-pressed="false">平面</button><button data-view-mode="fan" aria-pressed="false">扇形</button><span></span><button data-action="seated" aria-pressed="${seated}">坐姿</button><button data-action="turntable" data-3d-control aria-pressed="${turntable}" aria-label="环视" title="环视">${toolIcon('Orbit')}</button><button data-action="reset-view" data-3d-control aria-label="复位" title="复位">${toolIcon('RotateCcw')}</button></div>${skirtDrawer({skirt,open:toolsOpen,page:drawerPage,selected:selectedLayer,paletteOptions,background:skirtBackground})}</div>`);
    mountHem();
    syncDrawer();paint();setView(viewMode);
    import('./skirt-preview.js').then(({mountSkirtPreview})=>{
      if(disposed||app!=='skirt'||currentGeneration!==generation)return;
      preview=mountSkirtPreview(root.querySelector('.xp-model'),skirt);
      preview.mountPerson(root.querySelector('.xp-person'),personLook,next=>{personLook=next;},user,{person:()=>showPage('person'),presets:()=>showPage('project')});
      preview.setTurntable(turntable);
      preview.setBackground(skirtBackground);
      preview.setSeated(seated);
      setView(viewMode);
    }).catch(()=>{
      if(disposed||app!=='skirt'||currentGeneration!==generation)return;
      preview?.cleanup();preview=null;
      root.querySelector('.xp-model').dataset.unavailable='true';
      setView('flat');paint();
      notice('三维预览暂不可用，仍可编辑和保存展开图。',true);
    });
  }
  // Use one drawing scale for height and radius so changing the waist does not
  // reframe the drawing under the pointer.
  const profileScale=1.12;
  function drawProfile(){
    const svg=root.querySelector('[data-profile-plan]');
    if(!svg)return;
    const left=[],right=[];
    for(let i=0;i<=40;i++){
      const v=i/40,r=profileRadius(skirt,v)*100*profileScale,y=8+v*skirt.length*profileScale;
      right.push([100+r,y]);left.push([100-r,y]);
    }
    svg.querySelector('[data-profile-outline]').setAttribute('d','M'+right.concat(left.reverse()).join(' L')+' Z');
    svg.querySelectorAll('[data-profile-node]').forEach((node,i)=>{
      const offset=skirt.profileOffsets?.[i]??0;
      node.setAttribute('transform',`translate(${right[(i+1)*10].join(' ')})`);
      node.setAttribute('aria-valuenow',offset);
      node.setAttribute('aria-valuetext',offset+' 厘米');
    });
    root.querySelector('[data-profile-reset]').disabled=!skirt.profileOffsets?.some(Boolean);
  }
  function setProfileOffset(i,value){
    const offsets=[...(skirt.profileOffsets??[0,0,0])];
    const base=profileRadius({...skirt,profileOffsets:undefined},(i+1)/4)*100;
    offsets[i]=Math.min(20,Math.max(-20,Math.ceil((3-base)*10)/10,Math.round(value*10)/10));
    skirt.profileOffsets=offsets;paint();
  }
  let profileDrag=null;
  root.addEventListener('pointerdown',event=>{
    const node=event.target.closest('[data-profile-node]');
    if(!node||profileDrag||event.button!==0)return;
    const svg=node.ownerSVGElement,i=Number(node.dataset.profileNode);
    const inverse=svg.getScreenCTM().inverse();
    profileDrag={id:event.pointerId,i,inverse,x:new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse).x,offset:skirt.profileOffsets?.[i]??0};
    node.focus({preventScroll:true});node.setPointerCapture(event.pointerId);event.preventDefault();
  },{signal:abort.signal});
  root.addEventListener('pointermove',event=>{
    if(profileDrag?.id!==event.pointerId)return;
    const {i,inverse,x,offset}=profileDrag;
    setProfileOffset(i,offset+(new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse).x-x)/profileScale);
  },{signal:abort.signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,event=>{
    if(profileDrag?.id===event.pointerId)profileDrag=null;
  },{signal:abort.signal});
  root.addEventListener('keydown',event=>{
    const node=event.target.closest('[data-profile-node]');
    if(!node||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    const i=Number(node.dataset.profileNode);
    setProfileOffset(i,(skirt.profileOffsets?.[i]??0)+(event.key==='ArrowRight'?1:-1)*(event.shiftKey?5:1));
  },{signal:abort.signal});
  function mountHem(){
    hemEditor=mountHemEditor(root.querySelector('[data-hem-editor]'),skirt,patch=>{
      Object.assign(skirt,patch);
      for(const [key,value] of Object.entries(patch)){
        for(const input of root.querySelectorAll(`[data-range="${key}"],[data-param="${key}"]`))input.value=value;
        for(const input of root.querySelectorAll(`[data-skirt-option="${key}"]`))input.checked=input.value===value;
      }
      for(const row of root.querySelectorAll('[data-ellipse-only]'))row.hidden=skirt.hemShape!=='ellipse';
      syncDrape();paint();
    });
  }
  function refreshSkirtDrawer(){
    const scroll=root.querySelector('.xp-inspector-scroll'),top=scroll.scrollTop;
    selectedLayer=Math.min(selectedLayer,skirt.layers.length-1);
    const template=document.createElement('template');
    template.innerHTML=skirtDrawer({skirt,open:toolsOpen,page:drawerPage,selected:selectedLayer,paletteOptions,background:skirtBackground});
    hemEditor?.dispose();
    const person=scroll.querySelector('.xp-person');
    if(person)template.content.querySelector('.xp-person').replaceWith(person);
    scroll.replaceChildren(...template.content.querySelector('.xp-inspector-scroll').childNodes);
    mountHem();syncDrawer();paint();scroll.scrollTop=top;
    if(drawerPage==='layer')root.querySelector(`[data-select-layer="${selectedLayer}"]`).focus({preventScroll:true});
  }
  function paint(){drawProfile();syncLayerDrawing();hemEditor?.update(skirt);root.querySelectorAll('[data-strip]').forEach(c=>paintLayer(c.getContext('2d'),skirt.layers[Number(c.dataset.strip)],c.width,c.height));preview?.update(skirt);const canvas=root.querySelector('.xp-plan');if(!canvas||canvas.parentElement.hidden)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,1000,720);const ranges=layerRanges(skirt);skirt.layers.forEach((l,i)=>{const [a,b]=ranges[i],y=24+a*672,h=(b-a)*672;const temp=document.createElement('canvas');temp.width=940;temp.height=Math.ceil(h);paintLayer(temp.getContext('2d'),l,temp.width,temp.height);ctx.drawImage(temp,30,y,940,h);ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=1;for(let p=1;p<l.pleats;p++){const x=30+940*p/l.pleats;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+h);ctx.stroke();}ctx.strokeStyle='#243e38';ctx.strokeRect(30,y,940,h);});}
  async function paletteView(){
    if(drawing){
      const row=entries().find(r=>r.id===drawing&&r.payload?.schema==='ww-stripe-palette');
      if(row){palette=parsePalette(row.payload);paletteName=row.name;paletteId=row.id;}
      drawing=null;
    }
    frame('<div data-irisloom></div>');
    const hud=root.querySelector('.xp-hud');
    hud.querySelector('.xp-hud-shelf').remove();
    const host=root.querySelector('[data-irisloom]');
    try{
      const {mountIrisLoom}=await import('./irisloom/editor.js');
      if(disposed || !root.contains(host))return;
      const example=!initialLoomImage&&!paletteId&&!paletteName;
      if(example)paletteName='三幅彩条 · 中幅';
      closeLoom=mountIrisLoom(host,{palette,shelf,hud,example,sourceImage:initialLoomImage,sourceName,
        current:()=>({name:paletteName,id:paletteId,palette}),
        download:()=>download(paletteName+'.json',palette),
        importJSON:file=>importFile(file,true),
        save:(name,copy)=>{
          const id=copy?undefined:paletteId||undefined;
          if(id&&!shelf.list().some(r=>r.id===id&&r.payload?.schema==='ww-stripe-palette'))throw Error('原条带已移除，请另存一份。');
          const row=shelf.put({id,kind:'palette',name,payload:parsePalette(palette)});
          paletteId=row.id;paletteName=row.name;
        },
        open:(row,next,copy)=>{
          shelf.begin(copy?null:row.id);
          if(copy)shelf.use(row,true);
          paletteId=copy?null:row.id;
          paletteName=copy?row.name.slice(0,92)+' · 条带':row.name;
          palette=next;redraw();
        },
        onChange:next=>{palette=parsePalette(next);},
        onSource:name=>{if(!paletteId)paletteName=(name.startsWith('三幅彩条 · ')?name:name+' · 条带').slice(0,100)}});
      initialLoomImage=null;
    }catch(error){if(!disposed && root.contains(host))notice('IrisLoom 未能打开：'+error.message,true);}
  }
  function redraw(){const scrollTop=root.querySelector('.xp-inspector-scroll')?.scrollTop||0;generation++;closeLoom?.();closeLoom=null;hemEditor?.dispose();hemEditor=null;preview?.cleanup();preview=null;if(app==='home')home();else if(app==='gallery')import('./gallery.js').then(({mountGallery})=>{if(!disposed)mountGallery({root,frame,user,shelf,signal:abort.signal})});else if(app==='tape')import('./tape/editor.js').then(({mountTape})=>{if(!disposed)return mountTape({root,frame,shelf,drawing,signal:abort.signal,notice})}).catch(e=>notice(e.message,true));else if(app==='knots')import('./knots/editor.js').then(({mountKnots})=>{if(!disposed)mountKnots({root,frame,preset,shelf,signal:abort.signal,notice});});else if(app==='pattern')mountStudio({root,frame,shelf,drawing,preset,download,signal:abort.signal,notice});else if(app==='ribbon')mountRibbon({root,frame,shelf,drawing,preset,download,signal:abort.signal,notice});else if(app==='fabric-layout'||app==='chapan')import('./fabric-layout/editor.js').then(({mountLayout})=>{if(!disposed)mountLayout({root,frame,shelf,drawing,preset,download,signal:abort.signal,notice})}).catch(e=>notice(e.message,true));else if(app==='atles')import('./atles/editor.js').then(({mountAtles})=>{if(!disposed)mountAtles({root,frame,shelf,drawing,preset,download,signal:abort.signal,notice})});else if(app==='sansheng')mountSansheng({root,frame,shelf,drawing,preset,download,signal:abort.signal,notice});else if(app==='flat-cut')import('./flat-cut/editor.js').then(({mountCut})=>{if(!disposed)mountCut({root,frame,download,shelf,drawing,preset,signal:abort.signal,notice});});else if(app==='cut')cut();else if(app==='plaid')plaid();else if(app==='woodblock')mountWoodblock(root,frame,shelf);else if(app==='skirt')skirtView();else if(app==='material-lab')mountMaterialLab({root,frame,preset,shelf,drawing,signal:abort.signal,notice});else if(app==='beads')mountBeads({root,frame,shelf,drawing,preset,signal:abort.signal,notice});else if(app==='aigala')mountAigala({root,frame,shelf,drawing,preset,signal:abort.signal,notice});else if(app==='swatches')mountSwatches({root,frame,shelf,drawing,sourceImage,sourceName,signal:abort.signal,notice});else if(app==='palette')paletteView();else shelfView();const scroll=root.querySelector('.xp-inspector-scroll');if(scroll)scroll.scrollTop=scrollTop;}
  async function importFile(file,paletteOnly=false) {
    if(!file)return;
    if(paletteOnly&&!/\.json$/i.test(file.name))throw Error('请选择 JSON 条带文件。');
    if(file.size>6*1024*1024)throw Error('单个文件最多 6 MiB，请先导出精简文件。');
    let payload,kind='drawing',name=file.name.slice(0,100);
    if(/\.json$/i.test(file.name)){
      payload=JSON.parse(await file.text());
      if(!paletteOnly&&payload?.schema==='ww-tape'){payload=(await import('./tape/model.js')).parseTape(payload)}
      else if(!paletteOnly&&['ww-flat-cut-1','ww-flat-cut-2'].includes(payload?.schema)){
        const {readGraph}=await import('./flat-cut/graph.js');
        payload=readGraph(payload);
      }else if(!paletteOnly&&payload?.schema==='ww-node-recipe-v1'){
        if(payload.model==='woven-textile')throw Error('请在“织锦与邦典”对应图样页选择“载入配方”。');
        ({kind,name,payload}=unpackRecipe(payload));
      }else if(!paletteOnly&&recipeEditor(payload)&&!['palette','swatches'].includes(recipeEditor(payload))){
        ({kind,payload}=readRecipe(payload));
      }else if(payload?.schema==='ww-color-set'){
        if(paletteOnly)throw Error('请在抽屉导入色卡，再选择“新建等宽条带纹样”。');
        payload=parseColorSet(payload);
        kind='palette';
      }else if(paletteOnly||Array.isArray(payload)||payload?.stripes||payload?.stripes_data||payload?.swatches){
        const title=payload?.palette_meta?.title;
        if(typeof title==='string' && title.trim())name=title.trim().slice(0,100);
        payload=parsePalette(payload);
        kind='palette';
      }else if(payload?.schema==='ww-layered-skirt')payload=parseSkirt(payload);
      else if(payload?.schema==='ww-bead-weave')payload=parseWeave(payload);
      else if(payload?.schema==='ww-bead-strand')payload=parseStrand(payload);
      else if(payload?.schema==='ww-ethnic-pendant')payload=parseAigala(payload);
      else if(payload?.schema==='ww-workshop-backup'){
        shelf.restore(payload.entries);redraw();notice('备份已恢复到本机抽屉。');return;
      }
      if(kind==='palette' && name===file.name.slice(0,100))name=file.name.replace(/\.json$/i,'').slice(0,100);
    }else if(/\.(svg|png|jpe?g|webp)$/i.test(file.name)){
      const data=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(Error('图纸读取失败'));
        reader.readAsDataURL(file);
      });
      payload={schema:'ww-drawing-file',name:file.name,type:file.type||'application/octet-stream',data};
    }else throw Error('不支持这种文件，请选择图纸或 JSON 色卡。');
    if(paletteOnly){
      palette=payload;paletteName=name;paletteId=null;shelf.begin(null);
      redraw();
    }else{
      shelf.put({kind,name,payload});redraw();notice('已存入本机抽屉。');
    }
  }
  function setParam(input){
    const layer=input.closest('[data-layer]'),key=input.dataset.param||input.dataset.range;
    const owner=layer?skirt.layers[Number(layer.dataset.layer)]:skirt;
    const row=input.closest('.skirt-range'),slider=row.querySelector('[data-range]'),number=row.querySelector('[data-param]');
    let value=input.valueAsNumber;
    if(!Number.isFinite(value))value=key.startsWith('drape.')?effectiveDrape(skirt)[key.slice(6)]:owner[key]??Number(input.defaultValue);
    value=Math.max(Number(input.min),Math.min(Number(input.max),value));
    value=Number((Math.round(value/Number(input.step))*Number(input.step)).toFixed(5));
    if(key==='pleats'&&value>0&&value<8)value=input===slider&&owner.pleats===8?0:value<4&&input!==slider?0:8;
    number.value=slider.value=String(value);
    if(key.startsWith('drape.'))skirt.drape={...effectiveDrape(skirt),mode:'manual',[key.slice(6)]:value};
    else owner[key]=value;
    paint();
    syncDrape();
  }
  function syncDrape(){
    const values=effectiveDrape(skirt);
    for(const input of root.querySelectorAll('[data-param^="drape."],[data-range^="drape."]'))input.value=values[(input.dataset.range||input.dataset.param).slice(6)];
    const auto=root.querySelector('[data-auto-drape]');if(auto)auto.disabled=skirt.drape?.mode!=='manual';
  }
  function syncDrawer(){
    const studio=root.querySelector('.xp-studio'),drawer=studio.querySelector('.xp-inspector');
    studio.classList.toggle('tools-open',toolsOpen);
    studio.dataset.drawerPage=drawerPage;
    drawer.inert=!toolsOpen;
    drawer.querySelector('[data-save-label]').textContent=skirtId?'保存修改':'保存新图纸';
    drawer.querySelector('#xp-inspector-title').textContent=drawerPages[drawerPage];
    for(const button of studio.querySelectorAll('[data-bookmark]'))button.setAttribute('aria-expanded',String(toolsOpen&&button.dataset.bookmark===drawerPage));
    for(const section of drawer.querySelectorAll('[data-drawer-page]'))section.hidden=section.dataset.drawerPage!==drawerPage;
    drawer.querySelector('[data-layer-scope]').hidden=!['layer','pattern'].includes(drawerPage);
  }
  function toggleTools(){
    toolsOpen=!toolsOpen;syncDrawer();
    root.querySelector('[data-bookmark="'+drawerPage+'"]').focus({preventScroll:true});
  }
  function showPage(page){
    if(!Object.hasOwn(drawerPages,page))return;
    if(page==='person'&&viewMode!=='skirt')setView('skirt');
    toolsOpen=true;drawerPage=page;syncDrawer();
    root.querySelector('.xp-inspector-scroll').scrollTop=0;
  }
  root.addEventListener('skirt-layer-pick',event=>{
    const index=event.detail?.index;
    if(app==='skirt'&&Number.isInteger(index)&&index>=0&&index<skirt.layers.length){selectLayer(index);showPage('layer');}
  },{signal:abort.signal});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&toolsOpen&&app==='skirt'){e.preventDefault();toggleTools();}},{signal:abort.signal});
  root.addEventListener('input',e=>{
    if(e.target.hasAttribute('data-range'))setParam(e.target);
  },{signal:abort.signal});
  root.addEventListener('change',async e=>{if(e.target.closest('[data-irisloom]'))return;try{const target=e.target,layer=target.closest('[data-layer]'),index=Number(layer?.dataset.layer);if(target.name==='skirt-background'){skirtBackground=target.value;preview?.setBackground(skirtBackground);return;}if(target.matches('[data-import]')){await importFile(target.files[0]);return;}if(target.dataset.param||target.dataset.range)setParam(target);
    if(target.dataset.skirtOption){
      skirt[target.dataset.skirtOption]=target.value;
      if(target.dataset.skirtOption==='silhouette')delete skirt.profileOffsets;
      for(const row of root.querySelectorAll('[data-ellipse-only]'))row.hidden=skirt.hemShape!=='ellipse';
      paint();syncDrape();
    }
    if(target.dataset.stripeField){
      const field=target.dataset.stripeField,key=target.closest('[data-stripes]').dataset.stripes,row=Number(target.closest('[data-stripe]').dataset.stripe);
      if(!target.checkValidity()||target.value===''){target.reportValidity();return;}
      skirt.layers[index][key].stripes[row][field]=field==='weight'?target.valueAsNumber:target.value;
      clearPalettePick(layer,key);
      if(key==='palette'){layer.querySelector('[data-solid-color]').value=skirt.layers[index].palette.stripes[0].color;root.querySelector('[data-select-layer="'+index+'"] rect').setAttribute('fill',skirt.layers[index].palette.stripes[0].color);}
      paint();
    }
    if(target.hasAttribute('data-solid-color')){skirt.layers[index].palette=parsePalette([{color:target.value,weight:1}]);clearPalettePick(layer,'palette');refreshStripes(layer,skirt.layers[index],'palette');paint();root.querySelector('[data-select-layer="'+index+'"] rect').setAttribute('fill',target.value);}if(target.dataset.layerField){skirt.layers[index].direction=target.value;layer.querySelector('[data-trim-controls]').hidden=target.value!=='both';paint();}if(target.dataset.layerPalette&&target.value){const row=entries().find(r=>r.id===target.value);if(row){skirt.layers[index][target.dataset.layerPalette]=parsePalette(row.payload);shelf.use(row);}refreshStripes(layer,skirt.layers[index],target.dataset.layerPalette);paint();root.querySelector('[data-select-layer="'+index+'"] rect').setAttribute('fill',skirt.layers[index].palette.stripes[0].color);root.querySelector('[data-layer="'+index+'"] [data-solid-color]').value=skirt.layers[index].palette.stripes[0].color;}}catch(err){notice(err.message,true);}},{signal:abort.signal});
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('[data-irisloom]'))return;try{
    if(app==='skirt'&&b.matches('[data-print],[data-sync-print]')){
      const layer=skirt.layers[Number(b.closest('[data-layer]').dataset.layer)];
      if(b.hasAttribute('data-sync-print'))layer.syncPleats=!layer.syncPleats;
      else if(!b.dataset.print){delete layer.pattern;delete layer.syncPleats}
      else{
        const source=entries().find(row=>row.id===b.dataset.print);
        const pattern=parsePattern(source?.payload);shelf.use(source);
        if(!layer.pattern)layer.repeat=8;
        layer.pattern=pattern;
      }
      refreshSkirtDrawer();return;
    }
    if(b.dataset.pack){
      const row=entries().find(r=>r.id===b.dataset.pack);
      if(row)download(row.name+'.node.json',packRecipe(row));
      return;
    }
    if(b.dataset.action==='fullscreen'){
      if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});fullscreenOwned=false;}
      else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(()=>{if(disposed)document.exitFullscreen?.().catch(()=>{});else fullscreenOwned=true;}).catch(()=>notice('浏览器未允许全屏，当前仍可直接创作。'));
      else notice('当前浏览器不支持全屏。');
    }
    if(b.dataset.stripesFrom){
      const row=entries().find(entry=>entry.id===b.dataset.stripesFrom);
      const {colors}=parseColorSet(row?.payload);
      palette=parsePalette(colors.map(color=>({color,weight:1})));
      paletteName=row.name.slice(0,94)+' · 条带'; paletteId=null;
      onNavigate('palette');
    }
    if(b.dataset.selectLayer!==undefined)selectLayer(Number(b.dataset.selectLayer));
    if(b.dataset.viewMode)setView(b.dataset.viewMode);
    if(b.dataset.bookmark){if(toolsOpen&&drawerPage===b.dataset.bookmark)toggleTools();else showPage(b.dataset.bookmark);}
    if(b.dataset.action==='toggle-tools')toggleTools();
    if(b.hasAttribute('data-profile-reset')){delete skirt.profileOffsets;paint();}
    if(b.hasAttribute('data-auto-drape')){delete skirt.drape;paint();syncDrape();}
    if(b.matches('[data-add-stripe],[data-delete-stripe]')){
      const layer=b.closest('[data-layer]'),index=Number(layer.dataset.layer),key=b.closest('[data-stripes]').dataset.stripes;
      const stripes=skirt.layers[index][key].stripes;
      if(b.hasAttribute('data-add-stripe'))stripes.push({color:'#e6ddd5',weight:1});
      if(b.hasAttribute('data-delete-stripe')&&stripes.length>1)stripes.splice(Number(b.closest('[data-stripe]').dataset.stripe),1);
      refreshStripes(layer,skirt.layers[index],key);
      clearPalettePick(layer,key);
      layer.querySelector('[data-solid-color]').value=skirt.layers[index].palette.stripes[0].color;
      root.querySelector('[data-select-layer="'+index+'"] rect').setAttribute('fill',skirt.layers[index].palette.stripes[0].color);
      const rows=layer.querySelector(`[data-stripes="${key}"]`);
      const focus=b.hasAttribute('data-add-stripe')?'[data-stripe]:last-of-type [data-stripe-field=color]':'[data-add-stripe]';
      rows.querySelector(focus).focus();paint();
    }
    if(b.dataset.action==='seated'){seated=!seated;preview?.setSeated(seated);b.setAttribute('aria-pressed',String(seated));}
    if(b.dataset.action==='turntable'){turntable=!turntable;preview?.setTurntable(turntable);b.setAttribute('aria-pressed',String(turntable));}
    if(b.dataset.action==='reset-view')preview?.resetView();
    if(app==='skirt'&&Object.hasOwn(skirtPresets,b.dataset.preset)){newSkirt(b.dataset.preset);selectedLayer=1;drawerPage='layer';refreshSkirtDrawer();}
    if(b.dataset.action==='save-skirt')nameDrawing(root,abort.signal,skirtName,name=>{
      const row=shelf.put({id:skirtId||undefined,kind:'drawing',name,payload:parseSkirt(skirt)});
      skirtId=row.id;skirtName=row.name;syncDrawer();notice('图纸已保存到本机抽屉。');
    });
    if(b.dataset.action==='export-skirt')download(skirtName+'.json',skirt);if(b.dataset.action==='backup')download('工坊素材备份.json',{schema:'ww-workshop-backup',entries:shelf.list()});if(b.dataset.action==='export-svg')download(skirtName+'.svg',exportSkirtSvg(skirt),'image/svg+xml');if(b.dataset.action==='add-layer'&&skirt.layers.length<8){skirt.layers.splice(selectedLayer+1,0,structuredClone(skirt.layers[selectedLayer]));selectedLayer++;refreshSkirtDrawer();}if(b.dataset.removeLayer!==undefined&&skirt.layers.length>1){skirt.layers.splice(Number(b.dataset.removeLayer),1);refreshSkirtDrawer();}if(b.dataset.move!==undefined){const i=Number(b.dataset.move),j=i+Number(b.dataset.delta);[skirt.layers[i],skirt.layers[j]]=[skirt.layers[j],skirt.layers[i]];selectedLayer=j;refreshSkirtDrawer();}if(b.dataset.delete){shelf.remove(b.dataset.delete);shelfView();notice('已从本机抽屉移除。');}if(b.dataset.export){const row=entries().find(r=>r.id===b.dataset.export);if(row?.payload.schema==='ww-drawing-file'){const a=document.createElement('a');a.href=row.payload.data;a.download=row.payload.name;a.click();}else if(row)download(row.name+'.json',row.payload);}
    if(b.dataset.open){
      const row=entries().find(r=>r.id===b.dataset.open);
      if(!row)throw Error('抽屉中找不到这件作品。');
      const editor=recipeEditor(row.payload);
      if(row.payload?.schema==='ww-tape')onNavigate('tape?drawing='+encodeURIComponent(row.id));
      else if(['ww-flat-cut-1','ww-flat-cut-2'].includes(row.payload?.schema))onNavigate('flat-cut?drawing='+encodeURIComponent(row.id));
      else if(editor&&editor!=='palette')onNavigate(editor+'?drawing='+encodeURIComponent(row.id));
      else if(['ww-bead-strand','ww-bead-weave'].includes(row.payload?.schema))onNavigate('beads?drawing='+encodeURIComponent(row.id));
      else if(row.payload?.schema==='ww-ethnic-pendant')onNavigate('aigala?drawing='+encodeURIComponent(row.id));
      else if(row.kind==='palette'){palette=parsePalette(row.payload);paletteId=row.id;paletteName=row.name;onNavigate('palette');}
      else if(row.payload?.format==='weave-papercut')onNavigate('cut?drawing='+encodeURIComponent(row.id));
      else{skirt=parseSkirt(row.payload);skirtId=row.id;skirtName=row.name;onNavigate('skirt');}
    }
  }catch(err){notice(err.message,true);}},{signal:abort.signal});
  redraw();return {cleanup(){disposed=true;abort.abort();closeLoom?.();hemEditor?.dispose();preview?.cleanup();document.body.classList.remove('workshop-app');if(fullscreenOwned&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});}};
}
