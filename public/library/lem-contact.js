// Position constraints on a coarse cloth cage. A single displacement per cell
// carries every coincident seam, trim and lining vertex, retaining fine folds.
// Unwrap the waist radially. Above the chest, solve each armhole front/back
// in its own tangent plane so a sleeve can pass through the opening.
const {max,min,abs,hypot,floor,atan2,PI}=Math;
export function contactFit(parts,scale=1,upperOnly=false){
  const pitch=.008*scale;
  function project(inner,outer,upper){
    const n=upper?112:128,h=225,size=n*h;
    const field=()=>new Float32Array(size);
    const lo=field().fill(Infinity),hi=field(),delta=field(),constraint=field();
    const points=[];
    function sample(p,inside){
      for(let i=0;i<p.length;i+=3){
        const x=p[i],y=p[i+1],z=p[i+2],r=hypot(x,z);
        if(upper?(y<1.012*scale||abs(x)>.208*scale):upperOnly?(y<.95*scale||y>1.09*scale):y>1.075*scale)continue;
        const u=upper?(z>=0?28:84)+x/pitch:(atan2(x,z)/PI+1)*n*.5;
        const v=y/pitch,col=floor(u),row=floor(v);
        if(row<0||row>=h-1)continue;
        const k=row*n+col%n,j=row*n+(col+1)%n;
        const d=upper?abs(z):r;
        for(const a of [k,j,k+n,j+n]){
          if(inside)hi[a]=max(hi[a],d);
          else lo[a]=min(lo[a],d);
        }
        if(!inside)points.push([p,i,k,j,u-col,v-row]);
      }
    }
    inner.forEach(m=>sample(m.p,true));
    outer.forEach(m=>sample(m.p,false));
    for(let k=0;k<size;k++)if(hi[k])constraint[k]=max(0,hi[k]+.0016*scale-lo[k]);
    // Project unilateral contacts after each relaxation of mesh tension.
    for(let step=0;step<40;step++)for(let k=n;k<size-n;k++){
      const l=k%n?k-1:k+n-1,r=(k+1)%n?k+1:k-n+1;
      delta[k]=max(constraint[k],.242*(delta[l]+delta[r]+delta[k-n]+delta[k+n]));
    }
    if(upperOnly)for(let pass=0;pass<12;pass++){
      const last=delta.slice();
      for(let k=n;k<size-n;k++)delta[k]=.4*last[k]+.15*(last[k-1]+last[k+1]+last[k+n]+last[k-n]);
    }
    for(const [p,i,k,j,u,v] of points){
      const x=p[i],y=p[i+1],z=p[i+2];
      const amount=(1-v)*((1-u)*delta[k]+u*delta[j])+v*((1-u)*delta[k+n]+u*delta[j+n]);
      if(!amount)continue;
      const t=min(1,max(0,(y/scale-1.022)/.045));
      if(upper)p[i+2]+=amount*t*max(-1,min(1,z/(.013*scale)));
      else{
        const side=upperOnly?min(1,max(0,(1.09-y/scale)/.042))*min(1,max(0,(y/scale-.95)/.04)):1-t;
        const f=1+amount*side/max(.001,hypot(x,z));
        p[i]*=f;p[i+2]*=f;
      }
    }
  }
  const inner=[];
  for(const key of ['Shirt','Skirt','Apron','Vest']){
    const tier=parts.filter(m=>m.name.startsWith(key+'_')&&!/Shirt_(Fall|CollarStand|ScallopBinding|Wrist|EyeFastener)/.test(m.name));
    if(!tier.length)continue;
    if(inner.length){
      project(inner.filter(m=>!m.name.startsWith('Shirt_Sleeve')),tier,false);
      if(key==='Vest')project(inner,tier,true);
    }
    inner.push(...tier);
  }
}
