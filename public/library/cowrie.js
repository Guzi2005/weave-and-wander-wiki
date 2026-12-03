// Single shell used by the Haipa Miao headband and the bead workshop.
export const COWRIE_RADII=[.032,.021,.015];
export const COWRIE_COLOR='#f6eedf';
export const COWRIE_GROOVE='#463a39';
export const slitCentre=x=>.045*Math.sin(x*3);
export const slitWidth=x=>.083+.023*Math.cos(x*52);
export function cowriePoint(x,y,z){
  const t=Math.max(0,Math.min(1,(Math.abs(y-slitCentre(x))-slitWidth(x)+.04)/.085));
  const groove=z>0?1-t*t*(3-2*t):0;
  return [x*COWRIE_RADII[0],y*COWRIE_RADII[1],(z-groove*.34)*COWRIE_RADII[2],groove];
}
