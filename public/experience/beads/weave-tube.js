// The diameter of a single bugle is relative to its occupied pitch.
// Network bugles span two separate junction beads and leave room for both.
export const tubeRatio=.28;
export function tubeSpan(distance,unit,left,right){
  const length=Math.max(.4*distance,distance-.41*(left+right));
  return {length,diameter:Math.min(.55*unit,length*tubeRatio),
    offset:Math.sign(left-right)*Math.min(.205*Math.abs(left-right),(distance-length)/2)};
}
export function connector(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy);
  const size=p=>(p.scale??1)*(p.contact??1);
  const {length,diameter,offset}=tubeSpan(dist,1,size(a),size(b));
  const t=.5+offset/(dist||1);
  return {x:a.x+t*dx,y:a.y+t*dy,angle:Math.atan2(dy,dx),length,diameter};
}
