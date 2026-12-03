import {CAN_DIAMETER_M,screenPoint,selectPalm,smoothPose} from './tracking.js';
import {startTransfer,sampleTransfer} from './hop.js';

const upright={x:0,y:1,z:0};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function distanceToSegment(p,a,b) {
  const dx=b.x-a.x, dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);
}

function fingerHeart(points,screen,diameter) {
  const wrist=points[0], span=distance(points[5],points[17]);
  const folded=[12,16,20].filter(tip=>distance(wrist,points[tip]) < distance(wrist,points[tip-2])*1.12);
  // The ends can fan apart above the crossing. Test the projected shafts
  // as well as fingertip proximity, independent of screen orientation.
  const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const [a,b,c,d]=[2,4,6,8].map(i=>screen[i]);
  const crossed=turn(a,b,c)*turn(a,b,d)<0 && turn(c,d,a)*turn(c,d,b)<0;
  const nearlyCrossed=Math.min(distanceToSegment(b,c,d),distanceToSegment(d,a,b),distanceToSegment(c,a,b))<diameter*.22;
  const closeTips=distance(points[4],points[8])<span*.54 || gap(b,d)<diameter*.32;
  return folded.length>=2 && (closeTips || ((crossed||nearlyCrossed) && gap(b,d)<diameter*.82)) &&
    distance(points[8],points[5])>span*.32 &&
    distance(points[8],wrist)>distance(points[12],wrist)+span*.12;
}

function turnHeart(anchor,previous,roll,yaw) {
  const continuing=previous?.kind==='heart';
  let heading=continuing?(previous.gestureHeading??previous.heading??0):0;
  const sameGesture=continuing && (previous.hand==='pair')===(anchor.hand==='pair') &&
    gap(anchor,previous)<Math.max(40,anchor.diameter*1.9);
  if (sameGesture) {
    if (roll!=null && previous.roll!=null) {
      const d=roll-previous.roll;
      heading+=Math.atan2(Math.sin(d),Math.cos(d));
    }
    if (yaw!=null && previous.gestureYaw!=null) {
      // The plane normal is an unoriented axis; either sign represents the same hand.
      const d=2*(yaw-previous.gestureYaw);
      heading+=Math.atan2(Math.sin(d),Math.cos(d))/2;
    }
  }
  return {...anchor,roll,gestureYaw:yaw,gestureHeading:heading,heading};
}

function singleHeartYaw(world,roll,mirror) {
  if (roll==null) return null;
  const [w,a,b]=[0,5,17].map(i=>world[i]);
  const ax=a.x-w.x,ay=a.y-w.y,az=a.z-w.z,bx=b.x-w.x,by=b.y-w.y,bz=b.z-w.z;
  const nx=(ay*bz-az*by)*(mirror?-1:1),ny=az*bx-ax*bz,nz=ay*bx-ax*by;
  const side=nx*Math.cos(roll)+ny*Math.sin(roll);
  return Math.hypot(side,nz)>.00045?Math.atan2(side,nz):null;
}

export function heartAnchor(hands,previous,mirror=false) {
  if (hands.length===2) {
    const [a,b]=hands, p=a.screen, q=b.screen;
    const size=(a.palm.diameter+b.palm.diameter)/2;
    const fingers=gap(p[8],q[8]), thumbs=gap(p[4],q[4]);
    const dx=(p[8].x+q[8].x-p[4].x-q[4].x)/2,dy=(p[8].y+q[8].y-p[4].y-q[4].y)/2;
    const opening=Math.hypot(dx,dy);
    const spread=((q[0].y-p[0].y)*dx-(q[0].x-p[0].x)*dy)/(opening||1);
    if (fingers<size*.52 && thumbs<size*.55 && opening>size*.28 &&
        gap(p[5],q[5])>size*.85 && Math.abs(spread)>size*.95) {
      // The two metric hands have independent origins. Their touching tips
      // give a common depth reference, including when detection order changes.
      const wristDepth=w=>w[0].z-(w[4].z+w[8].z)/2;
      const dz=wristDepth(b.world)-wristDepth(a.world);
      const yaw=Math.atan(dz/(spread*CAN_DIAMETER_M/size));
      const outline=[4,6,7,8].flatMap(i=>[p[i],q[i]]);
      const top=Math.min(...outline.map(point=>point.y));
      let x=0,total=0;
      for (const point of outline) {
        const weight=Math.exp((top-point.y)/(size*.11));
        x+=point.x*weight;total+=weight;
      }
      return turnHeart({kind:'heart',hand:'pair',normal:upright,diameter:size,
        x:x/total,y:top-size*.08},
        previous,Math.atan2(dx,-dy),Number.isFinite(yaw)?yaw:null);
    }
  }
  const singles=[];
  for (const {world,screen,palm} of hands) {
    if (!fingerHeart(world,screen,palm.diameter)) continue;
    const thumb=screen[4],index=screen[8];
    const x=(thumb.x+index.x)/2,dx=x-screen[0].x,dy=(thumb.y+index.y)/2-screen[0].y;
    const roll=Math.hypot(dx,dy)>palm.diameter*.28?Math.atan2(dx,-dy):null;
    singles.push(turnHeart({...palm,kind:'heart',normal:upright,x,
      y:Math.min(thumb.y,index.y)-palm.diameter*.09},previous,roll,singleHeartYaw(world,roll,mirror)));
  }
  return selectPalm(singles,previous);
}

