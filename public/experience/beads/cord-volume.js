// All distances are in the same units as the centreline. Each segment sweeps
// a circular cross-section in 3D. Intersections use the cylinder and both
// spherical caps, so a turn towards the camera retains a round silhouette.
const tau=2*Math.PI,clamp=t=>Math.max(0,Math.min(1,t));
export function cordGeometry(material,length,diameter,at,emit,closed=true,detail=1){
  const count=Math.max(2,Math.round(length/diameter));
  const curve=(n,radius,point)=>{
    let a=point(0);
    for(let i=1;i<=n;i++){
      const b=point(i/n);
      emit(a,b,radius);a=b;
    }
  };
  // at(t,side,up) transports the cross section in the local strand frame.
  if(material==='silver'&&detail>.3){
    const links=Math.min(1200,Math.max(2,2*Math.round(count/2.34)));
    for(let i=0;i<links;i++){
      const tilt=.44+(i%2)*Math.PI/2;
      curve(detail>1?42:18,diameter*.108,t=>{
        const v=diameter*.39*Math.sin(t*tau);
        const u=i+.74*Math.cos(t*tau);
        return at(closed?u/links:(u+.74)/(links+.48),v*Math.cos(tilt),v*Math.sin(tilt));
      });
    }
    return;
  }
  const fibre=material==='silk'||material==='waxed';
  if(!fibre||detail<.3){
    curve(closed?192:72,diameter*.5,t=>at(t,0,0));
    return;
  }
  const silk=material==='silk',plies=silk?5:3,turns=Math.max(1,Math.round(count/(silk?2.5:3.6)));
  const filaments=detail>1?7:1;
  for(let j=0;j<plies;j++)for(let k=0;k<filaments;k++){
    const offset=diameter*(silk?.31:.247),radius=diameter*(silk?.19:.253);
    curve(Math.min(4800,Math.max(closed?192:64,turns*(detail>1?56:15))),radius*(filaments===1?1:k?.37:.54),t=>{
      const a=tau*(j/plies+t*turns),b=tau*(k/6-t*turns*2);
      const r=k?radius*.64:0;
      return at(t,offset*Math.cos(a)+r*Math.cos(b),offset*Math.sin(a)+r*Math.sin(b));
    });
  }
}

function surface(out,i,mat,nx,ny,nz,tx,ty,tz,grain,strong){
  const key=clamp(-.51*nx-.63*ny+.585*nz),rim=(1-nz)**3;
  const rx=2*nx*nz,ry=2*ny*nz,rz=2*nz*nz-1;
  // Two area lights and a black flag reflected in the polished surface.
  const strip=Math.exp(-((ry+.42*rx+.51)**2)*65)*clamp(1+rz);
  const edge=Math.exp(-((rx-.34*ry-.73)**2)*96)*clamp(1+.6*rz);
  const sky=.19+.5*clamp(-ry+.3)+.24*clamp(.5+rz);
  const flag=.58*Math.exp(-((ry-.38*rx-.32)**2)*34);
  let r,g,b;
  if(mat==='silver'){
    const v=255*clamp(sky-flag+.83*strip+.62*edge+.18*rim);
    r=v*.965;g=v;b=v*1.02+4;
  }else if(mat==='silk'||mat==='waxed'){
    const silk=mat==='silk';
    const half=-.32*tx-.38*ty+.868*tz;
    const sheen=Math.exp(-half*half*14)*key**2;
    const light=(strong?.27:.39)+key*(strong?.93:.72)+.13*nz+grain*.18;
    const highlight=(silk?65:22)*sheen+(silk?28:13)*strip+13*rim;
    r=(silk?178:94)*light+highlight;g=(silk?32:57)*light+highlight*.8;b=(silk?45:36)*light+highlight*.67;
  }else{
    const clear=mat==='crystal',eta=1/(clear?1.49:1.44);
    const bend=Math.sqrt(1-eta*eta*(1-nz*nz))-eta*nz;
    const path=2*Math.sqrt(1-eta*eta*(1-nz*nz));
    const transmitted=clamp(.8+.31*ny*bend*path-.25*rim);
    const fresnel=.04+.96*(1-nz)**5;
    const gloss=(1-fresnel)*transmitted+fresnel*sky+strip*.48+edge*.36;
    const v=gloss*(clear?236:218)-(clear?72:44)*flag+(clear?4:19)*grain;
    r=v-(clear?26:4);g=v-(clear?12:24);b=v+(clear?5:-53);
  }
  out[i]=r;out[i+1]=g;out[i+2]=b;out[i+3]=255;
}

