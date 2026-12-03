// A little of the warm fired body shows through the chosen pigment.
export function clayTint(color){
  const earth=[155,105,79];
  const rgb=color.slice(1).match(/../g).map((channel,i)=>Math.round(parseInt(channel,16)*.84+earth[i]*.16));
  return '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
}

// Stable mineral flecks. One compound path keeps the finish inexpensive on a full strand.
const grains=Array.from({length:112},(_,i)=>{
  const x=((i*.754877666)%1-.5)*30,y=((i*.569840296)%1-.5)*30;
  const r=.10+.13*((i*.414213562)%1);
  return `M${x.toFixed(2)} ${y.toFixed(2)}q${r.toFixed(2)} ${(-r).toFixed(2)} ${(1.8*r).toFixed(2)} 0t${(-1.8*r).toFixed(2)} ${r.toFixed(2)}Z`;
}).join('');

export function clayGrain(angle=0,pitch=0){
  const flatten=Math.hypot(Math.cos(pitch),.55*Math.sin(pitch));
  return `<path transform="scale(1 ${flatten}) rotate(${angle*180/Math.PI})" d="${grains}" fill="#583e31" opacity=".31"/>`;
}
