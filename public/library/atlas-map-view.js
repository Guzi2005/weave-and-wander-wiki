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

export async function mountAtlasMap(host,{country='',region='',focusRegion=false,onCountry,onRegion}={}){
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
    const b=button(scope,names[id],'聚焦'+names[id],()=>onCountry(id));
    b.setAttribute('aria-pressed',String(id===country));
  }
  let home,box,selected=null,selectedLabel='',lastTap,gesture;
  function drawBox(){svg.setAttribute('viewBox',box.join(' '));}
  function zoom(factor,x=box[0]+box[2]/2,y=box[1]+box[3]/2){
    const w=Math.max(home[2]/18,Math.min(home[2],box[2]*factor)),ratio=w/box[2];
    box=w===home[2]?[...home]:[x+(box[0]-x)*ratio,y+(box[1]-y)*ratio,w,box[3]*ratio];drawBox();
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
      home=[-4,-4,1008,568];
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
    box=[...home];drawBox();label.value=selectedLabel;
    if(focusRegion&&selected)focusPath(selected);
  }catch(error){
    plus.disabled=minus.disabled=true;label.value='地图加载失败';
    button(scope,'重试','重新加载地图',()=>location.reload());
    return {destroy(){controller.abort();wrap.remove();}};
  }
  function focusPath(path){
    const b=path.getBBox();
    const ratio=Math.max(1/18,Math.min(1,Math.max(b.width/home[2],b.height/home[3])*1.3));
    const w=home[2]*ratio,h=home[3]*ratio;
    box=[b.x+(b.width-w)/2,b.y+(b.height-h)/2,w,h];drawBox();
  }
  let regionTimer;
  function activate(path,focus=false){
    clearTimeout(regionTimer);
    if(!path?.dataset.name)return;
    if(focus&&path.dataset.country){onCountry(path.dataset.country);return;}
    selected?.classList.remove('av-selected');selected=path;path.classList.add('av-selected');
    label.value=selectedLabel=path.dataset.name;
    if(focus)focusPath(path);
    if(country==='china'&&path.dataset.region){
      // Keep the target mounted until a second tap can focus it.
      if(focus)onRegion(path.dataset.region,true);
      else regionTimer=setTimeout(()=>onRegion(path.dataset.region,false),500);
    }
  }
  function at(x,y){return new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse());}
  svg.addEventListener('wheel',event=>{
    event.preventDefault();const p=at(event.clientX,event.clientY);
    zoom(Math.exp(Math.sign(event.deltaY)*.15),p.x,p.y);
  },{...options,passive:false});
  wrap.addEventListener('contextmenu',event=>event.preventDefault(),options);
  svg.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||![0,2].includes(e.button))return;
    e.preventDefault();clearTimeout(regionTimer);
    gesture={button:e.button,id:e.pointerId,x:e.clientX,y:e.clientY,anchor:at(e.clientX,e.clientY),path:e.target.closest('.av-face'),drag:false};
    svg.setPointerCapture(e.pointerId);
  },options);
  svg.addEventListener('pointermove',e=>{
    if(!gesture){label.value=e.target.dataset.name||selectedLabel;return;}
    if(gesture.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5)gesture.drag=true;
    if(gesture.drag){const p=at(e.clientX,e.clientY);box[0]+=gesture.anchor.x-p.x;box[1]+=gesture.anchor.y-p.y;drawBox();}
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
  return {destroy(){clearTimeout(regionTimer);controller.abort();wrap.remove();}};
}
