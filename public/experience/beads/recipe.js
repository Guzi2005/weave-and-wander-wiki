import {parseFrosted} from './frosted.js';
import {rocailleNames} from './rocailles.js';
import {dieNames,parseCraft,counts,hasDie,imprints} from './czech.js';
import {cutNames} from './cuts.js';
import {parseGraph} from './graph.js';
import {LAYERS,SURFACE} from './graph.js';
export const SHAPES = {round:'圆珠', oval:'橄榄珠', facet:'切面珠', tube:'管珠', disc:'隔片',
  cube:'方糖珠', bicone:'双锥珠', drop:'水滴珠', melon:'瓜棱珠', ring:'圆环珠', flower:'花朵珠', star:'星形珠',
  nugget:'琥珀原石',baroque:'巴洛克珍珠',clover:'四叶草珠',pip:'捷克花瓣',lentil:'捷克扁豆',cowrie:'海贝',
  czechFlower:'捷克花珠',czechBird:'捷克小鸟',...rocailleNames,...dieNames,...cutNames,seed:'种子'};
// Keep the original glazed porcelain finish and its persisted key for existing drawings.
export const MATERIALS = {stone:'玉石', glass:'玻璃', wood:'木质', metal:'金属', earthenware:'陶', ceramic:'瓷',pearl:'珍珠',amber:'琥珀',lacquer:'漆',plastic:'塑料',resin:'树脂'};
export const MAX_SIZE = 32;
export const MIN_SIZE = 1.5;
export const GEM_KEYS = ['clarity', 'marrow', 'sparkle', 'frost', 'gloss', 'transmit', 'speckle'];

export {LAYERS,SURFACE};
const between=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const hex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
function requireValue(ok){if(!ok)throw Error('珠型或材质节点参数无效。');}
export function parseForm(f,shape){
  requireValue(f && typeof f.id==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(f.id)&&
    between(f.length,.5,1.65)&&between(f.depth,.35,1.5)&&between(f.taper,-.45,.45));
  const result={id:f.id,length:f.length,depth:f.depth,taper:f.taper};
  for(const k of ['relief','fullness','pattern'])if(f[k]!==undefined){
    requireValue(k==='pattern'?between(f[k],.55,1.25):between(f[k],0,1));
    result[k]=f[k];
  }
  if(f.imprint!==undefined){
    requireValue(hasDie(shape)&&typeof f.imprint==='string'&&Object.hasOwn(imprints,f.imprint));
    result.imprint=f.imprint;
  }
  if(f.count!==undefined){
    const bounds=counts[shape];
    requireValue(bounds&&Number.isInteger(f.count)&&between(f.count,bounds[2],bounds[3]));
    result.count=f.count;
  }
  return result;
}
export function parseFinish(f){
  if(f?.version===2)return parseGraph(f);
  requireValue(f&&Array.isArray(f.layers)&&f.layers.length<=5);
  const surface={};
  for(const k of Object.keys(SURFACE)){
    requireValue(between(f.surface?.[k],0,k==='transmit'?1.5:1));surface[k]=f.surface[k];
  }
  const layers=f.layers.map(n=>{
    requireValue(n&&typeof n.type==='string'&&Object.hasOwn(LAYERS,n.type)&&hex(n.color)&&
      between(n.amount,0,1)&&between(n.scale,.5,24)&&typeof n.enabled==='boolean');
    return {type:n.type,color:n.color,scale:n.scale,amount:n.amount,enabled:n.enabled};
  });
  return {layers,surface};
}
export function parseLibraryItem(item){
  requireValue(typeof item?.name==='string'&&item.name.trim()&&item.name.length<=32);
  const name=item.name.trim();
  if(item.kind==='shape'){
    requireValue(typeof item.shape==='string'&&Object.hasOwn(SHAPES,item.shape));
    return {name,kind:'shape',shape:item.shape,form:parseForm(item.form,item.shape)};
  }
  requireValue(item.kind==='preset');
  return {name,kind:'preset',bead:parseBead(item.bead)};
}
export function parseBead(b){
  if (!b || typeof b.shape!=='string' || !Object.hasOwn(SHAPES,b.shape) || typeof b.material!=='string' || !Object.hasOwn(MATERIALS,b.material)
    || typeof b.color!=='string' || !/^#[0-9a-f]{6}$/i.test(b.color) || !Number.isFinite(b.size) || b.size<MIN_SIZE || b.size>MAX_SIZE)
    throw Error('图纸包含无效的珠子。');
  if ((b.faceted!==undefined && typeof b.faceted!=='boolean') || (b.angle!==undefined && !Number.isFinite(b.angle)))
    throw Error('图纸中的切面或珠子角度无效。');
  const result={shape:b.shape,material:b.material,color:b.color.toLowerCase(),size:b.size};
  if(b.roundness!==undefined){requireValue(between(b.roundness,0,1));result.roundness=b.roundness;}
  else if(b.faceted!==undefined)result.faceted=b.faceted;
  if(b.angle!==undefined)result.angle=((b.angle%360)+360)%360;
  for(const key of GEM_KEYS){
    if(b[key]!==undefined){
      if(!Number.isFinite(b[key])||b[key]<0||b[key]>(key==='transmit'?1.5:1))throw Error('图纸中的宝石质感参数无效。');
      result[key]=Math.round(b[key]*100)/100;
    }
  }
  if(b.inscription!==undefined){
    requireValue(['大慈寺','鸡鸣寺'].includes(b.inscription));
    result.inscription=b.inscription;
  }
  if(b.knot!==undefined){
    const {inward,length,spread,diameter}=b.knot??{};
    requireValue(typeof inward==='boolean'&&between(length,6,22)&&between(spread,20,65)&&between(diameter,3,8));
    result.knot={inward,length,spread,diameter};
  }
  if(b.finish!==undefined)result.finish=parseFinish(b.finish);
  if(b.form!==undefined)result.form=parseForm(b.form,b.shape);
  if(b.frosted!==undefined)result.frosted=parseFrosted(b.frosted);
  if(b.czech!==undefined)result.czech=parseCraft(b.czech);
  if(b.randomForm!==undefined){
    requireValue(typeof b.randomForm==='boolean'&&['round','oval'].includes(b.shape));
    if(b.randomForm){requireValue(Number.isInteger(b.seed));result.randomForm=true;}
  }
  if(b.seed!==undefined){requireValue(Number.isInteger(b.seed)&&between(b.seed,0,4294967295));result.seed=b.seed;}
  if(b.variation!==undefined){requireValue(between(b.variation,0,1));result.variation=b.variation;}
  if(b.locked!==undefined){requireValue(typeof b.locked==='boolean');result.locked=b.locked;}
  for(const key of ['seedShape','hilum','boundary']){
    if(b[key]!==undefined){
      if(!Number.isFinite(b[key])||b[key]<0||b[key]>1)throw Error('图纸中的种子参数无效。');
      result[key]=Math.round(b[key]*100)/100;
    }
  }
  if(b.second!==undefined){requireValue(hex(b.second));result.second=b.second.toLowerCase();}
  return result;
}
