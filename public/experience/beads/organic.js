import {COWRIE_RADII,COWRIE_GROOVE,slitCentre,slitWidth} from '../../library/cowrie.js';

const shellWidth=9*COWRIE_RADII[0]/COWRIE_RADII[1];
const petal='M0-3.1C-3.8-3.3-5-7.7-2.1-9.1C.9-10.6 4.4-8.5 4.1-5.6C3.9-3.6 2.2-2.3 0-2.1Z';
const flowerOutline=Array.from({length:5},(_,i)=>{
  const angle=i*2*Math.PI/5, c=Math.cos(angle),s=Math.sin(angle);
  const xy=(x,y)=>(x*c-y*s).toFixed(2)+' '+(x*s+y*c).toFixed(2);
  return (i?'':'M'+xy(-2.7,-3.72))+'C'+xy(-6.7,-10.7)+' '+xy(4.8,-13)+' '+xy(2.7,-3.72);
}).join('')+'Z';
const outlines={
  cowrie:`M${-shellWidth} 0C-13.6-4.7-6.8-8.8-.3-8.8C6.1-8.9 12.9-5.5 ${shellWidth}-.5C14.3 4.3 7.1 8.7.6 8.8C-6 9.1-13.2 5.7 ${-shellWidth} 0Z`,
  baroque:'M-10.6 1.1C-11.1-1.8-8.8-3.2-8.4-4.3C-7.7-7.5-5-8-2.7-7.8C.4-7.7.9-9.5 4-8.7C7.6-7.9 7.4-5.3 8.5-4.1C11.1-1.7 11.1 2.2 8.4 4.2C6.8 5.4 7.8 7.3 4.7 8.6C2.1 9.7.2 8-1.3 8.1C-5.4 8.5-6.7 6.9-7.2 5.5C-7.7 3.7-10 4.2-10.6 1.1Z',
  czechFlower:flowerOutline,
  czechBird:'M-12.8-4.6C-9.9-4.1-6.7-2.1-3-1.1C-.7-.4.5-1.3 1.6-4.2C3.3-8.3 9.3-9.1 10.6-4.8L13-3.7L10.6-2.1C10.6 1.8 8.5 5.9 4.2 7C.5 8.1-4.3 6.6-6.6 3.8C-7.6 2.6-8.2 1.6-9.4 1.2L-12 .7L-10.1-.9C-11.5-1.6-12.5-3-12.8-4.6Z',
};
const path=(d,fill)=>`<path d="${d}" fill="${fill}"/>`;
const round=n=>Number(n.toFixed(3));
function tones(color,material,angle,pitch){
  const base=color.slice(1).match(/../g).map(h=>parseInt(h,16));
  const mix=(target,weight)=>'#'+base.map((n,i)=>Math.round(n+(target[i]-n)*weight).toString(16).padStart(2,'0')).join('');
  const strength={glass:.29,stone:.23,wood:.18,metal:.33,ceramic:.21}[material];
  const light=.5+.5*Math.cos(angle-.6)*Math.sin(pitch);
  return {base:color,light:mix([255,247,225],strength+light*.13),shade:mix([72,66,82],strength+.08-light*.06),
    deep:mix([48,49,63],strength+.28),warm:mix([208,165,129],.20)};
}

