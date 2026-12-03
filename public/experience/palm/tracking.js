const minus = (a,b) => [a.x-b.x,a.y-b.y,a.z-b.z];
const distance = (a,b) => Math.hypot(...minus(a,b));

// Classify in *raw camera* coordinates, before the CSS selfie mirror.
// The pinned model reports +y down and +z away from the camera. For its
// Right label the wrist→index × wrist→pinky normal points out of the palm.
export function supportGesture(uv, world, hand, overhead = false) {
  const indices = [0,5,6,8,9,10,12,14,16,17,18,20];
  if (!['Right','Left'].includes(hand?.categoryName) || !(hand.score >= .65) ||
      indices.some(i => ![world?.[i]?.x,world?.[i]?.y,world?.[i]?.z].every(Number.isFinite)) ||
      [0,5,17].some(i => ![uv?.[i]?.x,uv?.[i]?.y].every(Number.isFinite))) return 'uncertain';
  const side = hand.categoryName === 'Right' ? 1 : -1;
  const [ax,ay,az] = minus(world[5],world[0]);
  const [bx,by,bz] = minus(world[17],world[0]);
  const nx = ay*bz-az*by, ny = az*bx-ax*bz, nz = ax*by-ay*bx;
  const length = Math.hypot(nx,ny,nz);
  if (length < .0001) return 'uncertain';
  // Require both the projected winding and the metric normal to show the
  // palm surface. Depth estimates alone can wobble near an edge-on hand.
  const winding = (uv[5].x-uv[0].x)*(uv[17].y-uv[0].y) -
    (uv[5].y-uv[0].y)*(uv[17].x-uv[0].x);
  const towardLens = -side*nz/length, towardTop = -side*ny/length;
  if (side*winding >= 0 || towardLens < .14) return 'turn';
  // In the guided oblique view the lens looks down about 30 degrees.
  // In an overhead view a palm facing the lens is already facing up.
  const up = overhead ? towardLens : towardTop*Math.cos(Math.PI/6) + towardLens*.5;
  if (up < .66) return 'lift';
  const open = [8,12,16,20].filter(tip =>
    distance(world[tip],world[0]) > distance(world[tip-2],world[0])*1.04);
  return open.length >= 3 ? 'ready' : 'open';
}

// The video uses centered object-fit: cover. Apply the same crop to landmarks.
export function palmPose(points, videoWidth, videoHeight, width, height, mirror) {
  if (!points || ![videoWidth,videoHeight,width,height].every(n => n > 0)) return null;
  const scale = Math.max(width / videoWidth, height / videoHeight);
  const w = videoWidth * scale, h = videoHeight * scale;
  const palm = [0,5,9,13,17].map(index => points[index]);
  if (palm.some(p => !Number.isFinite(p?.x) || !Number.isFinite(p?.y))) return null;
  // Set the feet inside the bowl between the heel of the palm and the knuckles.
  const mean = axis => palm[0][axis]*.45 + palm.slice(1).reduce((sum,p) => sum+p[axis],0)*.55/4;
  const span = (a,b) => Math.hypot((a.x-b.x)*w, (a.y-b.y)*h);
  const x = (width-w)/2 + (mirror ? 1-mean('x') : mean('x'))*w;
  const y = (height-h)/2 + mean('y')*h;
  if (x < 0 || x > width || y > height) return null;
  // Keep a miniature's head in frame when a nearby hand fills the view.
  const size = Math.min(Math.max(span(points[5],points[17]), span(points[0],points[9]))*.9,
    y*.83, height*.46, width*.48);
  if (size < 3) return null;
  return {x,y,size};
}

export function smoothPose(previous, next, elapsed) {
  if (!previous || !next || elapsed > 250) return next;
  const amount = 1 - Math.exp(-elapsed / 55);
  const blend = key => previous[key] + (next[key]-previous[key])*amount;
  return {x:blend('x'), y:blend('y'), size:blend('size')};
}
