import {lithuaniaLayers,loadLithuaniaLayer} from './lithuania-map.js';
import {drawWorldContext,drawWorldBorders,loadWorldMapData,topologyGeometryPath} from './world-map.js';
import {equalEarthPoint} from './atlas-projection.js';
import {createRegionIndex,geometryPath} from './region-map.js';

// The source SVG uses the local coordinate grid in tools/import-japan-boundaries.py.
async function loadJapanShapes(project,options){
  const [response,{default:regions}]=await Promise.all([
    fetch(new URL('./japan-boundaries.svg',import.meta.url),options),
    import('./japan-boundaries.json',{with:{type:'json'}})
  ]);
  if(!response.ok)throw Error('日本区划加载失败');
  const document=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
  const lonScale=100*Math.cos(Math.PI/5);
  return regions.filter(row=>row.code.length===2).map(row=>{
    const source=document.getElementById('jp-'+row.code).getAttribute('d');
    const d=source.replace(/([-\d.]+),([-\d.]+)/g,(_,x,y)=>
      project([120+Number(x)/lonScale,47-Number(y)/100]).map(n=>n.toFixed(3)).join(','));
    return {id:'world-392-'+row.code,name:row.name,d};
  });
}

const NS='http://www.w3.org/2000/svg';
const names={china:'中国',russia:'俄罗斯',lithuania:'立陶宛',japan:'日本'};
let worldData;
export function loadAtlasWorld(){
  return worldData??=loadWorldMapData().catch(error=>{worldData=null;throw error;});
}
function svgNode(tag,attributes={}){
  const node=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
  return node;
}

