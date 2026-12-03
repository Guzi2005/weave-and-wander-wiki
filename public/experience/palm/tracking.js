// MediaPipe world landmarks are in metres. Use a nominal beverage can diameter.
export const CAN_DIAMETER_M = .066;
const palmIndices = [0,5,9,13,17];
const finite = (point,axes) => axes.every(axis => Number.isFinite(point?.[axis]));

export function palmPose(uv, world, hand, videoWidth, videoHeight, width, height, mirror) {
  if (!['Left','Right'].includes(hand?.categoryName) || !(hand.score >= .54) ||
      ![videoWidth,videoHeight,width,height].every(n => n > 0) ||
      palmIndices.some(i => !finite(uv?.[i],['x','y']) || !finite(world?.[i],['x','y','z']))) return null;
  const scale = Math.max(width/videoWidth,height/videoHeight);
  const w = videoWidth*scale, h = videoHeight*scale;
  const wrist = world[0];

  // Sum the area vectors of the three wrist-to-knuckle triangles. This
  // estimates the local support plane even when the fingertips curl inward.
  let nx=0, ny=0, nz=0;
  for (let i=1; i<palmIndices.length-1; i++) {
    const a=world[palmIndices[i]], b=world[palmIndices[i+1]];
    const ax=a.x-wrist.x, ay=a.y-wrist.y, az=a.z-wrist.z;
    const bx=b.x-wrist.x, by=b.y-wrist.y, bz=b.z-wrist.z;
    nx += ay*bz-az*by;
    ny += az*bx-ax*bz;
    nz += ax*by-ay*bx;
  }
  const length=Math.hypot(nx,ny,nz);
  if (length < .00015) return null;
  const side = (hand.categoryName === 'Right' ? 1 : -1)/length;
  // Model coordinates: +y down, +z away. Renderer: +y up, +z toward viewer.
  const normal = {x:nx*side*(mirror?-1:1), y:-ny*side, z:-nz*side};
  // A profile has a near-zero view component. Reject only a clear back view.
  if (normal.z < -.30) return null;

  // Fit pixels per metre from the visible projections of all palm baselines.
  // In profile the palm width foreshortens, while other baselines still
  // constrain the scale. Comparing to full 3D lengths would shrink the doll.
  let products=0, squares=0;
  for (const [i,a] of palmIndices.entries()) {
    for (const b of palmIndices.slice(i+1)) {
      const metres=Math.hypot(world[a].x-world[b].x,world[a].y-world[b].y);
      const pixels=Math.hypot((uv[a].x-uv[b].x)*w,(uv[a].y-uv[b].y)*h);
      products += metres*pixels;
      squares += metres*metres;
    }
  }
  if (squares < .0003) return null;
  const diameter=CAN_DIAMETER_M*products/squares;
  const center = axis => uv[0][axis]*.45 + palmIndices.slice(1).reduce((sum,i)=>sum+uv[i][axis],0)*.55/4;
  const x=(width-w)/2 + (mirror ? 1-center('x') : center('x'))*w;
  const y=(height-h)/2 + center('y')*h;
  if (x<0 || x>width || y<0 || y>height || diameter<3) return null;
  return {x,y,diameter,normal,hand:hand.categoryName};
}

export function selectPalm(candidates, previous) {
  if (!candidates.length) return null;
  if (previous) {
    const same=candidates.filter(p=>p.hand===previous.hand);
    if (same.length) return same.reduce((a,b)=>
      Math.hypot(a.x-previous.x,a.y-previous.y)<Math.hypot(b.x-previous.x,b.y-previous.y)?a:b);
  }
  return candidates.reduce((a,b)=>a.diameter>=b.diameter?a:b);
}

export function smoothPose(previous, next, elapsed) {
  if (!previous || !next || previous.hand!==next.hand || elapsed>250) return next;
  const amount = 1-Math.exp(-elapsed/55);
  const blend = (a,b) => a+(b-a)*amount;
  const {normal:a}=previous, {normal:b}=next;
  const nx=blend(a.x,b.x), ny=blend(a.y,b.y), nz=blend(a.z,b.z);
  const length=Math.hypot(nx,ny,nz);
  return {...next,x:blend(previous.x,next.x),y:blend(previous.y,next.y),
    diameter:blend(previous.diameter,next.diameter),
    normal:length>.001?{x:nx/length,y:ny/length,z:nz/length}:b};
}
