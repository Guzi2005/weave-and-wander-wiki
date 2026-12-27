import {pearlPoint} from './materials.js';
import {isPressedGlass,pressedShadow,pressedStamp} from './pressed-glass.js';
import {materialFinish,printPalette,tint} from './lighting.js';
import {clayGrain} from './earthenware.js';
import {SEED_WIDTH,seedParams,seedPoint} from './seeds.js';
import {COWRIE_RADII,COWRIE_GROOVE,slitCentre,slitWidth} from '../../library/cowrie.js';

const shellWidth=9*COWRIE_RADII[0]/COWRIE_RADII[1];
const outlines={
  cowrie:`M${-shellWidth} 0C-13.6-4.7-6.8-8.8-.3-8.8C6.1-8.9 12.9-5.5 ${shellWidth}-.5C14.3 4.3 7.1 8.7.6 8.8C-6 9.1-13.2 5.7 ${-shellWidth} 0Z`,
  baroque:'M-10.6 1.1C-11.1-1.8-8.8-3.2-8.4-4.3C-7.7-7.5-5-8-2.7-7.8C.4-7.7.9-9.5 4-8.7C7.6-7.9 7.4-5.3 8.5-4.1C11.1-1.7 11.1 2.2 8.4 4.2C6.8 5.4 7.8 7.3 4.7 8.6C2.1 9.7.2 8-1.3 8.1C-5.4 8.5-6.7 6.9-7.2 5.5C-7.7 3.7-10 4.2-10.6 1.1Z',
};
const path=(d,fill)=>`<path d="${d}" fill="${fill}"/>`;
const round=n=>Number(n.toFixed(3));
function tones(color,material,angle,pitch){
  const base=color.slice(1).match(/../g).map(h=>parseInt(h,16));
  const mix=(target,weight)=>'#'+base.map((n,i)=>Math.round(n+(target[i]-n)*weight).toString(16).padStart(2,'0')).join('');
  const strength={glass:.29,stone:.23,wood:.18,metal:.33,ceramic:.21,earthenware:.12,pearl:.38,amber:.31,lacquer:.44,plastic:.25,resin:.29}[material];
  const light=.5+.5*Math.cos(angle-.6)*Math.sin(pitch);
  return {base:color,light:mix([255,247,225],strength+light*.13),shade:mix([72,66,82],strength+.08-light*.06),
    deep:mix([48,49,63],strength+.28),warm:mix([208,165,129],.20)};
}

