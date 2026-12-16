import slots from './atlas-color-index.json' with {type:'json'};

// Sampled from the prefecture map, with coral and pale lemon replacing pink and gold.
// Order is shared with tools/build-atlas-colors.mjs.
export const atlasInks={
  mint:'#b5ddd6',lemon:'#fbf6bd',lilac:'#c9c0de',
  coral:'#ffa99a',leaf:'#c6e0b4',apricot:'#f8cba6'
};
const washes=[100,90,95,83,91,87,97,88,96,85,99,82,94,93,98,92,89,81,86,84];
export const tint=(ink,percent)=>`color-mix(in srgb, ${ink} ${percent}%, var(--paper,#faf9f2))`;

// Rotate HSL hue without changing either channel extreme (lightness and saturation).
// Keep the warm inks on either side of the peach/yellow divide.
const ranges={mint:14,lemon:8,lilac:18,coral:7,leaf:16,apricot:9};
function rotateHue(ink,degrees){
  const [r,g,b]=ink.slice(1).match(/../g).map(c=>parseInt(c,16));
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),span=hi-lo;
  if(!span||!degrees)return ink;
  const sector=hi===r?(g-b)/span:hi===g?2+(b-r)/span:4+(r-g)/span;
  const h=sector+degrees/60;
  return '#'+[0,4,2].map(offset=>{
    const k=(h+offset+6)%6;
    return Math.round(hi-span*Math.max(0,Math.min(k-1,5-k,1))).toString(16).padStart(2,'0');
  }).join('');
}

// A golden-angle sequence spreads successive uses of one ink across its range.
// Slot order is fixed by the adjacency index, independent of viewport and zoom.
function jitter(ink,rank,range){
  const phase=rank*0.38196601125;
  return rotateHue(ink,2*(phase-Math.round(phase))*range);
}
const families=Object.keys(atlasInks);
export const paletteKey='ww.atlas.palette.v1';
export const neutral={warmth:0,saturation:0,light:0,hue:0,jitter:100};
export function readPalette(){
  let data;
  try{data=JSON.parse(localStorage.getItem(paletteKey));}catch{}
  const inks={...atlasInks},tune={...neutral};
  for(const key of families)if(/^#[0-9a-f]{6}$/i.test(data?.inks?.[key]))inks[key]=data.inks[key];
  for(const key in tune){
    const n=data?.tune?.[key];
    if(Number.isFinite(n))tune[key]=Math.min(key==='jitter'?200:100,Math.max(key==='jitter'?0:-100,n));
  }
  return {inks,tune};
}
export function adjustedInk(ink,{warmth,saturation,light,hue}){
  const rgb=rotateHue(ink,hue).slice(1).match(/../g).map(c=>parseInt(c,16));
  const gray=rgb[0]*.3+rgb[1]*.59+rgb[2]*.11;
  return '#'+rgb.map((c,i)=>{
    const value=c+(c-gray)*saturation/100+warmth*[.32,.04,-.32][i];
    const shifted=value+((light>0?255:0)-value)*Math.abs(light)/100;
    return Math.round(Math.max(0,Math.min(255,shifted))).toString(16).padStart(2,'0');
  }).join('');
}
let active={},spread;
export function setPalette({inks,tune}){
  spread=tune.jitter/100;
  for(const key of families)active[key]=adjustedInk(inks[key],tune);
  return {...active};
}
setPalette(readPalette());
export function variantInk(family,rank){
  return jitter(active[family],rank,ranges[family]*spread);
}
export function divisionTint(id,index){
  const slot=slots[id]??index;
  const rank=Math.floor(slot/families.length);
  return [variantInk(families[slot%families.length],rank),washes[rank%washes.length]];
}

export function overviewColor(id){
  if(id==='world-010')return '#fffef9';
  return Object.hasOwn(slots,id)?tint(...divisionTint(id,0)):'#faf9ef';
}

export function relatedColor([ink,strength],index){
  // Keep sibling variation inside the parent's colour family.
  const offsets=[0,14,-12,7,-18,19,-6,10,-15];
  const center=Math.max(72,Math.min(80,strength-15));
  return tint(jitter(ink,index,9*spread),center+offsets[index%9]+[0,1,-1][Math.floor(index/9)%3]);
}

// Compare the visible parent with the usable map, excluding the cover legend.
// Hysteresis prevents repeated palette changes at the zoom threshold.
export function focusScore(bounds,view,inset,active){
  const [x,y,width,height]=view;
  const w=width*(1-inset),left=x+width*inset;
  const dx=Math.min(x+width,bounds.x+bounds.width)-Math.max(left,bounds.x);
  const dy=Math.min(y+height,bounds.y+bounds.height)-Math.max(y,bounds.y);
  if(dx<=0||dy<=0)return 0;
  const scale=Math.max(bounds.width/w,bounds.height/height);
  const visible=dx*dy/Math.min(w*height,bounds.width*bounds.height);
  if(scale<(active ? .40 : .51)||visible<.32)return 0;
  return dx*dy/(w*height);
}
