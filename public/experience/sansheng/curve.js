// Sample in arc length so a long handle doesn't bunch copies at the other end.
export function curveSites(n){
  const [a,b,c,d]=n.points;
  function at(t){
    const u=1-t;
    return a.map((v,i)=>100*(v*u*u*u+3*b[i]*t*u*u+3*c[i]*t*t*u+d[i]*t*t*t));
  }
  const steps=256,length=[0];
  let prev=at(0);
  for(let i=1;i<=steps;i++){
    const p=at(i/steps);
    length.push(length[i-1]+Math.hypot(p[0]-prev[0],p[1]-prev[1]));
    prev=p;
  }
  let j=1;
  return Array.from({length:n.copies},(_,i)=>{
    const f=i/(n.copies-1),s=f*length[steps];
    while(j<steps&&length[j]<s)j++;
    const t=(j-1+(s-length[j-1])/(length[j]-length[j-1]||1))/steps;
    const [x,y]=at(t),p=at(Math.max(0,t-.001)),q=at(Math.min(1,t+.001));
    return {x,y,size:(n.size+f*(n.endSize-n.size))*(i%2?(n.oddSize??100)/100:1),flipY:n.alternate&&i%2===1,
      angle:n.angle+(n.follow?Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI:0)};
  });
}

export function contourPath(points,smooth){
  const p=points.map(pair=>pair.map(v=>v*100));
  if(!smooth)return 'M'+p.join('L')+'Z';
  const middle=(a,b)=>a.map((x,i)=>(x+b[i])/2);
  return 'M'+middle(p.at(-1),p[0])+p.map((v,i)=>'Q'+v+' '+middle(v,p[(i+1)%p.length])).join('')+'Z';
}

// Both contours remain editable. A clip is needed for subtraction beyond the outer edge.
export function customLayer(n){
  const a=contourPath(n.points,n.smooth);
  if(!n.combine)return {path:a,slot:1};
  const b=contourPath(n.inner,n.roundInner);
  if(n.combine==='xor')return {path:a+b,slot:1,even:true};
  if(n.combine==='union')return {path:a,slot:1,extra:b};
  return {path:a,slot:1,clip:n.combine==='cut'?'M-101 -101H101V101H-101Z'+b:b};
}