function cowrie(t,flat){
  const seam=[],teeth=[];
  for(let i=0;i<=32;i++){
    const x=(i/16-1)*.94, taper=Math.sqrt(Math.max(0,1-(i/16-1)**2));
    const y=9*slitCentre(x),w=8*slitWidth(x)*taper;
    seam.push([round(shellWidth*x),round(y-w),round(y+w)]);
    if(i%2===1){
      const left=round(shellWidth*x-.27);
      teeth.push(path(`M${left} ${round(y-w*3.1)}q.65 .35 .85 ${round(w*2.55)}l-.58 .19Z`,t.shade),
        path(`M${left} ${round(y+w*2.8)}q.34-.27 .82 ${round(-w*2.35)}l-.53-.1Z`,t.warm));
    }
  }
  const mouth='M'+seam.map(([x,y])=>x+' '+y).join(' L')+' L'+seam.slice().reverse().map(([x,,y])=>x+' '+y).join(' L')+'Z';
  return (flat?'<g>':'<g opacity=".38">')+path('M-16-6Q0-17 15-5L16-.6C7-4.5-1-6.5-10-2.7Q-14-1-16 2Z',t.light)
    +path('M-15 .5C-11 8 3 10 14 1.8L16 11H-16Z',t.shade)
    +'</g>'+path(mouth,COWRIE_GROOVE)+(flat?'<g>':'<g opacity=".52">')+teeth.join('')+'</g>';
}
function pearl(t,flat){
  return (flat?'<g>':'<g opacity=".34">')+path('M-12 .7C-7.8-.9-9-4.4-4.9-5C-1.3-5.7.5-4 3-6.3C4.8-7.9 6.9-7.2 9-5.9L8-11H-12Z',t.light)
    +path('M-12 3.3C-6.7.8-7.5 6.7-2.6 6.1C1.6 5.6 2.8 7.9 5.6 5C7 3.6 6.5 2.2 8.5.4C10.4-1.1 11.7-1.2 12 .2V11H-12Z',t.shade)
    +path('M-9 4.7C-7.2 3.7-7.3 5.8-5.5 6.9C-3.5 8.2-2.8 7.3-.7 7.9C-3 9-6.2 8.5-9 6.8Z',t.warm)+'</g>';
}
function seedCoat(t,flat,bead){
  const p=seedParams(bead),form=p.form,width=9*SEED_WIDTH*form.length,half=9;
  let body='';
  if(p.boundary>.002){
    const start=width*(1-2*p.boundary);
    let d=`M${round(start)} ${round(-half-2)}`;
    for(let i=1;i<=10;i++){
      const y=-half-2+i*(2*half+4)/10;
      const wobble=width*.022*Math.sin(i*1.7+p.seed*.002)+half*.018*Math.sin(i*.8+p.seed*.001);
      d+=` L${round(start+wobble)} ${round(y)}`;
    }
    d+=` L${round(width+3)} ${round(half+2)} L${round(width+3)} ${round(-half-2)} Z`;
    body+=path(d,flat?t.deep:p.second);
  }
  if(p.hilum>.004){
    const cx=width*.24,cy=-half*.16;
    const rx=width*(.07+.19*p.hilum),ry=half*(.10+.27*p.hilum);
    body+=`<ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(rx)}" ry="${round(ry)}" transform="rotate(-20 ${round(cx)} ${round(cy)})" fill="${flat?t.shade:'#1b120e'}"${flat?'':` opacity="${round(Math.min(1,.62+.38*p.hilum))}"`}/>`;
  }
  if(!flat){
    const sheen=Math.min(.9,.10+.58*p.gloss);
    const cx=-width*.22,cy=-half*.38;
    body+=`<ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(width*.25)}" ry="${round(half*.15)}" transform="rotate(-28 ${round(cx)} ${round(cy)})" fill="#fff8e8" opacity="${round(sheen)}"/>`;
    body+=`<ellipse cx="${round(width*.14)}" cy="${round(half*.42)}" rx="${round(width*.20)}" ry="${round(half*.12)}" transform="rotate(-24 ${round(width*.14)} ${round(half*.42)})" fill="${t.warm}" opacity="${round(.16+.22*p.gloss)}"/>`;
  }
  return body;
}
const surfaces={cowrie,baroque:pearl,seed:seedCoat};
const thickness={cowrie:COWRIE_RADII[2]/COWRIE_RADII[1],baroque:.84,seed:.9};
function poseMatrix(shape,angle,pitch,roll=0){
  const c=Math.cos(angle),s=Math.sin(angle),flatten=Math.hypot(Math.cos(pitch),thickness[shape]*Math.sin(pitch));
  const r=roll*Math.PI/180, depth=thickness[shape];
  const tilt=pitch+r,cross=Math.hypot(Math.cos(tilt),depth*Math.sin(tilt))/flatten;
  return `matrix(${[c,s*flatten,-s*cross,c*flatten*cross,0,0].map(round).join(' ')})`;
}
export const hasOrganicSurface=shape=>Object.hasOwn(outlines,shape)||shape==='seed'||isPressedGlass(shape);
function outline(shape,bead){
  if(shape==='seed'){
    const p=seedParams(bead),form=p.form,width=9*SEED_WIDTH*form.length;
    return 'M'+Array.from({length:72},(_,i)=>{
      const a=i*Math.PI/36,[x,y]=seedPoint(bead,Math.cos(a),Math.sin(a),0);
      const taper=1+form.taper*Math.cos(a);
      return round(x*width)+' '+round(y*9*taper);
    }).join(' L')+'Z';
  }
  if(shape!=='baroque'||bead?.seed===undefined)return outlines[shape];
  return 'M'+Array.from({length:80},(_,i)=>{
    const a=i*Math.PI/40,[x,y]=pearlPoint(bead,Math.cos(a),Math.sin(a),0);
    return round(x*10.62)+' '+round(y*9);
  }).join(' L')+'Z';
}
export function organicShadow(shape,angle,pitch,material,roll=0,bead){
  if(isPressedGlass(shape))return pressedShadow(shape,angle,pitch,material,roll,bead);
  return `<path transform="${poseMatrix(shape,angle,pitch,roll)}" d="${outline(shape,bead)}"/>`;
}
export function organicStamp({shape,material,color,angle:roll=0,faceted=false,...gem},angle,id,pitch,environment){
  if(isPressedGlass(shape))return pressedStamp({shape,material,color,angle:roll,faceted,...gem},angle,id,pitch,environment);
  const silhouette=outline(shape,gem),t=tones(color,material,angle,pitch);
  const flat=environment==='flat',strong=environment==='strong';
  if(strong){
    t.deep=tint(t.deep,'#171b26',.52);t.shade=tint(t.shade,'#292c3c',.31);
    t.light=tint(t.light,'#fff9e7',.5);
  }
  if(flat)[t.deep,t.shade,t.warm,t.light]=printPalette(color);
  const c=Math.cos(angle),s=Math.sin(angle);
  // A broad diffuse falloff turns the curved surfaces away from the light.
  const cx=round(50-19*c-22*s),cy=round(50+19*s-22*c);
  const cuts=faceted?(flat?'<g>':'<g opacity=".34">')+path('M-12 -5 -2 -7 -6 1Z M-2 -7 7 -5 1 1Z M1 1 9 2 4 7Z',t.light)+path('M-6 1 -2 -7 1 1Z M-6 1 1 1 -3 8Z',t.shade)+'</g>':'';
  const showDetail=shape==='cowrie'?Math.max(0,Math.cos(roll*Math.PI/180)):1;
  const diffuse=`<radialGradient id="${id}-tone" cx="${cx}%" cy="${cy}%" r="83%"><stop stop-color="${t.light}"/><stop offset=".49" stop-color="${color}"/><stop offset=".83" stop-color="${t.shade}"/><stop offset="1" stop-color="${t.deep}"/></radialGradient>`;
  const detail=flat?(showDetail>.08?surfaces[shape](t,true,gem):path('M-16 2Q0 12 16 0V12H-16Z',t.shade)):
    `<g opacity="${showDetail}">${surfaces[shape](t,false,gem)}</g>`;
  const sheen=flat?'':materialFinish(material,color,id,angle,roll,strong,gem);
  return `<g transform="${poseMatrix(shape,angle,pitch,roll)}"><defs><clipPath id="${id}"><path d="${silhouette}"/></clipPath>${flat?'':diffuse}</defs>`
    +path(silhouette,color)+(flat?'':path(silhouette,`url(#${id}-tone)`))+`<g clip-path="url(#${id})">${detail}${sheen}${cuts}${material==='earthenware'&&!flat?clayGrain(angle,pitch):''}</g></g>`;
}
