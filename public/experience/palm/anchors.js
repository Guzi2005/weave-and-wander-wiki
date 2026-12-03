import {CAN_DIAMETER_M,screenPoint,selectPalm,smoothPose} from './tracking.js';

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

export function heartAnchor(hands,previous) {
  if (hands.length===2) {
    const [a,b]=hands, p=a.screen, q=b.screen;
    const size=(a.palm.diameter+b.palm.diameter)/2;
    const fingers=gap(p[8],q[8]), thumbs=gap(p[4],q[4]);
    const opening=(p[4].y+q[4].y-p[8].y-q[8].y)/2;
    if (fingers<size*.52 && thumbs<size*.55 && opening>size*.28 &&
        gap(p[5],q[5])>size*.85 && gap(p[0],q[0])>size*.95) {
      return {kind:'heart',hand:'pair',normal:upright,diameter:size,
        x:(p[8].x+q[8].x)/2,y:Math.min(p[6].y,p[7].y,p[8].y,q[6].y,q[7].y,q[8].y)-size*.08};
    }
  }
  const singles=[];
  for (const {world,screen,palm} of hands) {
    if (!fingerHeart(world,screen,palm.diameter)) continue;
    const thumb=screen[4],index=screen[8];
    singles.push({...palm,kind:'heart',normal:upright,x:(thumb.x+index.x)/2,
      y:Math.min(thumb.y,index.y)-palm.diameter*.09});
  }
  return selectPalm(singles,previous);
}

export function shoulderAnchor(points,world,videoWidth,videoHeight,width,height,mirror,previous) {
  if (!points?.[11] || !points[12]) return null;
  const visible=p=>p && (p.visibility??1)>.55 && Number.isFinite(p.x) && Number.isFinite(p.y);
  const [left,right]=[11,12].map(i=>screenPoint(points[i],videoWidth,videoHeight,width,height,mirror));
  const span=gap(left,right);
  const metres=world?.[11] && world[12] ? gap(world[11],world[12]) : .36;
  const diameter=CAN_DIAMETER_M*span/Math.max(.16,Math.min(.52,metres));
  if (!(diameter>=3)) return null;
  const choices=[];
  for (const [i,end,other] of [[11,left,right],[12,right,left]]) {
    if (!visible(points[i])) continue;
    // The landmark is at the joint. The shoulder surface is a little above
    // it and toward the neck, leaving room for the figure beside the head.
    const x=end.x+(other.x-end.x)*.075, y=end.y-span*.075;
    if (x<diameter*.5 || x>width-diameter*.5 || y<diameter || y>height) continue;
    choices.push({kind:'shoulder',hand:i===11?'Left':'Right',x,y,diameter,normal:upright});
  }
  return choices.find(c=>previous?.kind==='shoulder' && c.hand===previous.hand) ??
    choices.sort((a,b)=>Math.min(b.x,width-b.x)-Math.min(a.x,width-a.x))[0] ?? null;
}

// Require sustained evidence to change support or teleport to a distant
// detection. Keep the last confirmed placement through short occlusions.
export function createAnchorFilter() {
  let shown=null,pending=null,pendingSince=0,lastSeen=0;
  const nearby=(a,b)=>a.kind===b.kind && gap(a,b)<Math.max(40,a.diameter*1.9) &&
    b.diameter>a.diameter*.55 && b.diameter<a.diameter*1.8;
  return (next,now)=>{
    if (next && shown && nearby(shown,next)) {
      shown=smoothPose(shown,next,now-lastSeen);
      lastSeen=now;
      pending=null;
    } else if (next) {
      if (!pending || !nearby(pending,next)) {pending=next;pendingSince=now;}
      const wait=!shown?75:next.kind==='heart'?140:shown.kind==='heart'?420:next.kind==='shoulder'?550:200;
      if (now-pendingSince>=wait) {
        shown=next;lastSeen=now;pending=null;
      }
    } else {
      pending=null;
    }
    if (now-lastSeen>720) shown=null;
    return shown;
  };
}
