import {beadStamp, WIDTHS, PITCH} from './facets.js';
import {COWRIE_COLOR} from '../../library/cowrie.js';
import {hasOrganicSurface,organicShadow} from './organic.js';
export const SHAPES = {round:'圆珠', oval:'橄榄珠', facet:'切面珠', tube:'管珠', disc:'隔片',
  cube:'方糖珠', bicone:'双锥珠', drop:'水滴珠', melon:'瓜棱珠', ring:'圆环珠', flower:'花朵珠', star:'星形珠',
  nugget:'琥珀原石',baroque:'巴洛克珍珠',pip:'捷克花瓣',lentil:'捷克扁豆',cowrie:'海贝',
  czechFlower:'捷克花珠',czechBird:'捷克小鸟'};
// Keep the original glazed porcelain finish and its persisted key for existing drawings.
export const MATERIALS = {stone:'玉石', glass:'玻璃', wood:'木质', metal:'金属', earthenware:'陶', ceramic:'瓷'};
export const MAX_BEADS = 256;
export const MAX_LENGTH = 500;
export const MIN_LENGTH = 3;

const samples = [
  ['青瓷','round','ceramic','#6eaaa1',9], ['朱砂','facet','stone','#c65d46',10],
  ['砂金','disc','metal','#d8ab60',8], ['月白','oval','glass','#e5e1cd',8],
  ['胡桃','tube','wood','#9f7054',8], ['孔雀石','round','stone','#42776d',10],
  ['蜜蜡','oval','glass','#d39b4c',9], ['夜蓝','tube','ceramic','#4d6480',8],
  ['金珀','nugget','glass','#d59437',11],['巴洛克珍珠','baroque','ceramic','#f0e4cf',10],
  ['丁香花瓣','pip','glass','#b493b9',9],['湖蓝扁豆','lentil','glass','#589994',9],
  ['海贝','cowrie','ceramic',COWRIE_COLOR,11],
  ['捷克花珠','czechFlower','glass','#c58085',11],['捷克小鸟','czechBird','glass','#70a8ae',12],
  ['赤陶','round','earthenware','#b9775a',9],
];
export const BEAD_SAMPLES = samples.map(([name,shape,material,color,size])=>({name,bead:{shape,material,color,size}}));
export const PRESETS = [
  {name:'青瓷与朱砂', length:19, pattern:[1,2,0,3,5,2,0,2,5,3,0,2], repeat:2},
  {name:'林间木语', length:22, pattern:[4,6,2,4,5,3,4,2], repeat:3},
  {name:'靛蓝长链', length:42, pattern:[7,3,2,0,3,7,2,3], repeat:5},
];
export function makePreset(index) {
  const {length,pattern,repeat} = PRESETS[index];
  const beads = Array.from({length:repeat},()=>pattern.map(i=>({...BEAD_SAMPLES[i].bead}))).flat();
  return {schema:'ww-bead-strand',version:1,length:Math.max(length,minimumLength(beads)),beads};
}
export const minimumLength = beads => Math.max(MIN_LENGTH, Math.ceil(beads.reduce((sum,b)=>sum+b.size*WIDTHS[b.shape],0)-1e-8)/10);
export function parseBead(b){
  if (!b || typeof b.shape!=='string' || !Object.hasOwn(SHAPES,b.shape) || typeof b.material!=='string' || !Object.hasOwn(MATERIALS,b.material)
    || typeof b.color!=='string' || !/^#[0-9a-f]{6}$/i.test(b.color) || !Number.isFinite(b.size) || b.size<2 || b.size>24)
    throw Error('图纸包含无效的珠子。');
  return {shape:b.shape,material:b.material,color:b.color.toLowerCase(),size:b.size};
}
export function parseStrand(raw) {
  if (raw?.schema!=='ww-bead-strand' || raw.version!==1 || !Array.isArray(raw.beads) || raw.beads.length>MAX_BEADS)
    throw Error('串珠图纸格式或版本不受支持。');
  const beads=raw.beads.map(parseBead);
  if (!Number.isFinite(raw.length) || raw.length<minimumLength(beads) || raw.length>MAX_LENGTH)
    throw Error('图纸的线长无效或不足以容纳珠子。');
  return {schema:'ww-bead-strand',version:1,length:raw.length,beads};
}

export function strandLayout(strand,{yaw=0,pitch=PITCH}={}) {
  const {beads,length} = strand;
  const circumference = length*10;
  const widthsMm = beads.map(b=>b.size*WIDTHS[b.shape]);
  const gap = (circumference-widthsMm.reduce((a,b)=>a+b,0))/(beads.length||1);
  const radiusMm = circumference/(2*Math.PI);
  const scale = Math.min(150/radiusMm,184/(radiusMm+Math.max(0,...beads.map(b=>b.size))/2));
  let cursor = -(widthsMm[0]||0)/2;
  const radius = radiusMm*scale;
  const positions = beads.map((bead,i)=>{
    const angle = yaw+(cursor+widthsMm[i]/2)/circumference*2*Math.PI;
    cursor += widthsMm[i]+gap;
    return {x:radius*Math.sin(angle),y:-radius*Math.cos(angle)*Math.cos(pitch),angle,scale:bead.size*scale/18};
  });
  return {radius,positions};
}

export function strandDrawing(strand,{prefix='strand',selected=-1,interactive=false,yaw=0,pitch=PITCH}={}) {
  const {radius,positions}=strandLayout(strand,{yaw,pitch}),foreshortening=Math.cos(pitch);
  const beads=[],shadows=[];
  positions.forEach(({x,y,angle,scale},i)=>{
    const bead=strand.beads[i], width=9*WIDTHS[bead.shape];
    const tangent=Math.atan2(Math.sin(angle)*foreshortening,Math.cos(angle))*180/Math.PI;
    const transform=`translate(${x} ${y}) scale(${scale})`;
    const shadow=hasOrganicSurface(bead.shape)?organicShadow(bead.shape,angle,pitch,bead.material)
      :`<ellipse transform="rotate(${tangent})" rx="${width}" ry="7"/>`;
    shadows.push(`<g ${interactive?`data-bead-shadow="${i}"`:''} transform="${transform} translate(2.3 4.7)">${shadow}</g>`);
    const marker=interactive?`<path class="bead-pointer" d="M-2 -3 0 1 2 -3Z" fill="#973e2b" transform="rotate(${angle*180/Math.PI}) translate(0 ${-10*scale-4})" ${i===selected?'':'visibility="hidden"'}/>`:'';
    beads.push({depth:-Math.cos(angle)*Math.sin(pitch),svg:`<g transform="translate(${x} ${y})" ${interactive?`data-ring-bead="${i}"`:''}>
      ${marker}<g transform="scale(${scale})">${interactive?`<ellipse rx="${width+2}" ry="11" transform="rotate(${tangent})" fill="transparent"/>`:''}${beadStamp(bead,angle,prefix+'-face-'+i,pitch)}</g></g>`});
  });
  beads.sort((a,b)=>a.depth-b.depth);
  return `<defs><filter id="${prefix}-shadow" x="-30%" y="-30%" width="160%" height="165%"><feGaussianBlur stdDeviation="1.8"/></filter></defs>
    <g fill="#5c5248" opacity=".16" filter="url(#${prefix}-shadow)">${shadows.join('')}</g>
    <ellipse rx="${radius}" ry="${radius*foreshortening}" fill="none" stroke="#9a8465" stroke-width="1.2"/>
    ${beads.map(b=>b.svg).join('')}`;
}
export function exportStrandSvg(payload) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="400" viewBox="-200 -166 400 332"><rect x="-200" y="-166" width="400" height="332" fill="#eeeee6"/>${strandDrawing(parseStrand(payload))}</svg>`;
}