export function shoulderAnchor(points,world,videoWidth,videoHeight,width,height,mirror,previous) {
  if (!points?.[11] || !points[12]) return null;
  const visible=p=>p && (p.visibility??1)>.55 && Number.isFinite(p.x) && Number.isFinite(p.y);
  const [left,right]=[11,12].map(i=>screenPoint(points[i],videoWidth,videoHeight,width,height,mirror));
  const span=gap(left,right);
  const metres=world?.[11] && world[12] ? gap(world[11],world[12]) : .36;
  let products=0,squares=0;
  // Shoulder width foreshortens during a turn. The two projected torso
  // lengths continue to provide scale when the hips are visible.
  for (const [a,b] of [[11,12],[11,23],[12,24]]) {
    if (!visible(points[a]) || !visible(points[b]) || !world?.[a] || !world[b]) continue;
    const m=gap(world[a],world[b]);
    if (!(m>.045 && m<.8)) continue;
    const screen=p=>screenPoint(p,videoWidth,videoHeight,width,height,mirror);
    products+=m*gap(screen(points[a]),screen(points[b])); squares+=m*m;
  }
  const diameter=squares>.006?CAN_DIAMETER_M*products/squares:
    previous?.diameter??CAN_DIAMETER_M*span/Math.max(.16,Math.min(.52,metres));
  if (!(diameter>=3)) return null;
  const both=visible(points[11]) && visible(points[12]);
  let normal=previous?.normal??upright, bearing=previous?.bearing??0;
  if (both && span>2) {
    const dx=left.x-right.x, dy=right.y-left.y;
    // The perpendicular to the shoulder line gives the observed roll even
    // when the detector cannot resolve the depth of a frontal torso.
    const depth=world?.[11]?.z-world?.[12]?.z;
    const dz=Number.isFinite(depth)?-depth*diameter/CAN_DIAMETER_M:0;
    const lateral=Math.hypot(dx,dz)||1;
    const bank=Math.max(-.45,Math.min(.45,dy/Math.hypot(lateral,dy)));
    const [l,r]=[world?.[11],world?.[12]];
    let pitch=0;
    if (l && r && [l.x,r.x,l.z,r.z].every(Number.isFinite)) {
      const sign=mirror?-1:1;
      if (Math.hypot(l.x-r.x,l.z-r.z)>.10) bearing=sign*Math.atan2(l.z-r.z,l.x-r.x);
      if ([11,12,23,24].every(i=>visible(points[i]) && Number.isFinite(world[i]?.z) && Number.isFinite(world[i]?.y))) {
        const bodyDepth=(world[23].z+world[24].z-l.z-r.z)/2;
        const bodyHeight=(world[23].y+world[24].y-l.y-r.y)/2;
        pitch=Math.max(-.28,Math.min(.28,Math.atan2(bodyDepth,Math.max(.12,bodyHeight))));
      }
    }
    const side=-bank*dx/lateral, forward=-bank*dz/lateral+Math.sin(pitch), vertical=Math.sqrt(1-bank*bank)*Math.cos(pitch);
    const length=Math.hypot(side,vertical,forward);
    normal={x:side/length,y:vertical/length,z:forward/length};
    if (normal.y<Math.cos(Math.PI/6)) {
      const k=.5/Math.hypot(normal.x,normal.z);
      normal={x:normal.x*k,y:Math.cos(Math.PI/6),z:normal.z*k};
    }
  }
  const choices=[];
  for (const [i,end,other] of [[11,left,right],[12,right,left]]) {
    if (!visible(points[i])) continue;
    // The landmark is at the joint. The shoulder surface is a little above
    // it and toward the neck, leaving room for the figure beside the head.
    const surface=diameter*.40;
    const x=end.x+(other.x-end.x)*.12+normal.x*surface, y=end.y+(other.y-end.y)*.12-normal.y*surface;
    if (x<diameter*.5 || x>width-diameter*.5 || y<diameter || y>height) continue;
    // Turn the knees slightly away from the neck on each shoulder.
    const outward=(i===11?1:-1)*(mirror?-1:1);
    choices.push({kind:'shoulder',hand:i===11?'Left':'Right',x,y,diameter,normal,bearing,heading:bearing+outward*.38});
  }
  return choices.find(c=>previous?.kind==='shoulder' && c.hand===previous.hand) ??
    choices.sort((a,b)=>Math.min(b.x,width-b.x)-Math.min(a.x,width-a.x))[0] ?? null;
}

