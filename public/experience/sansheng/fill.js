import {parsePattern} from './recipe.js';
import {layout,patternDefs,tileCanvas,patternSvg} from './render.js';

export function repeatCount(layer){
  return layer.syncPleats&&layer.pleats?Math.max(1,Math.round(layer.pleats/layer.repeat)):layer.repeat;
}
function dimensions(spec,count,w,h,fitBand=true){
  return [w/count,fitBand&&spec.d.band?h:w/count*spec.height/spec.width];
}
const cache=new WeakMap();
export function fillCloth(ctx,recipe,count,width,height,fitBand=true){
  const parsed=parsePattern(recipe),key=JSON.stringify(parsed);
  let item=cache.get(recipe);
  if(item?.key!==key){
    const spec=layout(parsed);
    item={spec,key,image:tileCanvas(spec)};
    cache.set(recipe,item);
  }
  const {spec,image}=item,[w,h]=dimensions(spec,count,width,height,fitBand);
  const pattern=ctx.createPattern(image,'repeat');
  pattern.setTransform(new DOMMatrix().scale(w/image.width,h/image.height));
  ctx.save();ctx.fillStyle=pattern;ctx.fillRect(0,0,width,height);ctx.restore();
}
export function clothSvg(layer,id,x,y,w,h){
  const spec=layout(layer.pattern),[pw,ph]=dimensions(spec,repeatCount(layer),w,h);
  return `<g transform="translate(${x} ${y}) scale(${pw/spec.width} ${ph/spec.height})">${patternDefs(spec,id)}<rect width="${w*spec.width/pw}" height="${h*spec.height/ph}" fill="url(#${id})"/></g>`;
}
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export function fabricPicker(rows,slot,current){
  const choices=rows.filter(r=>r.payload?.schema==='ww-tessellation').flatMap(row=>{
    try{
      const recipe=parsePattern(row.payload);
      const img=encodeURIComponent(patternSvg(recipe,2));
      return [`<button type="button" data-print="${escape(row.id)}" aria-pressed="${JSON.stringify(recipe)===JSON.stringify(current)}" title="${escape(row.name)}"><img alt="" src="data:image/svg+xml,${img}">${escape(row.name)}</button>`];
    }catch{return []}
  });
  return `<div class="ss-fill" data-print-target="${slot}">
    <a href="#/experience/sansheng">三生万物 ↗</a>
    ${choices.length||current?`<div><button type="button" data-print="" aria-pressed="${!current}">${slot==='skirt'?'条带 / 单色':'素色'}</button>${choices.join('')}</div>`:''}
  </div>`;
}