export async function mountAtlasMap(host,{country='',region='',focusRegion=false,lithuaniaLayer='',onCountry,onRegion}={}){
  if(!Object.hasOwn(names,country))country='';
  const sheet=new URL('./atlas-map-view.css',import.meta.url).href;
  if(!Array.from(document.styleSheets).some(s=>s.href===sheet)&&!document.querySelector('link[data-atlas-sheet]')){
    const link=document.createElement('link');link.rel='stylesheet';link.href=sheet;link.dataset.atlasSheet='';document.head.append(link);
  }
  const wrap=document.createElement('section');wrap.className='av-map';
  const svg=svgNode('svg',{class:'av-surface',role:'group','aria-label':country?names[country]+'一级区划':'世界服饰地图'});
  const layer=svgNode('g'),background=svgNode('g');layer.append(background);svg.append(layer);
  const scope=document.createElement('div');scope.className='av-scope';
  const tools=document.createElement('div');tools.className='av-tools';
  const label=document.createElement('output');label.className='av-name';
  const plane=document.createElement('div');plane.className='av-camera-plane';plane.append(svg);
  const credit=document.createElement('a');credit.className='av-credit';
  credit.href='https://www.naturalearthdata.com/downloads/10m-cultural-vectors/';
  credit.target='_blank';credit.rel='noopener noreferrer';
  credit.textContent='世界底图 · Natural Earth ↗';
  wrap.append(plane,scope,tools,label,credit);host.replaceChildren(wrap);
  const controller=new AbortController(),options={signal:controller.signal};
  function button(parent,text,title,action){
    const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);
    b.addEventListener('click',action,options);parent.append(b);return b;
  }
  let ltLayer=lithuaniaLayer==='ethnic'?'ethnic':'county';
  function renderScope(){
    scope.replaceChildren();
    if(country)button(scope,'‹ 世界地图','返回世界地图',()=>chooseCountry(''));
    else {const title=document.createElement('span');title.textContent='世界地图';scope.append(title);}
    if(country==='lithuania'){
      for(const [key,{name}] of Object.entries(lithuaniaLayers)){
        const b=button(scope,name,'查看'+name,()=>{
          if(ltLayer!==key || !layer.querySelector('.av-divisions[data-layer="'+key+'"]'))chooseCountry(country,false,key);
        });
        b.setAttribute('aria-pressed',String(ltLayer===key));
      }
      const link=document.createElement('a');
      link.href='#/region/world-440'+(ltLayer==='county'?'?layer=counties':'');link.textContent='立陶宛词条';scope.append(link);
      return;
    }
    for(const id of Object.keys(names)){
      const b=button(scope,names[id],'聚焦'+names[id],()=>chooseCountry(id));
      b.setAttribute('aria-pressed',String(id===country));
    }
  }
  let home,box,selected=null,selectedLabel='',lastTap,gesture;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const worldWidth=1000,worldHeight=560;
  let target,frame=0,lastFrame=0,resize,flight;
  let zoomBuffer;
  function constrainX(x,w){
    return w>=worldWidth?(worldWidth-w)/2:Math.max(0,Math.min(worldWidth-w,x));
  }
  function setViewport(bounds){svg.setAttribute('viewBox',bounds.join(' '));}
  function drawBox(){
    zoomBuffer=null;plane.style.transform='';setViewport(box);
  }
  function drawZoom(){
    const [x,y,w,h]=box;
    if(!zoomBuffer||x<zoomBuffer.x||y<zoomBuffer.y||x+w>zoomBuffer.x+zoomBuffer.w||
       y+h>zoomBuffer.y+zoomBuffer.h||zoomBuffer.w>w*3){
      zoomBuffer={x:x-w*.25,y:y-h*.25,w:w*1.5,h:h*1.5};
      setViewport([zoomBuffer.x,zoomBuffer.y,zoomBuffer.w,zoomBuffer.h]);
    }
    const dx=(zoomBuffer.x-x)*plane.clientWidth/w,dy=(zoomBuffer.y-y)*plane.clientHeight/h;
    plane.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+zoomBuffer.w/w+')';
  }
  function flightBox(from,to,t){
    const ease=t*t*(3-2*t),logScale=Math.log(to[2]/from[2]);
    const p=Math.abs(logScale)<.00001?ease:Math.expm1(logScale*ease)/Math.expm1(logScale);
    return from.map((v,i)=>v+(to[i]-v)*p);
  }
  function stopFlight(){
    if(!flight)return;
    const {animation,from,to,duration}=flight;
    const t=Math.min(1,Math.max(0,Number(animation.currentTime)/duration));
    box=flightBox(from,to,t);
    animation.cancel();flight=null;target=[...box];drawBox();
  }
  function startFlight(to){
    const from=[...box],aspect=from[2]/from[3];
    // Rasterize the union once. Every intermediate viewport fits in this rectangle.
    const x=Math.min(from[0],to[0]),y=Math.min(from[1],to[1]);
    const w=Math.max(Math.max(from[0]+from[2],to[0]+to[2])-x,
      (Math.max(from[1]+from[3],to[1]+to[3])-y)*aspect);
    const width=svg.clientWidth,height=svg.clientHeight;
    setViewport([x,y,w,w/aspect]);
    const duration=360+Math.min(220,90*Math.abs(Math.log(to[2]/from[2])));
    const steps=Math.ceil(duration/12),keys=[];
    for(let i=0;i<=steps;i++){
      const [left,top,viewWidth,viewHeight]=flightBox(from,to,i/steps);
      const dx=(x-left)*width/viewWidth,dy=(y-top)*height/viewHeight;
      keys.push({transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+w/viewWidth+')'});
    }
    const animation=plane.animate(keys,{duration,fill:'both'});
    flight={animation,from,to,duration};
    animation.onfinish=()=>{
      if(flight?.animation!==animation)return;
      box=[...to];drawBox();animation.cancel();flight=null;
    };
  }
  function camera(next,fly=false,zooming=false){
    stopFlight();
    if(!zooming&&zoomBuffer)drawBox();
    next[0]=constrainX(next[0],next[2]);
    next[1]=Math.max(0,Math.min(worldHeight-next[3],next[1]));
    target=next;
    if(reduced.matches||fly){
      cancelAnimationFrame(frame);frame=0;
      if(reduced.matches||box.every((v,i)=>Math.abs(v-target[i])<target[2]*.00009)){box=[...target];drawBox();}
      else startFlight(target);
      return;
    }
    if(frame)return;
    lastFrame=performance.now();
    function tick(now){
      const alpha=1-Math.exp(-(now-lastFrame)/(gesture?.drag?26:72));
      lastFrame=now;
      box=box.map((v,i)=>v+(target[i]-v)*alpha);
      if(box.every((v,i)=>Math.abs(v-target[i])<target[2]*.00009)){
        box=[...target];drawBox();frame=0;return;
      }
      if(zooming)drawZoom();else drawBox();
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  function zoom(factor,fx=.5,fy=.5){
    if(!target)return;
    stopFlight();
    const w=Math.max(home[2]/(country?80:18),Math.min(home[2],target[2]*factor));
    const h=w*home[3]/home[2];
    camera([target[0]+fx*(target[2]-w),target[1]+fy*(target[3]-h),w,h],false,true);
  }
  function fitWorld(){
    if(!svg.clientWidth||!svg.clientHeight)return;
    const w=worldHeight*svg.clientWidth/Math.max(1,svg.clientHeight);
    if(home?.[2]===w)return;
    stopFlight();
    const h=box?.[3]||worldHeight,cx=box?box[0]+box[2]/2:worldWidth/2;
    home=[(worldWidth-w)/2,0,w,worldHeight];
    box=[constrainX(cx-w*h/worldHeight/2,w*h/worldHeight),box?.[1]||0,w*h/worldHeight,h];
    target=[...box];
    drawBox();
  }
  button(tools,'+','放大地图',()=>zoom(.7));
  button(tools,'−','缩小地图',()=>zoom(1/.7));
  function face(d,name,id,focusCountry,parent=layer){
    const path=svgNode('path',{d,'fill-rule':'evenodd',class:'av-face','data-name':name});
    if(id)path.dataset.region=id;
    if(focusCountry)path.dataset.country=focusCountry;
    if(id||focusCountry){path.setAttribute('tabindex',0);path.setAttribute('role','button');path.setAttribute('aria-label',focusCountry?'聚焦'+name:name);}
    if(id&&id===region){selected=path;selectedLabel=name;path.classList.add('av-selected');}
    parent.append(path);return path;
  }
  let regionTimer,backgroundReady,divisionRequest=0;
  // The Equal Earth world topology uses a 1000 × 560 frame with north up.
  const subdivisionPoint=point=>{
    const [east,north]=equalEarthPoint(point);
    return [east,worldHeight-north];
  };
  const countryShapes=new Map(),datasets=new Map();
  function clearDivisions(){
    while(layer.lastElementChild!==background)layer.lastElementChild.remove();
  }
  async function chooseCountry(id,initial=false,nextLayer){
    const request=++divisionRequest;
    clearTimeout(regionTimer);
    const changingLayer=id==='lithuania' && country===id && nextLayer!==undefined && layer.querySelector('.av-divisions[data-layer]');
    if(nextLayer)ltLayer=nextLayer;
    else if(!initial)ltLayer='county';
    country=id;
    if(!initial)region='';
    selected?.classList.remove('av-selected');selected=null;
    label.value=selectedLabel=names[id]||'';
    renderScope();
    if(!changingLayer)clearDivisions();
    svg.setAttribute('aria-label',id==='lithuania'?names[id]+lithuaniaLayers[ltLayer].name:id?names[id]+'一级区划':'世界服饰地图');
    if(!initial && !changingLayer)onCountry(id,id==='lithuania'?(ltLayer==='county'?'counties':'ethnic'):'');
    if(id!=='lithuania'){
      try{await loadBackground();}
      catch{
        if(request===divisionRequest && !controller.signal.aborted){
          label.value='世界底图加载失败';
          button(scope,'重试','重新加载世界底图',()=>chooseCountry(id,true));
        }
        return;
      }
      if(request!==divisionRequest||controller.signal.aborted)return;
    }
    if(!id){
      const overview=[...home];
      camera(overview,true);return;
    }
    const countryPath=countryShapes.get(id);
    if(id!=='lithuania' && (!initial||!focusRegion))focusPath(countryPath);
    const datasetKey=id==='lithuania'?'lithuania-'+ltLayer:id;
    if(id==='japan' && !datasets.has(id)){
      datasets.set(id,loadJapanShapes(subdivisionPoint,options).catch(error=>{datasets.delete(id);throw error;}));
    }
    if(!datasets.has(datasetKey)){
      const geometry=id==='lithuania'?loadLithuaniaLayer(ltLayer):fetch(new URL(id==='china'?'./china.geo.json':'./russia.geo.json',import.meta.url),options).then(response=>{
        if(!response.ok)throw Error('区划数据加载失败');
        return response.json();
      });
      datasets.set(datasetKey,geometry.then(async geo=>{
        const rows=id==='china'?createRegionIndex(geo):geo.features.map(feature=>({feature,...feature.properties}));
        if(id==='china')rows.push(...geo.features.filter(feature=>!feature.properties?.name).map(feature=>({feature})));
        const shapes=[];
        let slice=performance.now();
        for(const row of rows){
          if(performance.now()-slice>5){
            await new Promise(resolve=>requestAnimationFrame(resolve));
            if(controller.signal.aborted)return [];
            slice=performance.now();
          }
          shapes.push({name:row.name,id:row.id,d:geometryPath(row.feature.geometry,subdivisionPoint,id==='lithuania'?3:2)});
        }
        return shapes;
      }).catch(error=>{datasets.delete(datasetKey);throw error;}));
    }
    try{
      const rows=await datasets.get(datasetKey);
      if(country!==id||request!==divisionRequest||controller.signal.aborted)return;
      if(changingLayer)clearDivisions();
      const group=svgNode('g',{class:changingLayer?'av-divisions av-layer-swap':'av-divisions'});
      if(id==='lithuania')group.dataset.layer=ltLayer;
      if(id!=='lithuania')group.setAttribute('clip-path','url(#atlas-clip-'+id+')');
      layer.append(group);
      for(const [index,row] of rows.entries()){
        if(id==='lithuania'&&!row.id){
          const area=svgNode('path',{class:'av-lt-excluded',d:row.d,'data-name':row.name});
          const title=svgNode('title');title.textContent=row.name;area.append(title);group.append(area);continue;
        }
        if(!row.name){layer.append(svgNode('path',{class:'av-border',d:row.d}));continue;}
        const path=face(row.d,row.name,row.id,null,group);
        path.dataset.division=id;
        if(id==='lithuania')path.classList.add('lt-swatch-'+index);
      }
      label.value=selectedLabel;
      if(changingLayer)onCountry(id,ltLayer==='county'?'counties':'ethnic');
      if(id==='lithuania'&&!changingLayer)focusPath(group);
      else if(initial&&focusRegion)focusPath(selected||countryPath);
      // A slow or unavailable world basemap must not block the official county layer.
      if(id==='lithuania')loadBackground().catch(()=>{});
    }catch{
      if(country!==id || request!==divisionRequest || controller.signal.aborted)return;
      if(id==='lithuania'){
        const failedLayer=ltLayer;
        if(changingLayer){
          ltLayer=changingLayer.dataset.layer;
          svg.setAttribute('aria-label',names[id]+lithuaniaLayers[ltLayer].name);
          renderScope();
        }
        label.value=lithuaniaLayers[failedLayer].name+'地图加载失败';
        button(scope,'重新加载','重新加载'+lithuaniaLayers[failedLayer].name,()=>chooseCountry(id,false,failedLayer));
      }else label.value='区划加载失败，点击国家名称重试';
    }
  }
  function loadBackground(){
    return backgroundReady??=loadAtlasWorld().then(({topology,data})=>{
      if(controller.signal.aborted)return;
      const [x,y,right,top]=topology.bbox;
      const project=([lon,lat])=>[(lon-x)*worldWidth/(right-x),(top-lat)*worldHeight/(top-y)];
      drawWorldContext(background,topology,project,'#faf9ef');
      const geometries=topology.objects['分国设色无底色'].geometries;
      for(const row of data.countries){
        face(topologyGeometryPath(topology,geometries[row.featureIndex],project),row.name,'world-'+row.m49Code,({'156':'china','643':'russia','440':'lithuania','392':'japan'})[row.m49Code],background);
      }
      const borders=svgNode('g',{class:'rm-world-border-layer','aria-hidden':'true'});
      drawWorldBorders(borders,topology,project);
      background.append(borders);
      const defs=svgNode('defs');svg.prepend(defs);
      for(const id of Object.keys(names)){
        const path=background.querySelector('[data-country="'+id+'"]');
        countryShapes.set(id,path);
        const clip=svgNode('clipPath',{id:'atlas-clip-'+id});
        clip.append(svgNode('path',{d:path.getAttribute('d'),'clip-rule':'evenodd'}));defs.append(clip);
      }
    }).catch(error=>{backgroundReady=null;throw error;});
  }
  function focusPath(path){
    stopFlight();
    const b=path.getBBox();
    const ratio=Math.max(1/(country?80:18),Math.min(1,Math.max(b.width/home[2],b.height/home[3])*1.55));
    const w=home[2]*ratio,h=home[3]*ratio;
    const x=b.x+(b.width-w)/2;
    camera([x,b.y+(b.height-h)/2,w,h],true);
  }
  function activate(path,focus=false){
    clearTimeout(regionTimer);
    if(!path?.dataset.name)return;
    if(path.dataset.division==='japan'){
      location.hash='/region/'+path.dataset.region;return;
    }
    if(path.dataset.division==='lithuania'){
      location.hash='/asset/'+encodeURIComponent(path.dataset.region);return;
    }
    if(focus&&path.dataset.country){chooseCountry(path.dataset.country);return;}
    if(focus&&country&&!path.dataset.division)chooseCountry('');
    selected?.classList.remove('av-selected');selected=path;path.classList.add('av-selected');
    label.value=selectedLabel=path.dataset.name;
    if(focus)focusPath(path);
    if(path.dataset.division==='china'){
      if(focus)onRegion(path.dataset.region,true);
      else regionTimer=setTimeout(()=>onRegion(path.dataset.region,false),500);
    }
  }
  svg.addEventListener('wheel',event=>{
    event.preventDefault();
    const rect=wrap.getBoundingClientRect();
    const unit=event.deltaMode===1?16:event.deltaMode===2?rect.height:1;
    const delta=Math.max(-240,Math.min(240,event.deltaY*unit));
    zoom(Math.exp(delta*.0018),(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height);
  },{...options,passive:false});
  wrap.addEventListener('contextmenu',event=>event.preventDefault(),options);
  svg.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||![0,2].includes(e.button))return;
    e.preventDefault();clearTimeout(regionTimer);
    stopFlight();if(zoomBuffer)drawBox();cancelAnimationFrame(frame);frame=0;target=[...box];
    gesture={start:[...box],scale:svg.getScreenCTM().a,button:e.button,id:e.pointerId,x:e.clientX,y:e.clientY,path:e.target.closest('.av-face'),drag:false};
    svg.setPointerCapture(e.pointerId);
  },options);
  svg.addEventListener('pointermove',e=>{
    if(!gesture){label.value=e.target.dataset.name||selectedLabel;return;}
    if(gesture.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5)gesture.drag=true;
    if(gesture.drag){
      const [x,y,w,h]=gesture.start;
      camera([x-(e.clientX-gesture.x)/gesture.scale,y-(e.clientY-gesture.y)/gesture.scale,w,h]);
    }
  },options);
  svg.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const {button,drag,path}=gesture;gesture=null;
    if(button!==0||drag||!path){lastTap=null;return;}
    const time=performance.now(),double=lastTap?.path===path&&time-lastTap.time<500;
    lastTap=double?null:{time,path};activate(path,double);
  },options);
  svg.addEventListener('lostpointercapture',()=>{gesture=null;},options);
  svg.addEventListener('dblclick',e=>{e.preventDefault();},options);
  svg.addEventListener('pointerleave',()=>{label.value=selectedLabel;},options);
  svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e.target,true);}},options);
  fitWorld();resize=new ResizeObserver(fitWorld);resize.observe(svg);
  await chooseCountry(country,true);
  return {destroy(){clearTimeout(regionTimer);flight?.animation.cancel();cancelAnimationFrame(frame);resize.disconnect();controller.abort();wrap.remove();}};
}
