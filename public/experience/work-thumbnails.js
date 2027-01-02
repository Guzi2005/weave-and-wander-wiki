import {unitSvg} from './pattern/unit.js';
import {readGraph} from './flat-cut/graph.js';
import {sheet} from './flat-cut/sheet.js';
import {weaveSvg} from './beads/weave-art.js';
import {thumbnail as ribbonThumbnail} from './ribbon/model.js';
import {patternSvg} from './sansheng/render.js';
import {drawMaterial} from './beads/render.js';
import {makeTile} from './plaid/weave.js';
import {readRecipe} from './recipe-node.js';
import {assetImagePath} from '../library/asset-color-source.js';
import {exportSkirtSvg,parsePalette,paintLayer} from './skirt-model.js';
import {exportStrandSvg} from './beads/model.js';
import {exportAigalaSvg} from './aigala/model.js';
import {generateSvgMarkup} from './papercut/thumbnail-renderer.js';
import {buildProjection} from './skirt-projections.js';

// Paint narrow strips of the actual fabric along the pattern editor's fan rays.
function skirtFan(design){
  const panels=design.layers.map((_,i)=>buildProjection(design,i,'fan',1));
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
  for(const points of panels)for(let i=0;i<points.length;i+=3){
    left=Math.min(left,points[i]);right=Math.max(right,points[i]);
    top=Math.max(top,points[i+1]);bottom=Math.min(bottom,points[i+1]);
  }
  const scale=960/Math.max(right-left,top-bottom);
  const canvas=document.createElement('canvas'),cloth=document.createElement('canvas');
  canvas.width=Math.ceil((right-left)*scale)+2;
  canvas.height=Math.ceil((top-bottom)*scale)+2;
  const ctx=canvas.getContext('2d');
  cloth.width=2048;cloth.height=384;
  panels.forEach((points,i)=>{
    paintLayer(cloth.getContext('2d'),design.layers[i],cloth.width,cloth.height);
    const pattern=ctx.createPattern(cloth,'repeat');
    const stride=points.length/2,count=stride/3-1;
    for(let j=0;j<count;j++){
      const a=j*3,b=a+stride;
      const x=1+(points[a]-left)*scale,y=1+(top-points[a+1])*scale;
      // A trapezoid may widen in either direction. Paint to its actual edges.
      ctx.beginPath();
      for(const k of [a,a+3,b+3,b])ctx.lineTo(1+(points[k]-left)*scale,1+(top-points[k+1])*scale);
      ctx.closePath();
      const dx=(points[b]-points[a])*scale,dy=(points[a+1]-points[b+1])*scale;
      const width=scale*Math.max(Math.hypot(points[a+3]-points[a],points[a+4]-points[a+1]),
        Math.hypot(points[b+3]-points[b],points[b+4]-points[b+1]));
      ctx.lineWidth=1.3;
      const strip=cloth.width/count;
      const len=Math.hypot(dx,dy);
      pattern.setTransform(new DOMMatrix([dy/len*width/strip,-dx/len*width/strip,dx/cloth.height,dy/cloth.height,
        x-dy/len*width*j,y+dx/len*width*j]));
      ctx.fillStyle=ctx.strokeStyle=pattern;
      ctx.stroke();ctx.fill();
    }
  });
  return canvas.toDataURL();
}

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
    if(payload.schema==='ww-tape'){
      if(!/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(payload.preview))throw Error();
      src=payload.preview;
    }else if(payload.schema==='ww-button'){
      const holes=payload.holes===4?[[40,40],[60,40],[40,60],[60,60]]:[[40,50],[60,50]];
      const color=/^#[a-f0-9]{6}$/i.test(payload.color)?payload.color:'#fff9e9';
      src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="${color}" stroke="#0002"/><circle cx="50" cy="50" r="37" fill="none" stroke="#0002" stroke-width="3"/>${holes.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="#342f29"/>`).join('')}</svg>`);
    }else if(payload.schema==='ww-bead-material'||payload.schema==='ww-plaid'){
      const {payload:recipe}=readRecipe(payload);
      const canvas=document.createElement('canvas');
      if(recipe.bead)drawMaterial(canvas,recipe.bead,0,.15,'studio',320,30);
      else{
        const tile=makeTile(recipe.project);
        canvas.width=canvas.height=192;
        const ctx=canvas.getContext('2d');
        const side=Math.max(96,tile.width,tile.height);
        ctx.scale(192/side,192/side);
        ctx.fillStyle=ctx.createPattern(tile,'repeat');
        ctx.fillRect(0,0,side,side);
      }
      src=canvas.toDataURL();
    }else if(payload.schema==='ww-fabric-layout'){
      const {payload:design}=readRecipe(payload);
      if(design.preview)src=design.preview;
      else src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sheet(design.paper));
    }else if(payload.schema==='ww-atles'){
      src=tile(parseAtles(payload),120).toDataURL();
    }else if(payload.schema==='ww-wiki-image'){
      src=assetImagePath(payload.path);if(!src)throw Error();
    }else if(transparent&&payload.schema==='ww-layered-skirt'&&typeof document!=='undefined'){
      src=skirtFan(payload);
    }else if(payload.schema==='ww-drawing-file'){
      if(!/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/]+=*$/i.test(payload.data))throw Error();
      src=payload.data;
    }else{
      let svg;
      if(row.kind==='palette'){svg=stripesSvg(payload);strip=true;}
      else if(payload.schema==='ww-motif')svg=unitSvg(payload);
      else if(payload.schema==='ww-ribbon')svg=ribbonThumbnail(payload);
      else if(payload.schema==='ww-cloth')svg=clothSvg(payload);
      else if(payload.schema==='ww-tessellation')svg=patternSvg(payload,2);
      else if(['ww-flat-cut-1','ww-flat-cut-2'].includes(payload.schema))svg=sheet(readGraph(payload));
      else if(payload.schema==='ww-layered-skirt')svg=exportSkirtSvg(payload);
      else if(payload.schema==='ww-bead-weave')svg=weaveSvg(payload);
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

import {tile,parseAtles} from './atles/fabric.js';
import {clothSvg} from './sansheng/masi.js';
