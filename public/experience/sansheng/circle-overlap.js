import {compose} from './symmetry.js';

const fmt=x=>+x.toFixed(6);
const circle=r=>'M'+r+',0 A'+r+','+r+' 0 0 1 '+(-r)+',0 A'+r+','+r+' 0 0 1 '+r+',0Z';

// Map the covering disc into this disc's coordinates. Independent shifts,
// turns and width changes make the covering curve an ellipse in this frame.
// Two exact SVG arcs work both in Canvas Path2D and in the exported SVG.
function relative([a,b,c,d,e,f],other){
  const det=a*d-b*c;
  if(Math.abs(det)<1e-10)return null;
  return compose([d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det],other);
}
function exclude([a,b,c,d,x,y],r){
  const xx=a*a+c*c,yy=b*b+d*d,xy=a*b+c*d;
  const major=Math.sqrt((xx+yy+Math.hypot(xx-yy,2*xy))/2);
  const minor=Math.abs(a*d-b*c)/major;
  if(!Number.isFinite(minor)||minor<1e-6)return undefined;
  const turn=Math.atan2(2*xy,xx-yy)/2;
  const u=r*major*Math.cos(turn),v=r*major*Math.sin(turn);
  const start=fmt(x+u)+','+fmt(y+v),end=fmt(x-u)+','+fmt(y-v);
  const arc=' A'+fmt(r*major)+','+fmt(r*minor)+' '+fmt(turn*180/Math.PI)+' 0 1 ';
  return 'M-105 -105H105V105H-105Z M'+start+arc+end+arc+start+'Z';
}

export function overlapDiscs(list,start,ring){
  const count=list.length-start;
  if(count<3||!ring.overlap)return;
  // Avoid a linear paint order at the last-to-first join. One undercoat
  // fills the common centre even when all five discs overlap at once.
  for(let i=0;i<count;i++){
    const item=list[start+i];
    const next=list[start+(i+count+ring.overlap)%count];
    const m=relative(item.m,next.m);
    if(m)item.n={...item.n,coverDisc:m,undercoat:i===0};
  }
}
export function discLayers(n){
  const r=100-(n.rim??12),m=n.coverDisc;
  const base={slot:2,path:circle(100)},ink={slot:1,path:circle(r)};
  if(m){
    // Overlap only the two rims to avoid a hairline at antialiased joins.
    if(!n.undercoat)base.clip=exclude(m,100-(100-r)*.5);
    ink.clip=exclude(m,100+(100-r)*.6);
  }
  return [base,ink];
}
