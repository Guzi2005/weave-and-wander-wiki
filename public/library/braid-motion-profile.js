// Thickness is the guide half-width in metres. Scalp and array guides are
// subdivided into finer bundles before the mesh is built.
export function braidMotionProfile(p={}){
  const width=Number(p['辫半宽 / m'])||.12;
  const fine=Math.min(1,Math.max(0,1-width/.14));
  const softness=p.weave_mode==='ponytail'?.80+.18*fine:
    Math.min(.92,.24+.60*fine+(['array','scalp'].includes(p.style)?.28:0));
  return {
    flexibility:Math.round(softness*100),
    damping:Math.round(58-22*softness),
    lag:Math.round(18+66*softness)
  };
}
