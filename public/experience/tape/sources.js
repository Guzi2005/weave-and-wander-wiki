import {motifs,preset,item} from './model.js';
import {unit,rawSvg,raster} from './art.js';
import {presets} from '../sansheng/collection.js';
import {motifStudies,patternPreset,studyRecipe,silkTitle} from '../sansheng/recipe.js';
import {patternSvg} from '../sansheng/render.js';
import {workThumbnail} from '../work-thumbnails.js';

export const sources={sewing:'针线日常',drawer:'抽屉',repeat:'三生万物',atlas:'图鉴纹样',kamon:'日本家纹',nodes:'节点样式'};
const data=async path=>{
  const res=await fetch(path);
  if(!res.ok)throw Error('素材目录暂时无法读取');
  return res.json();
};
export const ethnic=()=>data('/library/color-spectrum/colors.json');
function art(name,svg,id){
  return {id,name,src:rawSvg(svg),svg};
}
export async function library(type,images,shelf){
  if(type==='sewing')return Object.entries(motifs).map(([key,[name]])=>{
    const doc=preset(2);doc.length=15;doc.layers[0].items=[item(key,7.5,7.5,14)];
    return {key,name,src:images[key]||rawSvg(unit(doc))};
  });
  if(type==='repeat')return [
    ...[...presets.map(p=>p.title),silkTitle].map((name,i)=>art(name,patternSvg(patternPreset(i)),'continuous-'+i)),
    ...Object.entries(motifStudies).map(([id,name])=>art(name,patternSvg(studyRecipe(id)),id))];
  if(type==='nodes')return (await data('/assets/node-styles/manifest.json')).entries.filter(e=>e.image).map(e=>({id:'node-'+e.id,name:e.label,src:e.image}));
  if(type==='atlas'){
    const [patterns,plates,{patternTree}]=await Promise.all([data('/library/patterns.json'),data('/library/research/liangshan-plates.json'),import('../../library/pattern-tree.js')]);
    const list=patterns.filter(r=>r.collection_id!=='bibliography').flatMap(r=>
      r.media.filter(m=>m.path?.startsWith('/assets/patterns/')).map((m,i)=>({id:r.id,name:r.title+(i?' · '+(i+1):''),src:m.path})));
    for(const r of plates.filter(p=>p.category==='纹样')){
      r.images.forEach((img,i)=>list.push({id:r.id,name:img.label||r.title,src:'/assets/books/liangshan-yi/'+r.id.toLowerCase()+'-'+(i+1)+'.webp'}));
    }
    for(const node of patternTree([]).nodes.values()){
      const src=node.cover;
      if(node.folder||!src)continue;
      const svg=src.startsWith('data:image/svg+xml;charset=utf-8,')?decodeURIComponent(src.split(',')[1]):null;
      list.push({id:node.id,name:node.title,src,svg});
    }
    return list;
  }
  if(type==='kamon'){
    const [groups,plates]=await Promise.all([data('/library/black-silk-catalog.json'),data('/library/black-silk-plates.json')]);
    return groups.flatMap(g=>g.variants.map(({number,name},slot)=>({id:g.slug+'-'+number,name:name+' · '+number,slot,plate:plates[g.slug],src:plates[g.slug].image})));
  }
  const temp=document.createElement('div');
  return shelf.list().flatMap(row=>{
    if(row.kind!=='drawing'||row.payload.schema==='ww-drawing-file'&&!row.material)return [];
    temp.innerHTML=workThumbnail(row,true);
    const src=temp.querySelector('img')?.src;
    if(!src)return [];
    const svg=src.startsWith('data:image/svg+xml;charset=utf-8,')?decodeURIComponent(src.slice(src.indexOf(',')+1)):null;
    return [{id:row.id,name:row.name,row,src,svg}];
  });
}
export async function snapshot(entry,type){
  const {svg,src,name,id}=entry;
  if(entry.plate){
    const {size,cols}=entry.plate;
    const img=new Image();img.src=src;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    canvas.getContext('2d').drawImage(img,(entry.slot%cols)*size,Math.floor(entry.slot/cols)*size,size,size,0,0,size,size);
    return {name,id,type,src:canvas.toDataURL('image/png'),colors:[]};
  }
  const colors=svg?[...new Set((svg.match(/#[0-9a-f]{6}\b/gi)||[]).map(c=>c.toLowerCase()))]:[];
  const vector=colors.length&&colors.length<=32&&svg.length<350000;
  return {name:name.slice(0,120),id,type,src:vector?rawSvg(svg):await raster(src,768),colors:vector?colors:[],
    ...(entry.row?.material?{sources:[entry.row.material]}:entry.row?.sources?{sources:entry.row.sources}:{})};
}
