import {MAX_BEADS,MAX_LENGTH,minimumLength,strandLayout,cordPoint} from './model.js';
import {beadWidth} from './mesh.js';
import {onTrack} from './recess.js';

const turn=2*Math.PI;
const angleDistance=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

// Sample the visible cord in screen space so hit distances remain meaningful edge-on.
function projectedArc({pitch,mode,track},layout){
  const height=layout.positions.at(-1).height;
  return Array.from({length:129},(_,i)=>{
    if(!track){
      const p=cordPoint(turn*i/128,pitch,mode);
      p.y-=height*Math.sin(pitch)*p.magnification/layout.radius;
      return p;
    }
    const p=onTrack(cordPoint(turn*i/128,0,mode),layout.radius,track,pitch,height);
    return {x:p.x/layout.radius,y:p.y/layout.radius};
  });
}

function nearestOnArc(arc,point,radius){
  const px=point.x/radius,py=point.y/radius;
  let best=Infinity,angle=0;
  for(let i=1;i<arc.length;i++){
    const a=arc[i-1],b=arc[i],dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy)));
    const d=Math.hypot(px-a.x-t*dx,py-a.y-t*dy);
    if(d<best){best=d;angle=turn*(i-1+t)/(arc.length-1);}
  }
  return {distance:best*radius,angle};
}

// Work from a fixed order for the whole gesture: displaced neighbours must not
// become moving hit targets. Each candidate is the centre in its final layout.
export function preparePlacement(strand,bead,from,view){
  const rest=strand.beads.filter((_,i)=>i!==from);
  const ids=strand.beads.map((_,i)=>i).filter(i=>i!==from);
  const full=[...rest,bead], length=Math.max(strand.length,minimumLength(full));
  if(full.length>MAX_BEADS||length>MAX_LENGTH)return null;
  const layout=strandLayout({...strand,beads:full,length},view);
  const width=b=>beadWidth(b)*b.size;
  const circumference=length*10,gap=(circumference-full.reduce((s,b)=>s+width(b),0))/full.length;
  const angles=[view.yaw];
  let centre=rest.length?(width(bead)-width(rest[0]))/2:0;
  for(const neighbour of rest){
    centre+=width(neighbour)+gap;
    angles.push(view.yaw+turn*centre/circumference);
  }
  const arc=projectedArc(view,layout);
  const freeRadius=strandLayout({...strand,beads:rest},view).radius;
  return {
    scale:layout.positions.at(-1).scale,
    locate(point,tolerance,previous=-1){
      // A large first bead can resize the fitted ring under a stationary pointer.
      let nearest=nearestOnArc(arc,point,freeRadius);
      if(previous>=0 && Math.abs(layout.radius-freeRadius)>.01){
        const snapped=nearestOnArc(arc,point,layout.radius);
        if(snapped.distance<nearest.distance)nearest=snapped;
      }
      if(nearest.distance>tolerance*(previous<0?1:1.35))return null;
      const {angle}=nearest;
      if(!rest.length)return {slot:0,yaw:angle,distance:nearest.distance};
      let slot=0;
      for(let i=1;i<angles.length;i++)if(angleDistance(angle,angles[i])<angleDistance(angle,angles[slot]))slot=i;
      if(previous>=0&&angleDistance(angle,angles[previous])<=angleDistance(angle,angles[slot])+Math.min(.04,1/angles.length))slot=previous;
      return {slot,yaw:view.yaw,distance:nearest.distance};
    },
    at(slot){
      const beads=rest.slice(),order=ids.slice();
      if(slot>=0){beads.splice(slot,0,bead);order.splice(slot,0,from);}
      return {strand:{...strand,beads,length:slot<0?strand.length:length},order};
    },
  };
}
