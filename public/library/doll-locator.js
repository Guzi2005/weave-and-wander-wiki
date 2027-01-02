import {divisionTint,readPalette,setPalette,currentStyle} from './atlas-colors.js';
import {loadDefault} from './atlas-style.js';
import {interactiveLocator} from './locator-interaction.js';
import {equalEarthPoint} from './atlas-projection.js';

let japanese,detailAreas;
async function shapes(id,detail=false){
  if(id.startsWith('JP-')){
    japanese??=fetch('/library/japan-boundaries.svg').then(r=>r.text()).catch(e=>{japanese=null;throw e});
    const doc=new DOMParser().parseFromString(await japanese,'image/svg+xml');
    return [...doc.querySelectorAll('path[id]')].map(path=>({
      code:path.id.toUpperCase(),name:path.getAttribute('data-name')||path.getAttribute('title')||path.id,d:path.getAttribute('d')
    }));
  }
  const {loadWorldMapData,topologyGeometryPath}=await import('./world-map.js');
  const {topology,data}=await loadWorldMapData(detail?'detail':'mnr');
  const features=topology.objects['分国设色无底色'].geometries;
  // Coordinates are available on the detailed Equal Earth basemap only.
  const project=detail?([x,y])=>[x,-y]:([x,y])=>[x*1000,-y*1000];
  return data.countries.map(row=>{
    const d=topologyGeometryPath(topology,features[row.featureIndex],project);
    return {name:row.name,code:'world-'+row.m49Code,region:row.regionCode,subRegion:row.subRegionCode,d,path:detail?new Path2D(d):null};
  });
}

// Crop to the highlighted shape with enough neighbouring land for orientation.
export async function drawDollLocator(holder,id,location){
  const link=holder.querySelector('a');
  const dataset=location?(detailAreas??=shapes(id,true).catch(error=>{detailAreas=null;throw error})):shapes(id);
  const [areas]=await Promise.all([dataset,loadDefault().catch(()=>{})]);
  // 以欧洲大陆为取景范围。颜色按 M49 区域分组，不表示民族分布或服饰边界。
  const region=id.startsWith('area-')?id.slice(5):null;
  const focus=region==='151'?['616','804','642','203']:region==='155'?['250','276','040','056']:['372','276','380','246','804'];
  const target=region?{d:areas.filter(a=>['150','151','155'].includes(region)?focus.includes(a.code.slice(6)):a.region===region||a.subRegion===region).map(a=>a.d).join(' ')}:
    areas.find(a=>a.code===id);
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
  if(!width||!height){svg.remove();return;}
  const point=location?.point&&equalEarthPoint(location.point);
  // Distant islands on either side of the map seam must not shrink a locator to world scale.
  const wide=point&&width>320;
  const scale=wide?2.2:Math.min(350/width,205/height,location?80:jp?1.6:10);
  ctx.translate(300,175);
  ctx.scale(scale,scale);
  if(wide)ctx.translate(-point[0],point[1]);
  else ctx.translate(-x-width/2,-y-height/2);
  ctx.lineWidth=1.5/scale;
  ctx.strokeStyle=currentStyle.lines.division;
  const choices=[];
  for(const [index,area] of areas.entries()){
    const [color]=divisionTint(area.code,index);
    const active=region?area.region===region||area.subRegion===region:target===area;
    ctx.fillStyle=active?'#187970':color;
    ctx.globalAlpha=active?1:.25;
    const path=area.path||new Path2D(area.d);
    ctx.fill(path,'evenodd');
    measure.setAttribute('d',area.d);
    const box=measure.getBBox(),matrix=ctx.getTransform();
    if(box.width&&matrix.a*box.x+matrix.e<600&&matrix.a*(box.x+box.width)+matrix.e>0&&matrix.d*box.y+matrix.f<350&&matrix.d*(box.y+box.height)+matrix.f>0){
      const href=target===area?link.getAttribute('href'):'#/region/'+(jp?'world-392-'+area.code.slice(3):area.code);
      choices.push({path,name:target===area&&location?.point?link.textContent:area.name,href});
    }
    if(currentStyle.lines.visible)ctx.stroke(path);
  }
  if(point){
    ctx.globalAlpha=1;
    ctx.beginPath();
    ctx.arc(point[0],-point[1],15/scale,0,Math.PI*2);
    ctx.fillStyle='#ae4653';
    ctx.fill();
    ctx.lineWidth=6/scale;
    ctx.strokeStyle='#fffdf6';
    ctx.stroke();
  }
  svg.remove();
  link.prepend(canvas);
  if(holder.dataset.weaveLocator)interactiveLocator(holder,canvas,choices,location?.point?null:jp?'japan':location?'world':['自然资源部 · 世界地图','http://bzdt.ch.mnr.gov.cn/data/topodata/worldtopo_h.json']);
}
