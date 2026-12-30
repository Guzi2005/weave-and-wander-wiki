import {regionShapes,svgNode} from './national-map.js';

// Count records, not sites. Each record contributes once in each documented region.
export function regionTotals(rows,regions){
  const counts=new Map();
  let unplaced=0;
  for(const row of rows){
    const codes=new Set(regions(row));
    if(!codes.size)unplaced++;
    for(const code of codes)counts.set(code,(counts.get(code)||0)+1);
  }
  return {counts,unplaced};
}

export function calendarAreas(entry){
  return [...new Set(entry.places.flatMap(({locator})=>{
    if(!locator||locator.startsWith('world-'))return [];
    if(/^\d{6}$/.test(locator))return [locator.slice(0,2)+'0000'];
    return [locator.replace(/^JP-/,'')];
  }))];
}

function steps(max){
  const levels=[1,2,4,8,16,32,64,128,256];
  return levels.filter(n=>n<=max);
}

async function worldShapes(){
  const {loadWorldMapData,topologyGeometryPath}=await import('../world-map.js');
  const {topology,data}=await loadWorldMapData('mnr');
  const collection=topology.objects['分国设色无底色'].geometries;
  return data.countries.map(c=>['world-'+c.m49Code,topologyGeometryPath(topology,collection[c.featureIndex],([x,y])=>[x*1000,-y*1000]),c.name]);
}

export function geoShapes(features,codeOf,nameOf){
  const polygons=features.map(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates);
  let top=-90,bottom=90;
  for(const shapes of polygons)for(const polygon of shapes)for(const [,y] of polygon[0]){
    top=Math.max(top,y);bottom=Math.min(bottom,y);
  }
  const scale=100*Math.cos((top+bottom)*Math.PI/360);
  return features.map((f,i)=>[codeOf(f.properties),polygons[i].flatMap(p=>p.map(ring=>
    'M'+ring.map(([x,y])=>(x*scale).toFixed(2)+','+(-100*y).toFixed(2)).join(' ')+'Z')).join(''),nameOf(f.properties)]);
}

async function shapes(key){
  if(key==='world'||key.startsWith('world-'))return worldShapes();
  if(key==='japan'||key==='belarus'){
    const regions=await regionShapes(key);
    if(key==='belarus')return regions.map(([id,d])=>[id,d,id==='BY-HM'?'明斯克市':'']);
    const labels=await fetch('/library/japan-boundaries.json').then(r=>r.json());
    return regions.filter(([id])=>id.length===2).map(([id,d])=>[id,d,labels.find(r=>r.code===id)?.name]);
  }
  const china=key==='china',lt=key==='440';
  const admin=china||lt?null:(await import('../adm1.js')).adminCountries[key];
  const file=china?'china':lt?'lithuania-counties':admin.key;
  const {features}=await fetch('/library/'+file+'.geo.json').then(r=>r.json());
  return geoShapes(features,p=>china?String(p.adcode):lt?'LT-'+p.registerCode:p.id,
    p=>admin?.rows.find(r=>r.id===p.id)?.name||p.name);
}

const credits={
  china:['阿里云 DataV · 省级区划','https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json'],
  japan:['国土交通省 N03（2025-01-01）','https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html'],
  belarus:['geoBoundaries · CIESIN（2005）','https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/BLR/ADM1/geoBoundaries-BLR-ADM1.geojson'],
  world:['自然资源部 · 1:1 亿','https://bzdt.ch.mnr.gov.cn/']
};

