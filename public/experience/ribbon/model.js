import {pixelSvg} from '../pattern/pixels.js';
import {framePath} from '../pattern/frames.js';
import {plateUnit} from '../pattern/templates.js';
import {parseUnit,unitLayers} from '../pattern/unit.js';
import {measuredGrid,readMeasurements} from '../pattern/measurements.js';
import {wovenCharts,plate14} from './by1953.js';
import {weavePaths} from './weave.js';
import {stitchDefs} from './stitch.js';
import {repeats,referenceRepeats} from './repeats.js';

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
  return {id,width,height,path,content,pitch:Math.min(1,step)};
}
export const plateBands=repeats.map(tile);
export const bands=[...plateBands,...referenceRepeats.map(tile)];
export const basics=[
  {...tile({id:'solid',step:10,rows:['##########']}),name:'纯色'},
  {...tile({id:'check',step:5,rows:['#####.....','.....#####']}),name:'棋盘格'}
];
function wovenBand(chart){
  const {width,height,paths}=weavePaths(chart);
  const [bg,ink,...accents]=chart.palette;
  return {id:chart.id,name:chart.name,width,height,pitch:1,gap:chart.gap,chart,
    path:paths[1],accentPaths:paths.slice(2),colors:[ink,bg,...accents]};
}
export const catalogBands=[...bands,...wovenCharts.map(wovenBand)];
const byId=new Map([...catalogBands,wovenBand(plate14),...basics].map(b=>[b.id,b]));
byId.set('unit',{id:'unit',name:'自制单元',height:24,width:24,pitch:1});
export function unitRibbon(input){
  const unit=parseUnit(input);
  return parseRibbon({...ribbonPreset('unit'),length:Math.round(96*unit.w/unit.h),
    layers:[{height:24,fill:'fit',unit}]});
}
export function editableUnit(p,i){
  return p.layers?.[i]?.unit??(p.rows[i]==='by1953-16'?plateUnit(5,p.layers?.[i]?.grid):null);
}
export function replaceUnit(p,i,input){
  const next=parseRibbon(p);
  next.layers=materialize(next);
  const layer=next.layers[i];
  if(layer&&p.rows[i]==='by1953-16'){
    layer.unit=editableUnit(p,i);
    delete layer.grid;
  }
  if(!layer?.unit)throw Error('请选择自制单元');
  const unit=parseUnit(input);
  if(next.colors){
    const old=unitColors(layer.unit),now=unitColors(unit);
    next.colors[i]=next.colors[i].map((color,j)=>color===old[j]?now[j]:color);
  }
  layer.unit=unit;
  return next;
}
export const defaultColors=id=>byId.get(id)?.colors??[thread,cloth];
const unitColors=u=>[u.grid?u.colors[1]:u.marks[0]?.color??u.colors[2],u.transparent?cloth:u.colors[0]];
export const originalsAt=(p,i)=>p.layers?.[i]?.unit?unitColors(p.layers[i].unit):defaultColors(p.rows?.[i]);
export const colorsAt=(p,i)=>{
  return p.colors?.[i]??originalsAt(p,i);
};
export const bandFor=id=>byId.get(id);
export function recipeBand(p,id,i=p.rows.indexOf(id)){
  const band=bandFor(id),gap=p.gaps?.[id];
  let unit=p.layers?.[i]?.unit;
  if(unit){
    if(gap&&id==='by1953-16'&&unit.tracks){
      const boxes=unit.tracks.boxes.map(box=>{
        if(!box)return box;
        const [l,t,r,b]=box,dx=(r-l)*gap/(2*(1+gap));
        return [l+dx,t,r-dx,b];
      });
      unit={...unit,tracks:{...unit.tracks,boxes}};
    }
    const width=band.height*unit.w/unit.h;
    const [ink,bg]=colorsAt(p,i);
    const primary=unitColors(unit)[0];
    const marks=unit.marks.map(m=>m.color===primary?{...m,color:ink}:m);
    const art=unitLayers({...unit,marks,colors:[bg,ink,unit.colors[2]]},width,band.height);
    return {...band,width,art,frameClip:unit.frame?framePath(unit.frame,width,band.height):null,path:JSON.stringify(unit)};
  }
  const edit=p.layers?.[i]?.grid;
  if(edit)return wovenBand({...measuredGrid(band.chart,edit),gap:gap??band.gap});
  return gap==null||gap===band.gap?band:wovenBand({...band.chart,gap});
}
export function ribbonPreset(id='01'){
  if(!byId.has(id))throw Error('没有这个织带编号');
  const band=bandFor(id);
  // Start on a few complete motifs instead of shrinking a narrow border to 36 cm.
  const length=band.chart?Math.round(band.width*(band.chart.across??(band.chart.id==='by1953-10-upper'?1:band.width<band.height?4:3))):360;
  return {schema:'ww-ribbon',version:1,length,rows:[id]};
}
export function parseRibbon(p){
  if(p?.schema!=='ww-ribbon'||p.version!==1||!Number.isSafeInteger(p.length)||p.length<1||p.length>maxLength)
    throw Error('织带长度须在 1 毫米至 1 千米之间');
  if(!Array.isArray(p.rows)||!p.rows.length||p.rows.length>maxRows||!Array.from(p.rows).every(id=>byId.has(id)))
    throw Error('织带层数或图样编号无效');
  if(p.width!==undefined&&(!Number.isSafeInteger(p.width)||p.width<1||p.width>maxWidth))
    throw Error('织带宽度须在 1 毫米至 1 千米之间');
  const recipe={schema:p.schema,version:1,length:p.length,rows:[...p.rows]};
  if(p.gaps!==undefined){
    if(!p.gaps||typeof p.gaps!=='object'||Array.isArray(p.gaps))throw Error('无效的列缝');
    for(const [id,gap] of Object.entries(p.gaps)){
      if(!bandFor(id)?.chart||!Number.isFinite(gap)||gap<0||gap>0.5)throw Error('无效的列缝');
      if(p.rows.includes(id))(recipe.gaps??={})[id]=gap;
    }
  }
  if(p.surface!==undefined&&!['grid','cross'].includes(p.surface))throw Error('无效的织带表面');
  if(p.surface==='cross')recipe.surface='cross';
  if(p.width!==undefined)recipe.width=p.width;
  if(p.fill!==undefined){
    if(!['fit','tile','stretch'].includes(p.fill))throw Error('无效的纹样模式');
    recipe.fill=p.fill;
  }
  if(p.colors!==undefined){
    if(!Array.isArray(p.colors)||p.colors.length!==p.rows.length)throw Error('配色与层数不符');
    recipe.colors=Array.from(p.colors,(pair,i)=>{
      if(!Array.isArray(pair)||pair.length!==defaultColors(p.rows[i]).length||!Array.from(pair).every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))throw Error('无效的条带颜色');
      return [...pair];
    });
  }
  if(recipe.fill==='stretch'&&p.source!==undefined){
    const {length,width,natural,fill}=p.source||{};
    if(![length,width,natural].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=maxLength)||!['fit','tile','legacy'].includes(fill))throw Error('无效的原图尺寸');
    recipe.source={length,width,natural,fill};
  }
  if(p.layers!==undefined){
    if(!Array.isArray(p.layers)||p.layers.length!==p.rows.length)throw Error('织带层数不符');
    recipe.layers=Array.from(p.layers,(layer,i)=>{
      const {height,fill,stretch}=layer||{};
      if(!Number.isFinite(height)||height<=0||height>maxWidth||!['legacy','tile','fit','stretch'].includes(fill))throw Error('织带层尺寸或模式无效');
      const data={height,fill};
      if(recipe.rows[i]==='unit'||recipe.rows[i]==='by1953-16'&&layer.unit)data.unit=parseUnit(layer.unit);
      if(layer.grid!==undefined){
        if(recipe.rows[i]!=='by1953-16')throw Error('该纹样不支持孔眼编辑');
        data.grid=readMeasurements(bandFor(recipe.rows[i]).chart,layer.grid);
      }
      if(fill==='stretch'){
        if(!Array.isArray(stretch)||stretch.length!==2||!Array.from(stretch).every(x=>Number.isFinite(x)&&x>0))throw Error('拉伸比例无效');
        data.stretch=[...stretch];
      }
      return data;
    });
    if(ribbonHeight(recipe)>maxWidth+1e-6)throw Error('织带总高度超限');
    delete recipe.width;
  }
  if(recipe.rows.includes('unit')&&!recipe.layers)throw Error('缺少纹样单元');
  return recipe;
}

