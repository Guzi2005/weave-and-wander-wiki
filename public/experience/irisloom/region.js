// Corners are clockwise from the upper left, in source-image coordinates.
export const rectangle = (x=0,y=0,w=1,h=1)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
export function validRegion(points){
  return Array.isArray(points)&&points.length===4&&Array.from(points).every(p=>
    Array.isArray(p)&&p.length===2&&Array.from(p).every(n=>Number.isFinite(n)&&n>=0&&n<=1))&&
    points.every(([x,y],i)=>{
      const [a,b]=points[(i+1)%4],[c,d]=points[(i+2)%4];
      return (a-x)*(d-y)-(b-y)*(c-x)>1e-8;
    });
}

// Interpolate first down the two edges, then along each scanline. Keep the
// original sampling pitch along the stripe axis, even for a very narrow crop.
export function rectify(source,points,vertical){
  if(!validRegion(points))throw Error('取样区域过小或边线交叉。');
  const [a,b,c,d]=points.map(([x,y])=>[x*source.width,y*source.height]);
  const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  const width=Math.max(1,Math.min(vertical?10000:640,Math.round(Math.max(distance(a,b),distance(d,c)))));
  const height=Math.max(1,Math.min(vertical?640:10000,Math.round(Math.max(distance(a,d),distance(b,c)))));
  const data=new Uint8ClampedArray(width*height*4);
  const input=new Uint32Array(source.data.buffer,source.data.byteOffset,source.width*source.height);
  const output=new Uint32Array(data.buffer);
  for(let row=0;row<height;row++){
    const v=(row+.5)/height;
    const left=a[0]+v*(d[0]-a[0]),top=a[1]+v*(d[1]-a[1]);
    const dx=(b[0]+v*(c[0]-b[0])-left)/width,dy=(b[1]+v*(c[1]-b[1])-top)/width;
    for(let col=0;col<width;col++){
      const x=Math.min(source.width-1,Math.floor(left+(col+.5)*dx));
      const y=Math.min(source.height-1,Math.floor(top+(col+.5)*dy));
      output[row*width+col]=input[y*source.width+x];
    }
  }
  return {width,height,data};
}

// Keep the other bands in proportion, including repeated occurrences of one hue.
export function withShare(stripes,index,percent){
  if(!Number.isFinite(percent)||percent<=0||percent>=100||stripes.length<2)throw Error('占比必须大于 0 且小于 100%。');
  const rest=stripes.reduce((sum,band,i)=>i===index?sum:sum+band.weight,0);
  return stripes.map(({color,weight},i)=>({color,weight:i===index?percent:weight/rest*(100-percent)}));
}

export function validLine(points){
  return Array.isArray(points)&&points.length===2&&Array.from(points).every(p=>
    Array.isArray(p)&&p.length===2&&Array.from(p).every(n=>Number.isFinite(n)&&n>=0&&n<=1))&&
    points[0].some((v,i)=>v!==points[1][i]);
}

// Walk one pixel at a time on the dominant axis. Interpolating integer
// coordinates symmetrically makes the reverse traversal exactly reversible.
export function sampleLine(source,points,vertical){
  if(!validLine(points))throw Error('请拉出一条取样线。');
  const [[x,y],[u,v]]=points.map(([a,b])=>[
    Math.min(source.width-1,Math.floor(a*source.width)),
    Math.min(source.height-1,Math.floor(b*source.height))
  ]);
  const steps=Math.max(Math.abs(u-x),Math.abs(v-y)),length=steps+1;
  const data=new Uint8ClampedArray(length*4);
  for(let i=0;i<length;i++){
    const col=steps?Math.round((x*(steps-i)+u*i)/steps):x;
    const row=steps?Math.round((y*(steps-i)+v*i)/steps):y;
    const offset=(row*source.width+col)*4;
    data.set(source.data.subarray(offset,offset+4),i*4);
  }
  return {width:vertical?length:1,height:vertical?1:length,data};
}

// Translate both ends by the same distance. Project onto the edge normal
// in screen space so dragging a sloping edge preserves its angle.
export function moveEdge(region,index,dx,dy,width,height){
  const other=(index+1)%4;
  const [a,b]=region[index],[c,d]=region[other];
  const nx=(d-b)*height,ny=(a-c)*width;
  const distance=(dx*width*nx+dy*height*ny)/(nx*nx+ny*ny);
  const sx=distance*nx/width,sy=distance*ny/height;
  const shifted=t=>region.map(([x,y],i)=>i===index||i===other?[x+sx*t,y+sy*t]:[x,y]);
  // Leave enough room to grab the edge again, even after overshooting.
  const gap=points=>Math.min(...points.filter((_,i)=>i!==index&&i!==other).map(([x,y])=>
    Math.abs((x-points[index][0])*width*nx+(y-points[index][1])*height*ny)/Math.hypot(nx,ny)));
  const minimum=Math.min(2,gap(region));
  const fits=points=>validRegion(points)&&gap(points)>=minimum;
  const next=shifted(1);
  if(fits(next))return next;
  let lo=0,hi=1;
  for(let i=0;i<20;i++){
    const mid=(lo+hi)/2;
    if(fits(shifted(mid)))lo=mid;else hi=mid;
  }
  return shifted(lo);
}

// A box uses the segment joining the midpoints of its opposing edges.
export function centerLine(region,vertical){
  const middle=(i,j)=>region[i].map((p,k)=>(p+region[j][k])/2);
  return vertical?[middle(0,3),middle(1,2)]:[middle(0,1),middle(3,2)];
}

// Project in image pixels, since normalized distances distort oblique lines.
export function linePosition([[a,b],[c,d]],[x,y],width,height){
  const dx=(c-a)*width,dy=(d-b)*height;
  const t=((x-a)*width*dx+(y-b)*height*dy)/(dx*dx+dy*dy);
  return Math.max(0,Math.min(1,t));
}

export function translateSelection(points,dx,dy){
  const delta=(i,d)=>{
    const values=points.map(p=>p[i]);
    return Math.max(-Math.min(...values),Math.min(1-Math.max(...values),d));
  };
  const x=delta(0,dx),y=delta(1,dy);
  return points.map(([a,b])=>[a+x,b+y]);
}
