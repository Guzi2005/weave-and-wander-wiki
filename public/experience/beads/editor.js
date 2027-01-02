import {defineNode,createNodeRegistry} from '../../library/node-contract.js';
import {parseBead} from './recipe.js';
import {isRocaille,rocailles} from './rocailles.js';
import {nameDrawing} from '../drawing-name.js';
import {beadWidth} from './mesh.js';
import {updatePose} from './recess.js';
import {canDisplayStrands,displayNecklace} from './bust-fit.js';
import {boardRenderer,boardSpec,movedSamples,presetSamples,sampleLayout,sampleTarget,strandSamples,takeSample,wellPoint} from './board.js';
import {animateDrop,landingPoints,toss} from './drop.js';
import {cordDrawing,cordMaterials,defaultCord,updateCordPath} from './cord.js';
import {sceneView,previewGallery} from './scene-view.js';
import {arrangeGallery} from './gallery.js';
import {frostPanel,frostMode,frostInput,syncFrost} from './frost-panel.js';
import {seedPanel,seedInput,syncSeed} from './seed-panel.js';
import {axisInput,bindAxes} from './parameter-axis.js';
import {craftPanel,craftChoice,craftInput,syncPalette} from './craft-panel.js';
import {hasDie} from './czech.js';
import {isCut,roundness} from './cuts.js';
import {catalogue,applyShape,loadLibrary,escapeText,asRecipe} from './library.js';
import {instantiate,newSeed,canVary,setRandomForm} from './materials.js';
import {SHAPES,MATERIALS,PRESETS,GEM_MATERIALS,GEM_KEYS,effectiveGemParams,MAX_LENGTH,MAX_BEADS,MAX_LAYERS,MAX_SIZE,MIN_SIZE,cordPath,cordPoint,layerViewBox,strandLayers,strandLayout,startingView,minimumLength,makePreset,presetIndex,parseStrand,strandDrawing,strandFrames,boardSamples,sampleFrames,sampleProjection,strandPose} from './model.js';
import {mountBeadDrag} from './drag.js';
import {PITCH} from './facets.js';
import {defaultTray,readTray,saveTray} from './tray.js';
import {beadIcon,studioMarkup,trayGroups,stamp} from './controls.js';

const layoutKey=({length,beads})=>JSON.stringify([length,beads]);
const presetDrawings=PRESETS.map((_,i)=>layoutKey(makePreset(i)));
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

// During an orbit the bead recipes do not change. Reuse the already shaded
// artwork, keeping the projected tangent, front-to-back order and hit areas.
function poseStrand(svg,strand,view){
  const {radius,positions}=strandLayout(strand,view);
  updateCordPath(svg,cordPath(radius,view.pitch,view.mode,view.track,positions));
  const pins=svg.querySelector('[data-apex-pins]');
  if(pins){
    const top=cordPoint(0,view.pitch,view.mode).y*radius,bottom=cordPoint(Math.PI,view.pitch,view.mode).y*radius;
    const [a,b,c,d]=pins.children;
    a.setAttribute('cy',top-12);b.setAttribute('y1',top-9.4);b.setAttribute('y2',top-5);
    c.setAttribute('cy',bottom+12);d.setAttribute('y1',bottom+9.4);d.setAttribute('y2',bottom+5);
  }
  const shadows=svg.querySelectorAll('[data-bead-shadow]');
  const nodes=[...svg.querySelectorAll('[data-pose]')];
  const cos=Math.cos(view.pitch);
  for(const node of nodes){
    const i=+node.dataset.pose,{angle,scale}=positions[i];
    const rotation=Math.atan2(Math.sin(angle)*cos,Math.cos(angle))*180/Math.PI-Number(node.dataset.tangent);
    updatePose(node,shadows[i],strandPose(positions[i],view.track,view.pitch,beadWidth(strand.beads[i]),view.environment==='flat',rotation));
    node.lastElementChild.setAttribute('transform',`scale(${scale}) rotate(${rotation})`);
  }
  if(view.track)return; // Shared depth ordering also includes stock and other strands.
  nodes.sort((a,b)=>positions[a.dataset.pose].depth-positions[b.dataset.pose].depth);
  let next=null;
  for(let i=nodes.length-1;i>=0;i--){
    if(nodes[i].nextElementSibling!==next)svg.insertBefore(nodes[i],next);
    next=nodes[i];
  }
}

import {mountWeave} from './weave-editor.js';
export const beadNodes=createNodeRegistry([
  defineNode({id:'bead-strand',mount:mountStrand,recipe:{schema:'ww-bead-strand',version:1,read:parseStrand,write:parseStrand}}),
  defineNode({id:'bead-weave',mount:mountWeave})
]);

export function mountBeads({root,frame,shelf,drawing,signal,notice,preset=null}){
  const woven=drawing && shelf.list().find(row=>row.id===drawing && row.payload?.schema==='ww-bead-weave');
  const weave=woven||preset==='weave'||preset==='sylianka';
  const node=beadNodes.get(weave?'bead-weave':'bead-strand');
  return node.create({frame,shelf,drawing,notice,preset,entry:woven,museum:preset==='sylianka'}).mount({root,signal});
}

