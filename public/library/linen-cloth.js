// Position-based cloth. Each vertex has an independent velocity. Pins are
// actual sewn edges. Warp/weft, bias and two-hop flexion have separate compliance.
const {abs,sqrt,min,max,hypot}=Math;
export function fabric(p,cols,rows,{pin,rest,contact,wrap=false,bend=.16}){
  const previous=p.slice(),w=new Float32Array(cols*rows);
  const links=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)w[y*cols+x]=pin(x,y)?0:1;
  function link(x,y,dx,dy,k){
    if(y+dy>=rows||(!wrap&&(x+dx>=cols||x+dx<0)))return;
    const a=y*cols+x,b=(y+dy)*cols+(x+dx+cols)%cols,m=w[a]+w[b];
    if(!m)return;
    const i=a*3,j=b*3;
    const d=hypot(p[i]-p[j],p[i+1]-p[j+1],p[i+2]-p[j+2]);
    links.push(i,j,rest?.(x,y,dx,dy,d)??d,k*w[a]/m,k*w[b]/m);
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    link(x,y,1,0,.93);link(x,y,0,1,.98);
    link(x,y,1,1,.40);link(x,y,-1,1,.40);
    link(x,y,2,0,bend);link(x,y,0,2,bend);
  }
  const e=new Float64Array(links);
  function advance(dt,ax=0,az=0,iterations=6,damping=.952){
    for(let a=0,i=0;a<w.length;a++,i+=3){
      if(!w[a])continue;
      for(let c=0;c<3;c++){
        const now=p[i+c],acc=c===1?-9.81:c===0?ax:az;
        p[i+c]+=damping*(now-previous[i+c])+dt*dt*acc;
        previous[i+c]=now;
      }
    }
    for(let pass=0;pass<iterations;pass++){
      const step=pass%2?-5:5;
      for(let k=step>0?0:e.length-5;k>=0&&k<e.length;k+=step){
        const a=e[k],b=e[k+1];
        const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2];
        const strain=1-e[k+2]/sqrt(x*x+y*y+z*z+1e-16);
        const da=strain*e[k+3],db=strain*e[k+4];
        p[a]-=x*da;p[a+1]-=y*da;p[a+2]-=z*da;
        p[b]+=x*db;p[b+1]+=y*db;p[b+2]+=z*db;
      }
      if(contact)for(let a=0;a<w.length;a++)if(w[a])contact(p,a*3,a);
    }
  }
  return advance;
}

// Run a coarse cloth mesh over a settled garment. Its rest metric comes
// from the draped GLB, never from a photograph. Contact with the arm limits
// inward travel and the sewn shoulder and cuff stay fixed during a turn.
export function movingLinen(mesh){
  const geo=mesh.geometry,attr=geo.attributes.position,base=attr.array.slice();
  const sleeve=mesh.name.startsWith('Shirt_Sleeve');
  const nx=sleeve?72:18,ny=sleeve?52:26,stride=nx*2+1,n=sleeve?nx:nx+1;
  if(attr.count!==stride*(ny*2+1))return;
  const p=new Float32Array(n*(ny+1)*3),normal=p.slice();
  const normals=geo.attributes.normal.array;
  for(let y=0;y<=ny;y++)for(let x=0;x<n;x++){
    const i=3*(y*n+x),j=6*(y*stride+x);
    for(let c=0;c<3;c++){p[i+c]=base[j+c];normal[i+c]=normals[j+c];}
  }
  const ref=p.slice(),scale=max(.35,abs(p[1]-p[3*ny*n+1])/.46);
  const sim=fabric(p,n,ny+1,{
    wrap:sleeve,bend:.24,
    pin:(x,y)=>sleeve?y===0||y===ny:y<2||x===nx||x===0||y===ny,
    contact:(a,i)=>{
      const dx=a[i]-ref[i],dy=a[i+1]-ref[i+1],dz=a[i+2]-ref[i+2];
      const gap=dx*normal[i]+dy*normal[i+1]+dz*normal[i+2];
      const constraint=min(0,gap+.002*scale);
      const r=sqrt(dx*dx+dy*dy+dz*dz);
      const t=max(.025,1-(sleeve?.016:.006)*scale/(r+1e-9));
      a[i]-=dx*t+normal[i]*constraint;
      a[i+1]-=dy*t+normal[i+1]*constraint;
      a[i+2]-=dz*t+normal[i+2]*constraint;
    }
  });
  return (dt,turn,force,weight=1)=>{
    const sub=min(4,max(1,Math.ceil(dt*80)));
    for(let k=0;k<sub;k++)sim(min(.012,dt/sub),force,turn*(mesh.name.endsWith('_R')?1:-1),4,.932);
    for(let y=0;y<=ny*2;y++)for(let x=0;x<stride;x++){
      const a=(y>>1)*n+(x>>1)%n,b=(y>>1)*n+((x+1)>>1)%n;
      const offset=y%2*n;
      for(let c=0;c<3;c++){
        const j=3*(y*stride+x)+c,i=a*3+c,k=b*3+c,h=offset*3;
        attr.array[j]=base[j]+weight*.25*(p[i]-ref[i]+p[k]-ref[k]+p[i+h]-ref[i+h]+p[k+h]-ref[k+h]);
      }
    }
    if(!weight)p.set(ref);
    attr.needsUpdate=true;geo.computeVertexNormals();
  };
}
