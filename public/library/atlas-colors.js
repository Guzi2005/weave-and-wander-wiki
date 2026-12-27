import {readPalette,initial} from './atlas-style.js';
export {readPalette,paletteKey,neutral} from './atlas-style.js';
import neighbors from './atlas-neighbors.json' with {type:'json'};
import slots from './atlas-color-index.json' with {type:'json'};

// Sampled from the prefecture map, with coral and pale lemon replacing pink and gold.
// Order is shared with tools/build-atlas-colors.mjs.
export const atlasInks={
  mint:'#b5ddd6',lemon:'#fbf6bd',lilac:'#c9c0de',
  coral:'#ffa99a',leaf:'#c6e0b4',apricot:'#f8cba6'
};
const washes=[100,95,93,83,91,87,92,81,96,82,88,85,94,89,98,90,86,84,97,99];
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
let families;
export function adjustedInk(ink,{warmth,saturation,light,hue}){
  const rgb=rotateHue(ink,hue).slice(1).match(/../g).map(c=>parseInt(c,16));
  const gray=rgb[0]*.3+rgb[1]*.59+rgb[2]*.11;
  return '#'+rgb.map((c,i)=>{
    const value=c+(c-gray)*saturation/100+warmth*[.32,.04,-.32][i];
    const shifted=value+((light>0?255:0)-value)*Math.abs(light)/100;
    return Math.round(Math.max(0,Math.min(255,shifted))).toString(16).padStart(2,'0');
  }).join('');
}
// Keep every swatch in order and balance the rows for non-square palettes.
export function paletteRows({inks,tune}){
  const colors=Object.values(inks).map(ink=>adjustedInk(ink,tune));
  const count=Math.round(Math.sqrt(colors.length));
  return Array.from({length:count},(_,i)=>colors.splice(0,Math.ceil(colors.length/(count-i))));
}

let active={},spread;
export let currentStyle;
export function setPalette({inks,tune,sea=null,lines=initial.lines,labels=initial.labels}){
  currentStyle={lines,labels,sea};
  spread=tune.jitter/100;
  families=Object.keys(inks);
  active={};
  resolved.clear();samples.clear();
  for(const key of families)active[key]=adjustedInk(inks[key],tune);
  return {...active};
}
// Compare the actual ink after its paper wash, in perceptual OKLab coordinates.
export function paperLab(ink,wash){
  const [r,g,b]=[250,249,242].map((paper,i)=>{
    const channel=parseInt(ink.slice(1+2*i,3+2*i),16);
    const c=(paper+(channel-paper)*wash/100)/255;
    return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
  });
  const l=Math.cbrt(.41222147*r+.53633254*g+.05144599*b);
  const m=Math.cbrt(.21190350*r+.68069955*g+.10739696*b);
  const s=Math.cbrt(.08830246*r+.28171884*g+.62997870*b);
  return [.21045426*l+.79361779*m-.00407205*s,1.9779985*l-2.4285922*m+.4505937*s,.02590404*l+.78277177*m-.80867577*s];
}
const prior=new Map(neighbors.map(([id,...ids])=>[id,ids]));
const resolved=new Map(),samples=new Map();
function peerTint(id){
  if(resolved.has(id))return resolved.get(id);
  const peers=prior.get(id).map(peerTint);
  // New township files may precede a refresh of the global swatch index.
  const slot=slots[id]??(Number(id.slice(-3))||0);
  let best,score=-Infinity;
  for(let i=0;i<families.length;i++){
    const family=families[(slot+i)%families.length];
    if(peers.some(p=>p.family===family))continue;
    // Try the original wash first. Closely spaced palettes can also use
    // a lighter or undiluted version of the same ink.
    for(const wash of [washes[slot%washes.length],100,68]){
      const key=family+':'+slot+':'+wash;
      if(!samples.has(key)){
        const pair=[variantInk(family,slot),wash];
        samples.set(key,{family,pair,lab:paperLab(...pair)});
      }
      const sample=samples.get(key);
      const [l,a,b]=sample.lab;
      const gap=Math.min(...peers.map(p=>Math.hypot(l-p.lab[0],a-p.lab[1],b-p.lab[2])));
      if(gap>score){score=gap;best=sample;}
      if(gap>=.105)break;
    }
    if(score>=.105)break;
  }
  // Only where every regular swatch is too close, deepen an unused
  // family. Keep its hue and stop at the first legible value.
  if(score<.075){
    for(const factor of [.88,.76,.64,.50,.36]){
      for(const family of families){
        if(peers.some(p=>p.family===family))continue;
        const ink=variantInk(family,slot).replace(/[0-9a-f]{2}/gi,h=>Math.round(parseInt(h,16)*factor).toString(16).padStart(2,'0'));
        const coords=paperLab(ink,100);
        const gap=Math.min(...peers.map(p=>Math.hypot(...coords.map((c,i)=>c-p.lab[i]))));
        if(gap>score){score=gap;best={family,pair:[ink,100],lab:coords};}
      }
      if(score>=.075)break;
    }
  }
  resolved.set(id,best);
  return best;
}
setPalette(readPalette());
export function variantInk(family,rank){
  return jitter(active[family],rank,(ranges[family]??12)*spread);
}
export function divisionTint(id,index){
  if(prior.has(id))return peerTint(id).pair;
  const slot=slots[id]??index;
  const rank=Math.floor(slot/families.length);
  return [variantInk(families[slot%families.length],rank),washes[rank%washes.length]];
}

export function overviewColor(id){
  if(id==='world-010')return '#fffef9';
  return Object.hasOwn(slots,id)?tint(...divisionTint(id,0)):'#faf9ef';
}

export function relatedColor([ink,strength],index,depth=1){
  // Keep sibling variation inside the parent's colour family.
  const offsets=[0,14,-12,7,-18,19,-6,10,-15];
  const center=strength*.76**depth;
  return tint(jitter(ink,index,9*spread),Math.round(center*(1+(offsets[index%9]+[0,1,-1][Math.floor(index/9)%3])/200)*10)/10);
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
