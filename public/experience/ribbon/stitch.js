// One unit of counted cloth. The same vector material is used for the canvas
// swatch and for the two nested patterns in a self-contained SVG.
const stops=(id,colors,radial=false,along=false)=>{
  const tag=radial?'radialGradient':'linearGradient';
  return `<${tag} id="${id}" ${radial?'':along?'x2="1" y2="0"':'x2="0" y2="1"'}>${colors.map(([offset,color,alpha=1])=>
    `<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`).join('')}</${tag}>`;
};
const shade=(color,by)=>{
  const n=parseInt(color.slice(1),16);
  return 'rgb('+[16,8,0].map(s=>{
    const c=n>>s&255;
    return Math.round(by<0?c*(1+by):c+(255-c)*by);
  }).join(',')+')';
};
const tint=(color,list)=>list.map(([x,v])=>[x,shade(color,v)]);
const use=(id,t='')=>`<use xlink:href="#${id}" transform="${t}"/>`;

// Aida cloth: four parallel filaments per bundle, crossing over and
// under the neighbouring bundle. Recessed holes lie at the stitch corners.
function ground(key,bg){
  const cotton=stops(key+'y',tint(bg,[[0,-.21],[.18,-.04],[.4,.12],[.7,0],[1,-.16]]));
  const holes=stops(key+'h',[[0,'#251609',.76],[.32,'#352515',.55],[.62,'#5b4730',.14],[1,'#553c1a',0]],true);
  const bundle=Array.from({length:4},(_,i)=>`<rect x="-1" y="${i*12.5}" width="52" height="12.6" fill="url(#${key}y)"/>`).join('');
  return cotton+holes+`<g id="${key}b">${bundle}</g><g id="${key}cloth">
    <rect width="100" height="100" fill="${bg}"/>
    ${use(key+'b')}${use(key+'b','translate(50 50)')}
    ${use(key+'b','translate(100 0) rotate(90)')}${use(key+'b','translate(50 50) rotate(90)')}
    ${[0,100].flatMap(x=>[0,100].map(y=>`<circle cx="${x}" cy="${y}" r="17" fill="url(#${key}h)"/>`)).join('')}
  </g>`;
}

function floss(key,ink){
  const body=stops(key+'f',tint(ink,[[0,-.56],[.18,-.12],[.4,.12],[.65,0],[1,-.53]]));
  const ply=stops(key+'p',tint(ink,[[0,-.42],[.28,.03],[.46,.24],[.65,.03],[1,-.32]]));
  const sink=stops(key+'s',[[0,'#180b04',.6],[.16,'#180b04',.06],[.45,'#ffffff',.035],[.82,'#180b04',.05],[1,'#180b04',.5]],false,true);
  // Local x follows the diagonal. Compress the floss into the needle
  // holes, then spread its six strands across the raised middle.
  const shape='M-70 0 Q-65 -16 -48 -18 Q0 -24 48 -18 Q65 -16 70 0 Q65 16 48 18 Q0 24 -48 18 Q-65 16 -70 0Z';
  const lines=Array.from({length:6},(_,i)=>{
    const y=(i-2.5)*6.35;
    return `<path fill="url(#${key}p)" d="M-68 ${y*.2} Q-54 ${y-4} -28 ${y-3} T30 ${y-3} Q54 ${y-4} 68 ${y*.2} Q54 ${y+2} 30 ${y+3.5} T-28 ${y+3} Q-54 ${y+3} -68 ${y*.2}"/> `;
  }).join('');
  const twist=Array.from({length:13},(_,i)=>`M${i*10-65} -23 q-12 18 8 46`).join('');
  return body+ply+sink+
    `<clipPath id="${key}cut"><path d="${shape}"/></clipPath>
    <g id="${key}leg">
      <path d="${shape}" fill="#24130e" opacity=".18" transform="translate(1 4) scale(1.03 1.15)"/>
      <path d="${shape}" fill="#29130d" opacity=".32" transform="translate(0 2) scale(1.01 1.08)"/>
      <path d="${shape}" fill="url(#${key}f)"/>
      <g clip-path="url(#${key}cut)">${lines}
        <path d="${twist}" stroke="#fff" stroke-width="1.6" opacity=".14" fill="none"/>
        <path d="${twist}" transform="translate(2 0)" stroke="#1c0710" opacity=".16" fill="none"/>
      </g>
      <path d="${shape}" fill="url(#${key}s)"/>
    </g>
    <g id="${key}cross">
      ${use(key+'leg','translate(50 50) rotate(45)')}
      ${use(key+'leg','translate(50 50) rotate(-45)')}
    </g>`;
}

export function stitchDefs(key,ink,bg,pitch){
  const pattern=(suffix,art)=>`<pattern id="${key+suffix}" patternUnits="userSpaceOnUse" width="1" height="${pitch}" viewBox="0 0 100 100" preserveAspectRatio="none">${use(key+art)}</pattern>`;
  return ground(key,bg)+floss(key,ink)+pattern('base','cloth')+pattern('x','cross');
}

export function stitchSwatch(ink,bg){
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="192" height="96" viewBox="0 0 200 100">
    <defs>${ground('a',bg)}${floss('a',ink)}</defs>
    <svg width="100" height="100">${use('acloth')}</svg>
    <svg x="100" width="100" height="100">${use('acloth')}${use('across')}</svg>
  </svg>`;
}
