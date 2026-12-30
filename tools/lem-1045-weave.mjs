// LEM AD 1045, BV1. One repeat centred on (1093,979) in the
// 2279 × 1839 photograph. The second row is displaced by half a repeat.
// Each letter is a float group, not a single thread. Corner blocks bridge
// neighbouring flowers along the diagonals.
const pattern=[
  'dggd....',
  'gbbg....',
  'gbbg....',
  'dggd....',
  '....dggd',
  '....gbbg',
  '....gbbg',
  '....dggd'
];
const tau=2*Math.PI,{floor,sin,cos,abs}=Math;
export const repeat1045=[.0352,.0402];
export function flower1045(u,v,seed){
  const x=u*8+.033*sin(tau*v*5)+.017*sin(tau*(u*3+2*v));
  const y=v*8+.021*sin(tau*u*7)+.045*sin(tau*u*2);
  const cell=pattern[(floor(y)+2)&7][(floor(x)+2)&7];
  const warp=cos(tau*x*3),weft=cos(tau*y*4);
  const over=((floor(x*3)+floor(y*4))&1)===1;
  const base=(over?.14*warp:.15*weft)+.085*sin(tau*(x*3+y*4)/2)+.05*warp*weft;
  const dx=2*abs(x-floor(x)-.5),dy=2*abs(y-floor(y)-.5);
  const edge=dx**3+dy**4+.11*seed+.058*sin(tau*4*y);
  const mask=cell==='.'?0:Math.min(1,Math.max(0,(.94-edge)*1.8));
  // The dark centre is split by a narrow light warp and a finer weft.
  const green=cell==='g',gap=cell==='b'&&Math.min(dx,dy)<.93&&Math.max(dx,dy)>.86;
  const ground=gap?[81,99,46]:over?[63,72,46]:[52,58,43];
  const pick=green?[92,119,46]:cell==='b'?[39,39,34]:[46,44,40];
  const h=.34+.23*base+mask*(green?.42:.27)+mask*.095*weft;
  return [ground.map((a,i)=>a*(1+base)*(1-mask)+pick[i]*(1+.144*weft+.06*warp+.12*seed)*mask),h];
}
