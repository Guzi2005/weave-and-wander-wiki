import {skirtMarks,uaPreset,cutParams,warp,warpWidths,repeats} from './ua-cut.js';
import {cutPatch} from './chapan-cloth.js';
import {measurements,cutDepth} from '../../library/toga-pattern.js';
import {bounds,same,findSeam} from './graph.js';
export const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const extent=g=>bounds(g.pieces.length?g.pieces.flatMap(p=>p.points):[[0,0],[140,130]]);
export function sheet(g,state,fit){
  const {x,y,w,h}=extent(g),scale=state?.zoom||2.6,unit=1/scale;
  const start=state?`<g transform="translate(${state.x} ${state.y}) scale(${scale})">`:'<g>';
  const path=a=>a.join(' ');
  const text=(x,y,label,color='#343638',size=12)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${unit*size}" paint-order="stroke" stroke="#ffffffda" stroke-width="${unit*3}" pointer-events="none">${esc(label)}</text>`;
  const fills={diamond:'url(#fc-pat-diamond)',cross:'url(#fc-pat-cross)'};
  const used=new Set(g.pieces.map(p=>p.pattern).filter(Boolean));
  const defs=uses=>!uses.size?'':`<defs>
    ${uses.has('diamond')?`<pattern id="fc-pat-diamond" width="8" height="10" patternUnits="userSpaceOnUse"><rect width="8" height="10" fill="#a33a32"/><path d="M4 1.2L6.8 5L4 8.8L1.2 5Z" fill="#f7f0e0"/></pattern>`:''}
    ${uses.has('cross')?`<pattern id="fc-pat-cross" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#a33a32"/><path d="M1.4 3h3.2M3 1.4v3.2" stroke="#f7f0e0" stroke-width=".9"/></pattern>`:''}
  </defs>`;
  const out=g.pieces.map(({points:v,name,cross,color,pattern},i)=>{
    const b=bounds(v),sel=i===state?.index,cx=b.x+b.w/2,cy=b.y+b.h/2;
    if(g.toga){
      const p=measurements(g.toga,fit);
      const marks=[[p.returnAt,'回披'],[p.Ph,'右髋'],[p.Ps,'右肩'],[p.C,'左肩']];
      const outline=`M${x} ${y}h${w}A${w/2} ${h} 0 0 1 ${x} ${y}Z`;
      return `<g data-id="0"><path d="${outline}" fill="${color}" stroke="${sel?'#12656a':'#60635f'}" stroke-width="${unit*(sel?2:1)}"/>
        ${p.trim?`<clipPath id="fc-trim"><path d="${outline}"/></clipPath><path d="${outline}" clip-path="url(#fc-trim)" fill="none" stroke="${p.border}" stroke-width="${2*p.trim}"/>`:''}
        ${marks.map(([u,label],j)=>`<path d="M${x+u} ${y}v${unit*14}" stroke="#ae4837" stroke-width="${unit*2}"/>`+text(x+u,y-unit*(5+(scale<1?j%2*14:0)),label)).join('')}
        ${[-1,0,1].map(i=>{const u=p.C+i*p.lambda;return `<path d="M${x+u} ${y}v${cutDepth(p,u)}" stroke="#725643" stroke-dasharray="${3*unit} ${4*unit}" stroke-width="${unit}"/>`}).join('')}
        ${text(cx,cy,`托加 · ${w} × ${h} cm`)}
      </g>`;
    }
    const n=v.length;
    const edges=v.map((a,k)=>{
      const e=[i,k],j=findSeam(g,e),other=v[(k+1)%n],selected=state?.edge&&same(e,state.edge);
      const seam=g.seams[j],hot=selected||state?.edge&&j>=0&&j===findSeam(g,state.edge);
      const ink=hot?'#b02a37':j>=0?'hsl('+j*137%360+' 50% 36%)':'#595c5a';
      const str=`M${a}L${other}`;
      const length=Math.hypot(a[0]-other[0],a[1]-other[1]);
      const number=j<0?'':String(j+1);
      const label=hot?(number?number+' · ':'')+Number(length.toFixed(1)):number;
      const pos=seam&&same(e,seam.b)&&seam.flip?.34:.66;
      return `<path d="${str}" stroke="${ink}" stroke-width="${unit*(hot?4:j>=0?2:1.1)}" fill="none"/>
        ${seam?`<circle cx="${a[0]+(other[0]-a[0])*pos}" cy="${a[1]+(other[1]-a[1])*pos}" r="${2.7*unit}" fill="${ink}"/>`:''}
        ${label&&(hot||length>24*unit)?text((a[0]+other[0])/2,(a[1]+other[1])/2+unit*3,label,ink,11):''}
        ${state?`<path data-edge="${k}" d="${str}" stroke="transparent" stroke-width="${unit*12}" fill="none"/>`:''}`;
    }).join('');
    const r=Math.min(9,(cross?b.w:b.h)*.2);
    const museum=['20051700036','20060300008'].includes(g.source?.collection);
    const lining=name.endsWith('里布'),short=g.source?.collection==='20060300008';
    const sleeve=name.includes('袖');
    const cuff=name.includes('挑花带');
    const weave=part=>'/assets/research/nmp-oceania/weaves/'+(short?'seediq-':'atayal-')+part+(lining?'-inside':'')+'.webp';
    function clothImage(){
      const img=(part,y,h,mirror=false)=>`<image x="0" y="${y}" width="1" height="${h}" href="${weave(part)}" preserveAspectRatio="none" ${mirror?'transform="translate(0 1) scale(1 -1)"':''}/>`;
      if(sleeve)return img('sleeve',short?0:cuff?-.76/.24:0,short?1:cuff?1/.24:1/.76);
      if(short)return img('back',.5,.5,true)+img('front',.5,.5);
      return img(g.pieces[i].place==='back'?'back':'front',0,1);
    }
    const stripe=g.source?.preset===uaPreset&&g.source.variant==='stripe'&&name.endsWith('裙片');
    const widths=g.pieces.filter(p=>p.name.endsWith("裙片")).length;
    let stripeFill='';
    if(stripe){
      const edges=[0];
      for(const width of warpWidths)edges.push(edges.at(-1)+width);
      const cols=repeats/(widths===4?4:2);
      const at=(u,t)=>[b.x+b.w*u,b.y+b.h*t];
      const orient=u=>g.pieces[i].place==='back'?1-u:u;
      for(let j=0;j<cols;j++)for(let k=0;k<warp.length;k++){
        const u=orient((j+edges[k]/10)/cols),end=orient((j+edges[k+1]/10)/cols);
        stripeFill+=`<polygon points="${path([at(u,0),at(end,0),at(end,1),at(u,1)])}" fill="${warp[k]===warp[0]?esc(color):warp[k]}"/>`;
      }
    }
    const clip='fc-warp-'+i;
    if(stripe)stripeFill=`<clipPath id="${clip}"><polygon points="${path(v)}"/></clipPath><g clip-path="url(#${clip})">${stripeFill}</g>`;
    const markLine=y=>`M${b.x} ${b.y+y}h${b.w}`;
    const marks=g.source?.preset===uaPreset&&name.endsWith('裙片')?skirtMarks(g.source.variant,b.h,cutParams(g.source)).map(m=>
      m.color?`<rect x="${b.x}" y="${b.y+m.y}" width="${b.w}" height="${m.h}" fill="${m.color}"/>`:
      [0,.5,1].map(f=>`<path d="${markLine(m.y+f*m.h)}" fill="none" stroke="#fff" stroke-width="${.55*unit}" stroke-dasharray="${f===.5?'2 1':'none'}"/>`).join('')).join(''):'';
    const patch=cutPatch(g,name);
    const image=patch?`<clipPath id="fc-print-${i}"><polygon points="${path(v)}"/></clipPath><image pointer-events="none" clip-path="url(#fc-print-${i})" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" href="${patch.toDataURL('image/webp',.88)}" preserveAspectRatio="none"/>`:museum&&(pattern||lining||short)?`<clipPath id="fc-cut-${i}"><polygon points="${path(v)}"/></clipPath><g pointer-events="none" clip-path="url(#fc-cut-${i})"><svg x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" viewBox="0 0 1 1" preserveAspectRatio="none">${clothImage()}</svg></g>`:'';
    return `<g data-id="${i}"><polygon points="${path(v)}" fill="${fills[pattern]||color}" fill-opacity="${sel?.97:.63}" stroke="${sel?'#253536':'none'}" stroke-width="${3*unit}"/>${image}<g pointer-events="none"><g opacity="${sel?.98:.82}">${stripeFill}</g>${marks}</g>
      <path pointer-events="none" transform="translate(${cx} ${cy}) rotate(${cross?90:0})" d="M0 ${r}V${-r}l-1.5 2m1.5-2 1.5 2" stroke="#48535b" stroke-width="${unit}" fill="none"/>
      ${text(cx,b.y-5*unit,name,'#252e31',Math.min(11,b.w*scale/name.length))}${edges}
      ${sel&&state.mode==='move'?v.map(([x,y],k)=>`<rect data-point="${k}" x="${x-4*unit}" y="${y-4*unit}" width="${unit*8}" height="${unit*8}" fill="white" stroke="#272f2c" stroke-width="${1.5*unit}"/>`).join(''):''}
    </g>`;
  }).join('');
  const pending=state?.pending||[];
  const drawing=pending.length?`<polyline points="${path(pending)}" fill="#557f801c" stroke="#186060" stroke-width="${1.6*unit}"/>${pending.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${unit*(i?3:6)}" fill="${i?'#222':'#af4832'}"/>`).join('')}`:'';
  return `<svg xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" ${state?'':`viewBox="${x-10} ${y-12} ${w+20} ${h+24}"`}>${defs(used)}${start}${out}${drawing}</g></svg>`;
}
