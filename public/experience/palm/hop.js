const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;

export function startTransfer(from,to,now,reducedMotion=false) {
  const distance=Math.hypot(to.x-from.x,to.y-from.y);
  const span=(from.diameter+to.diameter)/2;
  const jump=!reducedMotion && (from.kind!==to.kind || from.hand!==to.hand || distance>Math.max(40,from.diameter*1.9));
  const prepare=jump?135:0,flight=jump?Math.min(425,270+distance/span*21):180,land=jump?150:0;
  return {from,start:now,prepare,flight,end:now+prepare+flight+land,
    height:jump?Math.min(span*1.45,span*.66+distance*.12):0};
}

export function sampleTransfer(move,to,now) {
  const {from,start,prepare,flight,height,end}=move;
  const air=clamp((now-start-prepare)/flight), travel=ease(air);
  const touchdown=start+prepare+flight;
  let crouch=0;
  if (prepare && now<start+prepare) crouch=Math.sin(Math.PI*clamp((now-start)/prepare))**2;
  if (now>touchdown && end>touchdown) crouch=Math.sin(Math.PI*clamp((now-touchdown)/(end-touchdown)))**2*.75;
  const seat=Number(from.kind==='shoulder')*(1-ease(clamp(air/.52)))+
    Number(to.kind==='shoulder')*ease(clamp((air-.48)/.52));
  const nx=mix(from.normal.x,to.normal.x,travel),ny=mix(from.normal.y,to.normal.y,travel),nz=mix(from.normal.z,to.normal.z,travel);
  const norm=Math.hypot(nx,ny,nz)||1;
  const heading=from.heading??0, turn=(to.heading??0)-heading;
  return {...to,x:mix(from.x,to.x,travel),y:mix(from.y,to.y,travel),
    diameter:mix(from.diameter,to.diameter,travel),heading:heading+Math.atan2(Math.sin(turn),Math.cos(turn))*travel,
    normal:{x:nx/norm,y:ny/norm,z:nz/norm},lift:height*4*air*(1-air),crouch,
    tuck:height?Math.sin(Math.PI*air)**2:0,
    frameFit:mix(Number(from.kind!=='palm'),Number(to.kind!=='palm'),travel),
    seat:height?seat:mix(Number(from.kind==='shoulder'),Number(to.kind==='shoulder'),travel)};
}