export function cordRaster(width,height,material,strong=false){
  const rgba=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height).fill(-Infinity);
  function segment(a,b,r){
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    const xy=dx*dx+dy*dy,len2=xy+dz*dz;
    if(len2<1e-10)return;
    const len=Math.sqrt(len2),slant=len/Math.sqrt(Math.max(1e-10,xy));
    const x0=Math.max(0,Math.floor(Math.min(a.x,b.x)-r)),x1=Math.min(width-1,Math.ceil(Math.max(a.x,b.x)+r));
    const y0=Math.max(0,Math.floor(Math.min(a.y,b.y)-r)),y1=Math.min(height-1,Math.ceil(Math.max(a.y,b.y)+r));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      let vx=x+.5-a.x,vy=y+.5-a.y;
      const axis=clamp((vx*dx+vy*dy)/(xy||1)),ex=vx-axis*dx,ey=vy-axis*dy;
      const distance=Math.sqrt(ex*ex+ey*ey);
      // Pixel coverage of the projected tube, including both caps. For a
      // subpixel thread sample the surface inside its footprint.
      const coverage=Math.min(1,2*r,r+.5-distance);
      if(coverage<=0)continue;
      if(distance>r*.98){
        const pull=1-r*.98/distance;
        vx-=pull*ex;vy-=pull*ey;
      }
      const t=(vx*dx+vy*dy)/(xy||1);
      const u=vx-t*dx,v=vy-t*dy,rr=r*r-u*u-v*v;
      if(rr<0)continue;
      const z=t*dz+Math.sqrt(rr)*slant;
      const foot=xy<1e-10?Number(dz>0):clamp(t+(z-t*dz)*dz/len2);
      const X=vx-foot*dx,Y=vy-foot*dy,Z2=r*r-X*X-Y*Y;
      if(Z2<0)continue;
      const Z=Math.sqrt(Z2),hit=a.z+foot*dz+Z,i=y*width+x;
      const alpha=Math.max(rgba[4*i+3],255*coverage);
      if(hit<=depth[i]){rgba[4*i+3]=alpha;continue;}
      depth[i]=hit;
      const noise=((Math.imul(x,2891336453)^Math.imul(y,747796405))>>>0)/4294967296-.5;
      surface(rgba,4*i,material,X/r,Y/r,Z/r,dx/len,dy/len,dz/len,noise,strong);
      rgba[4*i+3]=alpha;
    }
  }
  return {rgba,depth,segment,width,height};
}

// A macro photograph's field of view, independent of the editor zoom.
// Project the sweep onto the tabletop from a small area of light directions.
export function cordSwatch(material,width=288,height=176){
  const tile=cordRaster(width,height,material),d=height*.148;
  // A loose loop on the work surface. The returning end rises by one cord
  // diameter at the crossing. Resample by distance for uniform link pitch.
  const knots=[[.09,.83,0],[.31,.61,0],[.69,.45,0],[.78,.26,0],[.57,.16,0],
    [.26,.32,.12],[.21,.56,1.1],[.53,.74,.16],[.9,.56,0]];
  const path=[],distance=[0];
  for(let j=0;j<=192;j++){
    const u=j*(knots.length-1)/192,i=Math.min(knots.length-2,Math.floor(u)),t=u-i;
    const xyz=knots[i].map((b,k)=>{
      const a=knots[Math.max(0,i-1)][k],c=knots[i+1][k],e=knots[Math.min(i+2,knots.length-1)][k];
      return (b+.5*t*(c-a+t*(2*a-5*b+4*c-e+t*(3*(b-c)+e-a))))*[width,height,d][k];
    });
    if(j)distance.push(distance[j-1]+Math.hypot(...xyz.map((v,k)=>v-path[j-1][k])));
    path.push(xyz);
  }
  const length=distance.at(-1);
  const point=(t,side,up)=>{
    let lo=0,hi=path.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(distance[mid]<t*length)lo=mid;else hi=mid;
    }
    const a=path[lo],b=path[hi],f=(t*length-distance[lo])/(distance[hi]-distance[lo]);
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],run=Math.hypot(dx,dy),len=distance[hi]-distance[lo];
    const along=f-up*dz/(len*run);
    return {x:a[0]+dx*along-dy/run*side,y:a[1]+dy*along+dx/run*side,z:d*.51+a[2]+f*dz+up*run/len};
  };
  cordGeometry(material,length,d,point,tile.segment,false,2);
  const shade=new Uint16Array(width*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const z=tile.depth[y*width+x];
    if(!Number.isFinite(z))continue;
    for(let j=0;j<16;j++){
      const a=j*2.4,r=.38*Math.sqrt(j/16);
      const u=x+Math.round(z*(.25+Math.sin(a)*r)),v=y+Math.round(z*(.36+Math.cos(a)*r));
      if(u>=0&&u<width&&v>=0&&v<height)shade[v*width+u]|=1<<j;
    }
  }
  const {rgba}=tile;
  for(let i=0;i<shade.length;i++){
    let bits=shade[i],amount=0;
    while(bits){bits&=bits-1;amount++;}
    const a=rgba[4*i+3]/255*(material==='crystal'?.86:1);
    const shadow=(1-a)*amount*.019,alpha=a+shadow;
    if(!alpha)continue;
    for(let c=0;c<3;c++)rgba[4*i+c]=(rgba[4*i+c]*a+shadow*30)/alpha;
    rgba[4*i+3]=alpha*255;
  }
  return rgba;
}
