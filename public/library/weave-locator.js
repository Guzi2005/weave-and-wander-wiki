import {divisionTint,setPalette,readPalette,currentStyle} from './atlas-colors.js';
import {interactiveLocator} from './locator-interaction.js';
import {adminByKey} from './adm1.js';
import {loadDefault} from './atlas-style.js';
// Administrative context only. Do not infer a workshop from a pattern name.
const maps={
  '320600':['china-divisions/320000','江苏省 · 南通市','320600'],
  '330400':['china-divisions/330000','浙江省 · 嘉兴市','330400'],
  '310151':['china-divisions/310000','上海市 · 崇明区','310151'],
  '330281102':['china-divisions/330281','余姚市 · 小曹娥镇','330281102'],
  '330281':['china-divisions/330200','宁波市 · 余姚市','330281'],
  'FI-10':['finland','芬兰 · 拉普兰区','world-246/adm1/fi-10'],
  'GB-SCT':['uk','英国 · 苏格兰','world-826/adm1/gb-sct']
};
const datasets=new Map();
// Resolve only a known administrative layer. A place name can be more specific
// than the highlighted boundary, so retain the supplied label and target link.
async function administrativeLayer(holder,id){
  const country=holder.dataset.adminCountry||holder.dataset.calendarCountry;
  if(/^\d{6}$/.test(id)&&id.endsWith('0000'))return 'china';
  if(country==='616'&&/^PL-(?:\d{4}|\d{7})$/.test(id))return 'polish-divisions/'+id.slice(3,id.length===7?5:7);
  if(!country)return;
  if(country==='440'&&id.startsWith('LT-'))return 'lithuania-counties';
  if(country==='156'&&/^\d{6}$/.test(id)){
    const {chinaDivision}=await import('./china-prefectures.js');
    const parent=chinaDivision(id)?.parent;
    if(parent)return 'china-divisions/'+parent;
  }
  const {adminCountries}=await import('./adm1.js');
  const data=adminCountries[country];
  if(data?.rows.some(r=>r.id===id))return data.key;
}
export async function drawWeaveLocator(holder){
  const id=holder.dataset.weaveLocator;
  if(/^(world-\d{3}|area-\d{3}|JP-\d{2})$/.test(id)){
    try{
      const {drawDollLocator}=await import('./doll-locator.js');
      const point=holder.dataset.placePoint?.split(',').map(Number);
      await drawDollLocator(holder,id,point?{point}:undefined);
      if(point){
        const credit=document.createElement('figcaption');
        credit.innerHTML='<a href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/">Natural Earth 5.1.1</a> · <a href="https://www.geonames.org/">GeoNames CC BY 4.0</a> · 城镇参考点';
        holder.classList.add('lt-map-location');
        holder.append(credit);
        const {installMapInfo}=await import('./map-information.js');
        installMapInfo(holder);
      }
    }catch{/* Keep the region link when the map is unavailable. */}
    return;
  }
  const region=(!holder.querySelector('a')&&Object.hasOwn(maps,id)?null:await administrativeLayer(holder,id).catch(()=>null))||
    (/^RU-[A-Z]{2,3}$/.test(id)?'russia':id==='520000'?'china':null);
  const state=/^US-(CO|OK|UT|WA|WI)$/.test(id);
  if(!region&&!state&&!Object.hasOwn(maps,id))return;
  const [file,label,path]=region?[region,'','']:state?['usa','','world-840/adm1/'+id.toLowerCase()]:maps[id];
  try{
    if(!datasets.has(file))datasets.set(file,fetch('/library/'+file+'.geo.json').then(r=>r.json()));
    const {features}=await datasets.get(file);
    const key=f=>file==='lithuania-counties'?'LT-'+f.properties.registerCode:String(f.properties.id||f.properties.adcode);
    const lon=x=>region==='russia'&&x<0?x+360:x;
    const selected=new Set(holder.dataset.calendarAreas?.split(' ')||[id]);
    const target=features.find(f=>key(f)===id);
    if(!target)return;
    const areas=features.filter(f=>!['US-AK','US-HI'].includes(key(f)));
    let west=180,east=-180,north=-90,south=90;
    const polygons=f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
    for(const f of areas)for(const poly of polygons(f))for(const [x,y] of poly[0]){
      west=Math.min(west,lon(x));east=Math.max(east,lon(x));north=Math.max(north,y);south=Math.min(south,y);
    }
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const aspect=Math.cos((north+south)*Math.PI/360);
    const sx=590/(east-west),sy=sx/aspect;
    canvas.width=600;canvas.height=Math.ceil(10+(north-south)*sy);
    canvas.style.cssText='display:block;width:100%;max-height:175px;object-fit:contain;margin-bottom:5px';
    await loadDefault().catch(()=>{});
    setPalette(readPalette());
    ctx.strokeStyle=currentStyle.lines.division;ctx.lineWidth=1.7;
    const polish=file.startsWith('polish-divisions/');
    const choices=[];
    for(const f of areas){
      const boundary=new Path2D();
      for(const poly of polygons(f)){
      const [ink,percent]=divisionTint(key(f),areas.indexOf(f));
      const highlighted=selected.has(key(f));
      ctx.globalAlpha=highlighted?1:percent/100*(f===target?1:.38);
      ctx.fillStyle=highlighted?'#187970':ink;
      ctx.beginPath();
      for(const ring of poly){
        ring.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](5+(lon(x)-west)*sx,5+(north-y)*sy));
        ctx.closePath();
        ring.forEach(([x,y],i)=>boundary[i?'lineTo':'moveTo'](5+(lon(x)-west)*sx,5+(north-y)*sy));
        boundary.closePath();
      }
      ctx.fill('evenodd');
      if(currentStyle.lines.visible)ctx.stroke();
      if(highlighted){
        ctx.save();
        ctx.strokeStyle='#125f59';ctx.lineWidth=3;ctx.stroke();
        ctx.restore();
      }
      }
      const code=key(f);
      const parent=holder.dataset.adminCountry||holder.dataset.calendarCountry||adminByKey[file]?.code||({usa:'840',russia:'643',finland:'246',uk:'826'})[file];
      const route=polish?'world-616-teryt-'+code.slice(3):/^\d{6,9}$/.test(code)?code:file==='lithuania-counties'?'world-440/adm1/'+f.properties.registerCode:
        parent?'world-'+parent+'/adm1/'+code.toLowerCase():null;
      const name=adminByKey[file]?.rows.find(row=>row.id===code)?.name||f.properties.name||f.properties.NAME||code;
      if(route)choices.push({name,href:polish&&code===id?holder.querySelector('a').getAttribute('href'):'#/region/'+route,path:boundary});
    }
    if(polish&&holder.dataset.placePoint){
      const [x,y]=holder.dataset.placePoint.split(',').map(Number);
      ctx.globalAlpha=1;ctx.beginPath();ctx.arc(5+(x-west)*sx,5+(north-y)*sy,12,0,2*Math.PI);
      ctx.fillStyle='#ae4653';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke();
    }
    const interact=()=>{
      if(holder.dataset.calendarAreas)return;
      const source=polish?['Geoportal · 波兰行政区划','https://github.com/waszkiewiczja/GeoJSON-Polska-Wojewodztwa-Powiaty-Gminy','2025-08 · 公共领域 · 简化边界'+(holder.dataset.placePoint?' · 城镇点 GeoNames CC BY 4.0':'')]:file.startsWith('china-divisions/')?['DataV','https://geo.datav.aliyun.com/areas_v3/bound/'+file.split('/')[1]+'_full.json']:file==='lithuania-counties'?'lithuania':file;
      interactiveLocator(holder,canvas,choices,source);
    };
    // Small oblasts disappear at sidebar scale. Ring the feature, not a town.
    if(region==='russia'&&!holder.dataset.calendarAreas){
      let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
      for(const poly of polygons(target))for(const [x,y] of poly[0]){
        const px=5+(lon(x)-west)*sx,py=5+(north-y)*sy;
        l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py);
      }
      if(Math.max(r-l,b-t)<36){
        ctx.globalAlpha=1;
        ctx.beginPath();
        ctx.arc((l+r)/2,(t+b)/2,Math.max(16,Math.hypot(r-l,b-t)/2+5),0,Math.PI*2);
        ctx.strokeStyle='#fff';ctx.lineWidth=9;ctx.stroke();
        ctx.strokeStyle='#125f59';ctx.lineWidth=5;ctx.stroke();
      }
    }
    if(region){
      const link=holder.querySelector('a');
      if(holder.dataset.calendarAreas)link?.replaceChildren(canvas);
      else {
        link?.prepend(canvas);
        interact();
      }
      return;
    }
    const link=document.createElement('a');
    link.href='#/region/'+path;
    link.append(canvas,label||'美国 · '+target.properties.name);
    holder.replaceChildren(link);
    interact();
  }catch{datasets.delete(file);if(!holder.querySelector('a'))holder.hidden=true}
}
