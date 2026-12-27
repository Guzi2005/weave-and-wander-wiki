import {copies,resolvePart,original} from './model.js';

const dot=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
const path=d=>`<path d="${d}"/>`;
const stroke=(d,w)=>`<path fill="none" d="${d}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/>`;
const shapes={
  spool:['<rect x="-15" y="-16" width="30" height="32" rx="2"/>',[-19,14].map(y=>`<rect x="-18" y="${y}" width="36" height="5" rx="1"/>`).join(''),stroke('M-11 -9L11 -6M-11 -3L11 0M-11 3L11 6M-11 9L11 12',2)],
  yarn:[dot(0,0,18),stroke('M-17 4Q-7 -10 10 -14M-15 10Q-2 -6 16 -7M-10 14Q-1 2 17 -1M-3 17L-7 10M4 17L-1 7M11 13L5 4',2.6)],
  star:[path('M0 -20Q3 -3 18 0Q3 3 0 20Q-3 3 -18 0Q-3 -3 0 -20')],
  button:[dot(0,0,18),stroke('M-5 -5L5 5M5 -5L-5 5',3)+'<circle r="14" fill="none" stroke="currentColor" stroke-width="1.5"/>'],
  paw:[dot(-15,-4,4)+dot(-6,-12,4.5)+dot(6,-12,4.5)+dot(15,-4,4)+path('M0 -5C-7 -5 -21 15 -10 16Q0 13 10 16C21 15 7 -5 0 -5')],
  needle:[stroke('M-17 17L11 -14C19 -23 23 -16 15 -10L-17 17',1.7),stroke('M14 -13C7 -22 -18 -15 -8 -6S21 7 4 18',2.4)],
  flower:[Array.from({length:5},(_,i)=>`<g transform="rotate(${72*i})">${dot(0,-10,8.5)}</g>`).join(''),dot(0,0,5)],
  diamond:[path('M-20 0L0 -20L20 0L0 20Z'),path('M-14 0L-4 -4L0 -14L4 -4L14 0L4 4L0 14L-4 4Z')],
  heart:[path('M0 17C-34 -6 -13 -24 0 -11C13 -24 34 -6 0 17')],dot:[dot(0,0,16)]
};
const foils={gold:['#a76b22','#fff4a6','#dba338','#fff1a8','#bf8430'],silver:['#747e89','#fcfffc','#abb6c2','#f8fdff','#828e96'],laser:['#91d6d7','#e6befb','#fff9bb','#8ee6d6','#9d9ef7','#ffbfd9']};
export const rawSvg=svg=>'data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(svg)));
const gradients=Object.entries(foils).map(([key,colors])=>`<linearGradient id="wt-${key}" x2="1" y2=".45">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('');
const foil=id=>'url(#wt-'+id+')';
const channels={gold:'#ff0000',silver:'#00ff00',laser:'#0000ff'};
function tone(fill,finish,pass){
  if(finish==='plain'||pass==='ink')return fill;
  if(pass==='black')return '#000000';
  if(pass==='channels')return channels[finish];
  return foil(finish);
}
function partArt(d,l,m,id,images,pass){
  const parts=original(d,m.key).map((_,i)=>resolvePart(d,l,m,i));
  if(shapes[m.key])return shapes[m.key].map((shape,i)=>{
    const {finish,fill}=parts[i],ink=tone(fill,finish,pass);
    return `<g fill="${ink}">${shape.replaceAll('currentColor',ink)}</g>`;
  }).join('');
  let src=images[m.key]||d.assets[m.key]?.src;
  if(!src)return '';
  if(parts.length&&src.startsWith('data:image/svg+xml;base64,')){
    const colors=original(d,m.key);
    const svg=atob(src.split(',')[1]).replace(/#[a-f0-9]{6}\b/gi,c=>{
      const part=parts[colors.indexOf(c.toLowerCase())];
      return part?tone(part.fill,part.finish,pass):c;
    }).replace(/<svg[^>]*>/,tag=>tag+'<defs>'+gradients+'</defs>');
    src='data:image/svg+xml;base64,'+btoa(svg);
  }
  const image=`<image x="-20" y="-20" width="40" height="40" href="${src}"/>`;
  const finish=resolvePart(d,l,m,0).finish;
  return !parts.length&&pass!=='ink'&&finish!=='plain'?`<mask id="${id}mask" mask-type="alpha">${image}</mask><rect x="-20" y="-20" width="40" height="40" fill="${tone(null,finish,pass)}" mask="url(#${id}mask)"/>`:image;
}
export function unit(d,images={},selection=null,prefix='w',pass='screen'){
  const w=d.length,h=d.width;
  const tile=d.texture==='check'?'<path d="M0 0H1V4H0ZM0 0H4V1H0Z"/>':d.texture==='stripe'?'<path d="M0 0H1V4H0Z"/>':d.texture==='dot'?dot(2,2,.32):'';
  let defs=gradients+`<pattern id="${prefix}grain" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)"><g fill="#fff" opacity=".23">${tile}</g></pattern>`;
  // The two foil isolation passes must stay opaque for RGB subtraction.
  const opacity=pass==='channels'||pass==='black'?1:1-(d.transmission||0)/100;
  let draw=`<g opacity="${opacity}"><rect width="${w}" height="${h}" fill="${d.bg}"/><rect width="${w}" height="${h}" fill="url(#${prefix}grain)"/>`;
  if(tile)draw+=`<path d="M0 .75H${w}M0 ${h-.75}H${w}" stroke="#24463b" stroke-opacity=".26" stroke-width=".17" stroke-dasharray="1 .65" fill="none"/>`;
  draw+='</g>';
  const symbols=new Map();
  d.layers.forEach((l,i)=>{
    if(!l.visible)return;
    l.items.forEach((m,j)=>{
      const fingerprint=JSON.stringify([m.key,l.palette||d.palette,l.finish,m.finish,m.parts]);
      let id=symbols.get(fingerprint);
      if(!id){
        id=prefix+'m'+i+'-'+j;symbols.set(fingerprint,id);
        defs+=`<g id="${id}">${partArt(d,l,m,id,images,pass)}</g>`;
      }
      const picked=selection?.[0]===i&&selection?.[1]===j;
      for(const dx of copies(d,l,m)){
        draw+=`<g transform="translate(${m.x+dx} ${m.y}) rotate(${m.angle}) scale(${m.size/40})"><use href="#${id}"/>`;
        if(selection)draw+=`<rect x="-20" y="-20" width="40" height="40" data-item="${i}:${j}" data-offset="${dx}" fill="transparent" stroke="${picked?'#165b4c':'none'}" stroke-dasharray="4 3" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
        draw+='</g>';
      }
    });
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w*16}" height="${h*16}" viewBox="0 0 ${w} ${h}" overflow="hidden"><defs>${defs}</defs>${draw}</svg>`;
}
export async function raster(src,max=640){
  const img=new Image();img.src=src;await img.decode();
  const c=document.createElement('canvas'),k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
  c.width=Math.max(1,img.naturalWidth*k);c.height=Math.max(1,img.naturalHeight*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/webp',.94);
}
export const characterKeys=['elder','wave','nap'];
export async function characters(){
  return Object.fromEntries(await Promise.all(characterKeys.map(async key=>[key,await raster('/experience/tape/'+key+'.webp',420)])));
}
