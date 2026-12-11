// Choose a clear landing point in either well. The normal packing pass still
// handles the final bead radius and the rounded lip.
export function landingPoints(spec,samples){
  return spec.wells.map((w,well)=>{
    let best;
    for(let i=0;i<64;i++){
      const reach=Math.sqrt(i/64)*.88;
      const u=reach*Math.cos(i*2.4),v=reach*Math.sin(i*2.4);
      const x=w.x+u*w.w,y=w.y+v*w.h;
      let space=w.r===w.w&&w.r===w.h?w.r*(1-reach):Math.min(w.w*(1-Math.abs(u)),w.h*(1-Math.abs(v)));
      for(const p of samples)space=Math.min(space,Math.hypot(x-p.x,y-p.y)-p.radius);
      if(!best||space>best.space)best={well,u,v,space};
    }
    return best;
  }).sort((a,b)=>b.space-a.space);
}

// Art-directed coefficients of restitution. The energy loss on each impact
// shortens the next flight and reduces its height by the square of the ratio.
const rebound={wood:.32,stone:.27,glass:.43,ceramic:.35,earthenware:.22,metal:.39,
  pearl:.24,amber:.3,lacquer:.29,resin:.46,plastic:.52};
export function flight(material,board,height){
  const ratio=(rebound[material]??.32)*(board==='flock'?.64:1);
  const fall=Math.min(520,Math.max(300,Math.sqrt(height/4500)*1000));
  return elapsed=>{
    if(elapsed<fall){
      const t=elapsed/fall;
      return {lift:height*(1-t*t),drift:(1-t)*height*.14};
    }
    let remaining=elapsed-fall;
    for(let speed=ratio;height*speed*speed>.65;speed*=ratio){
      const duration=2*fall*speed;
      if(remaining<duration){
        const t=remaining/duration;
        return {lift:4*t*(1-t)*height*speed*speed,drift:0};
      }
      remaining-=duration;
    }
    return null;
  };
}

// A second tap rebuilds the packed layout. Carry the first bead's flight time
// across that redraw and aim it at the updated resting point.
const falling=new WeakMap();
export function toss(entry){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)falling.set(entry,{});
}
export function animateDrop(base,node,shadow,entry,board,orderScene){
  const motion=falling.get(entry);
  if(!motion||!node||!shadow)return;
  motion.start??=performance.now();
  const matrix=base.getScreenCTM(),centre=node.getScreenCTM();
  const units=Math.hypot(matrix.a,matrix.b);
  const top=centre.f+node.getBoundingClientRect().height+12;
  if(top<=0||!units)return;
  const trajectory=flight(entry.bead.material,board,top);
  const rest=node.getAttribute('transform'),clip=node.getAttribute('clip-path');
  let frame;
  function stop(){
    falling.delete(entry);
    cancelAnimationFrame(frame);
    node.setAttribute('transform',rest);
    shadow.removeAttribute('opacity');
    node.removeAttribute('data-falling');
    if(clip)node.setAttribute('clip-path',clip);
    if(node.isConnected)orderScene();
  }
  function tick(now){
    if(!node.isConnected)return;
    const pose=trajectory(Math.max(0,now-motion.start));
    if(!pose){stop();return;}
    const {lift,drift}=pose;
    node.setAttribute('transform',`translate(${-drift/units} ${-lift/units}) ${rest} rotate(${-drift*1.45})`);
    shadow.setAttribute('opacity',Math.exp(-lift/46));
    frame=requestAnimationFrame(tick);
  }
  node.setAttribute('data-falling','');
  node.removeAttribute('clip-path');
  node.parentNode.append(node);
  tick(performance.now());
  return stop;
}
