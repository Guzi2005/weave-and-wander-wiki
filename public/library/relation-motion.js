import {clearance,footprints} from './relation-packing.js';
// The arranged positions are weak anchors. Springs carry movement along
// edges, while a spatial grid limits repulsion to nearby nodes.
export function motion({nodes,root},bounds,forces){
  const orbits=bounds.links.filter(e=>e.orbit).map(({from,to})=>{
    const [part,hub]=from.partOf===to.href?[from,to]:[to,from];
    return {part,hub,x:part.x-hub.x,y:part.y-hub.y};
  });
  const free=bounds.layout==='经典'&&!bounds.sectors.length;
  const blocks=footprints(bounds.sectors.filter(s=>s.packed),root);
  const groups=new Map(),hubs=new Set();
  for(const {sector} of blocks){
    hubs.add(sector.hub);
    for(const n of sector.members)groups.set(n,sector);
  }
  const degree=new Map(nodes.map(n=>[n,0]));
  for(const {from,to} of bounds.links){
    degree.set(from,degree.get(from)+1);degree.set(to,degree.get(to)+1);
  }
  const springs=bounds.links.filter(e=>!e.orbit).map(({from:a,to:b,contact,tree})=>{
    const length=Math.hypot(a.x-b.x,a.y-b.y);
    const weight=(contact?.12:tree?.032:.009)/Math.max(1,Math.max(degree.get(a),degree.get(b))/12);
    return {a,b,length,weight};
  });
  let held,anchors=bounds.anchors;
  for(const n of nodes){
    n.vx=n.vy=0;
    n.homeX=n.x;n.homeY=n.y;
  }
  function drag(n,x,y){
    anchors=null;
    for(const node of nodes)node.rest=null;
    held=n;
    n.px=x;n.py=y;n.vx=n.vy=0;
  }
  function release(){
    if(held&&held!==root&&free&&!orbits.some(e=>e.part===held)){
      held.homeX=held.px;held.homeY=held.py;
    }
    held=null;
  }
  function step(){
    let speed=0,cell=80;
    for(const n of nodes){
      const pull=(anchors&&n.rest?.009:free?.018:.065)*forces.center;
      n.vx+=(n.homeX-n.px)*pull;n.vy+=(n.homeY-n.py)*pull;
      n.rx=n.textWidth?n.textWidth/2:n.r;
      n.ry=n.textHeight?n.textHeight/2:n.r;
      cell=Math.max(cell,2.6*Math.max(n.rx,n.ry)+24);
    }
    // In small free layouts a weak, longer-range force also reaches
    // siblings that are not connected by a spring.
    if(free&&nodes.length<100){
      for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
        const a=nodes[i],b=nodes[j],dx=a.px-b.px,dy=a.py-b.py;
        const d2=dx*dx+dy*dy+900;
        const k=forces.repel*12000/(d2*Math.sqrt(d2));
        a.vx+=dx*k;a.vy+=dy*k;b.vx-=dx*k;b.vy-=dy*k;
      }
    }
    for(const {a,b,length,weight} of springs){
      const dx=b.px-a.px,dy=b.py-a.py,d=Math.hypot(dx,dy)||1;
      const f=(d-length)*weight*forces.link/d;
      const ax=f*dx,ay=f*dy;
      a.vx+=ax;b.vx-=ax;a.vy+=ay;b.vy-=ay;
    }
    for(const {part,hub,x,y} of orbits){
      const ax=(hub.px+x-part.px)*.16,ay=(hub.py+y-part.py)*.16;
      part.vx+=ax;part.vy+=ay;
      hub.vx-=ax*.2;hub.vy-=ay*.2;
    }
    // Reserved wedges repel outsiders even in the gaps between rows.
    // Resolve along the nearest boundary normal, leaving distant nodes pinned.
    for(const n of nodes){
      if(n===root||n===held||groups.has(n)||hubs.has(n)||bounds.fixed?.has(n.href))continue;
      const x=n.px+(n.shift||0),y=n.py;
      for(const block of blocks){
        const pad=Math.max(n.rx,n.ry)+5;
        if(Math.abs(x-block.x)>block.outer+pad||Math.abs(y-block.y)>block.outer+pad)continue;
        const d=clearance(block,x,y);
        if(d>=pad)continue;
        if(anchors?.delete(n.href))n.rest??={x:n.x,y:n.y};
        const dx=clearance(block,x+1,y)-clearance(block,x-1,y);
        const dy=clearance(block,x,y+1)-clearance(block,x,y-1);
        const push=(pad-d)*.38/Math.max(.01,Math.hypot(dx,dy));
        n.vx+=dx*push;n.vy+=dy*push;
      }
    }
    const grid=new Map();
    for(const n of nodes){
      const x=n.px+(n.shift||0),gx=Math.floor(x/cell),gy=Math.floor(n.py/cell);
      for(let i=gx-1;i<=gx+1;i++)for(let j=gy-1;j<=gy+1;j++){
        const nearby=grid.get(i+','+j);
        if(!nearby)continue;
        for(const q of nearby){
          const dx=x-q.px-(q.shift||0),dy=n.py-q.py;
          const same=groups.has(n)&&groups.get(n)===groups.get(q);
          const gap=(same?2:9)*forces.repel;
          const rx=n.rx+q.rx+gap,ry=n.ry+q.ry+gap;
          const words=n.textWidth||q.textWidth;
          const d=words?Math.max(Math.abs(dx/rx),Math.abs(dy/ry)):Math.hypot(dx/rx,dy/ry);
          if(d>=(same?1:1.3))continue;
          // A collision releases only the neighbour in its path. The
          // clicked node stays pinned and unaffected branches stay still.
          if(anchors&&d<1){
            const a=anchors.has(n.href),b=anchors.has(q.href);
            if(a!==b){
              const neighbour=a?n:q;
              if(!bounds.fixed.has(neighbour.href)){
                anchors.delete(neighbour.href);
                neighbour.rest??={x:neighbour.x,y:neighbour.y};
              }
            }
          }
          const k=(Math.max(0,1-d)*.24+(1.3-d)*.022*forces.repel);
          let ax=d?dx/d*k:rx*k,ay=d?dy/d*k:0;
          if(words&&d<1){
            if(rx-Math.abs(dx)<ry-Math.abs(dy)){ay=0;ax=(Math.sign(dx)||1)*(rx-Math.abs(dx))*.32}
            else{ax=0;ay=(Math.sign(dy)||1)*(ry-Math.abs(dy))*.32}
          }
          n.vx+=ax;q.vx-=ax;n.vy+=ay;q.vy-=ay;
        }
      }
      const key=gx+','+gy;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(n);
    }
    for(const n of nodes){
      if(n===held)continue;
      if(anchors?.has(n.href)){n.vx=n.vy=0;continue}
      const damping=.79/Math.max(1,Math.hypot(n.vx,n.vy)/24);
      if(n===root){
        n.vx=(n.x-n.px)*.22;n.vy=(n.y-n.py)*.22;
      }else{
        n.vx*=damping;n.vy*=damping;
      }
      if(groups.has(n)||hubs.has(n)){
        // Bound local relaxation so a spring cannot pull a member into
        // the next wedge. Dragged members ease back on release.
        const slack=hubs.has(n)?0:5/(bounds.view?.scale||1);
        const clamp=(d,v)=>Math.max(-24,Math.min(24,Math.max(d-slack,Math.min(d+slack,v))));
        n.vx=clamp(n.x-n.px,n.vx);n.vy=clamp(n.y-n.py,n.vy);
      }else if(anchors&&bounds.view&&!n.compact&&!n.rest){
        const {x,y,width,height,scale}=bounds.view;
        const px=x+n.x*scale,py=y+n.y*scale;
        if(px>0&&px<width&&py>0&&py<height){
          n.vx=Math.min((width-x-6)/scale-n.rx-n.px,Math.max((6-x)/scale+n.rx-n.px,n.vx));
          n.vy=Math.min((height-y-6)/scale-n.ry-n.py,Math.max((6-y)/scale+n.ry-n.py,n.vy));
        }
      }
      n.px+=n.vx;n.py+=n.vy;
      speed=Math.max(speed,Math.abs(n.vx),Math.abs(n.vy));
    }
    return speed;
  }
  return {step,drag,release};
}
