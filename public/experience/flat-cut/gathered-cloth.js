import {stripeWidth,stripeLength} from './ua-cut.js';

// Simulate the untrimmed cloth once in material space. Keep stitch returns
// on the render mesh, not in the much coarser constraint lattice.
export function drapeWidths(widths=Array(4).fill(stripeWidth),length=stripeLength,waist=1){
 const {sin,cos,sqrt,PI}=Math,tau=2*PI;
 const N=168,M=24,dy=length/M,scale=stripeLength/76;
 const size=N*(M+1),x=new Float64Array(size),y=x.slice(),z=x.slice();
 const index=(i,j)=>j*N+(i+N)%N;
 const edges=[],rest=[],strength=[];
 function link(a,b,d,k){edges.push(a,b);rest.push(d);strength.push(k)}
 const rx=.207*waist,rz=.176*waist;
 const span=widths.reduce((a,b)=>a+b)*scale;
 const mean=span/tau,extra=Math.max(0,mean-(rx+rz)*.5);
 for(let i=0;i<N;i++){
  const a=i*tau/N,front=cos(a)>=0;
  // Traverse right front, right back, left back, left front.
  const dx=widths[[1,3,2,0][Math.floor(i*4/N)]]*scale*4/N;
  const phase=(front?10:16)*a+.72*sin(6*a)+.35*sin(4*a);
  for(let j=0;j<=M;j++){
   const v=j/M,k=index(i,j),l=index(i+1,j);
   // Seed the buckling direction at the gathered edge. Only row zero is fixed.
   const pleat=sin(phase+.48*v*sin(4*a))+.28*sin(2*phase);
   const fold=(front?.046:.033)*pleat*Math.min(1,j)*(1-.52*v);
   const spread=extra*v**.54;
   x[k]=(rx+1.01*spread+fold)*sin(a);
   y[k]=1.5-v*length;
   z[k]=(rz+.67*spread+fold)*cos(a);
   if(!j)continue;
   const prev=k-N,diag=sqrt(dx*dx+dy*dy);
   link(k,prev,dy,.97);
   link(k,l,dx,.78);
   link(k,l-N,diag,.22);link(l,prev,diag,.22);
   if(j>1)link(k,k-2*N,2*dy,.28);
   link(k,index(i+2,j),2*dx,.045);
  }
 }

 const px=x.slice(),py=y.slice(),pz=z.slice();
 // Damped Verlet integration and alternating distance projections. At the
 // seam the cloth is compressed into folds smaller than the solver spacing.
 for(let step=0;step<44;step++){
  for(let k=N;k<size;k++){
   const x0=x[k];x[k]+=.79*(x[k]-px[k]);
   const y0=y[k];y[k]+=.79*(y[k]-py[k])-.00052;
   const z0=z[k];z[k]+=.79*(z[k]-pz[k]);
   px[k]=x0;py[k]=y0;pz[k]=z0;
  }
  for(let pass=0;pass<3;pass++){
   for(let e=0;e<rest.length;e++){
    const h=(step+pass)%2?rest.length-1-e:e;
    const a=edges[h*2],b=edges[h*2+1],dx=x[b]-x[a],dy=y[b]-y[a],dz=z[b]-z[a];
    const d=sqrt(dx*dx+dy*dy+dz*dz)||1e-9;
    const s=(1-rest[h]/d)*strength[h]*(b<N?1:.5);
    x[a]+=dx*s;y[a]+=dy*s;z[a]+=dz*s;
    if(b>=N){x[b]-=dx*s;y[b]-=dy*s;z[b]-=dz*s}
   }
   for(let k=N;k<size;k++){
    const t=Math.max(0,(1.5-y[k])/length),a=(k%N)*tau/N;
    // Inner linen clearance and front contact with the existing apron.
    const support=Math.min(1,extra/.35)*Math.min(1,t*6);
    const u=rx+.283*t+.108*support*(1-.65*t),v=rz+.198*t+.019*support;
    const q=sqrt((x[k]/u)**2+(z[k]/v)**2)||1;
    if(q<1){x[k]/=q;z[k]/=q}
    // Limit lateral slip to half a cell so neighbouring gathers cannot
    // swap order or buckle into the next width at the stitching line.
    const sa=sin(a),ca=cos(a);
    const aspect=(rz+.245*t**.736)/(rx+.414*t**.736);
    const radial=x[k]*sa+z[k]*ca/aspect;
    const slip=x[k]*ca-z[k]*sa/aspect;
    const bound=radial*tau/N*.39;
    const correction=Math.max(-bound,Math.min(bound,slip))-slip;
    x[k]+=correction*ca;z[k]-=correction*sa*aspect;
    if(ca>.54){
     const w=t**.736,ex=rx+.414*w+.013,ez=rz+.245*w+.009;
     const d=sqrt((x[k]/ex)**2+(z[k]/ez)**2);
     if(d>1){x[k]/=d;z[k]/=d}
    }
   }
  }

 }
 // Cubic interpolation across the closed seam, linear along the warp.
 return (a,t,fold=0)=>{
  const u=((a/tau%1+1)%1)*N,i=Math.floor(u),f=u-i;
  const v=Math.min(M,Math.max(0,t*M)),j=Math.min(M-1,Math.floor(v));
  function value(data){
   const row=h=>{
    const a=data[index(i-1,h)],b=data[index(i,h)],c=data[index(i+1,h)],d=data[index(i+2,h)];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
   };
   return row(j)*(1-v+j)+row(j+1)*(v-j);
  }
  return [value(x)+fold*sin(a),value(y),value(z)+fold*cos(a)];
 };
}
