import {Vector3} from '../../vendor/three/build/three.module.js';

// The wearer uses a six-centimetre reference neck radius. Lace is drawn
// expanded on the grid, so use its assembled pitch for physical lengths.
export function collarLoop(d,g,profile,radius,scale){
  const top=Math.min(...g.beads.map(p=>p.row));
  const row=g.beads.filter(p=>p.row===top);
  const left=Math.min(...row.map(p=>p.x)),right=Math.max(...row.map(p=>p.x));
  if(!(right>left))return null;
  const center=(left+right)/2,half=(right-left)/2;
  const cm=radius/6*scale,cordLength=(d.cordLength??15)*cm;
  const frontShare=.39+((d.grid==='lace'?226:278)-(d.arc??(d.grid==='lace'?226:278)))/1100;
  const beadPitch=d.size*cm/10*(d.grid==='lace'?1.48/2.4:1);
  const shoulder=.435,clearance=Math.max(.008,beadPitch*1.25);
  const surface=(a,y)=>profile?.(a,y)??radius;
  // Trace both halves from the sternum over opposite shoulders to one knot.
  // Narrow the angular sweep below the shoulder to avoid following the sleeves.
  function trace(side,drop){
    const points=[],distances=[];
    let length=0;
    for(let i=0;i<=128;i++){
      const t=i*Math.PI/128,c=Math.cos(t),s=Math.sin(t);
      const y=shoulder-c*c*(c>0 ? .035+frontShare*drop : (1-frontShare)*drop);
      const width=surface(side*Math.PI/2,shoulder)+.028*Math.abs(c);
      const a=side*Math.atan2(s*width,c*surface(c>0?0:Math.PI,y));
      const r=surface(a,y)+clearance+.005*Math.max(0,-c)**8;
      const p=new Vector3(Math.sin(a)*r,y,Math.cos(a)*r);
      if(i)length+=p.distanceTo(points[i-1]);
      distances.push(length);points.push(p);
    }
    function at(value){
      let lo=0,hi=points.length-1;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(distances[mid]<value)lo=mid;else hi=mid;
      }
      return points[lo].clone().lerp(points[hi],(value-distances[lo])/(distances[hi]-distances[lo]||1));
    }
    return {at,length};
  }
  const paths=drop=>[-1,1].map(side=>trace(side,drop));
  const longest=pair=>Math.max(...pair.map(p=>p.length));
  const shortest=longest(paths(0));
  // Leave the tails free after tying. A too-small loop must still clear the neck.
  const budget=Math.max(shortest,half*beadPitch+cordLength*.86);
  let lo=0,hi=Math.min(1.25,budget);
  for(let i=0;i<15;i++){
    const drop=(lo+hi)/2;
    if(longest(paths(drop))>budget)hi=drop;else lo=drop;
  }
  const pair=paths(lo);
  const span=Math.min(Math.min(...pair.map(p=>p.length))*.97,Math.max(half*beadPitch,budget-cordLength*.86));
  return {
    cordLength,knotY:shoulder-(1-frontShare)*lo,unit:span/half,
    anchor(x){
      const q=(x-center)/half;
      return pair[q<0?0:1].at(Math.min(1,Math.abs(q))*span);
    },
    cord(start,side){
      const path=pair[side<0?0:1];
      const pieces=Math.max(12,Math.ceil((path.length-span)/.008));
      return Array.from({length:pieces+1},(_,i)=>i?path.at(span+(path.length-span)*i/pieces):start.clone());
    }
  };
}
