import {parishHref} from './estonian-locality.js';
import {latgalePlaces} from './latgale-places.js';
import {layerSource,updateMapInfo} from './map-information.js';
import {gregRegion,gregRows,gregColor,gregLegend,gregLabel,gregName,gregPaint,hasGreg} from './greg.js';
import {adminByKey} from './adm1.js';
import {mapEditions,resolveMapLayer,mapSourceId} from './map-editions.js';
import {chinaMapParents,hasMappedChildren,loadChinaChildren} from './china-prefectures.js';
import {lithuaniaLayers,lithuaniaLayerLabel,loadLithuaniaLayer,lithuaniaSwatch} from './lithuania-map.js';
import {recordHref} from './geography.js';
import {ethnoTagHref,loadEthnoRegions,PALETTE} from './ethno-regions.js';
import {loadDefault} from './atlas-style.js';
import {currentStyle,paletteKey,readPalette,setPalette,divisionTint,tint,relatedColor,focusScore,overviewColor} from './atlas-colors.js';
import {flatAtlasPoint} from './atlas-projection.js';
import {atlasLettering} from './atlas-lettering.js';
import {createRegionIndex,geometryPath,shortName} from './region-map.js';

// The source SVG uses the local coordinate grid in tools/import-japan-boundaries.py.
async function loadJapanShapes(project,options){
  const [response,{default:regions}]=await Promise.all([
    fetch(new URL('./japan-boundaries.svg',import.meta.url),options),
    import('./japan-boundaries.json',{with:{type:'json'}})
  ]);
  if(!response.ok)throw Error('日本区划加载失败');
  const document=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
  const lonScale=100*Math.cos(Math.PI/5);
  return regions.map(row=>{
    const source=document.getElementById('jp-'+row.code).getAttribute('d');
    const d=source.replace(/([-\d.]+),([-\d.]+)/g,(_,x,y)=>
      project([120+Number(x)/lonScale,47-Number(y)/100]).map(n=>n.toFixed(3)).join(','));
    return {id:'world-392-'+row.code,name:row.name,nativeName:row.ja,d};
  });
}

const NS='http://www.w3.org/2000/svg';
const names={china:'中国',russia:'俄罗斯',lithuania:'立陶宛',japan:'日本',poland:'波兰',belarus:'白俄罗斯'};
const codes={china:'156',japan:'392',lithuania:'440',russia:'643',poland:'616',belarus:'112'};
for(const {key,name,code} of Object.values(adminByKey)){
  names[key]=name;
  codes[key]=code;
}
const childFiles={'511100':'sichuan','513400':'sichuan','522700':'guizhou'};
function hasChildren(id){
  return id==='world-392-26'||Object.hasOwn(childFiles,id)||hasMappedChildren(id);
}
async function childGeometry(id,options){
  if(!Object.hasOwn(childFiles,id))return loadChinaChildren(id,options);
  const response=await fetch(new URL('/library/'+childFiles[id]+'/'+id+'.geo.json',import.meta.url),options);
  if(!response.ok)throw Error('区划读取失败');
  return response.json();
}
let worldData, nextHatch=0;
function projectWorld(){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./atlas-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{worker.terminate();if(data.error)reject(Error(data.error));else resolve(data);};
    worker.onerror=event=>{worker.terminate();reject(Error(event.message));};
  }).catch(async()=> (await import('./atlas-paths.js')).atlasPaths());
}
export function loadAtlasWorld(){
  return worldData??=projectWorld().catch(error=>{worldData=null;throw error;});
}
function svgNode(tag,attributes={}){
  const node=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
  return node;
}

let atlasStyles;
function loadAtlasStyles(){
  if(atlasStyles)return atlasStyles;
  const sheet=new URL('./atlas-map-view.css',import.meta.url).href;
  if(Array.from(document.styleSheets).some(s=>s.href===sheet))return;
  atlasStyles=new Promise((resolve,reject)=>{
    const link=document.createElement('link');
    link.rel='stylesheet';link.href=sheet;link.dataset.atlasSheet='';
    link.onload=()=>resolve();
    link.onerror=()=>{
      link.remove();
      atlasStyles=null;
      reject(Error('地图样式加载失败'));
    };
    document.head.append(link);
  });
  return atlasStyles;
}

