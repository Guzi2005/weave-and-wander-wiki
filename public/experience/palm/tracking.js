// MediaPipe world landmarks are in metres. Use a nominal beverage can diameter.
export const CAN_DIAMETER_M = .066;
const palmIndices = [0,5,9,13,17];
const finite = (point,axes) => axes.every(axis => Number.isFinite(point?.[axis]));
const up = {x:0,y:1,z:0};

export function screenPoint(p,videoWidth,videoHeight,width,height,mirror) {
  const scale=Math.max(width/videoWidth,height/videoHeight);
  const w=videoWidth*scale, h=videoHeight*scale;
  return {x:(width-w)/2+(mirror?1-p.x:p.x)*w, y:(height-h)/2+p.y*h};
}

function uprightNormal(x,y,z) {
  // A plane has two equivalent normals. Choose the upward one. Near a
  // vertical palm, ease towards upright so tiny sign changes cannot flip it.
  const horizontal=Math.hypot(x,z);
  if (horizontal<1e-6) return up;
  const tilt=Math.min(Math.PI/6,Math.atan2(horizontal,Math.abs(y))) * Math.min(1,Math.abs(y)/.18);
  const scale=Math.sign(y)*Math.sin(tilt)/horizontal;
  return {x:x*scale,y:Math.cos(tilt),z:z*scale};
}

export function palmPose(uv, world, hand, videoWidth, videoHeight, width, height, mirror) {
  if (!['Left','Right'].includes(hand?.categoryName) ||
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
  const normal = uprightNormal(nx*side*(mirror?-1:1),-ny*side,-nz*side);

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
  return {kind:'palm',x,y,diameter,normal,hand:hand.categoryName};
}

export function selectPalm(candidates, previous) {
  if (!candidates.length) return null;
  if (previous && previous.kind!=='shoulder') {
    const cost=p=>Math.hypot(p.x-previous.x,p.y-previous.y) + (p.hand===previous.hand?0:previous.diameter*.35);
    return candidates.reduce((a,b)=>cost(a)<=cost(b)?a:b);
  }
  return candidates.reduce((a,b)=>a.diameter>=b.diameter?a:b);
}

export function smoothPose(previous, next, elapsed) {
  if (!previous || !next) return next;
  const dt=Math.max(1,Math.min(elapsed,160));
  const speed=Math.hypot(next.x-previous.x,next.y-previous.y)/(Math.max(3,next.diameter)*dt);
  const response=next.kind==='shoulder'?15+60/(1+speed*1100):24+65/(1+speed*650);
  const amount=1-Math.exp(-dt/response);
  const blend = (a,b) => a+(b-a)*amount;
  const {normal:a}=previous, {normal:b}=next;
  const tiltAmount=1-Math.exp(-dt/(next.kind==='shoulder'?95:140));
  const nx=a.x+(b.x-a.x)*tiltAmount, ny=a.y+(b.y-a.y)*tiltAmount, nz=a.z+(b.z-a.z)*tiltAmount;
  const length=Math.hypot(nx,ny,nz);
  const angle=previous.heading??0,delta=(next.heading??0)-angle;
  return {...next,x:blend(previous.x,next.x),y:blend(previous.y,next.y),
    heading:angle+Math.atan2(Math.sin(delta),Math.cos(delta))*tiltAmount,
    diameter:previous.diameter+(next.diameter-previous.diameter)*(1-Math.exp(-dt/105)),
    normal:length>.001?{x:nx/length,y:ny/length,z:nz/length}:b};
}
