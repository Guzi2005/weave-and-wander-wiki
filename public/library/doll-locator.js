import {divisionTint,readPalette,setPalette,currentStyle} from './atlas-colors.js';
import {loadDefault} from './atlas-style.js';

let japanese;
async function shapes(id){
  if(id.startsWith('JP-')){
    japanese??=fetch('/library/japan-boundaries.svg').then(r=>r.text()).catch(e=>{japanese=null;throw e});
    const doc=new DOMParser().parseFromString(await japanese,'image/svg+xml');
    return [...doc.querySelectorAll('path[id]')].map(path=>({
      code:path.id.toUpperCase(),d:path.getAttribute('d')
    }));
  }
  const {loadWorldMapData,topologyGeometryPath}=await import('./world-map.js');
  const {topology,data}=await loadWorldMapData('mnr');
  const features=topology.objects['分国设色无底色'].geometries;
  return data.countries.map(row=>({
    code:'world-'+row.m49Code,
    d:topologyGeometryPath(topology,features[row.featureIndex],([x,y])=>[x*1000,-y*1000])
  }));
}

// Crop to the highlighted shape with enough neighbouring land for orientation.
export async function drawDollLocator(holder,id){
  const link=holder.querySelector('a');
  const [areas]=await Promise.all([shapes(id),loadDefault().catch(()=>{})]);
  const target=areas.find(a=>a.code===id);
  if(!target||!link)return;
  setPalette(readPalette());
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=600;canvas.height=350;
  canvas.style.cssText='display:block;width:100%;max-height:175px;object-fit:contain;margin-bottom:5px';
  const jp=id.startsWith('JP-');
  // Measure paths using SVG in their original projection.
  const measure=document.createElementNS('http://www.w3.org/2000/svg','path');
  measure.setAttribute('d',target.d);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.style.cssText='position:absolute;visibility:hidden;width:1px;height:1px';
  svg.append(measure);
  document.body.append(svg);
  const {x,y,width,height}=measure.getBBox();
  svg.remove();
  if(!width||!height)return;
  const scale=Math.min(350/width,205/height,jp?1.6:10);
  ctx.translate(300,175);
  ctx.scale(scale,scale);
  ctx.translate(-x-width/2,-y-height/2);
  ctx.lineWidth=1.5/scale;
  ctx.strokeStyle=currentStyle.lines.division;
  for(const [index,area] of areas.entries()){
    const [color]=divisionTint(area.code,index);
    ctx.fillStyle=target===area?'#187970':color;
    ctx.globalAlpha=target===area?1:.25;
    const path=new Path2D(area.d);
    ctx.fill(path,'evenodd');
    if(currentStyle.lines.visible)ctx.stroke(path);
  }
  link.prepend(canvas);
}
