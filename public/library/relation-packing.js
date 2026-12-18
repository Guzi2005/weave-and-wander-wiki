const tau=2*Math.PI;
export const imageFan={span:Math.PI*11/6,inner:92,pitch:44};

// Chord spacing keeps neighbours equally far apart at every radius.
// Allocate the last partial row across all rings instead of spreading a
// handful of remaining cards around the longest arc.
const angleStep=(r,pitch)=>2*Math.asin(Math.min(1,pitch/(2*r)));
export function arcPlan(count,inner,pitch,maxSpan,rows=0){
  const steps=[];
  let capacity=0,weight=0;
  while(rows?steps.length<rows:capacity<count){
    const step=angleStep(inner+(steps.length+.5)*pitch,pitch);
    steps.push(step);
    weight+=1/step;
    capacity+=Math.floor(maxSpan/step);
  }
  if(capacity<count)return null;
  const counts=steps.map(step=>Math.floor(count/(step*weight)));
  let left=count-counts.reduce((a,b)=>a+b,0);
  while(left-- > 0){
    let best=0;
    for(let j=1;j<steps.length;j++){
      if((counts[j]+1)*steps[j]<(counts[best]+1)*steps[best])best=j;
    }
    counts[best]++;
  }
  const span=Math.max(...counts.map((n,j)=>n*steps[j]));
  return {counts,span,outer:inner+steps.length*pitch};
}

// The canvas can pan beyond the viewport. Reserve enough rows for a
// full gallery on small screens, then add whole rows on larger screens.
export function imagePageCapacity(area){
  const {span,inner,pitch}=imageFan;
  const target=Math.max(300,Math.floor(area/1450));
  let slots=0;
  for(let row=0;slots<target;row++)slots+=Math.floor(span/angleStep(inner+(row+.5)*pitch,pitch));
  return slots;
}

const wrap=a=>a-tau*Math.round(a/tau);

// Signed clearance to the whole painted area, including empty space
// between rows.
export function clearance(b,x,y){
  const dx=x-b.x,dy=y-b.y,r=Math.hypot(dx,dy);
  const gap=Math.abs(wrap(Math.atan2(dy,dx)-b.start-b.span/2))-b.span/2;
  if(gap<=0)return Math.max(b.inner-r,r-b.outer,-r*Math.sin(Math.min(-gap,Math.PI/2)));
  const along=r*Math.cos(gap);
  return Math.hypot(r*Math.sin(gap),along-Math.max(b.inner,Math.min(b.outer,along)));
}

export function footprints(sectors,root){
  return sectors.flatMap(s=>{
    const origin=s.concentric?root:s.hub;
    return (s.bands||[s]).map(({start,span,inner,outer})=>({
      x:origin.x,y:origin.y,start,span,inner,outer,sector:s
    }));
  });
}

function overlaps(a,b,pad){
  const distance=Math.hypot(a.x-b.x,a.y-b.y);
  if(distance>=a.outer+b.outer+pad)return false;
  if(!distance){
    if(a.inner>=b.outer+pad||b.inner>=a.outer+pad)return false;
    return Math.abs(wrap(a.start+a.span/2-b.start-b.span/2))<(a.span+b.span)/2+pad/Math.max(a.inner,b.inner);
  }
  // Cover the candidate with polar cells. A disc around each midpoint
  // covers its entire cell, including both corners on the outer arc.
  const rows=Math.ceil((a.outer-a.inner)/(pad*3)),step=(a.outer-a.inner)/rows;
  for(let j=0;j<rows;j++){
    const r=a.inner+(j+.5)*step,cols=Math.ceil((r+step/2)*a.span/(pad*3));
    const reach=Math.hypot(step/2,(r+step/2)*a.span/(2*cols))+pad;
    for(let i=0;i<cols;i++){
      const t=a.start+a.span*(i+.5)/cols;
      if(clearance(b,a.x+r*Math.cos(t),a.y+r*Math.sin(t))<reach)return true;
    }
  }
  return false;
}

