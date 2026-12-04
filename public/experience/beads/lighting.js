const channels=hex=>hex.slice(1).match(/../g).map(value=>parseInt(value,16));
export function tint(hex,target,amount){
  const rgb=channels(hex),other=channels(target);
  return '#'+rgb.map((v,i)=>Math.round(v+(other[i]-v)*amount).toString(16).padStart(2,'0')).join('');
}

export function printPalette(color){
  return [tint(color,'#1f2432',.48),tint(color,'#423e50',.24),color,tint(color,'#fff4da',.36)];
}

// The reflections are clipped by the actual bead silhouette. Nacre has a
// wide, cool reflected rim and a soft warm centre. Beeswax scatters light
// inside milky ribbons beneath a smaller polished surface reflection.
export function materialFinish(material,color,id,angle,roll,strong){
  if(material!=='pearl'&&material!=='amber')return '';
  const phase=Math.sin(angle+roll*Math.PI/180);
  const shift=(1.5*phase).toFixed(2);
  if(material==='pearl'){
    const pink=tint(color,'#daadbc',.51),cool=tint(color,strong?'#627f8b':'#94b4b6',.62);
    return `<defs><radialGradient id="${id}-nacre" gradientUnits="userSpaceOnUse" cx="-3.3" cy="-4.3" r="15">
      <stop stop-color="#fff9ec" stop-opacity=".94"/><stop offset=".14" stop-color="#fff4df" stop-opacity="${strong?.86:.68}"/>
      <stop offset=".41" stop-color="${color}" stop-opacity=".18"/><stop offset=".61" stop-color="${pink}" stop-opacity=".47"/>
      <stop offset=".79" stop-color="${cool}" stop-opacity=".64"/><stop offset=".92" stop-color="#fce6dc" stop-opacity=".48"/>
      <stop offset="1" stop-color="${cool}" stop-opacity=".35"/></radialGradient></defs>
      <rect x="-18" y="-16" width="36" height="32" fill="url(#${id}-nacre)"/>
      <ellipse cx="${-3+.35*phase}" cy="-3.8" rx="${strong?1.65:2.1}" ry="1.1" transform="rotate(-26 -3 -4)" fill="#fffdf4" opacity=".84"/> `;
  }
  const milk=tint(color,'#ffe4a2',.67),honey=tint(color,'#ecad48',.52);
  return `<defs><linearGradient id="${id}-wax" x2=".9" y2="1"><stop stop-color="${milk}" stop-opacity=".55"/>
    <stop offset=".53" stop-color="${honey}" stop-opacity=".05"/><stop offset="1" stop-color="${milk}" stop-opacity=".7"/></linearGradient></defs>
    <rect x="-16" y="-14" width="32" height="28" fill="url(#${id}-wax)"/>
    <g transform="translate(${shift} 0) rotate(-18)">
    <path d="M-16 5Q-12 2-7 3T3 2Q7-.5 13-1Q8 1 4 4T-7 6Q-12 5-16 7Z" fill="url(#${id}-wax)"/>
    <path d="M-14 7Q-9 4-4 6T7 4Q2 8-4 7T-14 8Z" fill="${milk}" opacity=".37"/>
    <path d="M-10-2Q-6-5-1-4T7-6Q4-3-1-3T-10-1Z" fill="${milk}" opacity=".32"/></g>
    <ellipse cx="-3.5" cy="-4.5" rx="1.7" ry=".8" transform="rotate(-29 -3.5 -4.5)" fill="#fff4db" opacity="${strong?.92:.74}"/>`;
}
