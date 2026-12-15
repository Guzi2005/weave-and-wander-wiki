// Sculpt each lock as smaller clumps running with the flow. A swept
// teardrop widens at the folded edge, flattens under a crossing and splits
// into unequal points as tension releases. Sample the same contour for ties.
export function lockPoint(f,a){
  const {center,x,y,rx,ry,hair}=f;
  const c=Math.cos(a),s=Math.sin(a);
  if(!hair)return center.clone().addScaledVector(x,rx*c).addScaledVector(y,ry*s);
  const {bend,flow,fiber,tip,along,tailLength,profile=0}=hair;
  const groove=Math.cos(6*a+flow)+.38*Math.sin(9*a-flow);
  const fullness=1+(.045+.048*fiber)*groove;
  const w=c*(1+.16*s*s)+.19*bend*s*s;
  const h=s*(1-.28*bend*c+.14*c*c);
  const pt=center.clone().addScaledVector(x,rx*(w*fullness*(1-profile)+c*profile)).addScaledVector(y,ry*(h*fullness*(1-profile)+s*profile));
  if(tip>0){
    pt.addScaledVector(along,-tailLength*tip*(.55+.26*groove+.15*c));
  }
  return pt;
}
