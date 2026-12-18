const tau=2*Math.PI;
const wrap=a=>a-tau*Math.round(a/tau);

// A wedge may straddle the seam or have several disjoint bands. Rotate
// those arcs as a unit, including the stored positions on other pages.
export function turnSector(sector,root,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const n of [...sector.members,...sector.pageSlots||[]]){
    const x=n.x-root.x,y=n.y-root.y;
    n.x=root.x+c*x-s*y;
    n.y=root.y+s*x+c*y;
  }
  sector.start+=angle;
  for(const band of sector.bands||[])band.start+=angle;
  if(sector.ribAngle!=null)sector.ribAngle+=angle;
}

function freeAngle(a,b,sign){
  let gap=tau;
  for(const left of a.bands||[a])for(const right of b.bands||[b]){
    if(Math.min(left.outer,right.outer)-Math.max(left.inner,right.inner)<.01)continue;
    const half=(left.span+right.span)/2;
    const delta=wrap(right.start+right.span/2-left.start-left.span/2)*sign;
    const pad=1/Math.max(1,left.inner,right.inner);
    gap=Math.min(gap,Math.abs(delta)<=half?0:Math.max(0,(delta<0?delta+tau:delta)-half-pad));
  }
  return gap;
}

// Push only the neighbours reached by the drag. A full circle turns
// together, while a loose sector can move without disturbing other rings.
export function ringDrag({root,nodes},bounds,node){
  if(bounds.layout!=='圆环'||node===root||!bounds.ringPitch||bounds.links.some(e=>e.orbit))return;
  const sectors=bounds.sectors.slice();
  if(sectors.some(s=>s.hub!==root&&!s.concentric))return;
  const assigned=new Set(sectors.flatMap(s=>s.members));
  for(const n of nodes){
    if(n===root||assigned.has(n))continue;
    const dx=n.x-root.x,dy=n.y-root.y,r=Math.hypot(dx,dy);
    const half=bounds.ringPitch/2,span=2*Math.asin(Math.min(1,half/r));
    sectors.push({members:[n],inner:r-half,outer:r+half,start:Math.atan2(dy,dx)-span/2,span});
  }
  const selected=sectors.find(s=>s.members.includes(node));
  if(!selected)return;
  let last=Math.atan2(node.py-root.y,node.px-root.x);
  return (x,y)=>{
    if(Math.hypot(y-root.y,x-root.x)<8)return;
    const next=Math.atan2(y-root.y,x-root.x),delta=wrap(next-last);
    last=next;
    const sign=Math.sign(delta),amounts=new Map([[selected,Math.abs(delta)]]);
    const queue=[selected];
    for(const a of queue){
      for(const b of sectors){
        if(a===b||amounts.get(a)<=(amounts.get(b)||0))continue;
        const move=amounts.get(a)-freeAngle(a,b,sign);
        if(move>(amounts.get(b)||0)+1e-8){
          amounts.set(b,move);
          queue.push(b);
        }
      }
    }
    for(const [sector,amount] of amounts){
      turnSector(sector,root,sign*amount);
      for(const n of sector.members){
        n.homeX=n.px=n.x;n.homeY=n.py=n.y;
        n.vx=n.vy=0;n.rest=null;
      }
    }
  };
}
