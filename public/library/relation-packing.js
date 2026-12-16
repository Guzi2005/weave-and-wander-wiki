const tau=2*Math.PI;
export const imageFan={span:1.75*Math.PI,inner:82,pitch:50};

// Budget roughly 55 screen pixels per thumbnail, then fill the last arc.
export function imagePageCapacity(area){
  const {span,inner,pitch}=imageFan;
  const target=Math.max(80,Math.floor(area/3000));
  let slots=0;
  for(let row=0;slots<target;row++)slots+=Math.floor((inner+(row+.5)*pitch)*span/pitch);
  return slots;
}

const wrap=a=>a-tau*Math.round(a/tau);

// Signed clearance to the whole painted area, including empty space
// between rows. Work in the local circle before applying fan compression.
export function clearance(b,x,y){
  const dx=x-b.x,dy=(y-b.y)/b.squash,r=Math.hypot(dx,dy);
  const gap=Math.abs(wrap(Math.atan2(dy,dx)-b.start-b.span/2))-b.span/2;
  if(gap<=0)return Math.max(b.inner-r,r-b.outer,-r*Math.sin(Math.min(-gap,Math.PI/2)))*b.squash;
  const along=r*Math.cos(gap);
  return Math.hypot(r*Math.sin(gap),along-Math.max(b.inner,Math.min(b.outer,along)))*b.squash;
}

export function footprints(sectors,root){
  return sectors.flatMap(s=>{
    const origin=s.concentric?root:s.hub;
    return (s.bands||[s]).map(({start,span,inner,outer})=>({
      x:origin.x,y:origin.y,squash:s.squash||1,start,span,inner,outer,sector:s
    }));
  });
}

function overlaps(a,b,pad){
  const distance=Math.hypot(a.x-b.x,a.y-b.y);
  if(distance>=a.outer+b.outer+pad)return false;
  if(!distance&&a.squash===b.squash){
    const gap=pad/a.squash;
    if(a.inner>=b.outer+gap||b.inner>=a.outer+gap)return false;
    return Math.abs(wrap(a.start+a.span/2-b.start-b.span/2))<(a.span+b.span)/2+gap/Math.max(a.inner,b.inner);
  }
  // Cover the candidate with polar cells. A disc around each midpoint
  // covers its entire cell, including both corners on the outer arc.
  const rows=Math.ceil((a.outer-a.inner)/(pad*3)),step=(a.outer-a.inner)/rows;
  for(let j=0;j<rows;j++){
    const r=a.inner+(j+.5)*step,cols=Math.ceil((r+step/2)*a.span/(pad*3));
    const reach=Math.hypot(step/2,(r+step/2)*a.span/(2*cols))+pad;
    for(let i=0;i<cols;i++){
      const t=a.start+a.span*(i+.5)/cols;
      if(clearance(b,a.x+r*Math.cos(t),a.y+r*a.squash*Math.sin(t))<reach)return true;
    }
  }
  return false;
}

// Try short, broad fans and narrower multi-row alternatives. Concentric
// bands can also start exactly beside an occupied arc, across the seam.
export function packSector({origin,angle,inner,pitch,squash,count,ring,wide,blocks,protectedNodes,scale,score}){
  const pad=10/scale,x=origin.x,y=origin.y;
  const limit=Math.max(inner,...blocks.map(b=>(Math.hypot(b.x-x,b.y-y)+b.outer+pad*5)/squash));
  const extent=Math.max(limit,...protectedNodes.map(n=>(Math.hypot(n.x-x,n.y-y)+n.r+pad)/squash));
  const starts=new Set([inner]);
  if(ring)for(const b of blocks)if(b.outer+pad>inner)starts.add(b.outer+pad);
  for(let r=inner+pitch;r<extent;r+=pitch)starts.add(r);
  starts.add(extent);
  let best=Infinity,result;
  for(const radius of [...starts].sort((a,b)=>a-b)){
    if((radius-inner)*scale>=best)break;
    const maxSpan=ring?tau-.001:wide?imageFan.span:Math.PI*1.04;
    let sum=0;
    for(let rows=1;rows<=count;rows++){
      const r=radius+(rows-.5)*pitch;
      sum+=r;
      if(sum*maxSpan<count*pitch)continue;
      const span=Math.min(maxSpan,(count+rows*.5)*pitch/sum);
      const outer=radius+rows*pitch;
      // Prefer a local slice, but allow a near-complete circle when
      // the outer rows are busy and the current ring is free.
      const spread=ring?Math.max(0,span-Math.PI)*pitch*1.6:0;
      const base=(radius-inner+(rows-1)*pitch*.46+spread)*scale;
      if(base>=best)continue;
      const axes=[angle];
      for(let i=1;i<=18;i++)axes.push(angle+i*Math.PI/18,angle-i*Math.PI/18);
      if(ring)for(const b of blocks){
        const extra=span/2+pad/Math.max(radius,b.inner);
        axes.push(b.start-extra,b.start+b.span+extra);
      }
      for(const axis of axes){
        let cost=base+Math.abs(wrap(axis-angle))*(ring?radius*scale*.55:72);
        if(cost>=best)continue;
        const band={x,y,inner:radius,outer,span,start:axis-span/2,squash};
        if(protectedNodes.some(n=>clearance(band,n.x,n.y)<n.r))continue;
        if(blocks.some(b=>overlaps(band,b,pad)))continue;
        const slots=[];
        let cumulative=0;
        for(let j=0;j<rows;j++){
          const d=radius+(j+.5)*pitch;
          cumulative+=d;
          const num=Math.round(count*cumulative/sum)-slots.length;
          for(let i=0;i<num;i++){
            const t=band.start+span*(i+.5)/num;
            const a=x+d*Math.cos(t),b=y+d*squash*Math.sin(t);
            slots.push({x:a,y:b});
            cost+=score(a*scale,b*scale)/count;
          }
        }
        if(cost<best){best=cost;result={slots,inner:radius,outer,start:band.start,span,squash}}
      }
      if(span<.9||rows>=Math.sqrt(count)+1)break;
    }
  }
  return result;
}
