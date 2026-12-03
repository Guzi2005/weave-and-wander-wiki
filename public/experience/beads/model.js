export const SHAPES = {round:'圆珠', oval:'橄榄珠', facet:'切面珠', tube:'管珠', disc:'隔片'};
export const MATERIALS = {stone:'玉石', glass:'玻璃', wood:'木质', metal:'金属', ceramic:'陶瓷'};
export const MAX_BEADS = 256;
export const MAX_LENGTH = 500;
export const MIN_LENGTH = 3;
const widths = {round:1, oval:1.36, facet:1, tube:1.18, disc:.42};
const samples = [
  ['青瓷','round','ceramic','#6eaaa1',9], ['朱砂','facet','stone','#c65d46',10],
  ['砂金','disc','metal','#d8ab60',8], ['月白','oval','glass','#e5e1cd',8],
  ['胡桃','tube','wood','#9f7054',8], ['孔雀石','round','stone','#42776d',10],
  ['蜜蜡','oval','glass','#d39b4c',9], ['夜蓝','tube','ceramic','#4d6480',8],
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
export const minimumLength = beads => Math.max(MIN_LENGTH, Math.ceil(beads.reduce((sum,b)=>sum+b.size*widths[b.shape],0)-1e-8)/10);
export function parseStrand(raw) {
  if (raw?.schema!=='ww-bead-strand' || raw.version!==1 || !Array.isArray(raw.beads) || raw.beads.length>MAX_BEADS)
    throw Error('串珠图纸格式或版本不受支持。');
  const beads = raw.beads.map(b=>{
    if (!b || typeof b.shape!=='string' || !Object.hasOwn(SHAPES,b.shape) || typeof b.material!=='string' || !Object.hasOwn(MATERIALS,b.material)
      || typeof b.color!=='string' || !/^#[0-9a-f]{6}$/i.test(b.color) || !Number.isFinite(b.size) || b.size<2 || b.size>24)
      throw Error('图纸包含无效的珠子。');
    return {shape:b.shape,material:b.material,color:b.color.toLowerCase(),size:b.size};
  });
  if (!Number.isFinite(raw.length) || raw.length<minimumLength(beads) || raw.length>MAX_LENGTH)
    throw Error('图纸的线长无效或不足以容纳珠子。');
  return {schema:'ww-bead-strand',version:1,length:raw.length,beads};
}

const silhouettes = {
  round:'M0 -9a9 9 0 1 1 0 18a9 9 0 1 1 0 -18Z',
  oval:'M0 -8.4C7 -8.4 12.24 -4 12.24 0S7 8.4 0 8.4S-12.24 4 -12.24 0S-7 -8.4 0 -8.4Z',
  facet:'M-9 -3.8 -3.8 -9 3.8 -9 9 -3.8 9 3.8 3.8 9 -3.8 9 -9 3.8Z',
  tube:'M-8.6 -7.8H8.6Q10.62 -7.8 10.62 -5.5V5.5Q10.62 7.8 8.6 7.8H-8.6Q-10.62 7.8 -10.62 5.5V-5.5Q-10.62 -7.8 -8.6 -7.8Z',
  disc:'M-1.6 -9H1.6Q3.78 -9 3.78 -6V6Q3.78 9 1.6 9H-1.6Q-3.78 9 -3.78 6V-6Q-3.78 -9 -1.6 -9Z',
};
const finishes = {
  stone:'<path d="M-13 4Q-6 0 -2 2T13 -3M-12 8Q-6 3 -1 5T13 0" fill="none" stroke="#fff" opacity=".34" stroke-width=".85"/>',
  glass:'<path d="m-13 4 15 -19 3 2 -15 20ZM-7 13 12 -10 2 2 -19 23Z" fill="white" opacity=".42"/><circle cx="4" cy="4" r="1" fill="white" opacity=".8"/>',
  wood:'<path d="M-13 -4Q-6 -7 1 -4T14 -4M-13 0Q-5 -3 1 0T14 0M-13 4Q-6 1 1 4T14 4" stroke="#492f26" stroke-width=".85" opacity=".55" fill="none"/>',
  metal:'<path d="M-14 -4 14 -7V-3L-14 0ZM-14 5 14 2V4L-14 7Z" fill="#fff5c8" opacity=".76"/>',
  ceramic:'<path d="M-6 -3q1 -3 4 -3" stroke="white" opacity=".75" stroke-width="1.65" stroke-linecap="round" fill="none"/>',
};
export function beadDefs(prefix) {
  return '<defs>'+Object.entries(silhouettes).map(([k,d])=>`<clipPath id="${prefix}-${k}"><path d="${d}"/></clipPath>`).join('')+'</defs>';
}
// The x axis runs along the thread. Reuse this stamp for the tray, sequence and finished drawing.
export function beadStamp({shape,material,color},prefix) {
  const d = silhouettes[shape];
  return `<path d="${d}" fill="${color}"/><g clip-path="url(#${prefix}-${shape})">
    <path d="M-14 2Q0 13 12 -4V12H-14Z" fill="#1b2928" opacity=".19"/>
    ${shape==='facet'?'<path d="m-9 -4 6 -5 -2 5 9 -1 5 1 -5 3 -9 -1 -1 8 -3 -4Z" fill="#fff" opacity=".22"/>':''}
    ${finishes[material]}</g><path d="${d}" fill="none" stroke="#342f2d" stroke-opacity=".38" stroke-width=".55"/>`;
}
export function strandLayout(strand) {
  const {beads,length} = strand;
  const circumference = length*10;
  const widthsMm = beads.map(b=>b.size*widths[b.shape]);
  const gap = (circumference-widthsMm.reduce((a,b)=>a+b,0))/(beads.length||1);
  const radiusMm = circumference/(2*Math.PI);
  const scale = Math.min(150/radiusMm,184/(radiusMm+Math.max(0,...beads.map(b=>b.size))/2));
  let cursor = -(widthsMm[0]||0)/2;
  const radius = radiusMm*scale;
  const positions = beads.map((bead,i)=>{
    const angle = (cursor+widthsMm[i]/2)/circumference*2*Math.PI;
    cursor += widthsMm[i]+gap;
    return {x:radius*Math.sin(angle),y:-radius*Math.cos(angle),angle:angle*180/Math.PI,scale:bead.size*scale/18};
  });
  return {radius,positions};
}
export function strandDrawing(strand,{prefix='strand',selected=-1,interactive=false}={}) {
  const {radius,positions} = strandLayout(strand);
  const stamps = strand.beads.map((bead,i)=>{
    const {x,y,angle,scale} = positions[i];
    const halfWidth = widths[bead.shape]*9;
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" ${interactive?`data-ring-bead="${i}"`:''}>
      ${interactive?`<rect x="${-halfWidth-1}" y="-10" width="${halfWidth*2+2}" height="20" fill="transparent"/>`:''}
      ${i===selected?`<rect x="${-halfWidth-1.8}" y="-11" width="${halfWidth*2+3.6}" height="22" rx="4" fill="none" stroke="#ffcf83" vector-effect="non-scaling-stroke" stroke-width="1.4"/>`:''}
      ${beadStamp(bead,prefix)}</g>`;
  }).join('');
  return beadDefs(prefix)+`<circle r="${radius}" fill="none" stroke="#a28c65" stroke-width="1.8"/>`+stamps;
}
export function exportStrandSvg(payload) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="-200 -200 400 400"><rect x="-200" y="-200" width="400" height="400" rx="16" fill="#203b3b"/>${strandDrawing(parseStrand(payload))}</svg>`;
}
