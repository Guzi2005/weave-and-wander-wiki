import {assetImagePath} from '../library/asset-color-source.js';
import {exportSkirtSvg,parsePalette} from './skirt-model.js';
import {exportStrandSvg} from './beads/model.js';
import {exportAigalaSvg} from './aigala/model.js';
import {generateSvgMarkup} from './papercut/thumbnail-renderer.js';

function stripesSvg(payload){
  const rows=payload.schema==='ww-color-set'?payload.colors.map(color=>({color,weight:1})):payload;
  const stripes=payload.schema==='ww-color-set'?rows:parsePalette(rows).stripes;
  if(!stripes.length||stripes.some(row=>!/^#[0-9a-f]{6}$/i.test(row.color)))throw Error();
  const total=stripes.reduce((sum,row)=>sum+row.weight,0);
  let offset=0;
  const bands=stripes.map(({color,weight})=>{
    const band=`<rect x="${offset}" y="0" width="${weight}" height="1" fill="${color}"/>`;
    offset+=weight;
    return band;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 ${total} 1" preserveAspectRatio="none">${bands.join('')}</svg>`;
}

export function workThumbnail(row,transparent=false){
  const {payload}=row;
  let src,strip=false;
  try{
    if(payload.schema==='ww-wiki-image'){
      src=assetImagePath(payload.path);if(!src)throw Error();
    }else if(payload.schema==='ww-drawing-file'){
      if(!/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/]+=*$/i.test(payload.data))throw Error();
      src=payload.data;
    }else{
      let svg;
      if(row.kind==='palette'){svg=stripesSvg(payload);strip=true;}
      else if(payload.schema==='ww-layered-skirt')svg=exportSkirtSvg(payload);
      else if(payload.schema==='ww-bead-strand')svg=transparent
        ? exportStrandSvg({...payload,board:'none'}).replace(/<rect width="480" height="400" [^>]+\/>/,'')
        : exportStrandSvg(payload);
      else if(payload.schema==='ww-ethnic-pendant')svg=exportAigalaSvg(payload);
      else if(payload.format==='weave-papercut')svg=generateSvgMarkup(payload.project,{includeBackground:!transparent});
      else throw Error();
      // Render saved SVGs in image context, including user-imported artwork.
      src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    }
    return `<span class="xp-work-thumb${strip?' xp-stripe-thumb':''}"><img alt="" decoding="async" src="${src}"></span>`;
  }catch{
    return '<span class="xp-work-thumb">暂无预览</span>';
  }
}
