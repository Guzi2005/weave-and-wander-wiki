// Track widths are relative within each third. Moving a seam preserves the
// rhythm inside the region, including asymmetric left and right cell counts.
export function readTracks(t,nx,ny){
  const check=ok=>{if(!ok)throw Error('变格参数无效')};
  const axis=(a,n)=>{
    check(Array.isArray(a)&&a.length===n&&Array.from(a).every(v=>Number.isFinite(v)&&v>=.01&&v<=1000));
    return [...a];
  };
  const breaks=(a,n)=>{
    check(Array.isArray(a)&&a.length===2&&a.every(Number.isInteger)&&a[0]>0&&a[1]<n&&a[0]<a[1]);
    return [...a];
  };
  check(t&&Array.isArray(t.boxes)&&t.boxes.length===nx*ny);
  const boxes=Array.from(t.boxes,b=>{
    if(b===null)return null;
    check(Array.isArray(b)&&b.length===4&&Array.from(b).every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&b[0]<b[2]&&b[1]<b[3]);
    return [...b];
  });
  return {x:axis(t.x,nx),y:axis(t.y,ny),cx:breaks(t.cx,nx),cy:breaks(t.cy,ny),boxes};
}
export function positions(weights,cuts,seams,length){
  const starts=[0,...cuts,weights.length],stops=[0,...seams,1],out=[0];
  for(let k=0;k<3;k++){
    const a=starts[k],b=starts[k+1],total=weights.slice(a,b).reduce((s,n)=>s+n,0);
    let sum=0;
    for(let i=a;i<b;i++){
      sum+=weights[i];
      out.push(length*(stops[k]+(stops[k+1]-stops[k])*sum/total));
    }
  }
  return out;
}
export function regularTracks(nx,ny){
  const cuts=n=>[Math.round(n/3),n-Math.round(n/3)];
  return {cx:cuts(nx),cy:cuts(ny),x:Array(nx).fill(1),y:Array(ny).fill(1),boxes:Array(nx*ny).fill(null)};
}
