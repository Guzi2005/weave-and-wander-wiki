import {stripeWidth,stripeLength} from './ua-cut.js';

// Simulate the untrimmed cloth once in material space. Keep stitch returns
// on the render mesh, not in the much coarser constraint lattice.
export function drapeWidths(widths=Array(4).fill(stripeWidth),length=stripeLength,waist=1,fit){
 const {sin,cos,sqrt,PI}=Math,tau=2*PI;
 const N=168,M=32,dy=length/M,scale=fit?.scale??stripeLength/76;
 const size=N*(M+1),x=new Float64Array(size),y=x.slice(),z=x.slice();
 const index=(i,j)=>j*N+(i+N)%N;
 const edges=[],rest=[],strength=[];
 function link(a,b,d,k){edges.push(a,b);rest.push(d);strength.push(k)}
 const rx=fit?.rx??.207*waist,rz=fit?.rz??.176*waist;
 const span=widths.reduce((a,b)=>a+b)*scale;
 const mean=span/tau,extra=Math.max(0,mean-(rx+rz)*.5);
 for(let i=0;i<N;i++){
  const a=i*tau/N,front=cos(a)>=0;
  // Traverse right front, right back, left back, left front.
  const dx=widths[[1,3,2,0][Math.floor(i*4/N)]]*scale*4/N;
  // Only seed the seam below the waistband. Gravity and bending determine
  // how much of each gather survives farther down.
  const seam=(front?12:18)*a+.9*sin(5*a)+.51*sin(8*a);
  for(let j=0;j<=M;j++){
   const v=j/M,k=index(i,j),l=index(i+1,j);
   // Seed the buckling direction at the gathered edge. Only row zero is fixed.
   const fold=fit?.018*sin(seam+.42*v*sin(4*a))*(1-Math.exp(-j))*(1-.42*v):.029*sin(seam)*j*Math.exp(1-j*.75);
   // Start loose before tightening the top seam. Unrestrained rows
   // retain their woven circumference until gravity takes up the slack.
   const spread=fit?extra*.41*Math.sqrt(v):extra*Math.sin(v*PI/2);
   x[k]=(rx+spread*1.07+fold)*sin(a);
   y[k]=1.5-v*sqrt(Math.max(.01,length*length-extra*extra));
   z[k]=(rz+spread*.77+fold)*cos(a);
   if(!j){
    if(fit)[x[k],z[k]]=fit.edge(a);
    continue;
   }
   const prev=k-N,diag=sqrt(dx*dx+dy*dy);
   link(k,prev,dy,.97);
   link(k,l,dx,fit?.52:.78);
   link(k,l-N,diag,.22);link(l,prev,diag,.22);
   if(j>1)link(k,k-2*N,2*dy,.28);
   link(k,index(i+2,j),2*dx,fit?.025:.12);
  }
 }

 const px=x.slice(),py=y.slice(),pz=z.slice();
 // Damped Verlet integration and alternating distance projections. At the
 // seam the cloth is compressed into folds smaller than the solver spacing.
 for(let step=0;step<82;step++){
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
   // Bending across neighbouring warp threads suppresses isolated spikes.
   for(let k=N;k<size;k++){
    const a=k%N?k-1:k+N-1,b=k%N===N-1?k-N+1:k+1;
    for(const values of [x,y,z])values[k]+=(fit?.006:.018)*(values[a]+values[b]-2*values[k]);
   }
   for(let k=N;k<size;k++){
    const t=Math.max(0,(1.5-y[k])/length);
    // Inner linen clearance and front contact with the existing apron.
    const ca=z[k]/(sqrt(x[k]*x[k]+z[k]*z[k])||1);
    const hip=Math.sin(PI*Math.min(1,t))*.085;
    const section=fit?.sections[Math.min(M,Math.round(t*M))];
    const u=section?.rx??rx+.283*t+hip,v=section?.rz??rz+.198*t+.36*hip;
    const center=section?.z??0;
    // Two adjacent thighs occupy the corners of the cross-section.
    const q=(section&&t>.08?sqrt(sqrt((x[k]/u)**4+((z[k]-center)/v)**4)):
      sqrt((x[k]/u)**2+((z[k]-center)/v)**2))||1;
    if(q<1){x[k]/=q;z[k]=center+(z[k]-center)/q}
    // Resolve neighbouring folds against one another in their local
    // tangent plane. No angular target along the length of any warp.
    const right=k%N===N-1?k-N+1:k+1;
    const radius=sqrt(x[k]*x[k]+z[k]*z[k])||1;
    const tx=z[k]/radius,tz=-x[k]/radius;
    const gap=tx*(x[right]-x[k])+tz*(z[right]-z[k]);
    if(gap<.004){
     const push=(.004-gap)*.5;
     x[k]-=tx*push;z[k]-=tz*push;
     x[right]+=tx*push;z[right]+=tz*push;
    }
    if(!fit&&ca>.43){
     const w=t**.736,ex=rx+.414*w+.013,ez=rz+.245*w+.009;
     const d=sqrt((x[k]/ex)**2+(z[k]/ez)**2);
     if(d>1){
      const s=Math.min(1,(ca-.43)*3)**2*(1-1/d);
      x[k]*=1-s;z[k]*=1-s;
     }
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
