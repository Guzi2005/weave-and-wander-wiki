import {materialStyles} from './material-styles.js';

// LIMIS 211140388. Lengths in frontal projection units, 0.72 mm per unit
// in the reconstruction. The return and its bead count are estimates.
const rings=[[888.002,84],[967.750,96]];
// Diameters near the low points, indexed from the clear bead at centre.
// The central stone of the inner row is distinctly larger than its neighbours.
const diameters=[
  [10.2,10.7,10.4,11.5,10.6,11.7,10.5,12.3,11.2,10.9,14.2,10.9,11.5,11.5,10.5,11.3,11.1,11.8,10.6,11.3,10.8],
  [10.1,11,9.6,11.6,9.7,11.7,9.9,11.1,9.8,11.7,10.2,12.2,9.7,11.9,10.4,12.4,10.8,11.2,10.6,11.6,10.2]
];
const tints=[
  [.31,.24,.21,.63,.97,.52,.96,.68,.86,.46,.18],
  [.46,.79,.92,.35,.98,.75,.65,.37,.61,.71,.41]
];
const {sin,cos}=Math;
// Stable per stone across the two model exports and editor reloads.
export function amberForm(seed){
  return {randomForm:true,seed:Math.round(seed*1000)+37,variation:.61+.23*sin(1.41*seed)};
}
export function samBeads(k,length=rings[k][0]){
  const count=rings[k][1];
  const row=Array.from({length:count},(_,j)=>{
    const order=j>count/2?j-count:j,flat=j%2===1,seed=j*17.91+k*9.4;
    const diameter=diameters[k][10+order]??((k?10.7:11.3)*(1+.051*sin(seed*1.72)));
    const ratio=flat?.855+.033*sin(seed):.989+.043*cos(seed*2.5);
    const density=flat?undefined:tints[k][5+order/2]??(.51+.24*sin(seed*1.53)+.21*cos(seed));
    return {flat,seed,density,half:diameter*ratio/2,radius:diameter/2,depth:.965+.03*sin(seed)};
  });
  const scale=length/row.reduce((sum,b)=>sum+2*b.half,0);
  for(const bead of row){bead.half*=scale;bead.radius*=scale;}
  return row;
}
function strand(k){
  const beads=samBeads(k).map(({flat,radius,half,seed,density,depth})=>{
    const style=materialStyles.amber.find(s=>s.id===(flat?'amber-wax':'amber-gold'));
    const bead=structuredClone(style.bead);
    bead.size=+(1.44*radius).toFixed(3);
    bead.form={id:style.id,length:+(half/radius).toFixed(4),depth:+depth.toFixed(3),taper:+(.032*sin(seed)).toFixed(3)};
    bead.angle=Math.round(180+173*cos(seed));
    if(!flat){
      Object.assign(bead,amberForm(seed));
      const g=Math.round(165-86*density);
      bead.color='#ed'+g.toString(16)+'10';
      bead.finish.surface.transmit=+(.99-.14*density).toFixed(3);
    }
    return bead;
  });
  return {beads,length:Math.ceil(.72*rings[k][0])/10};
}
export const SAM_NECKLACE={id:'sam-eo-23',name:'双圈琥珀项链',mode:'necklace',...strand(0),layers:[strand(1)]};
