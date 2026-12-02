import {drawWorldBorders,loadWorldMapData,topologyGeometryPath} from './world-map.js';
import {createRegionIndex,geometryPath} from './region-map.js';

const NS='http://www.w3.org/2000/svg';
const names={china:'中国',russia:'俄罗斯'};
let worldData;
export function loadAtlasWorld(){
  return worldData??=loadWorldMapData().catch(error=>{worldData=null;throw error;});
}
function svgNode(tag,attributes={}){
  const node=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
  return node;
}

// Azimuthal equal-area centered in Siberia keeps Chukotka continuous across 180°.
function projectRussia([longitude,latitude]){
  const rad=Math.PI/180,lat=latitude*rad,dl=(longitude-100)*rad,center=64*rad;
  const k=500*Math.sqrt(2/(1+Math.sin(center)*Math.sin(lat)+Math.cos(center)*Math.cos(lat)*Math.cos(dl)));
  return [k*Math.cos(lat)*Math.sin(dl),-k*(Math.cos(center)*Math.sin(lat)-Math.sin(center)*Math.cos(lat)*Math.cos(dl))];
}

export async function mountAtlasMap(host,{country='',region='',focusRegion=false,initialBox,onCountry,onRegion}={}){
  if(!Object.hasOwn(names,country))country='';
  const sheet=new URL('./atlas-map-view.css',import.meta.url).href;
  if(!Array.from(document.styleSheets).some(s=>s.href===sheet)&&!document.querySelector('link[data-atlas-sheet]')){
    const link=document.createElement('link');link.rel='stylesheet';link.href=sheet;link.dataset.atlasSheet='';document.head.append(link);
  }
  const wrap=document.createElement('section');wrap.className='av-map';
  const svg=svgNode('svg',{class:'av-surface',role:'group','aria-label':country?names[country]+'一级区划':'世界服饰地图'});
  const layer=svgNode('g');svg.append(layer);
  const scope=document.createElement('div');scope.className='av-scope';
  const tools=document.createElement('div');tools.className='av-tools';
  const label=document.createElement('output');label.className='av-name';
  wrap.append(svg,scope,tools,label);host.replaceChildren(wrap);
  const controller=new AbortController(),options={signal:controller.signal};
  function button(parent,text,title,action){
    const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);
    b.addEventListener('click',action,options);parent.append(b);return b;
  }
  if(country)button(scope,'‹ 世界地图','返回世界地图',()=>onCountry(''));
  else {const title=document.createElement('span');title.textContent='世界地图';scope.append(title);}
  for(const id of Object.keys(names)){
    const b=button(scope,names[id],'聚焦'+names[id],()=>{
      const path=!country&&layer.querySelector('[data-country="'+id+'"]');
      if(path)focusPath(path,()=>onCountry(id));
      else onCountry(id);
    });
    b.setAttribute('aria-pressed',String(id===country));
  }
  let home,box,selected=null,selectedLabel='',lastTap,gesture;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const period=1000,worldHeight=560;
  let target,frame=0,lastFrame=0,resize,afterMove;
  const tiles=new Map();
  function drawBox(){
    const visible=[...box];
    if(!country)visible[0]=box[0]-Math.round(box[0]/period)*period;
    svg.setAttribute('viewBox',visible.join(' '));
  }
  function camera(next,done){
    if(!country)next[1]=Math.max(0,Math.min(worldHeight-next[3],next[1]));
    target=next;afterMove=done;
    if(reduced.matches){cancelAnimationFrame(frame);frame=0;box=[...target];drawBox();afterMove?.();return;}
    if(frame)return;
    lastFrame=performance.now();
    function tick(now){
      const alpha=1-Math.exp(-(now-lastFrame)/(gesture?.drag?26:72));
      lastFrame=now;
      box=box.map((v,i)=>v+(target[i]-v)*alpha);
      if(box.every((v,i)=>Math.abs(v-target[i])<target[2]*.00009)){
        box=[...target];drawBox();frame=0;afterMove?.();return;
      }
      drawBox();frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  function zoom(factor,fx=.5,fy=.5){
    if(!target)return;
    const w=Math.max(home[2]/18,Math.min(home[2],target[2]*factor));
    const h=w*home[3]/home[2];
    camera([target[0]+fx*(target[2]-w),target[1]+fy*(target[3]-h),w,h]);
  }
  function fitWorld(){
    if(!svg.clientWidth||!svg.clientHeight)return;
    const w=worldHeight*svg.clientWidth/Math.max(1,svg.clientHeight);
    if(home?.[2]===w)return;
    const h=box?.[3]||worldHeight,cx=box?box[0]+box[2]/2:period/2;
    home=[(period-w)/2,0,w,worldHeight];
    box=[cx-w*h/worldHeight/2,box?.[1]||0,w*h/worldHeight,h];
    target=[...box];
    // The left edge stays within half a tile of the origin at every zoom.
    const count=Math.ceil(w/period+.5);
    for(let i=-1;i<=count;i++){
      if(!i||tiles.has(i))continue;
      const tile=svgNode('g',{transform:'translate('+i*period+' 0)','aria-hidden':'true'});
      for(const [index,node] of Array.from(layer.children).entries()){
        node.id='atlas-world-shape-'+index;
        const copy=svgNode('use',{href:'#'+node.id,tabindex:'-1'});
        if(node.dataset.name){copy.dataset.face=index;copy.dataset.name=node.dataset.name;}
        tile.append(copy);
      }
      svg.append(tile);tiles.set(i,tile);
    }
    drawBox();
  }
  function hit(node){
    return node.dataset.face!==undefined?layer.children[Number(node.dataset.face)]:node.closest('.av-face');
  }
  const plus=button(tools,'+','放大地图',()=>zoom(.7));
  const minus=button(tools,'−','缩小地图',()=>zoom(1/.7));
  function face(d,name,id,focusCountry){
    const path=svgNode('path',{d,'fill-rule':'evenodd',class:'av-face','data-name':name});
    if(id)path.dataset.region=id;
    if(focusCountry)path.dataset.country=focusCountry;
    if(id||focusCountry){path.setAttribute('tabindex',0);path.setAttribute('role','button');path.setAttribute('aria-label',focusCountry?'聚焦'+name:name);}
    if(id&&id===region){selected=path;selectedLabel=name;path.classList.add('av-selected');}
    layer.append(path);return path;
  }
  try{
    if(!country){
      const {topology,data}=await loadAtlasWorld();
      const [x,y,right,top]=topology.bbox;
      const project=([lon,lat])=>[(lon-x)*1000/(right-x),(top-lat)*560/(top-y)];
      const geometries=topology.objects['分国设色无底色'].geometries;
      for(const row of data.countries){
        face(topologyGeometryPath(topology,geometries[row.featureIndex],project),row.name,'world-'+row.m49Code,({'156':'china','643':'russia'})[row.m49Code]);
      }
      const borders=svgNode('g',{class:'rm-world-border-layer','aria-hidden':'true'});
      drawWorldBorders(borders,topology,project);
      layer.append(borders);
      fitWorld();
      resize=new ResizeObserver(fitWorld);resize.observe(svg);
    }else{
      const response=await fetch(new URL(country==='china'?'./china.geo.json':'./russia.geo.json',import.meta.url),options);
      if(!response.ok)throw Error('区划数据加载失败');
      const geo=await response.json();
      if(country==='china'){
        const project=([x,y])=>[(x-73)*9,(54-y)*10];
        for(const row of createRegionIndex(geo))face(geometryPath(row.feature.geometry,project),row.name,row.id);
        for(const f of geo.features.filter(f=>!f.properties?.name)){
          layer.append(svgNode('path',{d:geometryPath(f.geometry,project),class:'av-border'}));
        }
      }else{
        for(const feature of geo.features)face(geometryPath(feature.geometry,projectRussia),feature.properties.name,feature.properties.id||feature.id);
      }
      const b=layer.getBBox(),padding=Math.max(b.width,b.height)*.045;
      home=[b.x-padding,b.y-padding,b.width+padding*2,b.height+padding*2];
    }
    box=[...(initialBox||home)];target=[...box];drawBox();label.value=selectedLabel;
    if(focusRegion&&selected&&!initialBox)focusPath(selected);
  }catch(error){
    plus.disabled=minus.disabled=true;label.value='地图加载失败';
    button(scope,'重试','重新加载地图',()=>location.reload());
    return {destroy(){controller.abort();wrap.remove();}};
  }
  function focusPath(path,done){
    const b=path.getBBox();
    const ratio=Math.max(1/18,Math.min(1,Math.max(b.width/home[2],b.height/home[3])*1.3));
    const w=home[2]*ratio,h=home[3]*ratio;
    let x=b.x+(b.width-w)/2;
    if(!country)x+=Math.round((box[0]+box[2]/2-x-w/2)/period)*period;
    camera([x,b.y+(b.height-h)/2,w,h],done);
  }
  let regionTimer;
  function activate(path,focus=false){
    clearTimeout(regionTimer);
    if(!path?.dataset.name)return;
    if(focus&&path.dataset.country){focusPath(path,()=>onCountry(path.dataset.country));return;}
    selected?.classList.remove('av-selected');selected=path;path.classList.add('av-selected');
    label.value=selectedLabel=path.dataset.name;
    if(focus&&country!=='china')focusPath(path);
    if(country==='china'&&path.dataset.region){
      // Keep the target mounted until a second tap can focus it.
      if(focus)focusPath(path,()=>onRegion(path.dataset.region,true,[...box]));
      else regionTimer=setTimeout(()=>onRegion(path.dataset.region,false,[...box]),500);
    }
  }
  function at(x,y){return new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse());}
  svg.addEventListener('wheel',event=>{
    event.preventDefault();const p=at(event.clientX,event.clientY);
    const unit=event.deltaMode===1?16:event.deltaMode===2?svg.clientHeight:1;
    const visible=svg.viewBox.baseVal;
    zoom(Math.exp(Math.max(-240,Math.min(240,event.deltaY*unit))*.0025),(p.x-visible.x)/visible.width,(p.y-visible.y)/visible.height);
  },{...options,passive:false});
  wrap.addEventListener('contextmenu',event=>event.preventDefault(),options);
  svg.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||![0,2].includes(e.button))return;
    e.preventDefault();clearTimeout(regionTimer);
    cancelAnimationFrame(frame);frame=0;target=[...box];afterMove=null;
    gesture={start:[...box],scale:svg.getScreenCTM().a,button:e.button,id:e.pointerId,x:e.clientX,y:e.clientY,path:hit(e.target),drag:false};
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
  return {destroy(){clearTimeout(regionTimer);cancelAnimationFrame(frame);resize?.disconnect();controller.abort();wrap.remove();}};
}
