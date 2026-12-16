// Map the unit rectangle back into the photographed quadrilateral with a single
// homography. Coordinates are measured at pixel edges, not pixel centres.
export function projection(points) {
  if(points.length!==4 || !points.every(([x,y],i)=>{
    const [u,v]=points[(i+1)%4], [a,b]=points[(i+2)%4];
    return (u-x)*(b-v)-(v-y)*(a-u)>1;
  })) throw new Error('请按左上、右上、右下、左下的顺序放置锚点，边线不能交叉。');
  const [[x,y],[u,v],[a,b],[p,q]]=points;
  const dx=x-u+a-p, dy=y-v+b-q;
  const det=(u-a)*(q-b)-(p-a)*(v-b);
  const g=(dx*(q-b)-dy*(p-a))/det, h=(dy*(u-a)-dx*(v-b))/det;
  return [u-x+g*u,p-x+h*p,x,v-y+g*v,q-y+h*q,y,g,h];
}

// A fractional linear remap keeps both endpoints fixed. Positive values
// sample more densely toward the bottom/right, enlarging that end.
function perspectiveAxis(size, amount = 0) {
  const ratio = 2 ** (Math.max(-50, Math.min(50, amount)) / 50);
  return Float64Array.from({length:size}, (_, index) => {
    const t = (index + .5) / size;
    return t * ratio / (1 + (ratio - 1) * t);
  });
}

export function transformCover(source, anchors, options, limit) {
  const [a,b,c,d,e,f,g,h]=projection(anchors);
  const edge=(i,j)=>Math.hypot(anchors[i][0]-anchors[j][0],anchors[i][1]-anchors[j][1]);
  const xs=anchors.map(p=>p[0]), ys=anchors.map(p=>p[1]);
  const left=Math.min(...xs), top=Math.min(...ys);
  const w=options.rectify?Math.max(edge(0,1),edge(2,3)):Math.max(...xs)-left;
  const height=options.rectify?Math.max(edge(0,3),edge(1,2)):Math.max(...ys)-top;
  // Stretch the output rectangle while sampling the entire original selection.
  const outputWidth = w * (options.stretchX ?? 100) / 100;
  const outputHeight = height * (options.stretchY ?? 100) / 100;
  const scale = Math.min(1, limit / Math.max(outputWidth, outputHeight));
  const result = new ImageData(Math.max(1, Math.round(outputWidth * scale)), Math.max(1, Math.round(outputHeight * scale)));
  const {data,width:sw,height:sh}=source;
  const {data:out,width:ow,height:oh}=result;
  const contrast=1+options.contrast/100, saturation=1+options.saturation/100;
  const offset=127.5*(1-contrast)+options.brightness*2.55;
  const warmth=options.warmth;
  const columns = perspectiveAxis(ow, options.rectify ? options.perspectiveX : 0);
  const rows = perspectiveAxis(oh, options.rectify ? options.perspectiveY : 0);
  for(let j=0;j<oh;j++){
    const v=rows[j];
    for(let i=0;i<ow;i++){
      const u=columns[i], denom=g*u+h*v+1;
      const x=options.rectify?(a*u+b*v+c)/denom:left+u*w;
      const y=options.rectify?(d*u+e*v+f)/denom:top+v*height;
      if(!options.rectify && anchors.some(([px,py],k)=>{
        const [nx,ny]=anchors[(k+1)%4];
        return (nx-px)*(y-py)<(ny-py)*(x-px);
      })) continue;
      const sx=Math.max(0,Math.min(sw-1,x-.5)), sy=Math.max(0,Math.min(sh-1,y-.5));
      const ix=Math.floor(sx), iy=Math.floor(sy), fx=sx-ix, fy=sy-iy;
      const lt=(iy*sw+ix)*4, rt=ix<sw-1?lt+4:lt, next=iy<sh-1?sw*4:0;
      const pos=(j*ow+i)*4;
      for(let k=0;k<4;k++){
        out[pos+k]=(data[lt+k]*(1-fx)+data[rt+k]*fx)*(1-fy)+(data[lt+next+k]*(1-fx)+data[rt+next+k]*fx)*fy;
      }
      const gray=.2126*out[pos]+.7152*out[pos+1]+.0722*out[pos+2];
      for(let k=0;k<3;k++)out[pos+k]=(gray+(out[pos+k]-gray)*saturation)*contrast+offset+warmth*(1-k);
    }
  }
  return result;
}