// Subtract occupied angles on one lane, joining the two ends at the seam.
// Each free arc gets its own painted band, but all slots share one radius.
function sharedLane(blocks,x,y,inner,pitch,count,angle,protectedNodes,pad){
  const outer=inner+pitch,r=inner+pitch/2,step=angleStep(r,pitch);
  if(count*step>tau)return;
  const intervals=[];
  for(const b of blocks){
    if(inner>=b.outer+pad||outer+pad<=b.inner)continue;
    // Root bands meet at a shared boundary; their painted edges are inset.
    if(!b.sector?.packed&&(inner>=b.outer-.001||outer<=b.inner+.001))continue;
    if(b.x!==x||b.y!==y)return;
    const gap=(pad+.001)/Math.max(inner,b.inner);
    const start=((b.start-gap)%tau+tau)%tau,end=start+b.span+2*gap;
    intervals.push([start,Math.min(tau,end)]);
    if(end>tau)intervals.push([0,end-tau]);
  }
  if(!intervals.length)return;
  const gaps=[];
  let cursor=0;
  for(const [a,b] of intervals.sort((a,b)=>a[0]-b[0])){
    if(a>cursor)gaps.push({a:cursor,b:a});
    cursor=Math.max(cursor,b);
  }
  if(cursor<tau){
    if(gaps[0]?.a===0)gaps[0].a=cursor-tau;
    else gaps.push({a:cursor,b:tau});
  }
  for(const gap of gaps){
    gap.capacity=Math.floor((gap.b-gap.a)/step);
    const mid=(gap.a+gap.b)/2;
    gap.target=mid+wrap(angle-mid);
    gap.distance=Math.max(0,Math.abs(gap.target-mid)-(gap.b-gap.a)/2);
  }
  gaps.sort((a,b)=>Number(b.capacity>=count)-Number(a.capacity>=count)||a.distance-b.distance);
  const slots=[],bands=[];
  for(const gap of gaps){
    const take=Math.min(count-slots.length,gap.capacity);
    if(!take)continue;
    const span=take*step,start=Math.max(gap.a,Math.min(gap.b-span,gap.target-span/2));
    const band={x,y,start,span,inner,outer,counts:[take]};
    if(protectedNodes.some(n=>clearance(band,n.x,n.y)<n.r))continue;
    bands.push(band);
    for(let i=0;i<take;i++){
      const t=start+(i+.5)*step;
      slots.push({x:x+r*Math.cos(t),y:y+r*Math.sin(t)});
    }
    if(slots.length===count)return {...bands[0],bands,slots};
  }
}

// Fractional gaps can add up to a whole group even when none of them
// can take another slot. Try each insertion point and slide neighbours
// clockwise only as far as necessary, keeping their cyclic order.
function slideLane(blocks,x,y,inner,pitch,count,angle,protectedNodes,pad){
  const outer=inner+pitch,r=inner+pitch/2,step=angleStep(r,pitch);
  const gap=(pad+.001)/inner,span=step*count;
  if(inner<=0||span>=tau)return;
  const row=[];
  for(const b of blocks){
    if(inner>=b.outer+pad||outer+pad<=b.inner)continue;
    if(!b.sector?.packed||b.sector.bands?.length>1||b.sector.hub.pageInfo||
      Math.abs(inner-b.inner)>.01||Math.abs(outer-b.outer)>.01||b.x!==x||b.y!==y)return;
    row.push({...b,start:wrap(b.start)});
  }
  if(!row.length||row.reduce((sum,b)=>sum+b.span+gap,span+gap)>tau)return;
  row.sort((a,b)=>a.start-b.start);
  let best;
  for(let i=0;i<row.length;i++){
    const start=row[i].start+row[i].span+gap;
    let end=start+span+gap,cost=Math.abs(wrap(start+span/2-angle))*.05;
    const turns=[];
    for(let j=i+1;j<i+row.length;j++){
      const b=row[j%row.length],at=b.start+(j>=row.length?tau:0);
      if(at>=end)break;
      turns.push([b.sector,end-at]);
      cost+=(end-at)*b.sector.members.length;
      end+=b.span+gap;
    }
    if(end>row[i].start+tau||best&&cost>=best.cost)continue;
    if(protectedNodes.some(n=>clearance({x,y,inner,outer,start,span},n.x,n.y)<n.r))continue;
    best={start,turns,cost};
  }
  if(!best)return;
  const {start,turns}=best;
  const slots=Array.from({length:count},(_,i)=>{
    const t=start+(i+.5)*step;
    return {x:x+r*Math.cos(t),y:y+r*Math.sin(t)};
  });
  return {start,span,inner,outer,slots,turns,counts:[count]};
}

