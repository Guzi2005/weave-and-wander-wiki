import {parseWeave} from './weave-model.js';
import {beadLayout} from './weave-layout.js';

const f=n=>Math.round(n*1000)/1000;
const pt=p=>f(p.x)+' '+f(p.y);
const line=(a,b)=>'M'+pt(a)+'L'+pt(b);
const turn=p=>'translate('+pt(p)+') rotate('+f(p.angle*180/Math.PI)+')';
const tint=(color,k)=>'#'+color.slice(1).match(/../g).map(c=>{
  const v=parseInt(c,16);return Math.round(v+(k>0?255-v:v)*k).toString(16).padStart(2,'0');
}).join('');
export function beadSymbol(color,id,form,finish){
  const round=form==='round',radius=round?.5:form==='square'?.115:.29;
  const stops=finish==='metal'?[-.42,.43,-.13,.82,.1,-.48]:finish==='satin'?[-.2,.08,.12,0,-.14,-.26]:[-.38,.14,.4,.03,-.13,-.48];
  const tag=round?'radialGradient':'linearGradient',coords=round?'cx="32%" cy="24%" r="79%"':'x2="12%" y2="100%"';
  return `<${tag} id="${id}g" ${coords}>${stops.map((k,i)=>`<stop offset="${i/5}" stop-color="${tint(color,k)}"/>`).join('')}</${tag}>
  <g id="${id}"><rect x="-.46" y="-.41" width="1" height="1" rx="${radius}" fill="#291d16" opacity=".23"/>
  <rect x="-.5" y="-.5" width="1" height="1" rx="${radius}" fill="url(#${id}g)" stroke="${tint(color,-.27)}" stroke-width=".028"/>
  <path d="M-.32 -.19Q-.24 -.34 .08 -.31" stroke="white" stroke-width=".069" opacity="${finish==='satin'?.17:.63}" fill="none" stroke-linecap="round"/>
  ${round?'':'<path d="M-.46 0h.11M.35 0h.11" stroke="#372623" stroke-width=".12" opacity=".33" stroke-linecap="round"/>'}</g>`;
}
export function weaveArt(d,g,{underlay=false,guide=false,chart=false,empty=false,prefix='bw'}={}){
  const wire=g.links.map(({a,b})=>line(a,b)).join('')+g.attachments.map(([a,b])=>line(a,b)).join('');
  const metal=d.metal,link=d.palette[d.link];
  const defs=chart||underlay?'':d.palette.map((color,i)=>beadSymbol(color,prefix+i,d.form,d.finish)).join('');
  const tubes=g.links.filter(t=>t.tube).map(({a,b})=>{
    const x=b.x-a.x,y=b.y-a.y,len=f(Math.hypot(x,y)-.74);
    return `<g transform="translate(${pt(a)}) rotate(${f(Math.atan2(y,x)*180/Math.PI)})"><rect x=".37" y="-.23" rx=".075" width="${len}" height=".46" fill="${link}" stroke="${tint(link,-.28)}" stroke-width=".04"/><path d="M.4 -.11h${len-.08}" stroke="white" opacity=".48" stroke-width=".065"/></g>`;
  }).join('');
  const hardware=g.hardware.map(({s,weight})=>`<path d="${s}" stroke="${tint(metal,-.42)}" stroke-width="${weight+.06}"/><path d="${s}" stroke="${metal}" stroke-width="${weight}"/><path d="${s}" stroke="${tint(metal,.62)}" stroke-width="${weight*.24}"/>`).join('');
  const beads=g.sites.concat(g.insets).map(p=>{
    if(!p)return '';
    if(p.slot<0)return empty?`<circle cx="${f(p.x)}" cy="${f(p.y)}" r=".118" fill="#7d8273" opacity=".46"/>`:'';
    if(underlay)return '';
    if(chart){
      const c=d.palette[p.slot],light=c.slice(1).match(/../g).reduce((v,x,i)=>v+parseInt(x,16)*[.3,.59,.11][i],0)>153;
      return `<g transform="${turn(p)}"><rect x="-.49" y="-.49" width=".98" height=".98" rx=".18" fill="${c}" stroke="#76726b" stroke-width=".026"/><text y=".21" font-family="sans-serif" font-size=".6" text-anchor="middle" fill="${light?'#222':'white'}">${String.fromCharCode(p.slot+65)}</text></g>`;
    }
    return `<use href="#${prefix+p.slot}" transform="${turn(p)}"/>`;
  }).join('');
  return `<defs>${defs}</defs><g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${wire}" stroke="#65503c" stroke-opacity=".76" stroke-width=".069"/>${hardware}</g>${tubes}${beads}${guide?`<path d="${wire}" fill="none" stroke="#fff" stroke-width=".19" opacity=".78"/><path d="${wire}" fill="none" stroke="#c03932" stroke-width=".105"/>`:''}`;
}
export function weaveSvg(input,chart=false){
  const d=parseWeave(input),g=beadLayout(d,chart);
  const legend=chart?g.counts.flatMap((count,i)=>count?[String.fromCharCode(i+65)+'  '+d.palette[i]+'   × '+count]:[]):[];
  const w=Math.max(g.w,chart?17:0),h=g.h+legend.length*1.45,scale=Math.min(100,2200/Math.max(w,h));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w*scale)}" height="${Math.round(h*scale)}" viewBox="${g.x0} ${g.y0} ${w} ${h}">${weaveArt(d,g,{chart})}${legend.map((name,i)=>`<text x="${g.x0+.6}" y="${g.y0+g.h+i*1.45+.65}" fill="#25271e" font-size="1" font-family="monospace">${name}</text>`).join('')}</svg>`;
}
