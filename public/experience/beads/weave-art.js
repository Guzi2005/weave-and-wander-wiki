import {connector,tubeRatio} from './weave-tube.js';
import {parseWeave} from './weave-model.js';
import {beadLayout} from './weave-layout.js';
import {rocailles,isRocaille} from './rocailles.js';

const f=n=>Math.round(n*1000)/1000;
const pt=p=>f(p.x)+' '+f(p.y);
const line=(a,b)=>'M'+pt(a)+'L'+pt(b);
const turn=p=>'translate('+pt(p)+') rotate('+f(p.angle*180/Math.PI)+') scale('+f((p.scale??1)*(p.contact??1))+')';
function beadSymbol(color,id,form,aspect=78){
  if(form==='tube')return `<rect id="${id}" x="-.49" y="${-.49*tubeRatio}" width=".98" height="${.98*tubeRatio}" fill="${color}"/>`;
  if(isRocaille(form)){
    const {width,cut}=rocailles[form];
    return `<g id="${id}"><rect x="${-width/2}" y="-.49" width="${width}" height=".98" rx=".21" fill="${color}"/>${
      cut?'<path fill="#fff" fill-opacity=".46" d="M-.12 -.28h.24l-.08 .2h-.16z"/>':
      form==='cornelian'?'<path stroke="#fff" stroke-width=".04" d="M-.23 -.2v.4M.23 -.2v.4"/>':''}</g>`;
  }
  if(form==='seed')return `<ellipse id="${id}" rx="${.49*aspect/100}" ry=".49" fill="${color}"/>`;
  if(form==='round')return `<circle id="${id}" r=".49" fill="${color}"/>`;
  const h=form==='square'?.96:.82;
  return `<rect id="${id}" x="-.48" y="${-h/2}" width=".96" height="${h}" rx="${form==='square'?.07:.2}" fill="${color}"/>`;
}
export function weaveArt(d,g,{underlay=false,guide=false,chart=false,empty=false,prefix='bw'}={}){
  const wire=((g.flat||guide)?g.links.map(({a,b})=>line(a,b)).join(''):'')+g.attachments.map(([a,b])=>line(a,b)).join('');
  const metal=d.metal,link=d.palette[d.link];
  const defs=chart||underlay?'':d.palette.map((color,i)=>beadSymbol(color,prefix+i,d.form,d.aspect)).join('');
  const tubes=underlay?'':g.links.filter(t=>t.tube).map(({a,b})=>{
    const {x,y,angle,length,diameter}=connector(a,b);
    return `<rect transform="translate(${f(x)} ${f(y)}) rotate(${f(angle*180/Math.PI)})" x="${f(-length/2)}" y="${f(-diameter/2)}" width="${f(length)}" height="${f(diameter)}" fill="${link}"/>`;
  }).join('');
  const hardware=g.hardware.map(({s,weight,strand})=>`<path d="${s}" stroke="${metal}" stroke-opacity="${strand===1?.68:1}" stroke-width="${weight}"/>`).join('');
  const beads=g.sites.concat(g.insets).map(p=>{
    if(!p)return '';
    if(p.slot<0)return empty?`<circle cx="${f(p.x)}" cy="${f(p.y)}" r=".118" fill="#7d8273" opacity=".46"/>`:'';
    if(underlay)return '';
    if(chart){
      const c=d.palette[p.slot],light=c.slice(1).match(/../g).reduce((v,x,i)=>v+parseInt(x,16)*[.3,.59,.11][i],0)>153;
      const label=d.grid==='net4'?{...p,angle:0,scale:p.loop===undefined?.53:.32}:p;
      return `<g transform="${turn(label)}"><rect x="-.49" y="-.49" width=".98" height=".98" rx=".18" fill="${c}" stroke="#76726b" stroke-width=".026"/><text y=".21" font-family="sans-serif" font-size=".6" text-anchor="middle" fill="${light?'#222':'white'}">${String.fromCharCode(p.slot+65)}</text></g>`;
    }
    return `<use href="#${prefix+p.slot}" transform="${turn(p)}"/>`;
  }).join('');
  return `<defs>${defs}</defs><g fill="none" stroke-linejoin="round" stroke-linecap="round">${wire&&(!guide||g.flat)?`<path d="${wire}" stroke="#65503c" stroke-opacity=".76" stroke-width=".069"/>`:''}${hardware}</g>${tubes}${beads}${guide?`<path d="${wire}" fill="none" stroke="#fff" stroke-width=".19" opacity=".78"/><path d="${wire}" fill="none" stroke="#c03932" stroke-width=".105"/>`:''}`;
}
export function weaveSvg(input,chart=false){
  const d=parseWeave(input),g=beadLayout(d,chart);
  const legend=chart?g.counts.flatMap((count,i)=>count?[String.fromCharCode(i+65)+'  '+d.palette[i]+'   × '+count]:[]):[];
  const w=Math.max(g.w,chart?17:0),h=g.h+legend.length*1.45,scale=Math.min(100,2200/Math.max(w,h));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w*scale)}" height="${Math.round(h*scale)}" viewBox="${g.x0} ${g.y0} ${w} ${h}">${weaveArt(d,g,{chart})}${legend.map((name,i)=>`<text x="${g.x0+.6}" y="${g.y0+g.h+i*1.45+.65}" fill="#25271e" font-size="1" font-family="monospace">${name}</text>`).join('')}</svg>`;
}