export async function mountAtlasMap(host,{palettePreview=false,footer,credits,cover=false,country='',region='',focusRegion=false,lithuaniaLayer='',distributionRegions,distributionGroup,distribution,cityProvince,onCountry,onRegion}={}){
  const localities=distribution?.localities;
  const recorded=distributionRegions&&new Set(distributionRegions);
  const single=distributionGroup!=null;
  if(recorded||single)lithuaniaLayer=single&&(!recorded||lithuaniaLayer!=='admin')?'distribution':'admin';
  const outline=cover&&/^world-\d{3}$/.test(country);
  if(!Object.hasOwn(names,country)&&!gregRegion(country)&&!outline)country='';
  const areaCode=id=>codes[id]||id.slice(6);
  const areaKey=code=>Object.keys(codes).find(id=>codes[id]===code)||'world-'+code;
  const areaName=id=>names[id]||countryShapes.get(id)?.dataset.name||'';
  let stripes;
  const levels=[];
  let colorFocus=null;
  await loadAtlasStyles();
  let mountingCover=cover;
  const wrap=document.createElement('section');wrap.className='av-map';
  const svg=svgNode('svg',{class:'av-surface',role:'group','aria-label':country?names[country]+'一级区划':'世界地图'});
  const layer=svgNode('g'),background=svgNode('g');layer.append(background);svg.append(layer);
  const lettering=atlasLettering(svg,svgNode);
  const scope=document.createElement('div');scope.className='av-scope';
  const tools=document.createElement('div');tools.className='av-tools';
  const label=document.createElement('output');label.className='av-name';
  const plane=document.createElement('div');plane.className='av-camera-plane';plane.append(svg);
  const credit=document.createElement('a');credit.className='av-credit';
  credit.href='https://www.naturalearthdata.com/downloads/10m-cultural-vectors/';
  credit.target='_blank';credit.rel='noopener noreferrer';
  credit.textContent='世界底图 · Natural Earth ↗';
  const legendSlot=cover&&host.parentElement.querySelector('.region-cover-legend');
  const switchSlot=cover&&host.parentElement.querySelector('.region-cover-switch');
  wrap.append(plane,tools);
  if(switchSlot){
    scope.setAttribute('role','group');
    scope.setAttribute('aria-label','地图图层');
    switchSlot.replaceChildren(scope);
  }else wrap.append(scope);
  (footer||wrap).append(label);
  if(!cover)(credits||wrap).prepend(credit);
  const entryCredit=host.querySelector(':scope > .map-information');
  host.replaceChildren(wrap);
  if(entryCredit)host.append(entryCredit);
  const controller=new AbortController(),options={signal:controller.signal};
  function button(parent,text,title,action){
    const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);
    b.addEventListener('click',action,options);parent.append(b);return b;
  }
  let legendTimer;
  if(legendSlot)legendSlot.addEventListener('scroll',()=>{
    legendSlot.classList.add('is-scrolling');
    clearTimeout(legendTimer);
    legendTimer=setTimeout(()=>legendSlot.classList.remove('is-scrolling'),550);
  },{...options,passive:true});

  const settings=document.createElement('details');
  settings.className='av-settings';
  const toggle=document.createElement('summary');
  toggle.title='地图设置';
  toggle.setAttribute('aria-label',toggle.title);
  const menuIcon=document.createElement('img');
  menuIcon.src='/library/icons/tabler/menu-2.svg';
  menuIcon.alt='';menuIcon.width=menuIcon.height=20;
  toggle.append(menuIcon);
  const panel=document.createElement('div');
  settings.append(toggle,panel);
  document.addEventListener('pointerdown',event=>{
    if(!settings.contains(event.target))settings.open=false;
    if(palettePreview&&!scope.contains(event.target))scope.querySelector('.av-places')?.removeAttribute('open');
  },options);
  settings.addEventListener('keydown',event=>{
    if(event.key==='Escape'){settings.open=false;toggle.focus();}
  },options);
  const boundarySwitch=button(panel,'边界着色','边界着色',()=>setBoundaries(!boundaries));
  boundarySwitch.className='av-boundaries';
  boundarySwitch.setAttribute('role','switch');
  const abroadSwitch=button(panel,'域外显示','域外显示',toggleAbroad);
  abroadSwitch.setAttribute('role','switch');
  const storageKey='ww.atlas.lettering';
  let preferences;
  try{preferences=JSON.parse(localStorage.getItem(storageKey));}catch{}
  let showNames=preferences?.visible!==false;
  const nameSwitch=button(panel,'地名显示','地名显示',()=>{
    showNames=!showNames;
    applyLabelSettings();
  });
  nameSwitch.setAttribute('role','switch');
  const languages=document.createElement('div');
  languages.className='av-languages';
  languages.setAttribute('role','group');
  languages.setAttribute('aria-label','地名优先语言');
  panel.append(languages);
  const choices={zh:'汉语',en:'英语',native:'本土语言'};
  let language=Object.hasOwn(choices,preferences?.language)?preferences.language:'zh';
  for(const [value,title] of Object.entries(choices)){
    const item=button(languages,title,'优先'+title,()=>{
      language=value;
      applyLabelSettings();
    });
    item.dataset.language=value;
  }
  function applyLabelSettings(save=true){
    nameSwitch.setAttribute('aria-checked',String(showNames));
    languages.hidden=!showNames;
    for(const item of languages.children)item.setAttribute('aria-pressed',String(language===item.dataset.language));
    if(!save)return;
    try{localStorage.setItem(storageKey,JSON.stringify({visible:showNames,language}));}catch{}
    if(!showNames)lettering.clear();
    else scheduleLabels();
  }
  applyLabelSettings(false);
  if(!palettePreview){
    const lab=button(panel,'地图调色台 ↗','在新窗口打开地图调色台',()=>window.open('/library/atlas-palette.html','_blank','noopener'));
    lab.className='av-palette-link';
  }
  let abroad=false;
  function setAbroad(value){
    abroad=value;
    abroadSwitch.setAttribute('aria-checked',String(value));
  }
  const labelMode=()=>theme==='distribution'?'distribution':!country||outline?'world':
    chinaEthno||theme||country==='lithuania'&&ltLayer==='ethnic'?'culture':'admin';
  let boundaryMode,boundaries;
  function applyStyle(){
    const {national,division,visible}=currentStyle.lines;
    wrap.style.setProperty('--av-sea',currentStyle.sea??'');
    wrap.style.setProperty('--av-national',national);
    wrap.style.setProperty('--av-division',division);
    setBoundaries(theme!=='distribution'&&visible);
  }
  function setBoundaries(enabled){
    boundaries=enabled;
    boundarySwitch.setAttribute('aria-checked',String(enabled));
    svg.classList.toggle('av-hide-boundaries',!enabled);
  }
  let ltLayer=lithuaniaLayer==='ethnic'?'ethnic':'county';
  let chinaEthno=country==='china'&&lithuaniaLayer==='ethnic';
  let theme=!cover&&gregRegion(country)?'distribution':resolveMapLayer(country,lithuaniaLayer);
  let depth=0;
  const openCounties=new Set();
  let legendParish;
  function selectParish(key){
    const path=layer.querySelector('.av-divisions[data-layer="parishes"] [data-region="'+CSS.escape(key)+'"]');
    if(!path)return;
    layer.querySelectorAll('.av-home-region,.av-selected').forEach(p=>p.classList.remove('av-home-region','av-selected'));
    host.dataset.parish=coverRegion=region=key;
    selected=path;
    path.classList.add('av-home-region','av-selected');
    selectedLabel=label.value='';
    renderScope();
    scheduleLabels();
    revealParish(path);
  }
  function revealParish(path){
    // Keep the user's scale. Move only as far as necessary to clear the legend and edges.
    stopFlight();
    const [x,y,w,h]=box,b=path.getBBox();
    const left=(legendSlot.clientWidth/viewportWidth+.035)*w,right=.94*w;
    const shift=(start,size,min,max)=>size>max-min?start+(size-min-max)/2:
      Math.min(0,start-min)+Math.max(0,start+size-max);
    const dx=shift(b.x-x,b.width,left,right),dy=shift(b.y-y,b.height,.07*h,.93*h);
    if(dx||dy)camera([x+dx,y+dy,w,h],true);
  }
  // Keep the track mounted across layer loads and legend refreshes.
  const track=document.createElement('div');
  track.className='av-view-switch';
  track.setAttribute('role','group');
  track.setAttribute('aria-label','地图视图');
  const thumb=document.createElement('div');
  thumb.className='av-view-thumb';
  thumb.setAttribute('aria-hidden','true');
  function placeThumb(){
    const active=track.querySelector('[aria-pressed=true]');
    if(!active||!cover){thumb.remove();return;}
    if(thumb.parentElement===active)return;
    const from=thumb.isConnected&&thumb.getBoundingClientRect();
    thumb.getAnimations().forEach(animation=>animation.cancel());
    active.append(thumb);
    if(!from||!from.width||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const to=thumb.getBoundingClientRect();
    if(!to.width)return;
    const shift='translate('+(from.left-to.left)+'px,'+(from.bottom-to.bottom)+'px) scaleX('+(from.width/to.width)+')';
    thumb.animate([{transform:shift},{transform:'none'}],{duration:280,easing:'cubic-bezier(.22,.8,.22,1)'});
  }
  function renderScope(){
    renderControls();
    showTerritoryKey();
  }
  function renderControls(){
    for(const child of [...scope.children])if(child!==track)child.remove();
    if(!country)track.remove();
    // Keep a manual override through selection and zoom. Reset on entering
    // another map so distribution layers always start without outlines.
    const mode=country+'-'+(theme||(country==='lithuania'?ltLayer:chinaEthno?'ethnic':'admin'));
    if(mode!==boundaryMode){
      boundaryMode=mode;
      settings.open=false;
      abroadSwitch.hidden=!country||theme!=='distribution';
      applyStyle();
      if(palettePreview)host.dispatchEvent(new CustomEvent('atlas-mode',{detail:labelMode()}));
    }
    const legendHost=legendSlot||scope;
    const legendScroll=legendHost.scrollTop;
    if(legendSlot)legendSlot.replaceChildren();
    scope.classList.toggle('av-overview',!country&&!selected&&!theme);
    const link=(text,href)=>{
      const a=document.createElement('a');a.textContent=text+'词条';a.href=href;scope.append(a);
    };
    const showGreg=(id,parent=scope)=>button(parent,gregLabel,'查看'+gregLabel,()=>chooseCountry(id,false,'distribution'));
    const mixedLegend=()=>{
      if(!selected?.dataset.groups?.includes(' '))return;
      const legend=document.createElement('div');legend.className='av-region-legend';
      gregLegend(legend,selected.dataset.groups.split(' ').map(Number),areaCode(country)||areaCode(selected.dataset.division));
      legendHost.append(legend);
    };
    if(!country){
      if(!theme)tools.append(settings);
      if(theme==='distribution'){
        button(scope,'‹ 世界地图','返回世界地图',()=>chooseCountry(''));
        const info=document.createElement('span');info.textContent=gregLabel;scope.append(info,settings);
        const id=selected?.dataset.division||selected?.dataset.country||(gregRegion(selected?.dataset.region)?areaKey(selected.dataset.region.slice(6)):'');
        if(id&&hasGreg(areaCode(id)))button(scope,areaName(id),'查看该国民族分布',()=>chooseCountry(id,false,'distribution'));
        mixedLegend();
      }else if(selected){
        if(gregRegion(selected.dataset.region))showGreg(areaKey(selected.dataset.region.slice(6)));
        button(scope,'‹ 世界地图','返回世界地图',()=>chooseCountry(''));
        link(selected.dataset.name,'#/region/'+selected.dataset.region);
      }else{
        let places=scope;
        {
          const menu=document.createElement('details');
          menu.className='av-places';
          const summary=document.createElement('summary');
          summary.textContent='世界地图';
          places=document.createElement('div');
          menu.append(summary,places);
          menu.onkeydown=e=>{
            if(e.key==='Escape'){menu.open=false;summary.focus();}
          };
          scope.append(menu);
        }
        const search=document.createElement('input');
        search.type='search';search.placeholder='查找国家或地区';
        search.setAttribute('aria-label',search.placeholder);
        places.append(search);
        showGreg('',places);
        const sorted=Object.entries(names).sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'));
        for(const [id,name] of sorted)button(places,name,'聚焦'+name,()=>chooseCountry(id));
        search.oninput=()=>{
          const q=search.value.trim();
          for(const item of places.querySelectorAll('button'))item.hidden=!item.textContent.includes(q);
        };
        search.onkeydown=e=>{
          if(e.key==='Enter')places.querySelector('button:not([hidden])')?.click();
        };
      }
      return;
    }
    if(!cover)scope.prepend(button(scope,'‹ 世界地图','返回世界地图',()=>chooseCountry('')));
    const base=outline?{admin:'地理位置'}:country==='lithuania'?lithuaniaLayers:
      country==='china'?{admin:'省级区划',ethnic:'民族志区域'}:
      gregRegion(country)?{}:{admin:country==='japan'?'都道府县':country==='ukraine'?'一级区划':adminByKey[country].type};
    const views=recorded||single?{
      ...(single?{distribution:gregLabel}:{}),
      ...(recorded?{admin:distribution?.title||(cityProvince?'市级非遗记录':'主要分布')}:{})
    }:{...base,...mapEditions(country)};
    const active=activeLayer();
    if(!cover&&footer){
      const plate=views[active]?.work;
      if(plate&&!host.querySelector(':scope > .map-information'))updateMapInfo(host,layerSource(country,active,views[active]));
      const showSources=active==='textilebase';
      if(active==='fu')updateMapInfo(host,['Finno-Ugric Dataspace',views.fu.url,views.fu.note],{title:'著录地点与坐标',sources:views.fu.points.map(p=>[p.name,p.source])});
      if(showSources&&!host.querySelector(':scope > .map-information')){
        const view=views[active];
        updateMapInfo(host,['拉脱维亚中央统计局',view.url,view.note],{
          title:'著录地与定位参照',
          sources:[['Textilebase Q141','https://reprexbase.eu/textilebase/Item:Q141'],
            ['GeoNames · Abrene','https://www.geonames.org/search.html?country=RU&q=Pitalovo']]
        });
      }
      if(!showSources&&active!=='fu'&&!plate)host.querySelector(':scope > .map-information')?.remove();
    }
    if(cover&&host.dataset.activeLayer!==active){
      const info=layerSource(country,active,views[active],outline);
      const credits=host.closest('.rm-article')?.querySelector('.region-map-sources');
      if(entryMap&&entryCredit){
        host.querySelector(':scope > .map-information')?.remove();
        host.append(entryCredit);
      }else updateMapInfo(host,active==='distribution'&&single?['GREG','#/asset/WW-BIB-GREG-2010','20 世纪 60 年代初的族群分布（论文第 12 页）']:info,active==='admin'?distribution:null);
      if(credits)host.querySelector('.map-information figcaption').append(credits);
      host.dataset.activeLayer=active;
      host.dataset.mapSource=mapSourceId(country,active);
      host.dispatchEvent(new CustomEvent('region-map-layer',{bubbles:true}));
    }
    const tabs=Object.entries(views);
    const segmented=tabs.length>1;
    if(!segmented)track.remove();
    else if(track.parentNode!==scope)scope.append(track);
    const previous=[...track.querySelectorAll('button')];
    for(const [index,[key,view]] of tabs.entries()){
      const title=cover&&key==='admin'&&!outline&&!recorded?'行政区划':country==='lithuania'&&key!=='distribution'?lithuaniaLayerLabel(key):view.label||view;
      const name=title.endsWith('）')?title:title+'（'+layerSource(country,key,view,outline)[0]+'）';
      const b=segmented&&previous[index]||button(segmented?track:scope,name,'查看'+name,()=>{
        chooseCountry(country,false,b.dataset.view);
      });
      b.dataset.view=key;
      if(b.textContent!==name)b.textContent=name;
      b.title=view.attribution||'查看'+name;
      b.setAttribute('aria-label','查看'+name);
      b.setAttribute('aria-pressed',String(key===active));
    }
    for(const old of previous.slice(segmented?tabs.length:0)){
      old.remove();
    }
    if(!cover)link(areaName(country),country==='china'?'#/regions':'#/region/world-'+areaCode(country)+(views[active]?.work?'?layer='+active:country==='lithuania'&&!theme&&ltLayer==='county'?'?layer=counties':''));
    scope.append(settings);
    if(segmented)placeThumb();
    if(cover&&!theme&&!outline&&country!=='lithuania'&&!entryMap)renderDivisionLegend();
    if(cover&&country==='lithuania'&&!theme){
      const legend=document.createElement('div');
      legend.className='av-region-legend';
      for(const path of layer.querySelectorAll('.av-divisions[data-layer="'+ltLayer+'"] .av-face[data-division]')){
        const entry=document.createElement('a');
        entry.className=[...path.classList].find(cls=>cls.startsWith('lt-swatch-'));
        entry.href=recordHref(path.dataset.region);
        if(path.dataset.region===coverRegion)entry.setAttribute('aria-current','page');
        entry.textContent=path.dataset.name;
        legend.append(entry);
      }
      if(legend.childElementCount)legendHost.append(legend);
    }
    if(theme){
      if((cover||country==='japan')&&theme==='distribution'){
        const legend=document.createElement('div');
        legend.className='av-region-legend';
        const areas=new Map();
        const byCountry=single&&layer.querySelector('[data-by-country]');
        for(const path of layer.querySelectorAll('[data-groups]')){
          const ids=byCountry?[path.dataset.division]:path.dataset.groups.split(' ').map(Number);
          for(const id of ids){
            if(!areas.has(id))areas.set(id,[]);
            areas.get(id).push(path);
          }
        }
        for(const [id,paths] of areas){
          const [name,original]=byCountry?[areaName(id),gregName([distributionGroup],areaCode(id))]:gregName([id],areaCode(country)).split(' · ');
          const item=button(legend,name,'聚焦'+name+'分布区',()=>{
            activate(paths.find(path=>path.dataset.groups===String(id))||paths[0],false);
            label.value=selectedLabel=byCountry?name:gregName([id],areaCode(country));
            focusBounds(paths);
          });
          if(original)item.title=name+' · '+original;
          item.style.setProperty('--lt-fill',byCountry?paths[0].style.getPropertyValue('--lt-fill'):gregColor(id));
          item.setAttribute('aria-pressed',String(byCountry?selected?.dataset.division===id:selected?.dataset.groups?.split(' ').includes(String(id))||false));
        }
        if(legend.childElementCount){
          legendHost.append(legend);
          legendHost.scrollTop=legendScroll;
        }
      }else if(theme==='parishes'&&country==='estonia'){
        const legend=document.createElement('nav');
        legend.className='av-region-legend av-parish-legend';
        legend.setAttribute('aria-label','历史教区图例');
        const paths=[...layer.querySelectorAll('.av-divisions[data-layer="parishes"] .av-face[data-division="estonia"]')];
        const collator=new Intl.Collator('et');
        const current=host.dataset.parish;
        const changed=legendParish!==current;
        legendParish=current;
        paths.sort((a,b)=>collator.compare(a.dataset.governorate,b.dataset.governorate)||
          collator.compare(a.dataset.county,b.dataset.county)||collator.compare(a.dataset.name,b.dataset.name));
        let province,county,group;
        for(const path of paths){
          const data=path.dataset;
          if(province!==data.governorate){
            province=data.governorate;
            const heading=document.createElement('strong');
            heading.textContent=province+' 省';
            legend.append(heading);
          }
          if(county!==data.county){
            county=data.county;
            group=document.createElement('details');
            const summary=document.createElement('summary');
            summary.textContent=county+' 县';
            group.append(summary);
            group.open=openCounties.has(county);
            group.ontoggle=()=>{if(group.isConnected)group.open?openCounties.add(data.county):openCounties.delete(data.county);};
            legend.append(group);
          }
          const entry=document.createElement('a');
          entry.href=parishHref(path.dataset.region);
          entry.textContent=path.dataset.name.split(' · ')[0];
          entry.className=[...path.classList].find(cls=>cls.startsWith('lt-swatch-'));
          if(data.region===current){
            entry.setAttribute('aria-current','page');
            if(changed){group.open=true;openCounties.add(county);}
          }
          group.append(entry);
        }
        if(paths.length){
          legendHost.append(legend);
          if(legendSlot){
            legendSlot.scrollTop=legendScroll;
            const active=changed&&legend.querySelector('[aria-current]');
            if(active){
              const bounds=legendSlot.getBoundingClientRect(),r=active.getBoundingClientRect();
              if(r.top<bounds.top||r.bottom>bounds.bottom)legendSlot.scrollTop+=r.top-bounds.top-bounds.height/2;
            }
          }
        }
      }else if(theme==='textilebase'||theme==='culture'||theme==='dress'||(cover&&theme==='ethnic')){
        const legend=document.createElement('div');
        legend.className='av-region-legend';
        if(theme==='textilebase')legend.classList.add('av-garment-key');
        for(const path of layer.querySelectorAll('.av-divisions[data-layer="'+theme+'"] .av-face[data-division="'+country+'"]')){
          const name=path.dataset.name.split(' · ')[0];
          const item=button(legend,name,'聚焦'+name+'分布区',()=>activate(path,true));
          if(path.classList.contains('av-place-point'))item.classList.add('av-point-key');
          else if(theme==='dress'||theme==='textilebase')item.classList.add([...path.classList].find(cls=>cls.startsWith('lt-swatch-')));
          else item.style.setProperty('--lt-fill',path.style.getPropertyValue('--lt-fill'));
          item.setAttribute('aria-pressed',String(path===selected));
        }
        if(legend.childElementCount)legendHost.append(legend);
      }
      if(!cover&&theme==='distribution')mixedLegend();
      if(country==='latvia'&&selected?.dataset.placeKey){
        const ref=document.createElement('a');
        ref.href=selected.dataset.url;
        ref.textContent='查看 '+selected.dataset.placeKey+' 的展品';
        scope.append(ref);
      }
      if(selected?.dataset.ref){
        const ref=document.createElement('a');ref.href=selected.dataset.url;ref.textContent='查看图版';ref.title=selected.dataset.ref;
        if(country==='poland'||theme==='fu')ref.textContent=ref.title;
        ref.target='_blank';ref.rel='noopener noreferrer';scope.append(ref);
      }
      if(selected?.dataset.division)return;
    }
    if(selected&&!selected.classList.contains('av-home-region')){
      const {region:id,name,division}=selected.dataset;
      const href=!division?'#/region/'+id:division==='lithuania'?recordHref(id):
        Object.hasOwn(adminByKey,division)?'#/region/world-'+codes[division]+'/adm1/'+id.toLowerCase():
        id.startsWith('ethno:')?ethnoTagHref(id.slice(6)):'#/region/'+id;
      link(name,href);
    }
  }
  const homeCountry=country;
  let coverRegion=cover?(host.dataset.parish||(focusRegion?region:'')):'';
  const homeLayer=host.dataset.parish?'parishes':host.dataset.coverLayer||'admin';
  const chinaEntry=!!coverRegion&&homeCountry==='china';
  let entryMap=chinaEntry&&!theme&&!chinaEthno;
  let territory,territoryPattern,territoryKey;
  function activeLayer(){
    return theme||(country==='lithuania'?ltLayer:chinaEthno?'ethnic':'admin');
  }
  function comparing(){
    return coverRegion&&country===homeCountry&&activeLayer()!==homeLayer;
  }
  // Resolve the entry from its own dataset even when a shared link opens on
  // another layer. Reuse the same projected rows and cache as the visible map.
  async function homeShape(id){
    const parish=homeLayer==='parishes'?'parishes':'';
    const rows=await divisionRows(homeCountry,parish,homeLayer,false,parish?mapEditions(homeCountry).parishes:null);
    const match=rows.find(row=>row.id===id);
    if(match||!chinaEntry)return match;
    const parent=chinaMapParents(id).at(-1);
    if(parent&&hasChildren(parent)){
      return (await childRows(parent,'china')).find(row=>row.id===id);
    }
  }
  function showTerritoryKey(){
    if(!territoryKey||!comparing()||!legendSlot)return;
    let legend=legendSlot.querySelector('.av-region-legend');
    if(!legend){
      legend=document.createElement('div');
      legend.className='av-region-legend';
      legendSlot.append(legend);
    }
    legend.prepend(territoryKey);
  }
  async function syncTerritory(request){
    if(territory){
      territory.style.display=comparing()?'':'none';
      if(!comparing()||territory.dataset.home===coverRegion)return;
      territory.removeAttribute('d');
      territoryKey=null;
    }
    if(!comparing())return;
    let row;
    try{row=await homeShape(coverRegion);}
    catch{if(request===divisionRequest&&!controller.signal.aborted)label.value='本区边界加载失败';return;}
    if(!row?.d||request!==divisionRequest||controller.signal.aborted)return;
    if(!territory){
      const key='av-territory-'+(++nextHatch);
      const defs=svgNode('defs');
      territoryPattern=svgNode('pattern',{id:key,patternUnits:'userSpaceOnUse',width:9,height:9});
      territoryPattern.append(svgNode('rect',{width:2.4,height:9,fill:'var(--sage,#247d72)',opacity:.68}),
        svgNode('rect',{x:2.4,width:1.25,height:9,fill:'var(--paper,#fffef9)',opacity:.7}));
      defs.append(territoryPattern);svg.prepend(defs);
      // Outside replaceable layers, below labels. Keep pointer events on the map.
      territory=svgNode('path',{class:'av-territory',fill:'url(#'+key+')','fill-rule':'evenodd',
        stroke:'var(--sage,#247d72)','stroke-width':1.25,'vector-effect':'non-scaling-stroke',
        'pointer-events':'none','aria-hidden':'true'});
      layer.after(territory);
      resizeTerritory();
    }
    territory.dataset.home=coverRegion;
    territory.setAttribute('d',row.d);
    const name=row.name.split(' · ')[0];
    territoryKey=button(document.createDocumentFragment(),name,'聚焦'+name,()=>focusPath(territory));
    territoryKey.className='av-territory-key';
    showTerritoryKey();
  }
  // The five Lithuanian cultural articles use the national framing.
  function comparisonTarget(){
    return homeLayer!=='ethnic'&&comparing()&&territory?.dataset.home===coverRegion?territory:null;
  }
  function resizeTerritory(){
    if(box&&viewportWidth)territoryPattern?.setAttribute('patternTransform','rotate(-35) scale('+box[2]/viewportWidth+')');
  }
  let entryOutline;
  if(chinaEntry){
    // Child polygons cover the parent's own stroke. Keep just its outline above them.
    entryOutline=svgNode('path',{fill:'none',stroke:'var(--av-national)','stroke-width':1.5,
      'vector-effect':'non-scaling-stroke','pointer-events':'none','aria-hidden':'true'});
    layer.after(entryOutline);
  }
  let drillFocus=null;
  const coverTarget=()=>coverRegion&&!theme&&layer.querySelector('.av-divisions .av-home-region');
  let home,box,selected=null,selectedLabel='',lastTap,gesture;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const worldWidth=1000,worldHeight=560;
  let target,frame=0,lastFrame=0,resize,flight,settleTimer;
  let zoomBuffer,viewportWidth,viewportHeight;
  function constrainX(x,w){
    if(abroad)return Math.max(-w*.5,Math.min(worldWidth-w*.5,x));
    return w>=worldWidth?(worldWidth-w)/2:Math.max(0,Math.min(worldWidth-w,x));
  }
  function setViewport(bounds){svg.setAttribute('viewBox',bounds.join(' '));}
  function drawBox(){
    clearTimeout(settleTimer);
    stripes?.resize(box[2]/viewportWidth);
    resizeTerritory();
    zoomBuffer=null;plane.style.transform='';setViewport(box);
    updateDivisionColors();
    scheduleLabels();
  }
  let labelFrame;
  function scheduleLabels(){
    cancelAnimationFrame(labelFrame);
    labelFrame=requestAnimationFrame(()=>{
      if(controller.signal.aborted||flight||zoomBuffer||gesture||!box)return;
      if(!showNames)return lettering.clear();
      let paths=!country||theme==='distribution'||theme==='costume'||outline?background.querySelectorAll('.av-face'):
        (colorFocus||levels[0])?.paths||layer.querySelectorAll('.av-divisions .av-face');
      if(entryMap&&levels.length){
        // Neighbours can be open at the same depth. Label their visible children too.
        const expanded=new Set(levels.map(level=>level.parent));
        paths=levels.flatMap(level=>level.paths.filter(path=>!expanded.has(path)));
      }
      if(!paths.length)return;
      const rect=wrap.getBoundingClientRect();
      const obstacles=(entryMap?[tools,scope,label]:cover?[tools]:[tools,scope]).map(el=>{
        const r=el.getBoundingClientRect();
        return {left:r.left-rect.left,top:r.top-rect.top,right:r.right-rect.left,bottom:r.bottom-rect.top};
      });
      const margin=legendSlot?legendSlot.getBoundingClientRect().width:0;
      lettering.layout(recorded&&!theme?Array.from(paths).filter(p=>recorded.has(p.dataset.region)):paths,box,viewportWidth/box[2],margin+6,obstacles,language,currentStyle.labels[labelMode()]);
    });
  }
  controller.signal.addEventListener('abort',()=>cancelAnimationFrame(labelFrame));
  document.fonts.addEventListener('loadingdone',scheduleLabels,options);
  function settleZoom(){
    clearTimeout(settleTimer);
    settleTimer=setTimeout(()=>{if(!gesture&&!flight&&!frame&&zoomBuffer)drawBox();},140);
  }
  function drawZoom(){
    const [x,y,w,h]=box;
    lettering.limitScale(viewportWidth/w);
    if(!zoomBuffer||x<zoomBuffer.x||y<zoomBuffer.y||x+w>zoomBuffer.x+zoomBuffer.w||
       y+h>zoomBuffer.y+zoomBuffer.h||zoomBuffer.w>w*3){
      zoomBuffer={x:x-w*.25,y:y-h*.25,w:w*1.5,h:h*1.5};
      setViewport([zoomBuffer.x,zoomBuffer.y,zoomBuffer.w,zoomBuffer.h]);
    }
    const dx=(zoomBuffer.x-x)*viewportWidth/w,dy=(zoomBuffer.y-y)*viewportHeight/h;
    plane.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+zoomBuffer.w/w+')';
  }
  function flightBox(from,to,t){
    const ease=t*t*t*(t*(t*6-15)+10),logScale=Math.log(to[2]/from[2]);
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
    lettering.clear();
    const from=[...box],aspect=from[2]/from[3];
    // Rasterize the union once. Every intermediate viewport fits in this rectangle.
    const x=Math.min(from[0],to[0]),y=Math.min(from[1],to[1]);
    const w=Math.max(Math.max(from[0]+from[2],to[0]+to[2])-x,
      (Math.max(from[1]+from[3],to[1]+to[3])-y)*aspect);
    const width=viewportWidth,height=viewportHeight;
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
    next[1]=abroad?Math.max(-next[3]*.5,Math.min(worldHeight-next[3]*.5,next[1])):
      Math.max(0,Math.min(worldHeight-next[3],next[1]));
    target=next;
    if(reduced.matches||fly){
      cancelAnimationFrame(frame);frame=0;
      if(reduced.matches||box.every((v,i)=>Math.abs(v-target[i])<target[2]*.00009)){box=[...target];drawBox();}
      else startFlight(target);
      return;
    }
    if(frame)return;
    if(target.every((v,i)=>v===box[i]))return;
    lastFrame=performance.now();
    function tick(now){
      // Match the pointer in one display frame; ease wheel input independently of its sampling rate.
      const alpha=gesture?.drag?1:-Math.expm1(-Math.max(0,now-lastFrame)/62);
      lastFrame=now;
      box=box.map((v,i)=>v+(target[i]-v)*alpha);
      if(box.every((v,i)=>Math.abs(v-target[i])<target[2]*.2/viewportWidth)){
        box=[...target];
        drawZoom();
        if(!gesture)settleZoom();
        frame=0;return;
      }
      drawZoom();
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  // A city or a small island needs a closer view than the country overview.
  const zoomLimit=()=>cover||country==='china'?2000:country?80:18;
  function zoom(factor,fx=.5,fy=.5){
    if(!target)return;
    stopFlight();
    const maxWidth=abroad?Math.max(home[2],worldWidth)*2:home[2];
    const w=Math.max(home[2]/zoomLimit(),Math.min(maxWidth,target[2]*factor));
    const h=w*home[3]/home[2];
    camera([target[0]+fx*(target[2]-w),target[1]+fy*(target[3]-h),w,h],false,true);
  }
  function fitWorld(){
    if(!svg.clientWidth||!svg.clientHeight)return;
    viewportWidth=svg.clientWidth;viewportHeight=svg.clientHeight;
    const w=worldHeight*viewportWidth/Math.max(1,viewportHeight);
    if(home?.[2]===w)return;
    stopFlight();
    const h=box?.[3]||worldHeight,cx=box?box[0]+box[2]/2:worldWidth/2;
    home=[(worldWidth-w)/2,0,w,worldHeight];
    box=[constrainX(cx-w*h/worldHeight/2,w*h/worldHeight),box?.[1]||0,w*h/worldHeight,h];
    target=[...box];
    drawBox();
    if(abroad||recorded||single)focusDistribution();
    else if(comparisonTarget())focusPath(territory);
    else if(host.dataset.parish&&layer.querySelector('.av-home-region'))revealParish(layer.querySelector('.av-home-region'));
    else if(cover&&country==='lithuania'&&!theme){
      // The local polygons can arrive before both the stylesheet and the world basemap.
      // Restore the same country framing when layout interrupts the initial zoom.
      const group=layer.querySelector('.av-divisions[data-layer="'+ltLayer+'"]');
      if(group)focusPath(group);
    }
    else if(cover&&countryShapes.has(country))focusPath(coverTarget()||colorFocus?.parent||countryShapes.get(country));
  }
  function zoomButton(icon,title,action){
    const control=button(tools,'',title,action);
    const image=document.createElement('img');
    image.src='/library/icons/tabler/zoom-'+icon+'.svg';
    image.alt='';image.width=image.height=19;
    control.append(image);
  }
  zoomButton('in','放大地图',()=>zoom(.7));
  zoomButton('out','缩小地图',()=>zoom(1/.7));
  if(cover)zoomButton('reset','复位地图',()=>{
    selected?.classList.remove('av-selected');selected=null;
    if(comparisonTarget()){
      label.value=selectedLabel='';renderScope();focusPath(territory);return;
    }
    const homeRegion=coverTarget();
    if(homeRegion){
      if(entryMap){drillFocus=homeRegion;expandChildren(homeRegion,true);}
      selected=homeRegion;selected.classList.add('av-selected');
      label.value=selectedLabel='';renderScope();focusPath(homeRegion);return;
    }
    label.value=selectedLabel='';
    if(depth){chooseCountry(country,false,'admin');return;}
    renderScope();
    focusDistribution();
  });
  function face(d,name,id,focusCountry,parent=layer){
    const path=svgNode('path',{d,'fill-rule':'evenodd',class:'av-face','data-name':name});
    if(id)path.dataset.region=id;
    if(focusCountry)path.dataset.country=focusCountry;
    if(id||focusCountry){path.setAttribute('tabindex',0);path.setAttribute('role','button');path.setAttribute('aria-label',focusCountry?'聚焦'+name:name);}
    if(id&&(id===coverRegion&&!theme||id===host.dataset.parish))path.classList.add('av-home-region');
    if(id&&id===region){selected=path;selectedLabel=coverRegion||host.dataset.parish?'':name;path.classList.add('av-selected');}
    parent.append(path);return path;
  }
  let regionTimer,backgroundReady,divisionRequest=0;
  const subdivisionPoint=flatAtlasPoint;
  const countryShapes=new Map(),datasets=new Map();
  function focusDistribution(){
    if(recorded&&!theme){
      const matches=levels[0]?.paths.filter(p=>recorded.has(p.dataset.region));
      if(matches?.length)return focusBounds(matches);
    }
    const path=abroad||single&&theme==='distribution'?layer.querySelector('.av-divisions[data-layer="distribution"]'):countryShapes.get(country);
    if(path&&single&&theme==='distribution'&&!path.querySelector('[data-groups]'))return focusPath(countryShapes.get(country));
    if(path)focusPath(path);
  }
  async function toggleAbroad(){
    settings.open=false;
    toggle.focus({preventScroll:true});
    const request=++divisionRequest;
    setAbroad(!abroad);
    label.value='正在载入民族分布…';
    try{
      await drawGreg(country,request);
      if(!single&&request===divisionRequest&&!controller.signal.aborted)focusDistribution();
    }catch{
      if(request!==divisionRequest||controller.signal.aborted)return;
      setAbroad(!!layer.querySelector('[data-abroad]'));
      label.value='民族分布加载失败，请重试';
    }
  }
  async function drawGreg(id,request){
    const codeForNames=areaCode(id);
    const areas=await gregRows(codeForNames,abroad,distributionGroup);
    if(request!==divisionRequest||controller.signal.aborted)return;
    const group=svgNode('g',{class:'av-divisions','data-layer':'distribution'});
    if(abroad)group.dataset.abroad='';
    const colors=gregPaint(group,svgNode);
    const countryColors=new Map();
    if(single&&areas.length>1){
      group.dataset.byCountry='';
      const codes=areas.map(([code])=>code).sort();
      codes.forEach((code,i)=>countryColors.set(code,gregColor(2000+i)));
    }
    let start=performance.now();
    for(const [code,rows] of areas){
      const key=areaKey(code);
      for(const [ids,d] of rows){
        if(performance.now()-start>6){
          await new Promise(resolve=>requestAnimationFrame(resolve));
          if(request!==divisionRequest||controller.signal.aborted)return;
          start=performance.now();
        }
        const name=(!id||abroad?areaName(key)+' · ':'')+gregName(ids,codeForNames||code);
        const path=face(d,name,'greg-'+code+'-'+ids.join('-'),null,group);
        path.dataset.division=key;
        path.dataset.groups=ids.join(' ');
        path.style.setProperty('--lt-fill',countryColors.get(code)??colors.paint(ids));
        if(!id)path.removeAttribute('tabindex');
      }
    }
    if(request!==divisionRequest||controller.signal.aborted)return;
    clearDivisions();
    selected=null;
    selectedLabel=cover?'':areaName(id);
    stripes=colors;
    stripes.resize(box[2]/viewportWidth);
    layer.append(group);
    if(single&&!areas.length)selectedLabel='GREG 未在'+areaName(id)+'单列此族群';
    if(single)focusDistribution();
    abroadSwitch.disabled=false;
    renderScope();
    label.value=selectedLabel;
  }
  function clearDivisions(){
    lettering.clear();
    stripes=null;
    levels.length=0;
    colorFocus=null;
    while(layer.lastElementChild!==background)layer.lastElementChild.remove();
  }
  function divisionRows(id,theme,ltLayer,chinaEthno,edition){
    const datasetKey=id==='lithuania'?'lithuania-'+ltLayer:chinaEthno?'china-ethno':theme?id+'-'+theme:id;
    if(edition?.points&&!datasets.has(datasetKey)){
      datasets.set(datasetKey,edition.points.map((point,i)=>{
        const [x,y]=subdivisionPoint([point.lon,point.lat]);
        return {...point,id:datasetKey+'-'+i,d:'M'+x+','+y+'h0.00001'};
      }));
    }
    if(chinaEthno&&!datasets.has(datasetKey)){
      datasets.set(datasetKey,loadEthnoRegions().then(({tags,units})=>tags.filter(tag=>tag.level==='ethno').map(tag=>({
        id:'ethno:'+tag.id,name:tag.name,d:units.filter(unit=>unit.tags.includes(tag.id)).map(unit=>geometryPath(unit.geometry,subdivisionPoint)).join(' ')
      }))).catch(error=>{datasets.delete(datasetKey);throw error;}));
    }
    if(id==='japan' && !theme && !datasets.has(id)){
      datasets.set(id,loadJapanShapes(subdivisionPoint,options).catch(error=>{datasets.delete(id);throw error;}));
    }
    if(!datasets.has(datasetKey)){
      const geometry=cityProvince?childGeometry(cityProvince,options):id==='lithuania'?loadLithuaniaLayer(ltLayer):fetch(new URL('/library/'+(edition?.file||id+(theme==='ethnic'?'-ethnography':''))+'.geo.json',import.meta.url),options).then(response=>{
        if(!response.ok)throw Error('区划数据加载失败');
        return response.json();
      });
      datasets.set(datasetKey,geometry.then(async geo=>{
        const rows=cityProvince?geo.features.map(feature=>({feature,id:String(feature.properties.adcode),name:feature.properties.name})):id==='china'?createRegionIndex(geo):geo.features.map(feature=>({feature,...feature.properties}));
        if(id==='china')rows.push(...geo.features.filter(feature=>!feature.properties?.name).map(feature=>({feature})));
        const shapes=[];
        let slice=performance.now();
        for(const row of rows){
          if(performance.now()-slice>5){
            await new Promise(resolve=>requestAnimationFrame(resolve));
            if(controller.signal.aborted)return [];
            slice=performance.now();
          }
          shapes.push({county:row.county,governorate:row.governorate,name:row.name,nameEn:row.nameEn,nativeName:row.nativeName,id:row.id,isPark:row.protected,d:geometryPath(row.feature.geometry,subdivisionPoint,id==='lithuania'?3:2)});
        }
        return shapes;
      }).catch(error=>{datasets.delete(datasetKey);throw error;}));
    }
    return datasets.get(datasetKey);
  }
  function childRows(id,division){
    const key='children-'+id;
    if(!datasets.has(key)){
      const rows=division==='japan'?datasets.get('japan').then(rows=>rows.filter(r=>r.id==='world-392-26100')):
        childGeometry(id,options).then(async geo=>{
          const shapes=[];
          let start=performance.now();
          for(const {properties,geometry} of geo.features){
            if(performance.now()-start>5){
              await new Promise(resolve=>requestAnimationFrame(resolve));
              if(controller.signal.aborted)return [];
              start=performance.now();
            }
            shapes.push({id:String(properties.adcode),name:properties.name,d:geometryPath(geometry,subdivisionPoint,String(properties.adcode).length>6?5:3)});
          }
          return shapes;
        });
      datasets.set(key,rows.catch(error=>{datasets.delete(key);throw error;}));
    }
    return datasets.get(key);
  }
  async function chooseCountry(id,initial=false,nextLayer){
    const request=++divisionRequest;
    clearTimeout(regionTimer);
    const keepView=id===country&&nextLayer!==undefined&&(!depth||chinaEntry)&&!abroad;
    const editions=mapEditions(id);
    const previous=theme;
    if(!initial)theme=Object.hasOwn(editions,nextLayer)?nextLayer:'';
    const distribution=theme==='distribution';
    setAbroad(single&&Boolean(id)&&distribution);
    abroadSwitch.disabled=distribution;
    const edition=editions[theme];
    const changingLayer=!distribution&&!previous&&id==='lithuania' && country===id && nextLayer!==undefined && layer.querySelector('.av-divisions[data-layer]');
    depth=0;
    drillFocus=null;
    if(!initial)chinaEthno=id==='china'&&nextLayer==='ethnic';
    if(id==='lithuania'&&nextLayer&&!distribution)ltLayer=nextLayer;
    else if(!initial)ltLayer='county';
    country=id;
    background.classList.toggle('av-world-colors',!id&&!distribution);
    entryMap=chinaEntry&&country===homeCountry&&!theme&&!chinaEthno;
    entryOutline?.removeAttribute('d');
    if(coverRegion)region=comparing()?'':coverRegion;
    else if(!initial)region='';
    selected?.classList.remove('av-selected');selected=null;
    label.value=selectedLabel=cover?'':areaName(id);
    if(!changingLayer)clearDivisions();
    const hatch=syncTerritory(request);
    renderScope();
    svg.setAttribute('aria-label',distribution?gregLabel:id==='lithuania'?names[id]+lithuaniaLayers[ltLayer].name:id?names[id]+(edition?.label||'一级区划'):'世界地图');
    if(!initial&&!changingLayer){
      const view=activeLayer();
      onCountry(id,view==='county'?'counties':view==='admin'&&!recorded&&!host.dataset.parish?'':view);
    }
    if(distribution||id!=='lithuania'){
      try{await loadBackground();}
      catch(error){
        if(mountingCover)throw error;
        if(request===divisionRequest && !controller.signal.aborted){
          label.value='世界底图加载失败';
          button(scope,'重试','重新加载世界底图',()=>chooseCountry(id,true));
        }
        return;
      }
      if(request!==divisionRequest||controller.signal.aborted)return;
    }
    if(distribution){
      if(!keepView&&!single){
        if(id)focusPath(countryShapes.get(id));
        else camera([...home],true);
      }
      selectedLabel=cover?'':areaName(id);
      label.value='正在载入民族分布…';
      try{
        await drawGreg(id,request);
        await hatch;
        if(initial&&request===divisionRequest&&!controller.signal.aborted&&comparisonTarget())focusPath(territory);
      }
      catch(error){
        if(mountingCover)throw error;
        if(request!==divisionRequest||controller.signal.aborted)return;
        label.value='民族分布加载失败';
        button(scope,'重试','重新加载民族分布',()=>chooseCountry(id,false,'distribution'));
      }
      return;
    }
    if(!id){
      const overview=[...home];
      camera(overview,true);return;
    }
    const countryPath=countryShapes.get(id);
    // A cultural layer builds its legend from the loaded polygons. Fit the
    // country after that legend wraps, especially on narrow screens.
    const fitAfterLegend=!cover&&theme==='culture'&&!recorded&&!keepView;
    if(!fitAfterLegend&&!recorded&&!keepView && id!=='lithuania' && (!initial||!focusRegion))focusPath(countryPath);
    if(outline){
      countryPath.classList.add('av-outline');
      svg.setAttribute('aria-label',areaName(id)+'地理位置');
      return;
    }
    try{
      let rows=await divisionRows(id,theme,ltLayer,chinaEthno,edition);
      if(theme==='textilebase'){
        const byCode=new Map(rows.map(row=>[row.id,row]));
        rows=latgalePlaces.filter(p=>p.id!=='LVL').map(p=>{
          if(!p.lon)return {...byCode.get(p.id),...p};
          const [x,y]=subdivisionPoint([p.lon,p.lat]);
          return {...p,d:'M'+x+','+y+'h0.00001'};
        }).sort((a,b)=>Number(!!a.lon)-Number(!!b.lon));
      }
      if(country!==id||request!==divisionRequest||controller.signal.aborted)return;
      if(changingLayer)clearDivisions();
      const group=svgNode('g',{class:changingLayer?'av-divisions av-layer-swap':'av-divisions'});
      if(id==='lithuania')group.dataset.layer=ltLayer;
      if(theme)group.dataset.layer=theme;
      if(!['lithuania','finland','ukraine','france','usa'].includes(id)&&!edition?.points&&theme!=='textilebase')group.setAttribute('clip-path','url(#atlas-clip-'+id+')');
      layer.append(group);
      for(const [index,row] of rows.entries()){
        if(id==='japan'&&!theme&&row.id.length>12)continue;
        if(id==='lithuania'&&!row.id){
          const area=svgNode('path',{class:row.isPark?'av-lt-park':'av-lt-excluded',fill:'#fff','fill-rule':'evenodd',d:row.d,'data-name':row.name});
          const title=svgNode('title');title.textContent=row.name;area.append(title);group.append(area);continue;
        }
        if(!row.name){layer.append(svgNode('path',{class:'av-border',d:row.d}));continue;}
        const title=theme&&row.nativeName?row.name+' · '+row.nativeName:row.name;
        const path=face(row.d,title,row.id,null,group);
        if(theme==='parishes')Object.assign(path.dataset,{county:row.county,governorate:row.governorate});
        const english=row.nameEn||adminByKey[id]?.rows.find(item=>item.id===row.id)?.nameEn;
        if(english)path.dataset.english=english;
        if(row.nativeName)path.dataset.nativeName=row.nativeName;
        if(theme==='textilebase'){
          Object.assign(path.dataset,{placeKey:row.key,url:row.records});
          if(row.lon)path.classList.add('av-place-point');
        }
        if(theme==='fu')path.classList.add('av-place-point');
        if(edition?.points)Object.assign(path.dataset,{ref:row.ref,url:row.url});
        else if(chinaEthno)path.style.setProperty('--area-fill',PALETTE[row.id.slice(6)]);
        else if(theme==='ethnic'||theme==='culture')path.style.setProperty('--lt-fill',tint(...divisionTint(row.id,index)));
        else if(theme)path.classList.add('lt-swatch-'+index%10);
        path.dataset.division=id;
        if(id==='lithuania')path.classList.add(lithuaniaSwatch(ltLayer,index));
      }
      if(!theme&&localities?.length){
        const {default:counties}=await import('./china-divisions/ethnic-counties.json',{with:{type:'json'}});
        if(request!==divisionRequest||controller.signal.aborted)return;
        for(const {properties,geometry} of counties.features){
          const code=String(properties.adcode);
          if(!recorded.has(code))continue;
          const path=face(geometryPath(geometry,subdivisionPoint,4),properties.name,code,null,group);
          path.dataset.division=id;
          path.dataset.locality='少量分布';
        }
      }
      if(!theme&&!chinaEthno&&id!=='lithuania')registerLevel(group);
      if(recorded)focusDistribution();
      if((initial||entryMap)&&region&&id==='china'&&!selected&&!chinaEthno){
        for(const parent of chinaMapParents(region)){
          if(selected||request!==divisionRequest||!hasChildren(parent))break;
          const path=layer.querySelector('.av-face[data-region="'+parent+'"]');
          if(!path)break;
          await expandChildren(path,true);
        }
      }
      if(request!==divisionRequest||controller.signal.aborted)return;
      label.value=selectedLabel;
      renderScope();
      if(coverRegion==='world-392-26100'&&!theme){
        const parent=group.querySelector('[data-region="world-392-26"]');
        if(parent)await expandChildren(parent,true);
      }else if((initial||entryMap)&&focusRegion&&selected&&(!coverRegion||entryMap)){
        drillFocus=selected;
        await expandChildren(selected);
        if(entryMap&&drillFocus){
          entryOutline.setAttribute('d',drillFocus.getAttribute('d'));
          showPeers(drillFocus);
        }
      }
      if(request!==divisionRequest||controller.signal.aborted)return;
      await hatch;
      if(request!==divisionRequest||controller.signal.aborted)return;
      if(changingLayer)onCountry(id,ltLayer==='county'?'counties':'ethnic');
      if(initial&&comparisonTarget())focusPath(territory);
      else if(id==='lithuania'&&!changingLayer)focusPath(group);
      else if((initial&&focusRegion)||coverTarget())focusPath(coverTarget()||selected||countryPath);
      else if(fitAfterLegend)focusPath(group);
      scheduleLabels();
      // A slow or unavailable world basemap must not block the official county layer.
      if(id==='lithuania')loadBackground().catch(()=>{});
    }catch(error){
      if(mountingCover)throw error;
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
    return backgroundReady??=loadAtlasWorld().then(({context,countries,borders})=>{
      if(controller.signal.aborted)return;
      const fragment=document.createDocumentFragment();
      if(context)fragment.append(svgNode('path',{d:context,fill:'#faf9ef','fill-rule':'evenodd','pointer-events':'none'}));
      for(const row of countries){
        const key=areaKey(row.m49Code);
        const path=face(row.d,row.name,'world-'+row.m49Code,names[key]?key:null,fragment);
        path.style.setProperty('--world-fill',overviewColor(path.dataset.region));
        if(row.isoAlpha2)path.dataset.iso=row.isoAlpha2;
        if(cover){path.removeAttribute('tabindex');path.removeAttribute('role');path.style.pointerEvents='none';}
        countryShapes.set(key,path);
      }
      const lines=svgNode('g',{class:'rm-world-border-layer','aria-hidden':'true','pointer-events':'none'});
      for(const attrs of borders)lines.append(svgNode('path',attrs));
      fragment.append(lines);background.append(fragment);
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
    // Focus the mainland without losing remote islands or overseas regions from the layer.
    const extent=(path.dataset.region||path.dataset.home)==='US-AK'?[-164.99,72,-130,54]:{usa:[-125,49,-66,25],france:[-5,51,10,41],uk:[-9,61,2,50],ukraine:[22,52.5,40.5,44]}[path.dataset.country];
    let b=path.getBBox();
    if(path.classList.contains('av-place-point')){
      const whole=path.parentNode.getBBox();
      b={x:b.x-whole.width*.32,y:b.y-whole.height*.32,width:whole.width*.64,height:whole.height*.64};
    }
    if(extent){
      const [x,y]=subdivisionPoint(extent.slice(0,2)),[east,south]=subdivisionPoint(extent.slice(2));
      b={x,y,width:east-x,height:south-y};
    }
    fitBounds(b);
  }
  function focusBounds(paths){
    const boxes=paths.map(path=>path.getBBox());
    const x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y));
    fitBounds({x,y,width:Math.max(...boxes.map(b=>b.x+b.width))-x,height:Math.max(...boxes.map(b=>b.y+b.height))-y});
  }
  function fitBounds(b){
    const top=cover ? .07 : Math.min(.48,(scope.offsetTop+scope.offsetHeight+8)/viewportHeight);
    const bottom=cover ? .09 : .12;
    // The map continues behind the legend. Only its initial framing and
    // double-click focus use the unobstructed portion of the cover.
    const inset=legendSlot?legendSlot.getBoundingClientRect().width/viewportWidth:0;
    const available=home[2]*(1-inset);
    const needed=Math.max(b.width/available*(cover?1.22:1.4),b.height/home[3]*1.1/(1-top-bottom));
    const ratio=Math.max(1/zoomLimit(),abroad?needed:Math.min(1,needed));
    const w=home[2]*ratio,h=home[3]*ratio;
    const x=b.x+(b.width-w)/2-w*inset/2;
    camera([x,b.y+(b.height-h)/2-h*(top-bottom)/2,w,h],true);
  }
  function renderDivisionLegend(){
    if(!legendSlot||entryMap)return;
    const paths=chinaEthno?layer.querySelectorAll('.av-face[data-region^="ethno:"]'):(colorFocus||levels[0])?.paths;
    if(!paths?.length)return;
    const scroll=legendSlot.scrollTop;
    const legend=document.createElement('div');
    legend.className='av-region-legend';
    for(const path of paths){
      if(recorded&&!chinaEthno&&!colorFocus&&!recorded.has(path.dataset.region))continue;
      const name=path.dataset.name+(path.dataset.locality?'（'+path.dataset.locality+'）':'');
      const item=button(legend,name,'聚焦'+name,()=>activate(path,true));
      item.style.setProperty('--lt-fill',path.style.getPropertyValue('--area-fill'));
      item.setAttribute('aria-pressed',String(path===selected));
    }
    legendSlot.replaceChildren(legend);
    legendSlot.scrollTop=scroll;
  }
  function registerLevel(group,parent=null){
    const owner=parent&&levels.find(level=>level.group===parent.parentNode);
    const paths=Array.from(group.querySelectorAll('.av-face'));
    if(country==='china')for(const path of paths){
      const {region,name}=path.dataset;
      path.dataset.mapLabel=shortName(name,region).replace(/(朝鲜|土家|藏|彝|布依|苗|哈尼|壮|傣|白|傈僳|回|蒙古|柯尔克孜|哈萨克).*自治州$/,'');
    }
    const level={group,parent,owner,paths,bounds:parent?.getBBox(),rank:owner?owner.rank+1:0};
    level.insideEntry=entryMap&&(parent?.dataset.region===coverRegion||owner?.insideEntry);
    levels.push(level);
    updateDivisionColors(true);
  }
  function updateDivisionColors(force=false){
    if(!levels.length||(!force&&levels.length===1))return;
    const inset=legendSlot?legendSlot.getBoundingClientRect().width/viewportWidth:0;
    let focus=null,best=0;
    for(const level of levels){
      if(!level.parent)continue;
      const score=focusScore(level.bounds,box,inset,level===colorFocus);
      if(score&&(!focus||level.rank>focus.rank||level.rank===focus.rank&&score>best)){
        focus=level;best=score;
      }
    }
    const changed=colorFocus!==focus;
    if(!force&&!changed)return;
    colorFocus=focus;
    const base=focus||levels[0];
    for(const level of levels){
      // A lower level inherits the hue of its ancestor in the comparison
      // level, even when several neighbouring branches are expanded.
      let branch=level;
      while(branch.owner&&branch.owner!==base)branch=branch.owner;
      const related=!entryMap&&level!==base&&branch.owner===base;
      const parentTint=related?divisionTint(branch.parent.dataset.region,base.paths.indexOf(branch.parent)):null;
      level.paths.forEach((path,index)=>{
        const color=entryMap||level===base?tint(...divisionTint(path.dataset.region,index)):
          related?relatedColor(parentTint,index,level.rank-base.rank):'#d5eae2';
        const muted=recorded&&level===levels[0]&&!recorded.has(path.dataset.region);
        if(muted){path.removeAttribute('tabindex');path.removeAttribute('role');path.style.pointerEvents='none';}
        const inside=entryMap&&(path.dataset.region===coverRegion||level.insideEntry);
        if(entryMap)path.classList.toggle('av-context',!inside);
        path.style.setProperty('--area-fill',muted?'#e0e7e4':path.dataset.locality?'#bd6733':recorded?'#73b9aa':color);
      });
    }
    if(changed&&legendSlot&&!entryMap){
      legendSlot.scrollTop=0;
      renderDivisionLegend();
    }
  }
  // A county at a prefectural boundary can have peers in a different file.
  // Fetch only nearby parents, without holding up the entry's own map.
  function showPeers(path){
    const level=levels.find(item=>item.group===path.parentNode);
    if(!level?.owner)return;
    const b=path.getBBox();
    for(const parent of level.owner.paths){
      if(parent===level.parent||!hasChildren(parent.dataset.region))continue;
      const p=parent.getBBox();
      if(p.x>b.x+b.width*1.3||p.y>b.y+b.height*1.3||
         p.x+p.width<b.x-b.width*.3||p.y+p.height<b.y-b.height*.3)continue;
      expandChildren(parent,true);
    }
  }
  async function expandChildren(path,restoring=false){
    const {region:id,division}=path.dataset;
    if(!hasChildren(id)||levels.some(level=>level.parent===path))return;
    const request=divisionRequest;
    try{
      const rows=await childRows(id,division);
      if(controller.signal.aborted||request!==divisionRequest||(!restoring&&selected!==path))return;
      if(!rows.length||levels.some(level=>level.parent===path))return;
      const group=svgNode('g',{class:'av-divisions av-children','data-parent':id});
      for(const row of rows){
        const child=face(row.d,row.name,row.id,null,group);
        child.dataset.division=division;
        if(row.nativeName)child.dataset.nativeName=row.nativeName;
      }
      layer.append(group);registerLevel(group,path);depth=1;renderScope();scheduleLabels();
    }catch{if(selected===path)label.value='下级区划加载失败，请双击重试';}
  }
  function activate(path,focus=false){
    clearTimeout(regionTimer);
    if(!path?.dataset.region)return;
    if(country==='estonia'&&theme==='parishes'&&path.dataset.division==='estonia'&&path.dataset.region!==host.dataset.parish){
      location.hash=parishHref(path.dataset.region);
      return;
    }
    if(focus&&coverRegion&&!path.dataset.division){focusPath(path);return;}
    if(focus&&theme==='distribution'&&!path.dataset.division&&gregRegion(path.dataset.region)){
      chooseCountry(areaKey(path.dataset.region.slice(6)),false,'distribution');return;
    }
    if(focus&&path.dataset.country){chooseCountry(path.dataset.country);return;}
    if(focus&&country&&!path.dataset.division)chooseCountry('');
    selected?.classList.remove('av-selected');selected=path;path.classList.add('av-selected');
    label.value=selectedLabel=path.classList.contains('av-home-region')?'':path.dataset.name;
    renderScope();
    if(focus){
      drillFocus=path;
      focusPath(path);
      if(!recorded)expandChildren(path);
      if(entryMap)showPeers(path);
    }
    if(!cover&&theme==='fu'&&path.dataset.ref)onRegion(path.dataset.region,focus,path.dataset.division,theme);
    if(!cover&&theme==='culture'&&path.dataset.division===country)onRegion(path.dataset.region,focus,country,theme);
    if(!cover&&theme==='textilebase'&&path.dataset.placeKey)onRegion(path.dataset.region,focus,'latvia',theme);
    if(!cover&&path.dataset.division==='china'&&!chinaEthno&&!theme){
      if(focus)onRegion(path.dataset.region,true);
      else regionTimer=setTimeout(()=>onRegion(path.dataset.region,false),500);
    }
  }
  function drillUp(){
    if(!drillFocus||recorded||theme||chinaEthno)return;
    const level=levels.find(item=>item.group===drillFocus.parentNode);
    if(!level)return;
    // The camera follows geographic parents, even after crossing to a sibling.
    const parent=level.parent;
    // Fold the branch being left, without discarding other explored branches.
    const branch=levels.find(item=>item.parent===drillFocus);
    if(branch&&(!entryMap||!chinaMapParents(coverRegion).includes(drillFocus.dataset.region))){
      for(let i=levels.length-1;i>=0;i--){
        let item=levels[i];
        while(item&&item!==branch)item=item.owner;
        if(item){levels[i].group.remove();levels.splice(i,1);}
      }
      colorFocus=null;
      updateDivisionColors(true);
      scheduleLabels();
    }
    selected?.classList.remove('av-selected');
    selected=drillFocus=parent;
    parent?.classList.add('av-selected');
    label.value=selectedLabel=parent?.dataset.name||'';
    renderScope();
    focusPath(parent||level.group);
    if(!cover&&country==='china')onRegion(parent?.dataset.region||'',!!parent);
  }
  function wheelZoom(event){
    if(event.target.closest('.av-places'))return;
    if(event.currentTarget===legendSlot&&legendSlot.scrollHeight>legendSlot.clientHeight)return;
    event.preventDefault();
    if(gesture||!event.deltaY)return;
    const rect=wrap.getBoundingClientRect();
    const unit=event.deltaMode===1?16:event.deltaMode===2?rect.height:1;
    const delta=Math.max(-240,Math.min(240,event.deltaY*unit));
    zoom(Math.exp(delta*.0018),(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height);
  }
  wrap.addEventListener('wheel',wheelZoom,{...options,passive:false});
  if(legendSlot)legendSlot.addEventListener('wheel',wheelZoom,{...options,passive:false});
  wrap.addEventListener('contextmenu',event=>event.preventDefault(),options);
  svg.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||![0,2].includes(e.button))return;
    e.preventDefault();clearTimeout(regionTimer);
    stopFlight();cancelAnimationFrame(frame);frame=0;target=[...box];
    gesture={start:[...box],scale:viewportWidth/box[2],button:e.button,id:e.pointerId,x:e.clientX,y:e.clientY,path:e.target.closest('.av-face'),drag:false};
    svg.setPointerCapture(e.pointerId);
  },options);
  svg.addEventListener('pointermove',e=>{
    if(!gesture){const name=e.target.dataset.name||selectedLabel;if(label.value!==name)label.value=name;return;}
    if(gesture.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5)gesture.drag=true;
    if(gesture.drag){
      const [x,y,w,h]=gesture.start;
      camera([x-(e.clientX-gesture.x)/gesture.scale,y-(e.clientY-gesture.y)/gesture.scale,w,h],false,true);
    }
  },options);
  svg.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const {button,drag,path}=gesture;
    if(drag&&frame){cancelAnimationFrame(frame);frame=0;box=[...target];drawZoom();}
    gesture=null;
    if(zoomBuffer)settleZoom();
    if(button!==0||drag){lastTap=null;return;}
    if(!path){lastTap=null;drillUp();return;}
    const time=performance.now(),double=lastTap?.path===path&&time-lastTap.time<500;
    lastTap=double?null:{time,path};
    // Unlabelled land outside the active layer is also background. Give the
    // second tap priority so neighbouring areas can still be explored.
    if(!double&&!entryMap&&drillFocus&&country==='china'&&!theme&&!chinaEthno&&!recorded&&
        !(colorFocus||levels[0])?.paths.includes(path)&&
        path!==drillFocus){
      regionTimer=setTimeout(()=>{lastTap=null;drillUp();},500);
      return;
    }
    activate(path,double);
  },options);
  svg.addEventListener('lostpointercapture',()=>{gesture=null;if(!frame&&zoomBuffer)settleZoom();},options);
  svg.addEventListener('dblclick',e=>{e.preventDefault();},options);
  svg.addEventListener('pointerleave',()=>{label.value=selectedLabel;},options);
  svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e.target,true);}},options);
  fitWorld();resize=new ResizeObserver(fitWorld);resize.observe(svg);
  try{
    await chooseCountry(country,true);
    mountingCover=false;
  }catch(error){
    destroy();
    throw error;
  }
  function repaint(){
    applyStyle();
    scheduleLabels();
    for(const path of countryShapes.values())path.style.setProperty('--world-fill',overviewColor(path.dataset.region));
    updateDivisionColors(true);
    if(chinaEthno||theme==='culture'||theme==='ethnic'){
      layer.querySelectorAll('.av-divisions .av-face').forEach((path,index)=>{
        const id=path.dataset.region;
        if(chinaEthno)path.style.setProperty('--area-fill',PALETTE[id.slice(6)]);
        else if(path.style.getPropertyValue('--lt-fill'))path.style.setProperty('--lt-fill',tint(...divisionTint(id,index)));
      });
    }
    if(legendSlot||theme)renderScope();
  }
  async function refreshDefault(){
    try{await loadDefault();}catch{return;}
    if(!controller.signal.aborted){setPalette(readPalette());repaint();}
  }
  if(!palettePreview)refreshDefault();
  if(!palettePreview)window.addEventListener('storage',event=>{
    if(event.key===paletteKey+'.site')refreshDefault();
    if(event.key===paletteKey||event.key===null){setPalette(readPalette());repaint();}
  },options);
  return {repaint,selectParish,previewMode(mode){
    if(!palettePreview||mode===labelMode())return;
    return chooseCountry(mode==='world'||mode==='distribution'?'':'china',false,
      mode==='culture'?'ethnic':mode==='distribution'?'distribution':'admin');
  },destroy};
  function destroy(){clearTimeout(legendTimer);clearTimeout(regionTimer);clearTimeout(settleTimer);flight?.animation.cancel();cancelAnimationFrame(frame);resize.disconnect();controller.abort();label.remove();credit.remove();scope.remove();wrap.remove();}
}
