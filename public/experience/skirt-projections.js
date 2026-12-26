import {layerRanges,skirtSegments,SKIRT_ROWS,pleatOffset,drapeDelta,profileRadius} from './skirt-model.js';

const TAU=2*Math.PI;
// The original paper editor uses the rectangular cylinder limit below this sweep.
const cylinderSweep=.02;

export function buildProjection(design,layerIndex,mode,rows=SKIRT_ROWS){
  if(mode!=='flat'&&mode!=='fan')throw new RangeError('Unknown skirt projection: '+mode);
  const [top,bottom]=layerRanges(design)[layerIndex];
  const columns=skirtSegments(design),positions=new Float32Array(3*(columns+1)*(rows+1));
  const waist=design.waist/100,hem=design.hem/100,length=design.length/100;
  const difference=hem-waist,slant=Math.hypot(length,difference/TAU),sweep=difference/slant;
  const cylinder=Math.abs(sweep)<cylinderSweep;
  const response=drapeDelta(design);
  let offset=0;
  for(let row=0;row<=rows;row++){
    const v=row===rows?bottom:top+(bottom-top)*row/rows;
    const width=waist+difference*v;
    const t=row/rows,radius=width/TAU;
    for(let column=0;column<=columns;column++){
      const u=column/columns;
      let x,y,z=0;
      if(mode==='flat'){
        // The fan seam opens at u=0/1, the centre back. Each wing folds
        // behind the nearest side; the same texels stay front and centre.
        const horizontal=u<.25?-u:u<=.75?u-.5:1-u;
        x=horizontal*TAU*profileRadius(design,v,response);
        y=(1-v)*length;
        z=.0006*Math.cos(TAU*(u-.5));
      }else if(cylinder){
        x=(u-.5)*(waist+hem)/2;
        y=(1-v)*length;
      }else{
        const angle=(u-.5)*sweep,radius=width/sweep;
        x=radius*Math.sin(angle);
        // Stable form of L + waist/sweep - radius*cos(angle).
        y=length-v*slant+2*radius*Math.sin(angle/2)**2;
      }
      if(mode==='fan')z=pleatOffset(design,layerIndex,u,t,v,radius,response);
      positions[offset++]=x;
      positions[offset++]=y;
      positions[offset++]=z;
    }
  }
  return positions;
}