export function catalogMap(el,{key,title,unit='项',names=new Map(),select,description=''}){
  const global=key==='world',country=key.startsWith('world-');
  const source=credits[country?'world':key];
  const panel=el('aside',{class:'inventory-map inventory-'+(global?'world':key),'aria-label':title});
  const head=el('div',{class:'inventory-heading'},[el('strong',{text:title})]);
  const label=el('output',{'aria-live':'polite'}),legend=el('div',{class:'inventory-scale'});
  const frame=el('div',{class:'inventory-frame'}),foot=el('small');
  const info=el('details',{},[el('summary',{text:'ⓘ','aria-label':'地图来源'})]);
  const citation=(text,href)=>el('a',{href,text,target:'_blank',rel:'noopener noreferrer'});
  if(source)info.append(citation(...source));
  else Promise.all([import('../map-information.js'),import('../adm1.js')]).then(([{layerSource},{adminCountries}])=>{
    const [name,url,note]=layerSource(key==='440'?'lithuania':adminCountries[key].key,'admin');
    info.prepend(citation(name,url),note?'　'+note:'');
  }).catch(()=>info.prepend('行政区划底图'));

  if(key==='belarus')info.append('　',citation('CC BY 3.0','https://creativecommons.org/licenses/by/3.0/'));
  if(description)info.append(el('p',{text:description}));
  const reset=el('button',{type:'button',text:'全部地区',hidden:true});
  reset.onclick=()=>select('');
  const expand=el('button',{type:'button',text:'放大','aria-label':'放大地图'});
  const box=el('div',{class:'inventory-box'},[head,frame,label,legend,foot]);
  head.append(reset,expand);frame.append(info);
  const dialog=el('dialog',{class:'inventory-dialog','aria-label':title});
  function inline(){
    panel.prepend(box);expand.textContent='放大';expand.setAttribute('aria-label','放大地图');expand.focus({preventScroll:true});
  }
  dialog.onclose=inline;
  dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
  expand.onclick=()=>{
    if(dialog.open){dialog.close();return;}
    dialog.append(box);expand.textContent='关闭';expand.setAttribute('aria-label','关闭地图');dialog.showModal();
  };
  panel.append(box,dialog);
  const controls=el('div',{class:'inventory-zoom'});
  let bounds,zoom=1;
  function magnify(next){
    if(!bounds)return;
    zoom=Math.max(1,Math.min(12,next));
    const {x,y,width,height}=bounds;
    const w=width/zoom,h=height/zoom;
    const left=Math.min(x+width-w,Math.max(x,bounds.cx-w/2));
    const top=Math.min(y+height-h,Math.max(y,bounds.cy-h/2));
    const svg=frame.querySelector('svg');
    svg.setAttribute('viewBox',[left,top,w,h].join(' '));
    svg.classList.toggle('magnified',zoom>1);
  }
  for(const [icon,hint,ratio] of [['+','放大一级',1.7],['−','缩小一级',1/1.7],['⟲','复位',0]]){
    const button=el('button',{type:'button',text:icon,'aria-label':hint,title:hint});
    button.onclick=()=>magnify(zoom*ratio);
    controls.append(button);
  }
  frame.append(controls);
  const paths=new Map();
  let stats={counts:new Map(),unplaced:0},active='';
  function describe(code){
    const n=stats.counts.get(code)||0;
    return (names.get(code)||'')+'　'+n+' '+unit;
  }
  function idle(){
    label.textContent=active?describe(active):country?describe(key):
      stats.counts.size+' '+(global?'个国家':'个地区')+(stats.counts.size?'　'+(global?'点选国家查看名录':'点选地图筛选'):'');
  }
  function choose(code){
    if(country||!stats.counts.has(code))return;
    if(dialog.open)dialog.close();
    select(code===active?'':code);
  }
  function paint(){
    const thresholds=steps(Math.max(0,...stats.counts.values()));
    const scale=n=>n?Math.round((thresholds.filter(t=>t<=n).length-1)*4/Math.max(1,thresholds.length-1))+1:0;
    // Keep equal shades together when the count spans more than five powers of two.
    const bins=[0,...thresholds].filter((n,i,a)=>!i||scale(n)!==scale(a[i-1]));
    const tone=n=>n&&thresholds.length===1?4:scale(n);
    legend.replaceChildren(...bins.map((n,i)=>{
      const hi=(bins[i+1]??Math.max(0,...stats.counts.values())+1)-1;
      return el('span',{},[el('i',{'data-tone':tone(n)}),hi>n?n+'–'+hi:String(n)]);
    }),unit);
    legend.hidden=country;
    foot.textContent=stats.unplaced?'另有 '+stats.unplaced+' '+unit+'仅记国家或未限定地区':'';
    foot.hidden=!stats.unplaced;
    reset.hidden=!active||global;
    for(const [code,path] of paths){
      const n=stats.counts.get(code)||0;
      path.dataset.tone=tone(n);
      path.setAttribute('aria-label',describe(code));
      if(!country&&n){
        path.setAttribute('tabindex','0');path.setAttribute('role','button');
        path.setAttribute('aria-pressed',String(code===active));
      }else for(const a of ['role','tabindex','aria-pressed'])path.removeAttribute(a);
    }
    idle();
  }
  async function draw(){
    const data=await shapes(key);
    const svg=svgNode('svg',{role:'group','aria-label':title},frame);
    for(const [code,d,name] of data){
      const path=svgNode('path',{d,'fill-rule':'evenodd','data-region':code},svg);
      if(code==='100000_JD'){path.setAttribute('aria-hidden','true');continue;}
      if(!names.has(code))names.set(code,name||code);
      paths.set(code,path);
      path.onpointerenter=path.onfocus=()=>{label.textContent=describe(code);};
      path.onpointerleave=path.onblur=idle;
      path.onclick=()=>choose(code);
      path.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(code);}};
    }
    paint();
    // Use the same geometry in the sidebar and the enlarged view.
    const {x,y,width,height}=(country?paths.get(key):svg).getBBox();
    const pad=country?Math.max(7,width*.27,height*.27):Math.max(width,height)*.025;
    bounds={x:x-pad,y:y-pad,width:width+2*pad,height:height+2*pad,cx:x+width/2,cy:y+height/2};
    magnify(1);
    let grab;
    svg.onpointerdown=e=>{
      if(zoom===1||e.button!==0)return;
      const v=svg.viewBox.baseVal;
      grab={x:e.clientX,y:e.clientY,cx:v.x+v.width/2,cy:v.y+v.height/2};
    };
    svg.onpointermove=e=>{
      if(!grab)return;
      const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
      if(Math.hypot(dx,dy)<4&&!svg.hasPointerCapture(e.pointerId))return;
      svg.setPointerCapture(e.pointerId);
      const scale=svg.getScreenCTM().a;
      bounds.cx=grab.cx-dx/scale;bounds.cy=grab.cy-dy/scale;
      magnify(zoom);
    };
    svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=()=>{grab=null;};
    svg.onpointerleave=e=>{if(!svg.hasPointerCapture(e.pointerId))grab=null;};
  }
  function start(){
    draw().catch(()=>{
      frame.querySelector('svg')?.remove();paths.clear();
      const retry=el('button',{type:'button',text:'重新加载地图'});
      retry.onclick=()=>{retry.remove();start();};frame.append(retry);
    });
  }
  start();
  return {panel,update(next,code=''){stats=next;active=code;paint();}};
}