// Try short, broad fans and narrower multi-row alternatives. Concentric
// bands can also start exactly beside an occupied arc, across the seam.
export function packSector({origin,angle,inner,pitch,count,ring,fan,wide,blocks,protectedNodes,scale,score}){
  const pad=ring?1:10/scale,x=origin.x,y=origin.y;
  const limit=Math.max(inner,...blocks.map(b=>(Math.hypot(b.x-x,b.y-y)+b.outer+pad*5)));
  const extent=Math.max(limit,...protectedNodes.map(n=>(Math.hypot(n.x-x,n.y-y)+n.r+pad)));
  const starts=new Set();
  // Reuse an existing concentric lane before pushing out to the next one.
  // A new lane begins beyond the last occupied edge, never halfway across it.
  if(ring){
    for(const b of blocks){
      for(let r=b.inner;r+pitch<=b.outer+.01;r+=pitch)if(r>=inner-.01)starts.add(r);
    }
    starts.add(inner);
  }else starts.add(inner);
  // A small outward shift can fit a whole group without adding a sparse row.
  if(count>1&&!ring){
    const arc=ring?Math.PI:wide?imageFan.span:Math.PI*1.04;
    const fit=pitch/(2*Math.sin(arc/(2*count)))-pitch/2;
    if(fit>inner&&fit<inner+pitch*.5)starts.add(fit+.01);
  }
  if(ring){
    for(const b of blocks)if(b.outer+pad>=inner)starts.add(b.outer+pad);
    starts.add(inner+Math.ceil((extent-inner)/pitch)*pitch+pad);
    for(const radius of [...starts].sort((a,b)=>a-b)){
      if(!blocks.some(b=>radius>=b.inner-.01&&radius+pitch<=b.outer+.01))continue;
      const lane=sharedLane(blocks,x,y,radius,pitch,count,angle,protectedNodes,pad)
        ||slideLane(blocks,x,y,radius,pitch,count,angle,protectedNodes,pad);
      if(lane)return lane;
    }
  }else{
    for(let r=inner+pitch;r<extent;r+=pitch)starts.add(r);
    starts.add(extent);
  }
  let best=Infinity,result;
  for(const radius of [...starts].sort((a,b)=>a-b)){
    if((radius-inner)*scale>=best)break;
    const maxSpan=ring?tau-.001:fan&&!wide?Math.PI*.78:wide?imageFan.span:Math.PI*1.04;

    for(let rows=1;rows<=count;rows++){
      const plan=arcPlan(count,radius,pitch,maxSpan,rows);
      if(!plan)continue;
      const {counts,span,outer}=plan;
      // In ring mode a complete row wins over a narrower multi-row wedge.
      const base=(radius-inner+(rows-1)*pitch*(ring?1.15:.46))*scale;
      if(base>=best)break;
      const axes=[angle];
      for(let i=1;i<=18;i++)axes.push(angle+i*Math.PI/18,angle-i*Math.PI/18);
      if(ring)for(const b of blocks){
        const extra=span/2+pad/Math.max(radius,b.inner);
        axes.push(b.start-extra,b.start+b.span+extra);
      }
      candidate:for(const axis of axes){
        let cost=base+Math.abs(wrap(axis-angle))*(ring?Math.min(pitch,radius)*scale*.08:72);
        if(fan)cost+=Math.max(0,Math.sin(axis))*(outer+radius)*scale;
        if(cost>=best)continue;
        const band={x,y,inner:radius,outer,span,start:axis-span/2};
        if(protectedNodes.some(n=>clearance(band,n.x,n.y)<n.r))continue;
        if(blocks.some(b=>overlaps(band,b,pad)))continue;
        const slots=[];
        for(let j=0;j<rows;j++){
          const d=radius+(j+.5)*pitch;
          const num=counts[j];
          for(let i=0;i<num;i++){
            const t=band.start+span*(j%2?num-i-.5:i+.5)/num;
            const a=x+d*Math.cos(t),b=y+d*Math.sin(t);
            slots.push({x:a,y:b});
            const penalty=score(a*scale,b*scale);
            cost+=(ring?Math.min(penalty,pitch*scale*.5):penalty)/count;
            // All remaining penalties are nonnegative.
            if(cost>=best)continue candidate;
          }
        }
        if(cost<best){best=cost;result={slots,inner:radius,outer,start:band.start,span,counts}}
      }
      if(span<.9||rows>=Math.sqrt(count)+1)break;
    }
  }
  return result;
}