function mountStrand({root,frame,shelf,drawing,signal,notice,preset,recipe}){
  const start=Math.max(0,presetIndex(preset));
  let strand=makePreset(start),name=PRESETS[start].name,id,tray;
  if(drawing){
    try{
      const entry=shelf.list().find(row=>row.id===drawing);
      if(!entry)throw Error('抽屉中找不到这份串珠图纸。');
      strand=recipe.read(entry.payload);name=entry.name;id=entry.id;
    }catch(error){frame('<a href="#/experience/beads">新建串珠图纸</a>');notice(error.message,true);return;}
  }
  let trayError=false;
  try{tray=readTray(localStorage);}catch{tray=defaultTray();trayError=true;}
  let state={boardBeads:strand.boardBeads?.filter(p=>p.used===undefined)??[],layers:strandLayers(strand),index:strand.activeLayer??0,mode:strand.mode??'bracelet',
    pinApex:Boolean(strand.pinApex),board:strand.board??'none',environment:strand.environment??'studio',matColor:strand.matColor??'#eeeee6',name,tray,selected:-1,slot:'free'};
  const current=()=>state.layers[state.index];
  function stockForPreset(layer,mode,board,layers=state.layers.map((s,i)=>i===state.index?layer:s)){
    return presetSamples(boardSpec(layers,mode,board,strandLayout),layer.beads,state.boardBeads,MAX_BEADS);
  }
  if(!drawing)state.boardBeads=stockForPreset(current(),state.mode,state.board);
  function design(){
    const [first,...layers]=state.layers;
    return {schema:'ww-bead-strand',version:1,...first,layers,activeLayer:state.index,
      mode:state.mode,...(state.mode==='necklace'&&state.pinApex?{pinApex:true}:{}),
      ...(state.boardBeads.length?{boardBeads:state.boardBeads}:{}),
      ...(state.board==='none'?{}:{board:state.board}),environment:state.environment,matColor:state.matColor};
  }
  let focused=-1,dye=null,moving=false;const layerCache=new WeakMap();
  const past=[],future=[];
  let page='detail',liveSize=null,liveGem=null,renderedMaterial,renderedFree,renderedShapeKey;

  let view={...startingView(strand),zoom:1,panX:0,panY:0},ringFrame=0,renderedStrand,renderedViewKey,renderedTray;
  let library,items=catalogue(),classics=[],trayView=tray,requestId=0;
  const privateFinishes=new WeakSet();
  frame(studioMarkup());
  const ui=root.querySelector('.bead-studio'),get=s=>ui.querySelector(s);
  const ring=get('[data-ring]'),stage=get('.bead-board-center'),sizeInput=get('[data-bead-field=size]');
  const refineScene=sceneView(stage,signal);
  const action=key=>get(`[data-bead-action="${key}"]`);
  const menu=get('.bead-context'),resetMenu=get('[data-context-reset]');
  function dismissMenu(){menu.hidden=true;}
  ui.addEventListener('contextmenu',event=>{
    event.preventDefault();
    menu.hidden=false;
    const rect=ui.getBoundingClientRect();
    menu.style.left=clamp(event.clientX-rect.left,5,rect.width-menu.offsetWidth-5)+'px';
    menu.style.top=clamp(event.clientY-rect.top,5,rect.height-menu.offsetHeight-5)+'px';
    resetMenu.focus({preventScroll:true});
  },{signal});
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))dismissMenu();},{signal,capture:true});
  for(const type of ['resize','blur','wheel'])window.addEventListener(type,dismissMenu,{signal,passive:true});
  menu.addEventListener('focusout',dismissMenu,{signal});
  resetMenu.addEventListener('click',()=>{
    dismissMenu();action('reset-view').click();ring.focus({preventScroll:true});
  },{signal});
  let cameraDialog;
  function tryOn(){
    if(cameraDialog||!state.layers.some(s=>s.beads.length))return;
    const dialog=document.createElement('dialog'),camera=document.createElement('iframe');
    cameraDialog=dialog;dialog.className='bead-camera-dialog';
    camera.title=state.mode==='necklace'?'项链试戴':'手串试戴';camera.allow='camera';camera.src='/experience/beads/try-on/';
    dialog.setAttribute('aria-label',camera.title);
    const events=new AbortController();
    function close(){
      events.abort();signal.removeEventListener('abort',close);
      dialog.close();dialog.remove();cameraDialog=null;
    }
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==camera.contentWindow)return;
      if(event.data==='beads:ready')camera.contentWindow.postMessage({type:'beads:strand',strand:design()},location.origin);
      if(event.data==='beads:close')close();
    },{signal:events.signal});
    signal.addEventListener('abort',close,{once:true});
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.append(camera);document.body.append(dialog);dialog.showModal();
  }
  const currentSlot=()=>state.tray.find(s=>s.key===state.slot);
  const free=()=>state.tray[0].bead;
  const placed=()=>state.selected>=0;
  const brush=()=>placed()?current().beads[state.selected]:free();
  const freeTray=bead=>state.tray.map(s=>s.key==='free'?{...s,bead:{...bead}}:s);
  const pickGem=bead=>Object.fromEntries(GEM_KEYS.filter(k=>bead[k]!==undefined).map(k=>[k,bead[k]]));
  function apply(patch,{record=true,typing=false}={}){
    if(record){past.push(state);if(past.length>60)past.shift();future.length=0;}
    const old=state;
    if(patch.strand){
      const {strand,...rest}=patch;
      patch={...rest,layers:state.layers.map((s,i)=>i===state.index?strand:s)};
    }
    state={...state,...patch};
    if(state.index!==old.index||state.mode!==old.mode||state.selected!==focused)focused=-1;
    if(state.mode!==old.mode)view={...view,zoom:1,panX:0,panY:0};
    if(state.mode!==view.mode||state.environment!==view.environment||Boolean(state.pinApex)!==Boolean(view.pinApex))
      view={...view,mode:state.mode,environment:state.environment,pinApex:Boolean(state.pinApex)};
    notice('');
    // Choosing a private preset must not copy it into the device-wide free slot.
    if(old.tray!==state.tray){
      try{saveTray(localStorage,old.tray,privateFinishes.has(free().finish)?[old.tray[0],...state.tray.slice(1)]:state.tray);}
      catch{notice('本次珠盘修改只保存在当前页面，浏览器存储不可用。',true);}
    }
    draw(typing);
  }
  function history(redo){
    liveSize=null;liveGem=null;
    const from=redo?future:past,to=redo?past:future;
    if(!from.length)return;
    to.push(state);apply(from.pop(),{record:false});
  }
  const previewPresets=previewGallery(ui,signal,()=>page==='design');
  function showPage(next){
    page=next;
    if(page==='tray')syncCurrentBin();
    action('lab').hidden=page!=='detail';
    scheduleThumbnails();
    if(page==='design'){
      arrangeGallery(get('.bead-presets'));
      requestAnimationFrame(previewPresets);
    }
    scheduleRing();
    get('[data-panel-name]').textContent=({tray:'珠盘',detail:'样珠',design:'穿绳',environment:'环境与渲染'})[page]??'';
    ui.classList.toggle('bead-open',!!page);
    get('.bead-panel').hidden=!page;
    if(page!=='detail')dye=null;
    action('dye').setAttribute('aria-pressed',String(dye!==null));
    stage.classList.toggle('bead-painting',dye!==null);
    ui.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==page);
    ui.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.page===page)));
    get('.bead-panel-scroll').scrollTop=0;
  }
  const viewKey=v=>`${Number(v.yaw).toFixed(5)}:${Number(v.pitch).toFixed(5)}:${v.mode}:${v.environment}:${Boolean(v.pinApex)}:${v.track?.scale}:${v.track?.dy}:${v.track?.surface.k}`;
  // The depth worker shades the exact zoomed crop. Avoid rebuilding all
  // SVG images at the 2x threshold except on the vector-only fallback.
  const ringKey=()=>viewKey(view)+':'+focused+':'+((state.environment==='flat'||!refineScene.available?.())&&view.zoom>=2);
  const boardKey=()=>[state.mode,state.environment,view.pitch,state.board,renderBoard.surface()?.k].join(':');
  const ringOptions=()=>({prefix:'bead-ring',interactive:true,selected:placed()?state.selected:-1,focused,...view});
  let refineFrame=0;
  function* refineView(){
    ring.innerHTML=yield* strandFrames(current(),ringOptions());
    orderScene();
    renderedViewKey=ringKey();
    yield;
    if(focused>=0){queueScene();return;}
    if(state.board!=='none'){
      base.querySelector('[data-board-samples]').innerHTML=yield* sampleFrames(samples,view.pitch,state.environment,true,renderBoard.surface());
      sampleKey=boardKey();
      orderScene();
      yield;
      drawBoard();
      yield;
    }
    for(const [i,layer] of state.layers.entries()){
      if(i===state.index)continue;
      const entry=layerCache.get(layer);
      const other={...view,track:trackAt(i)};
      entry.node.innerHTML=yield* strandFrames(layer,{prefix:'stack-'+i,...other});
      entry.viewKey=viewKey(other);
      orderScene();
      yield;
    }
    queueScene();
  }
  function finishOrbit(){
    if(!moving)return;
    cancelAnimationFrame(ringFrame);ringFrame=0;
    drawRing(); // Apply the final pointer position before the first batch.
    moving=false;
    if(!view.track&&state.environment!=='flat'&&queueScene()){
      renderedViewKey=ringKey();
      for(const [i,layer] of state.layers.entries()){
        if(i!==state.index&&layerCache.has(layer))layerCache.get(layer).viewKey=viewKey(view);
      }
      return;
    }
    const steps=refineView();
    function batch(){
      if(!stage.classList.contains('bead-dragging')){
        const end=performance.now()+7;
        do{
          if(steps.next().done){refineFrame=0;return;}
        }while(performance.now()<end);
      }
      refineFrame=requestAnimationFrame(batch);
    }
    refineFrame=requestAnimationFrame(batch);
  }
  function scheduleRing(){
    if(!ringFrame)ringFrame=requestAnimationFrame(()=>{
      ringFrame=0;
      if(moving&&!view.track&&focused<0&&renderedStrand===current()){
        cancelAnimationFrame(refineFrame);refineFrame=0;
        if(queueScene())return;
      }
      drawRing();
    });
  }
  function zoomedViewBox(baseBox){
    const [bx,by,bw,bh]=baseBox.split(' ').map(Number);
    const point=focused>=0?strandLayout(current(),view).positions[focused]:null;
    const span=point?clamp(point.scale*42,10,120):0;
    const w=(span||bw)/view.zoom,h=(span||bh)/view.zoom;
    const frame=get('.bead-viewport').getBoundingClientRect(),rect=stage.getBoundingClientRect();
    const units=Math.max(w/Math.max(1,frame.width),h/Math.max(1,frame.height));
    const cx=(point?.x??bx+bw/2)+view.panX*bw;
    const cy=(point?.y??by+bh/2)+view.panY*bh;
    return [cx-(frame.left+frame.width/2-rect.left)*units,cy-(frame.top+frame.height/2-rect.top)*units,
      rect.width*units,rect.height*units].join(' ');
  }
  const base=get('[data-board-base]'),surface=base.querySelector('foreignObject');
  const renderBoard=boardRenderer(surface.querySelector('canvas'),cordPoint,signal,()=>{
    if(!stage.classList.contains('bead-dragging')&&!moving)scheduleRing();
  });
  const trackAt=i=>state.board!=='none'&&focused<0&&boardSpecNow?
    {...boardSpecNow.tracks[i],surface:renderBoard.surface()}:undefined;
  const layerBox=index=>layerViewBox(state.layers,index,state.mode,state.board);
  let sampleLayers,sampleKey,sampleBeads,boardSpecNow,samples=[];
  function addSample(bead,positions,fall,from=-1){
    for(const {well,u,v} of positions){
      const entry={well,u,v,bead},next=[...state.boardBeads,entry];
      if(next.length>MAX_BEADS)break;
      const landed=sampleLayout(boardSpecNow,next).find(p=>p.entry===entry);
      if(!landed)continue;
      entry.u=landed.u;entry.v=landed.v;
      if(fall)toss(entry);
      const patch={boardBeads:next,selected:-1,slot:'free'};
      if(from>=0)patch.strand={...current(),beads:current().beads.filter((_,i)=>i!==from)};
      apply(patch);
      return;
    }
    notice('底座中没有足够空间。',true);
  }
  function deposit(x,y,bead,from){
    if(!boardSpecNow||base.style.display==='none')return false;
    const point=new DOMPoint(x,y).matrixTransform(base.getScreenCTM().inverse());
    const position=wellPoint(boardSpecNow,view.pitch,point);
    if(!position)return false;
    addSample(bead,[position],false,from);
    return true;
  }
  function dragSample(node){
    const sample=samples[+node.dataset.boardSample],start=new DOMPoint().matrixTransform(node.getScreenCTM());
    const inverse=base.getScreenCTM().inverse(),shadow=base.querySelector('[data-sample-shadows]').children[+node.dataset.boardSample];
    let target;
    function preview(position){
      updatePose(node,shadow,sampleProjection({...sample,...position},view.pitch,renderBoard.surface()));
      orderScene();
    }
    return {
      move(dx,dy){
        const point=new DOMPoint(start.x+dx,start.y+dy).matrixTransform(inverse);
        const hit=sampleTarget(boardSpecNow,view.pitch,point,samples,sample);
        if(hit){target=hit;preview(hit);}
      },
      cancel(){preview(sample);},
      finish(){
        if(!target||Math.hypot(target.x-sample.x,target.y-sample.y)<.01){preview(sample);return;}
        const next=movedSamples(state.boardBeads,samples,sample,target);
        if(next.length>MAX_BEADS){preview(sample);notice('底座中没有足够空间。',true);return;}
        apply({boardBeads:next});
      }
    };
  }
  const stopDrops=new Set();
  function queueScene(){
    return refineScene({state,view,ring,base,focused,moving,stock:samples,tracks:boardSpecNow?.tracks,
      other:i=>layerCache.get(state.layers[i]).node,board:surface.querySelector('canvas').boardDepth});
  }
  // Keep the original transforms in each layer's local coordinate system.
  // SVG instances share its artwork, clips and animation in one depth order.
  function orderScene(){
    if(!view.track)return;
    const nodes=[...ring.querySelectorAll('[data-pose]')];
    const refs=new Map([...ring.querySelectorAll('use[data-source]')].map(n=>[n.dataset.source,n]));
    function include(group,prefix,scale,dy){
      if(!group)return;
      const transform=`translate(0 ${(dy-view.track.dy)/view.track.scale}) scale(${scale/view.track.scale})`;
      for(const source of group.children){
        const id=prefix+(source.dataset.boardSample??source.dataset.pose);
        if(source.id!==id)source.id=id;
        let ref=refs.get(id);
        if(!ref){
          ref=document.createElementNS(ring.namespaceURI,'use');
          ref.dataset.source=id;ref.setAttribute('href','#'+id);
        }
        refs.delete(id);
        if(ref.getAttribute('transform')!==transform)ref.setAttribute('transform',transform);
        ref.dataset.depth=source.hasAttribute('data-falling')?'Infinity':source.dataset.depth;
        nodes.push(ref);
      }
    }
    include(base.querySelector('[data-stock-source]'),'well-stock-',1,0);
    for(const [i,layer] of state.layers.entries()){
      if(i===state.index)continue;
      const t=boardSpecNow.tracks[i];
      include(layerCache.get(layer)?.node.querySelector('[data-stock-source]'),'strand-'+i+'-',t.scale,t.dy);
    }
    for(const node of refs.values())node.remove();
    nodes.sort((a,b)=>a.dataset.depth-b.dataset.depth);
    let next=null;
    for(let i=nodes.length-1;i>=0;i--){
      if(nodes[i].parentNode!==ring||nodes[i].nextElementSibling!==next)ring.insertBefore(nodes[i],next);
      next=nodes[i];
    }
  }
  function drawBoard(){
    const enabled=state.board!=='none'&&focused<0;
    base.style.display=enabled?'':'none';
    if(!enabled)return;
    base.setAttribute('viewBox',zoomedViewBox(layerBox(-1)));
    const spec=moving&&boardSpecNow?boardSpecNow:boardSpec(state.layers,state.mode,state.board,strandLayout);
    boardSpecNow=spec;
    const bounds=renderBoard(spec,view.pitch,moving);
    const container=base.querySelector('[data-board-samples]');
    const key=boardKey();
    const shadows=container.querySelector('[data-sample-shadows]');
    if(moving&&sampleLayers===state.layers&&shadows){
      for(const stop of stopDrops)stop();
      stopDrops.clear();
      const nodes=container.querySelectorAll('[data-board-sample]');
      for(const node of nodes){
        const i=+node.dataset.boardSample;
        updatePose(node,shadows.children[i],sampleProjection(samples[i],view.pitch,renderBoard.surface()));
      }
      sampleKey=null;
      return;
    }
    if(sampleLayers!==state.layers||sampleKey!==key||sampleBeads!==state.boardBeads){
      sampleBeads=state.boardBeads;
      samples=sampleLayout(spec,sampleBeads);
      container.innerHTML=boardSamples(samples,view.pitch,state.environment,true,renderBoard.surface());
      stopDrops.clear();
      const shade=container.querySelector('[data-sample-shadows]');
      if(shade)for(const node of container.querySelectorAll('[data-loose]')){
        const i=+node.dataset.boardSample;
        const stop=animateDrop(base,node,shade.children[i],samples[i].entry,state.board,()=>{
          orderScene();
          if(!moving)scheduleRing();
        });
        if(stop)stopDrops.add(stop);
      }
      sampleLayers=state.layers;sampleKey=key;
    }
    for(const [attr,value] of Object.entries(bounds))surface.setAttribute(attr,value);
  }
  function drawBackdrop(){
    const container=get('[data-other-layers]');
    const nodes=[];
    if(focused<0)state.layers.forEach((layer,i)=>{
      if(i===state.index)return;
      const other={...view,track:trackAt(i)},key=viewKey(other);
      let entry=layerCache.get(layer);
      if(moving&&entry&&entry.index===i){
        poseStrand(entry.node,layer,other);
        entry.viewKey=null;
      }else if(!entry||entry.viewKey!==key||entry.index!==i){
        const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
        node.innerHTML=strandDrawing(layer,{prefix:'stack-'+i,moving,...other});
        entry={node,viewKey:key,index:i};layerCache.set(layer,entry);
      }
      entry.node.setAttribute('viewBox',zoomedViewBox(layerBox(i)));nodes.push(entry.node);
    });
    if(nodes.length!==container.children.length||nodes.some((n,i)=>container.children[i]!==n))container.replaceChildren(...nodes);
  }
  function drawRing(resizing=false){
    cancelAnimationFrame(refineFrame);refineFrame=0;
    if(!resizing)drawBoard();
    view={...view,track:trackAt(state.index)};
    drawBackdrop();
    const baseBox=layerBox(state.index);
    const box=zoomedViewBox(baseBox);
    ring.setAttribute('viewBox',box);
    action('unfocus').hidden=focused<0;
    const isNecklace=state.mode==='necklace';
    action('pin-apex').hidden=!isNecklace;
    action('pin-apex').setAttribute('aria-pressed',String(isNecklace&&state.pinApex));
    get('[data-pin-row]').hidden=!isNecklace;
    get('[data-pin-apex]').checked=Boolean(state.pinApex);
    get('[data-zoom-readout]').textContent=focused>=0&&view.zoom<=1.01?'聚焦':Math.round(view.zoom*100)+'%';
    action('zoom-out').disabled=view.zoom<=.451;
    action('zoom-in').disabled=view.zoom>=11.99;
    const selected=placed()?state.selected:-1;
    const key=ringKey();
    if(resizing||(moving&&renderedStrand===current())){
      poseStrand(ring,current(),view);
      renderedViewKey=null;
    }else if(renderedStrand!==current()||renderedViewKey!==key){
      ring.innerHTML=strandDrawing(current(),ringOptions());
      renderedStrand=current();renderedViewKey=key;
    }else{
      ring.querySelector('[data-selected]')?.removeAttribute('data-selected');
      ring.querySelector(`[data-ring-bead="${selected}"]`)?.setAttribute('data-selected','');
    }
    orderScene();
    queueScene();
  }
  function refreshCatalogue(){
    pending.clear();
    items=catalogue(library);
    let saved=[];
    try{saved=shelf.list();}catch(e){notice(e.message,true);}
    const local=saved.filter(r=>r.payload?.schema==='ww-bead-material').flatMap(r=>{
      try{return [{id:r.id,name:r.name,bead:asRecipe(parseBead(r.payload.bead))}];}
      catch{return [];}
    });
    items.mine=[...items.mine,...local];
    get('.bead-shapes').innerHTML=items.shapes.map(({id,name,shape},i)=>
      (isRocaille(shape)&&!isRocaille(items.shapes[i-1]?.shape)?'<small class="bead-cut-title">PRECIOSA Rocailles</small>':'')+
      (hasDie(shape)&&!hasDie(items.shapes[i-1]?.shape)?'<small class="bead-cut-title">捷克压制珠</small>':'')+
      (isCut(shape)&&!isCut(items.shapes[i-1]?.shape)?'<small class="bead-cut-title">宝石切型</small>':'')+
      `<button data-choice="shape" data-form="${id}" value="${shape}" title="${escapeText(name)}${isRocaille(shape)?' · '+rocailles[shape].original:''}" aria-label="${escapeText(name)}"></button>`).join('');
    renderedTray=renderedShapeKey=renderedMaterial=null;
    action('more-shapes').hidden=items.shapes.length<=12;
  }
  async function refreshLibrary(){
    const request=++requestId;
    try{
      const next=await loadLibrary(signal);
      if(signal.aborted||request!==requestId||JSON.stringify(next)===JSON.stringify(library))return;
      for(const row of next.mine?.items??[])if(row.bead.finish)privateFinishes.add(row.bead.finish);
      library=next;refreshCatalogue();draw();
    }catch{if(!signal.aborted)notice('珠库暂不可用，当前显示内置样珠。',true);}
  }
  const frost=get('[data-frost-panel]');
  let editingFrost=null,frostEnabled;
  function showFrost(bead){
    if(frostEnabled!==!!bead.frosted){
      frostEnabled=!!bead.frosted;
      frost.innerHTML=frostPanel(bead);
      if(frostEnabled)frost.parentElement.open=true;
    }
    syncFrost(frost,bead);
  }
  bindAxes(frost,signal);
  frost.addEventListener('input',({target:input})=>{
    const target=axisInput(input);
    if(!target)return;
    const before=brush(),updated=frostInput(before,target);
    // Transmission edits clone the graph. Retain the original preset's storage scope.
    if(privateFinishes.has(before.finish))privateFinishes.add(updated.finish);
    const record=editingFrost!==target;
    editingFrost=target;
    if(placed()){
      const beads=current().beads.slice();beads[state.selected]=updated;
      apply({strand:{...current(),beads}},{record});
    }else apply({tray:freeTray(updated),slot:'free'},{record});
  },{signal});
  for(const type of ['change','focusout'])frost.addEventListener(type,()=>{editingFrost=null;},{signal});
  const craft=get('[data-craft]');
  let editingCraft=null,shownCraft;
  function showCraft(bead){
    if(editingCraft||bead===shownCraft)return;
    const details=craft.querySelector('details');
    const open=details?.open||((bead.czech&&!shownCraft?.czech)||hasDie(bead.shape)&&bead.shape!==shownCraft?.shape);
    craft.innerHTML=`<details ${open?'open':''}><summary>捷克珠 · 压模与工艺</summary>${craftPanel(bead)}</details>`;
    shownCraft=bead;
  }
  craft.addEventListener('input',({target})=>{
    const updated=craftInput(brush(),target);
    if(!updated)return;
    const record=editingCraft!==target;
    editingCraft=target;
    syncPalette(craft,updated);
    if(placed()){
      const beads=current().beads.slice();beads[state.selected]=updated;
      apply({strand:{...current(),beads}},{record});
    }else apply({tray:freeTray(updated),slot:'free'},{record});
  },{signal});
  craft.addEventListener('focusout',({target})=>{
    if(!target.dataset.czField)return;
    editingCraft=null;
    if(!target.value||!target.validity.valid){shownCraft=null;showCraft(brush());}
  },{signal});
  craft.addEventListener('change',({target})=>{
    if(!target.dataset.czField)return;
    editingCraft=null;
    if(brush().czech&&craft.querySelector('[data-cz=switch][aria-pressed=false]'))showCraft(brush());
  },{signal});
  const seedPanelEl=get('[data-seed-panel]');
  let editingSeed=null;
  function showSeed(bead){
    if(bead.shape!=='seed'){seedPanelEl.hidden=true;seedPanelEl.dataset.open='';return;}
    if(seedPanelEl.dataset.open!=='1'){
      seedPanelEl.innerHTML=seedPanel(bead);
      seedPanelEl.dataset.open='1';
    }
    seedPanelEl.hidden=false;
    syncSeed(seedPanelEl,bead);
  }
  bindAxes(seedPanelEl,signal);
  seedPanelEl.addEventListener('input',({target})=>{
    const t=axisInput(target);
    if(!t?.dataset.seedField)return;
    const before=brush(),updated=seedInput(before,t);
    if(privateFinishes.has(before.finish)&&updated.finish)privateFinishes.add(updated.finish);
    const record=editingSeed!==t;
    editingSeed=t;
    if(placed()){
      const beads=current().beads.slice();beads[state.selected]=updated;
      apply({strand:{...current(),beads}},{record});
    }else apply({tray:freeTray(updated),slot:'free'},{record});
  },{signal});
  for(const type of ['change','focusout'])seedPanelEl.addEventListener(type,()=>{
    editingSeed=null;
    syncSeed(seedPanelEl,brush());
  },{signal});
  // Changing a material can invalidate dozens of thumbnails. Only finish
  // the latest batch, and leave the whole frame to direct manipulation.
  const pending=new Map(),binPending=new Map();
  let thumbnailFrame=0;
  function renderThumbnails(){
    thumbnailFrame=0;
    if(signal.aborted||!['detail','tray'].includes(page))return;
    const queue=page==='tray'?binPending:pending;
    const end=performance.now()+6;
    if(!moving&&!refineFrame)for(const [btn,recipe] of queue){
      queue.delete(btn);
      if(!btn.isConnected)continue;
      const id=queue===binPending?'in-use-'+btn.parentElement.dataset.currentSample:
        btn.dataset.form?'bead-choice-'+btn.dataset.form:'classic-'+btn.dataset.classic;
      btn.innerHTML=stamp(recipe,id,1,state.environment);
      if(performance.now()>=end)break;
    }
    scheduleThumbnails();
  }
  function scheduleThumbnails(){
    if(!thumbnailFrame&&(page==='detail'&&pending.size||page==='tray'&&binPending.size))
      thumbnailFrame=requestAnimationFrame(renderThumbnails);
  }
  function previewShapes(bead,color,formId){
    const recipe={material:bead.material,color,finish:bead.finish,...pickGem(bead)};
    const buttons=ui.querySelectorAll('.bead-shapes button[data-choice="shape"]');
    buttons.forEach((btn,i)=>{
      pending.delete(btn);
      if(i<12||btn.parentElement.classList.contains('expanded')||btn.dataset.form===formId)
        pending.set(btn,applyShape(recipe,items.shapes[i]));
    });
  }
  const currentList=get('[data-current-list]');
  let currentRows=[],binBeads,binEnvironment;
  function syncCurrentBin(){
    if(binBeads===current().beads&&binEnvironment===state.environment)return;
    binBeads=current().beads;binEnvironment=state.environment;
    currentRows=strandSamples(binBeads);
    get('[data-current-bin]').hidden=!currentRows.length;
    binPending.clear();
    currentList.innerHTML=currentRows.map(({bead,count},i)=>{
      const label=`${MATERIALS[bead.material]} · ${SHAPES[bead.shape]} · ${bead.size} mm · ${count} 颗`;
      return `<button data-current-sample="${i}" aria-label="${label}" title="${label}"><span data-current-art></span><span>×${count}</span></button>`;
    }).join('');
    currentList.querySelectorAll('[data-current-art]').forEach((node,i)=>binPending.set(node,currentRows[i].bead));
  }
  function draw(typing=false){
    drawRing(typing&&placed());
    if(page==='tray')syncCurrentBin();
    const {beads,length}=current(),bead=brush(),slot=placed()?null:currentSlot();
    action('bust').hidden=!canDisplayStrands(state);
    action('try-on').disabled=!state.layers.some(s=>s.beads.length);
    const picker=get('[data-layer-choice]');
    if(picker.children.length!==state.layers.length)
      picker.innerHTML=state.layers.map((_,i)=>`<button data-layer="${i}" aria-label="第 ${i+1} 串">${i+1}</button>`).join('');
    for(const el of picker.children)el.setAttribute('aria-pressed',String(Number(el.dataset.layer)===state.index));
    action('add-layer').disabled=state.layers.length>=MAX_LAYERS;
    action('remove-layer').disabled=state.layers.length===1;
    ui.style.setProperty('--mat',state.matColor);
    ui.classList.toggle('custom-mat',state.matColor!=='#eeeee6');
    get('[data-mat-color]').value=state.matColor;
    for(const b of ui.querySelectorAll('[data-board]'))b.setAttribute('aria-pressed',String(b.dataset.board===state.board));
    for(const b of ui.querySelectorAll('[data-light]'))b.setAttribute('aria-pressed',String(b.dataset.light===state.environment));
    for(const b of ui.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode));
    if(action('modes').dataset.current!==state.mode){
      action('modes').dataset.current=state.mode;action('modes').innerHTML=beadIcon(state.mode);
    }
    action('dye').setAttribute('aria-pressed',String(dye!==null));
    stage.classList.toggle('bead-painting',dye!==null);
    if(ui.dataset.light!==state.environment){renderedFree=null;renderedMaterial=null;renderedShapeKey=null;ui.dataset.light=state.environment;}

    const activeColor=dye??bead.color;
    const formId=bead.form?.id??'base-'+(bead.shape==='facet'?'round':bead.shape);
    const gem=effectiveGemParams(bead);
    const shapeKey=[formId,activeColor,bead.material,JSON.stringify(bead.finish),state.environment,...GEM_KEYS.map(k=>gem[k])].join('/');
    if(renderedShapeKey!==shapeKey){
      previewShapes(bead,activeColor,formId);
      renderedShapeKey=shapeKey;
    }

    if(renderedFree!==free()){
      action('free').innerHTML=stamp(free(),'free-preview',Math.min(1.2,.56+free().size/35),state.environment);renderedFree=free();
    }
    const label=state.board!=='none'?'轻点落入凹槽，长按拖入珠串':placed()?'用自由珠替换选中珠子':'添加自由珠';
    action('free').title=label;action('free').setAttribute('aria-label',label);
    action('free').setAttribute('aria-pressed',String(!placed()));
    if(renderedTray!==state.tray){
      // The free slot changes during editing but is not a tray tile.
      if(!renderedTray||renderedTray.length!==state.tray.length||state.tray.some((s,i)=>i>0&&s!==renderedTray[i]))
      {
        const overrides=new Set(library?.site.items.map(item=>item.id));
        trayView=[...items.samples.map(row=>{
          const key=row.id.slice(7);
          return !overrides.has(row.id)&&state.tray.find(s=>s.key===key)||{key,name:row.name,bead:row.bead};
        }),...state.tray.filter(s=>s.key.startsWith('custom-'))];
        get('[data-tray-groups]').innerHTML=trayGroups(trayView);
      }
      renderedTray=state.tray;
    }
    ui.querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.slot===state.slot)));
    if(renderedMaterial!==bead.material){
      for(const btn of ui.querySelectorAll('[data-classic]'))pending.delete(btn);
      const tile=({name,bead:sample},i)=>`<button data-classic="${i}" title="${escapeText(name)}" aria-label="${escapeText(name)} · ${SHAPES[sample.shape]} · ${sample.size} mm"></button>`;
      const site=items.presets.filter(p=>p.bead.material===bead.material).map(p=>({...p,bead:asRecipe(p.bead)}));
      classics=[...site,...items.mine];
      get('[data-classics]').innerHTML=site.map(tile).join('');
      get('[data-personal]').hidden=!items.mine.length;
      get('[data-personal-list]').innerHTML=items.mine.map((item,i)=>tile(item,site.length+i)).join('');
      for(const btn of ui.querySelectorAll('[data-classic]'))pending.set(btn,classics[+btn.dataset.classic].bead);
      renderedMaterial=bead.material;
    }
    scheduleThumbnails();
    showFrost(bead);
    showCraft(bead);
    showSeed(bead);
    const gemPanel=get('[data-gem-panel]');
    get('[data-gem-row=transmit]').hidden=!!bead.frosted;
    gemPanel.hidden=!!bead.finish||!GEM_MATERIALS.has(bead.material);
    const knot=bead.knot;
    get('[data-knot-tools]').hidden=!knot;
    get('[data-tail=erase]').hidden=!bead.inscription;
    get('[data-tail=add]').hidden=!!knot||!placed();
    if(knot){
      for(const b of ui.querySelectorAll('[data-tail=in],[data-tail=out]'))
        b.setAttribute('aria-pressed',String(knot.inward===(b.dataset.tail==='in')));
      for(const input of ui.querySelectorAll('[data-tail-field]')){
        input.value=knot[input.dataset.tailField];
        input.nextElementSibling.textContent=input.value+input.nextElementSibling.dataset.unit;
      }
    }
    get('[data-form-mode]').hidden=!canVary(bead);
    action('standard').setAttribute('aria-pressed',String(!bead.randomForm));
    action('random').setAttribute('aria-pressed',String(!!bead.randomForm));
    get('[data-variation]').hidden=!bead.randomForm;
    const variation=Math.round((bead.variation??.52)*100);
    get('[data-gem-field=variation]').value=variation;
    get('[data-gem-val=variation]').textContent=variation+'%';
    get('[data-pearl-tools]').hidden=!bead.randomForm&&!['baroque','seed'].includes(bead.shape);
    action('lock').setAttribute('aria-pressed',String(!!bead.locked));
    action('lock').textContent=bead.locked?'已锁定':'锁定珠形';
    action('shuffle').disabled=!!bead.locked;
    for(const key of GEM_KEYS){
      const pct=Math.round(gem[key]*100);
      get(`[data-gem-field="${key}"]`).value=String(pct);
      get(`[data-gem-val="${key}"]`).textContent=pct+'%';
    }
    get('[data-reading]').textContent=length+' cm';const heads=beads.filter(b=>b.knot).length;
    get('[data-count]').textContent=heads?(beads.length-heads)+' 颗环珠 + '+heads+' 座佛塔':beads.length+' 颗珠子';
    get('[data-bead-length]').value=length;
    syncCord(current().cord??defaultCord);
    get('[data-shape-name]').textContent=items.shapes.find(s=>s.id===formId)?.name??SHAPES[bead.shape];
    get('.bead-finish').hidden=['baroque','cowrie','seed'].includes(bead.shape);
    const polish=Math.round(roundness(bead)*100);
    get('[data-gem-field=roundness]').value=String(polish);
    get('[data-gem-val=roundness]').textContent=polish+'%';
    get('[data-size-range]').value=bead.size;
    get('[data-color-picker]').value=dye??bead.color;
    get('.bead-slot-name').hidden=!slot?.key.startsWith('custom-');
    get('[data-slot-name]').value=slot?.name??'';
    if(!typing)sizeInput.value=bead.size;
    get('[data-bead-field=color]').value=dye??bead.color;
    ui.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.form?b.dataset.form===formId:b.value===bead[b.dataset.choice])));
    ui.querySelectorAll('[data-bead-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.beadColor===(dye??bead.color))));
    const preset=beads.length?String(presetDrawings.indexOf(layoutKey(current()))):'empty';
    ui.querySelectorAll('[data-bead-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.beadPreset===preset)));
    action('undo').disabled=!past.length;action('redo').disabled=!future.length;
    action('remove').hidden=!placed()&&!slot?.key.startsWith('custom-');
    action('remove').textContent=placed()?'移除珠子':'移出珠盘';
    ui.querySelector('[data-step="-0.1"]').disabled=bead.size<=MIN_SIZE;
    ui.querySelector('[data-step="0.1"]').disabled=bead.size>=MAX_SIZE;
  }
  function syncCord(cord){
    for(const button of ui.querySelectorAll('[data-cord-material]'))
      button.setAttribute('aria-pressed',String(button.dataset.cordMaterial===cord.material));
    const transparency=Math.round(100*(1-cord.opacity));
    get('[data-cord-field=diameter]').value=cord.diameter;
    get('[data-cord-val=diameter]').textContent=cord.diameter.toFixed(1)+' mm';
    get('[data-cord-field=transparency]').value=transparency;
    get('[data-cord-val=transparency]').textContent=transparency+'%';
  }
  for(const input of ui.querySelectorAll('[data-cord-field]')){
    const setting=()=>({...(current().cord??defaultCord),...(input.dataset.cordField==='diameter'?
      {diameter:input.valueAsNumber}:{opacity:(100-input.valueAsNumber)/100})});
    input.addEventListener('input',()=>{
      stage.classList.add('bead-cord-input');
      const cord=setting();
      const {pixelsPerMm}=strandLayout(current(),view);
      const path=ring.querySelector('[data-cord]').getAttribute('d');
      ring.querySelector('[data-cord-style]').outerHTML=cordDrawing(path,cord,pixelsPerMm);
      syncCord(cord);
    },{signal});
    input.addEventListener('change',()=>{
      stage.classList.remove('bead-cord-input');
      apply({strand:{...current(),cord:setting()}});
    },{signal});
    input.addEventListener('pointerup',()=>stage.classList.remove('bead-cord-input'),{signal});
  }
  function fit(beads,length=current().length){
    const required=Math.max(length,minimumLength(beads));
    if(beads.length>MAX_BEADS||required>MAX_LENGTH){
      notice(`每串最多 ${MAX_BEADS} 颗，线长上限 ${MAX_LENGTH} cm。`,true);return null;
    }
    return {...current(),beads,length:required};
  }
  function useFree(){
    if(state.board!=='none'){
      if(focused>=0){
        focused=-1;view={...view,panX:0,panY:0,zoom:1,pitch:PITCH};drawRing();
      }
      addSample(instantiate(free()),landingPoints(boardSpecNow,samples),true);
      return;
    }
    const beads=current().beads.slice();
    if(placed())beads[state.selected]=instantiate(free());else beads.push(instantiate(free()));
    const strand=fit(beads);if(strand)apply({strand});
  }
  function setBrush(bead,typing=false){
    const patch={};
    if(placed()){
      const beads=current().beads.slice();beads[state.selected]=bead;
      patch.strand=fit(beads,typing?liveSize.length:current().length);
      if(!patch.strand)return;
    }else{
      patch.tray=freeTray(bead);
      patch.slot='free';
    }
    apply(patch,{record:!typing||!liveSize.recorded,typing});
    if(typing)liveSize.recorded=true;
  }
  function edit(field,value,typing=false){
    if(field==='color'&&dye!==null){dye=value;draw();return;}
    const prev=brush();if(prev[field]===value)return;
    const bead={...prev,[field]:value};
    if(field==='material'){
      delete bead.finish;
      for(const key of GEM_KEYS)delete bead[key];
    }
    if(prev.shape==='facet'){
      if(field!=='shape')bead.shape='round';
      if(prev.roundness===undefined)bead.faceted=prev.faceted??true;
    }
    setBrush(bead,typing);
  }
  function move(from,to){
    if(to<0||from===to||to>=current().beads.length)return;
    const beads=current().beads.slice();beads.splice(to,0,...beads.splice(from,1));
    apply({strand:{...current(),beads},selected:to});
  }
  sizeInput.addEventListener('input',()=>{
    liveSize??={length:current().length,recorded:false};
    if(sizeInput.value!==''&&sizeInput.validity.valid)edit('size',sizeInput.valueAsNumber,true);
  },{signal});
  function finishSize(){
    const changed=liveSize?.recorded&&placed();
    liveSize=null;
    if(changed)drawRing();
  }
  sizeInput.addEventListener('blur',()=>{
    finishSize();
    if(!sizeInput.value||!sizeInput.validity.valid)notice(`珠径可设为 ${MIN_SIZE} 至 ${MAX_SIZE} mm，精确到 0.1 mm。`,true);
    sizeInput.value=brush().size;
  },{signal});
  const slider=get('[data-size-range]');
  slider.addEventListener('input',()=>{
    liveSize??={length:current().length,recorded:false};
    edit('size',slider.valueAsNumber,true);sizeInput.value=brush().size;
  },{signal});
  slider.addEventListener('change',finishSize,{signal});
  for(const input of ui.querySelectorAll('[data-tail-field]')){
    let editing=false;
    input.addEventListener('input',()=>{
      const b=brush();
      if(!b.knot)return;
      const beads=current().beads.slice();
      const updated={...b,knot:{...b.knot,[input.dataset.tailField]:input.valueAsNumber}};
      if(placed())beads[state.selected]=updated;
      apply(placed()?{strand:{...current(),beads}}:{tray:freeTray(updated),slot:'free'},{record:!editing});
      editing=true;
    },{signal});
    input.addEventListener('change',()=>{editing=false;},{signal});
  }
  for(const gemInput of ui.querySelectorAll('[data-gem-field]')){
    const field=gemInput.dataset.gemField;
    gemInput.addEventListener('input',()=>{
      liveGem??={recorded:false};
      const value=Math.round(clamp(gemInput.valueAsNumber,0,Number(gemInput.max)))/100;
      const prev=brush();
      if(prev[field]===value)return;
      const bead={...prev,[field]:value};
      if(field==='roundness')delete bead.faceted;
      const patch={};
      if(placed()){
        const beads=current().beads.slice();beads[state.selected]=bead;
        patch.strand={...current(),beads};
      }else{
        patch.tray=freeTray(bead);patch.slot='free';
      }
      apply(patch,{record:!liveGem.recorded});
      liveGem.recorded=true;
    },{signal});
    gemInput.addEventListener('change',()=>{liveGem=null;},{signal});
  }
  ui.addEventListener('change',({target})=>{
    if(target.matches('[data-mat-color]'))return apply({matColor:target.value});
    if(target.matches('[data-pin-apex]'))return apply({pinApex:target.checked});
    if(target.matches('[data-color-picker]'))return edit('color',target.value);
    if(target===sizeInput)return;
    if(target.matches('[data-bead-length]')){
      const value=target.valueAsNumber,min=minimumLength(current().beads);
      if(!target.validity.valid||!Number.isFinite(value)||value<min){
        notice(`请输入 ${min} 至 ${MAX_LENGTH} cm 的线长。`,true);target.value=current().length;return;
      }
      if(value!==current().length)apply({strand:{...current(),length:value}});
    }else if(target.matches('[data-slot-name]')){
      const name=target.value.trim().slice(0,40);
      if(name&&name!==currentSlot()?.name)apply({tray:state.tray.map(s=>s.key===state.slot?{...s,name}:s)});
      else target.value=currentSlot()?.name??'';
    }else if(target.matches('[data-bead-field=color]')){
      let hex=target.value.trim().replace(/^#/,'').toLowerCase();
      if(/^[0-9a-f]{3}$/.test(hex))hex=hex.replace(/./g,c=>c+c);
      if(!/^[0-9a-f]{6}$/.test(hex)){notice('请输入三位或六位十六进制颜色。',true);target.value=brush().color;return;}
      target.value='#'+hex;edit('color',target.value);
    }
  },{signal});
  ui.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    gestures.cancel();
    if(b.dataset.tail){
      const bead={...brush()};
      if(b.dataset.tail==='none'){delete bead.knot;delete bead.inscription;}
      else if(b.dataset.tail==='add')bead.knot={inward:true,length:12,spread:32,diameter:6};
      else if(b.dataset.tail==='erase')delete bead.inscription;
      else bead.knot={...bead.knot,inward:b.dataset.tail==='in'};
      return setBrush(bead);
    }
    if(b.dataset.cordMaterial){
      const old=current().cord??defaultCord,material=b.dataset.cordMaterial;
      if(material!==old.material)apply({strand:{...current(),cord:{...old,material,opacity:cordMaterials[material].opacity}}});
      return;
    }
    if(b.dataset.layer!==undefined)return apply({index:Number(b.dataset.layer),selected:-1},{record:false});
    if(b.dataset.mode){
      get('[data-mode-options]').hidden=true;action('modes').setAttribute('aria-expanded','false');
      if(b.dataset.mode!==state.mode)apply({mode:b.dataset.mode,selected:-1});
      return;
    }
    if(b.dataset.board){if(state.board!==b.dataset.board)apply({board:b.dataset.board});return;}
    if(b.dataset.light){if(b.dataset.light!==state.environment)apply({environment:b.dataset.light});return;}
    if(b.dataset.page){showPage(page===b.dataset.page?null:b.dataset.page);return;}
    if(b.dataset.currentSample!==undefined){
      const {bead}=currentRows[+b.dataset.currentSample];
      apply({tray:freeTray(bead),slot:'free',selected:-1});
      showPage('detail');
      return;
    }
    if(b.dataset.slot){
      const s=trayView.find(s=>s.key===b.dataset.slot);
      apply({tray:freeTray(s.bead),slot:s.key});
      if(!placed())showPage('detail');
      return;
    }
    if(b.dataset.frostMode)return setBrush(frostMode(brush(),b.dataset.frostMode));
    if(b.dataset.cz){
      const before=brush(),next=craftChoice(before,b);
      if(privateFinishes.has(before.finish))privateFinishes.add(next.finish);
      return setBrush(next);
    }
    if(b.dataset.classic!==undefined){
      const item=classics[Number(b.dataset.classic)];
      shelf.use(shelf.list().find(r=>r.id===item.id));
      return setBrush(instantiate(item.bead));
    }
    if(b.dataset.form){
      const item=items.shapes.find(s=>s.id===b.dataset.form);
      const bead=applyShape(brush(),item);
      return setBrush(['baroque','seed'].includes(bead.shape)&&bead.seed===undefined?instantiate(bead):bead);
    }
    if(b.dataset.choice)return edit(b.dataset.choice,b.value);
    if(b.dataset.step)return edit('size',clamp(Number((brush().size+Number(b.dataset.step)).toFixed(1)),MIN_SIZE,MAX_SIZE));
    if(b.dataset.beadColor)return edit('color',b.dataset.beadColor);
    if(b.dataset.beadPreset!==undefined){
      const key=b.dataset.beadPreset,empty=key==='empty',next=empty?null:makePreset(presetIndex(key));
      const {mode=state.mode,pinApex,board=state.board}=next??{};
      const strand=empty?{...current(),beads:[]}:{...next,cord:next.cord??current().cord};
      if(!empty)view={...view,...startingView(strand),zoom:1,panX:0,panY:0};
      const layers=next?.layers?strandLayers(strand):undefined;
      apply({...(layers?{layers,index:0}:{strand}),selected:-1,boardBeads:stockForPreset(strand,mode,board,layers),mode,board,pinApex:Boolean(pinApex),
        name:id?state.name:empty?'我的串珠':PRESETS[presetIndex(key)].name,slot:'free'});return;
    }
    switch(b.dataset.beadAction){
      case 'more-shapes':{
        const open=b.getAttribute('aria-expanded')!=='true';
        b.setAttribute('aria-expanded',String(open));
        b.textContent=open?'收起珠型':'全部珠型';
        get('.bead-shapes').classList.toggle('expanded',open);
        renderedShapeKey=null;
        draw();
        if(!open)get('.bead-shapes').scrollIntoView({block:'nearest'});
        break;
      }
      case 'lab':{
        const key=crypto.randomUUID();
        try{sessionStorage.setItem('bead-lab-'+key,JSON.stringify(brush()));}catch{}
        const tab=window.open('#/experience/material-lab?preset='+key,'_blank');
        if(tab)tab.opener=null;
        else notice('请允许在新标签页打开材质实验室。',true);
        try{sessionStorage.removeItem('bead-lab-'+key);}catch{}
        break;
      }
      case 'random':if(!brush().randomForm)setBrush(setRandomForm(brush(),true));break;
      case 'standard':if(brush().randomForm)setBrush(setRandomForm(brush(),false));break;
      case 'shuffle':setBrush({...brush(),seed:newSeed()});break;
      case 'lock':setBrush({...brush(),seed:brush().seed??newSeed(),locked:!brush().locked});break;
      case 'modes':{
        const options=get('[data-mode-options]');options.hidden=!options.hidden;
        b.setAttribute('aria-expanded',String(!options.hidden));break;
      }
      case 'add-layer':{
        if(state.layers.length>=MAX_LAYERS)break;
        const copy={...current(),beads:current().beads.map(bead=>({...bead}))};
        apply({layers:[...state.layers,copy],index:state.layers.length,selected:-1});break;
      }
      case 'remove-layer':{
        if(state.layers.length===1)break;
        const layers=state.layers.filter((_,i)=>i!==state.index);
        apply({layers,index:Math.min(state.index,layers.length-1),selected:-1});break;
      }
      case 'unfocus':focused=-1;view={...view,panX:0,panY:0};drawRing();break;
      case 'pin-apex':apply({pinApex:!state.pinApex});break;
      case 'zoom-in':zoomView(1.35);break;
      case 'zoom-out':zoomView(1/1.35);break;
      case 'dye':dye=dye===null?brush().color:null;draw();break;
      case 'bust':if(canDisplayStrands(state))displayNecklace(state,signal);break;
      case 'try-on':tryOn();break;
      case 'undo':history(false);break;
      case 'redo':history(true);break;
      case 'collapse':showPage(null);break;
      case 'free':useFree();break;
      case 'reset-view':focused=-1;view={...view,...startingView(current()),zoom:1,panX:0,panY:0};drawRing();break;
      case 'collect':{
        const key='custom-'+crypto.randomUUID(),bead={...brush()};
        const name=SHAPES[bead.shape]+' · '+bead.size+' mm';
        apply({tray:[...freeTray(bead),{key,name,bead}],slot:key});
        showPage('tray');break;
      }
      case 'remove':{
        if(placed())discard(state.selected);
        else if(state.slot?.startsWith('custom-')){
          apply({tray:state.tray.filter(s=>s.key!==state.slot),slot:'free'});
        }
        break;
      }
      case 'save':
        nameDrawing(root,signal,id?name:state.name,cleanName=>{
          const row=shelf.put({id,kind:'drawing',name:cleanName,payload:recipe.write(design())});
          id=row.id;name=row.name;
          notice('串珠图纸已保存到本机抽屉。');
        });
        break;
    }
  },{signal});
  document.addEventListener('keydown',event=>{
    if(cameraDialog||root.querySelector('.xp-drawing-name[open]')||event.defaultPrevented||event.isComposing)return;
    if(event.key==='Escape'&&!menu.hidden){dismissMenu();ring.focus({preventScroll:true});event.preventDefault();return;}
    if(event.key==='Escape'&&gestures.cancel()){event.preventDefault();return;}
    if(event.key==='Escape'&&(dye!==null||focused>=0)){dye=null;focused=-1;draw();return;}
    if(event.key==='Escape'&&page){showPage(null);return;}
    if(event.target!==sizeInput&&event.target.closest?.('input,textarea,[contenteditable=true]'))return;
    const key=event.key.toLowerCase();
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&(key==='z'||key==='y')){
      event.preventDefault();gestures.cancel();history(key==='y'||event.shiftKey);
    }
  },{signal});
  ring.addEventListener('keydown',event=>{
    if(state.selected>=0&&['Delete','Backspace'].includes(event.key)){
      event.preventDefault();gestures.cancel();discard(state.selected);return;
    }
    if(state.selected<0||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    gestures.cancel();
    const count=current().beads.length,next=(state.selected+(event.key==='ArrowRight'?1:-1)+count)%count;
    if(event.shiftKey)move(state.selected,next);
    else apply({selected:next},{record:false});
  },{signal});
  function zoomView(factor,clientX,clientY){
    const zoom=clamp(view.zoom*factor,.45,12);
    if(zoom===view.zoom)return;
    let {panX,panY}=view;
    if(clientX!=null&&clientY!=null){
      const rect=get('.bead-viewport').getBoundingClientRect();
      const [,,bw,bh]=layerBox(state.index).split(' ').map(Number);
      const delta=(1-view.zoom/zoom)/ring.getScreenCTM().a;
      panX+=(clientX-rect.left-rect.width/2)*delta/bw;
      panY+=(clientY-rect.top-rect.height/2)*delta/bh;
    }
    view={...view,zoom,panX:clamp(panX,-1,1),panY:clamp(panY,-1,1)};
    scheduleRing();
  }
  function discard(from,stock){
    renderedStrand=null;
    if(stock){
      apply({boardBeads:takeSample(state.boardBeads,stock)});
    }else if(from>=0&&from<current().beads.length){
      const beads=current().beads.filter((_,i)=>i!==from);
      apply({strand:{...current(),beads},selected:-1,slot:'free'});
    }
  }
  const gestures=mountBeadDrag({ui,ring,stage,signal,notice,discard,
    context:()=>({strand:current(),selected:state.selected,free:free(),view,board:state.board!=='none',samples,currentRows}),
    focus:index=>{focused=focused===index?-1:index;view={...view,panX:0,panY:0,zoom:focused>=0?1.2:1};drawRing();},
    select:index=>apply({selected:index},{record:false}),
    edit:()=>{if(page&&page!=='detail')showPage('detail');},
    restore(){renderedStrand=null;drawRing();},
    rotate(index,angle,record){
      const degrees=((angle%360)+360)%360;
      if(index<0){apply({tray:freeTray({...free(),angle:degrees}),slot:'free'},{record});return;}
      const beads=current().beads.slice();beads[index]={...beads[index],angle:degrees};
      apply({strand:{...current(),beads}},{record});
    },
    commit(strand,selected,previewView,changedOrder,stock){
      const boardBeads=takeSample(state.boardBeads,stock);
      view={...view,...previewView};renderedStrand=null;
      apply({strand,selected,boardBeads},{record:changedOrder});
    },
    zoomView,deposit,dragSample,orderScene,
    pickSample(index){
      dye=null;
      apply({selected:-1,slot:'free',tray:freeTray(samples[index].bead)});
      if(page)showPage('detail');
    },
    pan(start,dx,dy){
      const [,,bw,bh]=layerBox(state.index).split(' ').map(Number);
      const units=1/ring.getScreenCTM().a;
      view={...view,panX:clamp(start.panX-dx*units/bw,-1,1),panY:clamp(start.panY-dy*units/bh,-1,1)};
      scheduleRing();
    },
    orbit(start,dx,dy,startY){
      moving=true;
      const keepYaw=state.mode==='necklace'&&state.pinApex;
      const rect=get('.bead-viewport').getBoundingClientRect();
      const side=startY>rect.top+rect.height/2?-1:1;
      view={...view,yaw:keepYaw?0:start.yaw+side*dx*2*Math.PI/Math.max(100,rect.width),
        pitch:clamp(start.pitch-dy*Math.PI/Math.max(100,rect.height),-1.38,1.38)};
      scheduleRing();
    },
  });
  stage.addEventListener('pointerdown',event=>{
    if(dye===null||event.button!==0||!event.isPrimary)return;
    const hit=event.target.closest('[data-ring-bead]');
    if(!hit)return;
    event.preventDefault();event.stopImmediatePropagation();
    const index=Number(hit.dataset.ringBead),beads=current().beads.slice();
    if(beads[index].color===dye)return;
    beads[index]={...beads[index],color:dye};apply({strand:{...current(),beads}});
  },{signal,capture:true});
  view={...view,mode:state.mode,environment:state.environment,pinApex:Boolean(state.pinApex)};
  stage.addEventListener('lostpointercapture',finishOrbit,{signal});
  const resize=new ResizeObserver(scheduleRing);
  resize.observe(get('.bead-viewport'));
  resize.observe(stage);
  signal.addEventListener('abort',()=>{resize.disconnect();cancelAnimationFrame(ringFrame);cancelAnimationFrame(refineFrame);cancelAnimationFrame(thumbnailFrame);},{once:true});
  refreshCatalogue();showPage(page);draw();refreshLibrary();
  if(typeof BroadcastChannel!=='undefined'){
    const channel=new BroadcastChannel('ww-bead-library');
    channel.onmessage=refreshLibrary;
    signal.addEventListener('abort',()=>channel.close(),{once:true});
  }
  window.addEventListener('focus',refreshLibrary,{signal});
  if(trayError)notice('本机珠盘暂不可读，已显示初始样珠。',true);
}
