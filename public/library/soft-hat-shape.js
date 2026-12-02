// A gathered crown expands from the head band, rolls over its shoulder,
// then relaxes towards the centre. Angular panels never become vertical walls.
export function softHatProfile(p){
 const y=.44,b=y+p.bandHeight,h=p.height,r=p.radius,z=r*p.oval;
 const shoulder=p.flare,lower=1+(shoulder-1)*.42;
 return [[y,r,z],[b,r,z],[b+h*.34,r*lower,z*lower],
  [b+h*.77,r*shoulder,z*shoulder],[b+h*.94,r*.72,z*.72],[b+h,0,0]];
}

export function softCrownFactor(p,a,row){
 const u=Math.max(0,Math.min(1,(row-16)/64));
 const rise=Math.min(1,u/.48),blend=rise*rise*(3-2*rise);
 const sides=Math.round(p.sides),sector=sides>=3?2*Math.PI/sides:0;
 const polygon=sector?Math.cos(Math.PI/sides)/Math.cos(((a%sector)+sector)%sector-Math.PI/sides):1;
 // Folds start at the gathered seam, swell low on the crown and fade
 // before the top centre; small phase changes prevent extruded fluting.
 const phase=a*Math.round(p.pleatCount)+.45*Math.sin(a*3)+.7*u;
 const envelope=Math.sin(Math.PI*u)*Math.exp(-3.5*u)*3;
 const folds=p.pleatDepth/p.radius*(Math.cos(phase)+.22*Math.cos(phase*2+.6))*envelope;
 return 1+(polygon-1)*blend+folds;
}