function cowrie(t){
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
  return '<g opacity=".38">'+path('M-16-6Q0-17 15-5L16-.6C7-4.5-1-6.5-10-2.7Q-14-1-16 2Z',t.light)
    +path('M-15 .5C-11 8 3 10 14 1.8L16 11H-16Z',t.shade)
    +'</g><g opacity=".8">'+path(mouth,COWRIE_GROOVE)+'</g><g opacity=".52">'+teeth.join('')+'</g>';
}
function pearl(t){
  return '<g opacity=".34">'+path('M-12 .7C-7.8-.9-9-4.4-4.9-5C-1.3-5.7.5-4 3-6.3C4.8-7.9 6.9-7.2 9-5.9L8-11H-12Z',t.light)
    +path('M-12 3.3C-6.7.8-7.5 6.7-2.6 6.1C1.6 5.6 2.8 7.9 5.6 5C7 3.6 6.5 2.2 8.5.4C10.4-1.1 11.7-1.2 12 .2V11H-12Z',t.shade)
    +path('M-9 4.7C-7.2 3.7-7.3 5.8-5.5 6.9C-3.5 8.2-2.8 7.3-.7 7.9C-3 9-6.2 8.5-9 6.8Z',t.warm)+'</g>';
}
function blossom(t){
  let petals='';
  for(let i=0;i<5;i++)petals+=`<g transform="rotate(${72*i})">`+path(petal,t.shade)
    +path('M-.7-2.5C-3.7-4-4.2-7.5-2.1-8.5C-.7-9.2.4-9.1 1.3-8.7C-1.8-7.5-1.9-4.8-.7-2.5Z',t.light)+'</g>';
  return petals+`<circle r="2.6" fill="${t.deep}"/><circle cy="-.35" r="1.9" fill="${t.warm}"/>`;
}
function bird(t){
  return path('M-14-4.6C-7.7-1.1-6.6 2.7-1.5 4.6C3.3 6.5 8.6 4.9 11 .2L13 9H-14Z',t.shade)
    +path('M-5.4-.9C-2.1-1.7-.3-2.6 2.8-2.2C6.4-1.8 6.5 1 3.7 2.5C.7 4.2-2.7 2.8-5.4-.9Z',t.deep)
    +path('M-4.8-1C-.8-.8 1.3-3.2 4.1-1.6C6.1-.4 3.2 1.4 1.8 1.8C-1.2 2.6-2.8.7-4.8-1Z',t.light)
    +path('M10-4.7L13-3.7L10.4-2.3Z',t.warm)+`<circle cx="7.8" cy="-4.6" r=".78" fill="${t.deep}"/>`;
}
const surfaces={cowrie,baroque:pearl,czechFlower:blossom,czechBird:bird};
const thickness={cowrie:COWRIE_RADII[2]/COWRIE_RADII[1],baroque:.84,czechFlower:.30,czechBird:.37};
function poseMatrix(shape,angle,pitch){
  const c=Math.cos(angle),s=Math.sin(angle),flatten=Math.hypot(Math.cos(pitch),thickness[shape]*Math.sin(pitch));
  return `matrix(${[c,s*flatten,-s,c*flatten,0,0].map(round).join(' ')})`;
}
export const hasOrganicSurface=shape=>Object.hasOwn(outlines,shape);
export function organicShadow(shape,angle,pitch){
  return `<path transform="${poseMatrix(shape,angle,pitch)}" d="${outlines[shape]}"/>`;
}
export function organicStamp({shape,material,color},angle,id,pitch){
  const silhouette=outlines[shape],t=tones(color,material,angle,pitch);
  const c=Math.cos(angle),s=Math.sin(angle);
  // A broad diffuse falloff turns the curved surfaces away from the light.
  const cx=round(50-19*c-22*s),cy=round(50+19*s-22*c);
  const diffuse=`<radialGradient id="${id}-tone" cx="${cx}%" cy="${cy}%" r="83%"><stop stop-color="${t.light}"/><stop offset=".49" stop-color="${color}"/><stop offset=".83" stop-color="${t.shade}"/><stop offset="1" stop-color="${t.deep}"/></radialGradient>`;
  return `<g transform="${poseMatrix(shape,angle,pitch)}"><defs><clipPath id="${id}"><path d="${silhouette}"/></clipPath>${diffuse}</defs>`
    +path(silhouette,color)+path(silhouette,`url(#${id}-tone)`)+`<g clip-path="url(#${id})">${surfaces[shape](t)}</g></g>`;
}
