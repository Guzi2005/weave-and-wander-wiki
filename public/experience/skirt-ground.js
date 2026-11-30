// Sweep the hanging cloth through a quarter turn, then lay the excess
// meridian in low folds. Lengths and floor height are in preview metres.
export function groundProfile(y,floor,angle,cloth){
  const lobe=Math.sin(3*angle+.6)+.55*Math.cos(7*angle-.4);
  const bend=(.018+.025*cloth.bending)*(1+.24*lobe);
  const travel=floor+bend-y;
  if(travel<=0)return {y,out:0};
  const arc=bend*Math.PI/2;
  if(travel<arc){
    const turn=travel/bend;
    return {y:floor+bend*(1-Math.sin(turn)),out:bend*(1-Math.cos(turn))};
  }
  const excess=travel-arc;
  const wavelength=(.095+.075*cloth.bending)*(1+.28*lobe);
  const k=2*Math.PI/wavelength,phase=k*excess;
  const lift=(.95-.36*cloth.weight)/k;
  return {y:floor+lift*(1-Math.cos(phase)),
    out:bend+.66*excess+.34*Math.sin(phase)/k};
}
