import {divisionTint,setPalette,readPalette,currentStyle} from './atlas-colors.js';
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
export async function drawWeaveLocator(holder){
  const id=holder.dataset.weaveLocator;
  const state=/^US-(CO|OK|UT|WA|WI)$/.test(id);
  if(!state&&!Object.hasOwn(maps,id))return;
  const [file,label,path]=state?['usa','','world-840/adm1/'+id.toLowerCase()]:maps[id];
  try{
    if(!datasets.has(file))datasets.set(file,fetch('/library/'+file+'.geo.json').then(r=>r.json()));
    const {features}=await datasets.get(file);
    const key=f=>f.properties.id||f.properties.adcode;
    const target=features.find(f=>key(f)===id);
    if(!target)return;
    const areas=features.filter(f=>!['US-AK','US-HI'].includes(key(f)));
    let west=180,east=-180,north=-90,south=90;
    const polygons=f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
    for(const f of areas)for(const poly of polygons(f))for(const [x,y] of poly[0]){
      west=Math.min(west,x);east=Math.max(east,x);north=Math.max(north,y);south=Math.min(south,y);
    }
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const aspect=Math.cos((north+south)*Math.PI/360);
    const sx=590/(east-west),sy=sx/aspect;
    canvas.width=600;canvas.height=Math.ceil(10+(north-south)*sy);
    canvas.style.cssText='display:block;width:100%;max-height:175px;object-fit:contain;margin-bottom:5px';
    await loadDefault().catch(()=>{});
    setPalette(readPalette());
    ctx.strokeStyle=currentStyle.lines.division;ctx.lineWidth=1.7;
    for(const f of areas)for(const poly of polygons(f)){
      const [ink,percent]=divisionTint(key(f),areas.indexOf(f));
      ctx.globalAlpha=percent/100*(f===target?1:.38);
      ctx.fillStyle=ink;
      ctx.beginPath();
      for(const ring of poly){
        ring.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](5+(x-west)*sx,5+(north-y)*sy));
        ctx.closePath();
      }
      ctx.fill('evenodd');
      if(currentStyle.lines.visible)ctx.stroke();
    }
    const link=document.createElement('a');
    link.href='#/region/'+path;
    link.append(canvas,label||'美国 · '+target.properties.name);
    holder.replaceChildren(link);
  }catch{datasets.delete(file);holder.hidden=true}
}
