import {repeats} from './repeats.js';

// Coordinates are millimetres. This is a drawing scale, not a measured thread count.
export const ribbonEntry='#/research/techniques/entries/belarus-ribbons';
export const maxRows=32;
export const maxLength=1000000;
export const maxWidth=maxLength;
export const cloth='#fffdf6',thread='#b62132';
function tile({id,step,rows}){
  const width=rows[0].length,height=rows.length*step;
  let path='';
  for(const [i,row] of rows.entries()){
    for(const run of row.matchAll(/#+/g)){
      const length=run[0].length;
      path+=`M${run.index} ${i*step}h${length}v${step}h-${length}Z`;
    }
  }
  const content=`<path fill="${thread}" d="${path}"/>`;
  return {id,width,height,path,content};
}
export const bands=repeats.map(tile);
const byId=new Map(bands.map(b=>[b.id,b]));
export const bandFor=id=>byId.get(id);
export function ribbonPreset(id='01'){
  if(!byId.has(id))throw Error('没有这个织带编号');
  return {schema:'ww-ribbon',version:1,length:360,rows:[id]};
}
export function parseRibbon(p){
  if(p?.schema!=='ww-ribbon'||p.version!==1||!Number.isSafeInteger(p.length)||p.length<1||p.length>maxLength)
    throw Error('织带长度须在 1 毫米至 1 千米之间');
  if(!Array.isArray(p.rows)||!p.rows.length||p.rows.length>maxRows||!Array.from(p.rows).every(id=>byId.has(id)))
    throw Error('织带层数或图样编号无效');
  if(p.width!==undefined&&(!Number.isSafeInteger(p.width)||p.width<1||p.width>maxWidth))
    throw Error('织带宽度须在 1 毫米至 1 千米之间');
  const recipe={schema:p.schema,version:1,length:p.length,rows:[...p.rows]};
  if(p.width!==undefined)recipe.width=p.width;
  if(p.fill!==undefined){
    if(!['fit','tile','stretch'].includes(p.fill))throw Error('无效的纹样模式');
    recipe.fill=p.fill;
  }
  return recipe;
}
export function ribbonNaturalHeight(p){
  return p.rows.reduce((h,id)=>h+bandFor(id).height,0);
}
export function ribbonHeight(p){
  return p.width??ribbonNaturalHeight(p);
}
export function resizeRibbon(input,patch={}){
  const result=parseRibbon(input),next={...result};
  if(patch.length!==undefined)next.length=patch.length;
  if(patch.width!==undefined){
    if(patch.width===ribbonNaturalHeight(result))delete next.width;
    else next.width=patch.width;
  }
  return parseRibbon(next);
}
export function insertRow(input,index,id){
  const result=parseRibbon(input),rows=result.rows;
  if(rows.length>=maxRows)throw Error('最多拼接 '+maxRows+' 层');
  if(!Number.isInteger(index)||index<0||index>rows.length)throw Error('插入位置无效');
  if(!bandFor(id))throw Error('没有这个织带编号');
  rows.splice(index,0,id);
  return {recipe:parseRibbon(result),index};
}
export function moveRow(input,from,to){
  const result=parseRibbon(input),rows=result.rows;
  if(!Number.isInteger(from)||!rows[from])throw Error('请先选中织带');
  if(!Number.isInteger(to)||to<0||to>=rows.length)throw Error('排序位置无效');
  if(from===to)return {recipe:result,index:to};
  const [id]=rows.splice(from,1);
  rows.splice(to,0,id);
  return {recipe:parseRibbon(result),index:to};
}
export function changeRow(input,index,action,id){
  const result=parseRibbon(input),rows=result.rows;
  if(!Number.isInteger(index)||!rows[index])throw Error('请先选中织带');
  let next=index;
  switch(action){
    case 'replace':rows[index]=id;break;
    case 'above':case 'below':
      if(action==='below')next++;
      rows.splice(next,0,id);break;
    case 'up':case 'down':
      next+=action==='up'?-1:1;
      if(!rows[next])throw Error('已到边缘');
      [rows[next],rows[index]]=[rows[index],rows[next]];break;
    case 'remove':
      rows.splice(index,1);next=Math.min(index,rows.length-1);break;
    default:throw Error('未知的织带操作');
  }
  return {recipe:parseRibbon(result),index:next};
}

// A recipe with no fill predates the mode selector: keep its original repeat pitch.
export function patternScale(recipe,band){
  const ratio=ribbonHeight(recipe)/ribbonNaturalHeight(recipe);
  switch(recipe.fill){
    case 'fit':return [ratio,ratio];
    case 'tile':return [1,1];
    case 'stretch':return [recipe.length/band.width,ratio];
    default:return [1,ratio];
  }
}

// Each distinct chart is defined just once. The final repeat is clipped at the requested length.
export function ribbonSvg(input){
  const p=parseRibbon(input),natural=ribbonNaturalHeight(p),height=ribbonHeight(p),ratio=height/natural;
  const defs=[...new Set(p.rows)].map(id=>{
    const b=bandFor(id);
    return `<pattern id="r${id}" patternUnits="userSpaceOnUse" width="${b.width}" height="${b.height}">${b.content}</pattern>`;
  }).join('');
  let y=0;
  const rows=p.rows.map(id=>{
    const b=bandFor(id);
    const [sx,sy]=patternScale(p,b);
    const transform=sx===1&&sy===1?`translate(0 ${y})`:`translate(0 ${y}) scale(${sx} ${sy})`;
    const strip=`<g transform="${transform}"><rect width="${p.length/sx}" height="${b.height*ratio/sy}" fill="url(#r${id})"/></g>`;
    y+=b.height*ratio;
    return strip;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${p.length}mm" height="${height}mm" viewBox="0 0 ${p.length} ${height}" shape-rendering="crispEdges"><defs>${defs}</defs><rect width="100%" height="100%" fill="${cloth}"/>${rows}</svg>`;
}
export const imageUri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
export function bandImage(id,length){
  return imageUri(ribbonSvg({...ribbonPreset(id),length}));
}
// Place a symmetry axis at the centre of the circular aperture, independently of the cut ends.
const centres={'01':10.5,'02':13.5,'03':61.5,'04':37.5,'05':20.5,'06':8.5};
export function medallion(id){
  const b=bandFor(id),side=b.height,x=centres[id]+b.width-side/2;
  return imageUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${side} ${side}" width="240" height="240">
    <defs><pattern id="r" patternUnits="userSpaceOnUse" width="${b.width}" height="${b.height}">${b.content}</pattern></defs>
    <rect x="${x}" width="${side}" height="${side}" fill="${cloth}"/>
    <rect x="${x}" width="${side}" height="${side}" fill="url(#r)"/></svg>`);
}
export function thumbnail(input){
  const p=parseRibbon(input);
  return ribbonSvg({...p,length:Math.min(p.length,Math.max(96,ribbonHeight(p)*2))});
}