// Require sustained evidence to change support or teleport to a distant
// detection. Keep the last confirmed placement through short occlusions.
export function createAnchorFilter({reducedMotion=false}={}) {
  let shown=null,pending=null,pendingSince=0,pendingSeen=0,lastSeen=0,lastRaw=null,transition=null;
  let vx=0,vy=0;
  function nearby(a,b) {
    const distance=gap(a,b);
    const sameSide=a.hand===b.hand || (a.kind!=='shoulder' && distance<Math.max(10,a.diameter*.5));
    return a.kind===b.kind && sameSide && distance<Math.max(40,a.diameter*1.9) &&
      b.diameter>a.diameter*.55 && b.diameter<a.diameter*1.8;
  }
  function support(now) {
    if (!shown || now-lastSeen>720) return null;
    // Advance only a fraction of a palm width. A long occlusion must never
    // send the figure drifting away from the last observed hand.
    const age=Math.max(0,now-lastSeen);
    const horizon=shown.kind==='shoulder'?27:55;
    const lead=horizon*(1-Math.exp(-age/horizon));
    return lead && (vx || vy)?{...shown,x:shown.x+vx*lead,y:shown.y+vy*lead}:shown;
  }
  function sample(now) {
    const pose=support(now);
    if (transition && now>=transition.end) transition=null;
    return pose && transition?sampleTransfer(transition,pose,now):pose;
  }
  function update(next,now) {
    if (shown && now-lastSeen>720) {shown=null;transition=null;lastRaw=null;vx=vy=0;}
    if (next && shown && nearby(lastRaw??shown,next)) {
      const dt=Math.max(1,now-lastSeen);
      if (dt<=180 && lastRaw) {
        const dx=next.x-lastRaw.x,dy=next.y-lastRaw.y;
        const k=Math.min(1,next.diameter*.4*dt/(55*(Math.hypot(dx,dy)||1)))/dt;
        const a=1-Math.exp(-dt/40);
        vx+=(dx*k-vx)*a; vy+=(dy*k-vy)*a;
      } else vx=vy=0;
      shown=smoothPose(shown,next,dt);
      lastRaw=next;
      lastSeen=now;
      pending=null;
    } else if (next) {
      if (!pending || !nearby(pending,next)) pendingSince=now;
      pending=next;pendingSeen=now;
      const wait=!shown?65:next.kind==='heart'?120:shown.kind==='heart'?300:next.kind==='shoulder'?380:125;
      if (now-pendingSince>=wait && (!transition || now>=transition.end)) {
        const prior=sample(now);
        transition=prior?startTransfer(prior,next,now,reducedMotion):null;
        shown=next;
        lastRaw=next;lastSeen=now;pending=null;vx=vy=0;
      }
    } else if (pending && now-pendingSeen>180) {
      pending=null;
    }
    return sample(now);
  }
  update.sample=sample;
  update.support=support;
  return update;
}
