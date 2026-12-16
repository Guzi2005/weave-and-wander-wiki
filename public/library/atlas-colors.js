import slots from './atlas-color-index.json' with {type:'json'};

// Median interior pixels of the WONDERFUL WORLD MAP lettering, excluding
// the dark edge and paper. The first pass uses the five samples unblended.
export const atlasInks={
  mint:'#92ccb8',wheat:'#e9bb5a',lilac:'#b8a5c7',
  coral:'#f09177',lake:'#93bccf'
};
const palette=Object.values(atlasInks);
const washes=[100,90,96,83,93,87,98,85,95,89,99,82,94,86,97,84,92,88,91,81];
export const tint=(ink,percent)=>`color-mix(in srgb, ${ink} ${percent}%, var(--paper,#faf9f2))`;

export function divisionTint(id,index){
  const slot=slots[id]??index;
  return [palette[slot%palette.length],washes[Math.floor(slot/palette.length)%washes.length]];
}

export function overviewColor(id){
  if(id==='world-010')return '#fffef9';
  return Object.hasOwn(slots,id)?tint(...divisionTint(id,0)):'#faf9ef';
}

export function relatedColor([ink,strength],index){
  // Keep sibling variation inside the parent's colour family.
  const offsets=[0,14,-12,7,-18,19,-6,10,-15];
  const center=Math.max(72,Math.min(80,strength-15));
  return tint(ink,center+offsets[index%9]+[0,1,-1][Math.floor(index/9)%3]);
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