export function layerHeight(p,i){
  return p.layers?.[i].height??(bandFor(p.rows[i]).height*ribbonHeight(p)/ribbonNaturalHeight(p));
}
export const selectionHeight=(p,ids)=>ids.reduce((n,i)=>n+layerHeight(p,i),0);
export const layerFill=(p,i)=>p.layers?.[i].fill??p.fill??'legacy';
function materialize(p){
  if(p.layers)return p.layers;
  const [sx,sy]=patternScale(p);
  return p.rows.map((id,i)=>{
    const height=layerHeight(p,i),fill=layerFill(p,i);
    return {height,fill,...(fill==='stretch'?{stretch:[sx/p.length,sy/height]}:{})};
  });
}
export function editGrid(p,index,grid){
  const layers=materialize(p).map((l,i)=>i===index?{...l,grid}:l);
  return parseRibbon({...p,layers});
}
export function resizeSelection(p,ids,value){
  const from=selectionHeight(p,ids),rest=ribbonHeight(p)-from;
  const to=Math.min(maxWidth-rest,Math.max(1,value));
  if(to<=0||Math.abs(to-from)<1e-8)return p;
  return parseRibbon({...p,layers:materialize(p).map((l,i)=>ids.includes(i)?{...l,height:l.height*(to/from)}:l)});
}
export function fillSelection(p,ids,fill){
  const layers=materialize(p).map((l,i)=>{
    if(!ids.includes(i)||l.fill===fill)return l;
    const [sx,sy]=patternScale(p,i);
    return {...l,fill,stretch:[sx/p.length,sy/l.height]};
  });
  return parseRibbon({...p,layers});
}
export function ribbonNaturalHeight(p){
  return p.rows.reduce((h,id)=>h+bandFor(id).height,0);
}
export function ribbonHeight(p){
  return p.layers?p.layers.reduce((h,l)=>h+l.height,0):p.width??ribbonNaturalHeight(p);
}
export function resizeRibbon(input,patch={}){
  const result=parseRibbon(input),next={...result};
  if(patch.length!==undefined)next.length=patch.length;
  if(patch.width!==undefined){
    if(result.layers)return resizeSelection(next,next.rows.map((_,i)=>i),patch.width);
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
  result.layers?.splice(index,0,{height:bandFor(id).height,fill:'fit'});
  rows.splice(index,0,id);
  result.colors?.splice(index,0,[...defaultColors(id)]);
  return {recipe:parseRibbon(result),index};
}
export function moveRow(input,from,to){
  const result=parseRibbon(input),rows=result.rows;
  if(!Number.isInteger(from)||!rows[from])throw Error('请先选中织带');
  if(!Number.isInteger(to)||to<0||to>=rows.length)throw Error('排序位置无效');
  if(from===to)return {recipe:result,index:to};
  return {recipe:moveGroup(result,[from],to),index:to};
}
export function reorder(p,order){
  const rows=order.map(i=>p.rows[i]);
  const colors=p.colors&&order.map(i=>p.colors[i]);
  return parseRibbon({...p,rows,colors,layers:p.layers&&order.map(i=>p.layers[i])});
}
export function moveGroup(p,indices,to){
  const order=p.rows.map((_,i)=>i).filter(i=>!indices.includes(i));
  order.splice(to,0,...indices);
  return reorder(p,order);
}
export function changeRow(input,index,action,id){
  const result=parseRibbon(input),rows=result.rows;
  if(!Number.isInteger(index)||!rows[index])throw Error('请先选中织带');
  switch(action){
    case 'replace':
      if(result.colors&&result.colors[index].length!==defaultColors(id).length)result.colors[index]=[...defaultColors(id)];
      if(result.layers&&rows[index]!==id){
        delete result.layers[index].grid;delete result.layers[index].unit;
      }
      rows[index]=id;return {recipe:parseRibbon(result),index};
    case 'above':case 'below':return insertRow(result,index+Number(action==='below'),id);
    case 'up':case 'down':return moveRow(result,index,index+(action==='up'?-1:1));
    case 'remove':
      rows.splice(index,1);result.layers?.splice(index,1);result.colors?.splice(index,1);
      return {recipe:parseRibbon(result),index:Math.min(index,rows.length-1)};
    default:throw Error('未知的织带操作');
  }
}

// Preserve the entire visible repeat field, including a partially clipped last repeat.
export function withFill(p,fill){
  if(p.layers)return fillSelection(p,p.rows.map((_,i)=>i),fill);
  if(fill===p.fill)return p;
  const source=fill==='stretch'?{length:p.length,width:ribbonHeight(p),natural:ribbonNaturalHeight(p),fill:p.fill||'legacy'}:undefined;
  return parseRibbon({...p,fill,source});
}
// A recipe with no fill predates the mode selector: keep its original repeat pitch.
export function patternScale(recipe,i=0){
  if(recipe.layers){
    const {height,fill,stretch}=recipe.layers[i],ratio=height/bandFor(recipe.rows[i]).height;
    if(fill==='stretch')return [stretch[0]*recipe.length,stretch[1]*height];
    return fill==='tile'?[1,1]:[fill==='fit'?ratio:1,ratio];
  }
  const ratio=ribbonHeight(recipe)/ribbonNaturalHeight(recipe);
  switch(recipe.fill){
    case 'fit':return [ratio,ratio];
    case 'tile':return [1,1];
    case 'stretch':{
      const ref=recipe.source??{length:360,width:1,natural:1,fill:'fit'};
      const pitch=ref.width/ref.natural;
      return [recipe.length/ref.length*(ref.fill==='fit'?pitch:1),ref.fill==='tile'?ratio/pitch:ratio];
    }
    default:return [1,ratio];
  }
}

// Each distinct chart is defined just once. The final repeat is clipped at the requested length.
export function ribbonSvg(input,crop=false){
  const p=parseRibbon(input),height=ribbonHeight(p);
  const visible=crop?Math.min(p.length,Math.max(96,height*2)):p.length;
  const defs=new Map(),cross=p.surface==='cross';
  let y=0;
  const rows=p.rows.map((id,i)=>{
    const b=recipeBand(p,id,i),[ink,bg,...accents]=colorsAt(p,i);
    const [sx,sy]=patternScale(p,i);
    const copies=Math.ceil(visible/(sx*b.width));
    // Browser SVG patterns are resampled as textures at fractional pitches.
    // Keep short grid strips as vector instances, clipped by the outer viewBox.
    const direct=!cross&&!b.art&&p.rows.length===1&&copies<=96&&layerHeight(p,i)/sy<=b.height+1e-7;
    const material='m'+ink.slice(1)+bg.slice(1)+(b.chart?id:'')+(b.pitch===1?'f':'h');
    const key='r'+id+(b.art?'_'+i+'_':'')+(p.layers?.[i]?.grid?'_grid'+i+'_':'')+accents.map(c=>c.slice(1)).join('')+(cross?material:ink===thread?'':ink.slice(1));
    if(cross&&!defs.has(material))defs.set(material,stitchDefs(material,ink,b.pitch,b.chart?.pitchX??1));
    if(!defs.has(key)){
      const fill=cross?'url(#'+material+'x)':ink;
      const edges=b.chart&&!cross?' shape-rendering="crispEdges"':'';
      let content=b.art?b.art.map(({slot,path,even,pixel})=>pixel?pixelSvg(pixel):`<path${even?' fill-rule="evenodd"':''} fill="${slot}" d="${path}"/>`).join(''):b.chart?`<path${edges} fill="${fill}" d="${b.path}"/>`:b.content.replace(thread,fill);
      if(b.frameClip){
        defs.set(key+'mask',`<clipPath id="${key}mask"><path d="${b.frameClip}"/></clipPath>`);
        content=`<g clip-path="url(#${key}mask)">${content}</g>`;
      }
      accents.forEach((color,index)=>{
        const name=key+'a'+index;
        if(cross)defs.set(name,stitchDefs(name,color,b.pitch,b.chart.pitchX));
        content+=`<path${edges} fill="${cross?'url(#'+name+'x)':color}" d="${b.accentPaths[index]}"/>`;
      });
      defs.set(key,direct?`<g id="${key}" shape-rendering="crispEdges">${content}</g>`:
        `<pattern id="${key}" patternUnits="userSpaceOnUse" width="${b.width}" height="${b.height}">${content}</pattern>`);
    }
    const transform=sx===1&&sy===1?`translate(0 ${y})`:`translate(0 ${y}) scale(${sx} ${sy})`;
    const size=`width="${p.length/sx}" height="${layerHeight(p,i)/sy}"`;
    const repeat=direct?Array.from({length:copies},(_,j)=>`<use href="#${key}" x="${j*b.width}"/>`).join(''):
      `<rect ${size} fill="url(#${key})"/>`;
    const strip=`<g transform="${transform}"><rect ${size} fill="${bg}"/>${repeat}</g>`;
    y+=layerHeight(p,i);
    return strip;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${visible}mm" height="${height}mm" viewBox="0 0 ${visible} ${height}" shape-rendering="${p.rows.some((id,i)=>id==='unit'||p.layers?.[i]?.unit||(cross&&bandFor(id).chart))?'geometricPrecision':'crispEdges'}"><defs>${[...defs.values()].join('')}</defs><rect width="100%" height="100%" fill="${cloth}"/>${rows}</svg>`;
}
export const imageUri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
export function bandImage(id,length){
  return imageUri(ribbonSvg({...ribbonPreset(id),length}));
}
// Place a symmetry axis at the centre of the circular aperture, independently of the cut ends.
const centres={'01':10.5,'02':13.5,'03':61.5,'04':37.5,'05':20.5,'06':8.5,'07':9.5,'08':9.5,'09':9.5};
export function medallion(id){
  const b=bandFor(id),side=b.height,x=centres[id]+b.width-side/2;
  return imageUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${side} ${side}" width="240" height="240">
    <defs><pattern id="r" patternUnits="userSpaceOnUse" width="${b.width}" height="${b.height}">${b.content}</pattern></defs>
    <rect x="${x}" width="${side}" height="${side}" fill="${cloth}"/>
    <rect x="${x}" width="${side}" height="${side}" fill="url(#r)"/></svg>`);
}
export function thumbnail(input){return ribbonSvg(input,true)}
