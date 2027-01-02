import {fabric} from './linen-cloth.js';

const {min,max,sin,cos,PI,hypot}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>max(0,min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export const cutWaist=1.52;

// Cross sections of the cut doll. The cloth clears the two thighs together
// and bridges the hollow under the seat instead of following each leg.
// A smooth contact correction after transferring the sparse mesh to dense pleats.
export function clearSeat(p,W){
  for(let i=0;i<p.length;i+=3){
    const d=W-p[i+1];
    if(d<.015||d>.79)continue;
    const [rx,rz,z]=section(d);
    const contact=smooth(d/.26)*(1-smooth((d-.55)/.24));
    const x=p[i],depth=p[i+2]-z;
    const q=((x/(rx+.012*contact))**2+(depth/(rz+.011*contact))**2)**.5;
    if(q<.1||q>1.24)continue;
    const a=1/q-1;
    const lift=.5*contact*(a+Math.sqrt(a*a+.004));
    p[i]+=x*lift;p[i+2]+=depth*lift;
  }
}

function section(drop){
  const hip=1-(1-clamp((drop-.02)/.50))**1.55;
  return [.198+.098*hip,.152+.074*hip,.014*hip];
}

// Grade the low-frequency silhouette, preserving each original fold, seam
// and trim. Estimate the surface from the panels alone (facings, ribbons
// and embroidery would otherwise overweight individual sections).
export function gradeSkirt(items,W,hem){
  const n=32,rows=Array.from({length:n+1},()=>[]);
  const panels=items.filter(({o})=>/^(Panel \d|Skirt$|Gathered|Skirt_(Gathered|knife))/.test(o.name));
  if(!panels.length)return;
  for(const {o} of panels){
    const p=o.geometry.attributes.position.array;
    for(let i=0;i<p.length;i+=3){
      const j=Math.round(clamp((W-p[i+1])/(W-hem))*n);
      rows[j].push(hypot(p[i],p[i+2]*1.29));
    }
  }
  const profile=rows.map(row=>row.sort((a,b)=>a-b)[Math.floor(row.length*.63)]);
  for(let i=0;i<=n;i++)profile[i]??=profile[i-1]??profile.find(Boolean);
  const radius=profile.map((r,j)=>(profile[max(0,j-1)]+2*r+profile[min(n,j+1)])/4);
  const width=max(.423,min(.478,.212+.381*radius[n]));
  for(const {o} of items){
    if(/^(Shirt|Vest)_/.test(o.name))continue;
    const p=o.geometry.attributes.position.array;
    for(let i=0;i<p.length;i+=3){
      const d=W-p[i+1],t=clamp(d/(W-hem)),u=t*n,j=min(n-1,u|0);
      const [rx,rz,z]=section(d);
      const r=mix(radius[j],radius[j+1],u-j);
      const ease=.009+.009*smooth(d/.35);
      const skirt=width-.296-ease,fall=t**1.43;
      const x=p[i]*(rx+ease+skirt*fall)/r;
      const depth=p[i+2]*(rz+.74*ease+skirt*.76*fall)*1.29/r;
      const q=hypot(x/rx,depth/rz);
      const push=q>.4?max(1,1.015/q):1;
      p[i]=x*push;p[i+2]=z+depth*push;
    }
  }
  return width;
}

// A periodic cloth mesh in the wearer's rotating frame. Sew the top edge
// to the waist, pre-settle it under gravity, then transfer displacements
// to every layer with the same continuous angular and vertical weights.
export function hangingSkirt(W,length,width,linen=false,structured=false){
  const n=48,h=18,tau=2*PI;
  const p=new Float32Array(3*n*(h+1)),ref=p.slice();
  for(let j=0;j<=h;j++){
    const v=j/h,d=v*length,[rx,rz,z]=section(d);
    for(let k=0;k<n;k++){
      const a=tau*k/n,i=3*(n*j+k);
      // Seed the slack with shallow, unequal folds that continue down
      // the grain. Their depth and positions are free in the solve.
      const wave=(.019*sin(9*a+.65*v)+.011*sin(6*a-1.7*v)+.007*cos(13*a))
        *smooth(v/.28)*(.73+.65*v);
      const clearance=.009+.009*smooth(d/.35)+(width-.314)*v**1.43;
      ref[i]=(rx+clearance)*sin(a);ref[i+1]=W-d;ref[i+2]=z+(rz+.76*clearance)*cos(a);
      const ease=clearance+wave*(structured?.22:1);
      p[i]=(rx+ease)*sin(a);p[i+1]=W-d;p[i+2]=z+(rz+.76*ease)*cos(a);
    }
  }
  const delta=new Float32Array(p.length);
  const solve=fabric(p,n,h+1,{wrap:true,pin:(_,j)=>j===0,bend:linen?.105:.19,
    // Spare weft length buckles into folds under compression. Keep the
    // vertical grain and the sewn facing at their measured lengths.
    rest:(_,j,dx,dy,d)=>dx===1&&!dy&&!structured?d*(1+.056*smooth(j/6)):d,
    contact:(a,i)=>{
      const [rx,rz,z]=section(W-a[i+1]);
      const q=hypot(a[i]/rx,(a[i+2]-z)/rz);
      if(q<1&&q>.01){a[i]/=q;a[i+2]=z+(a[i+2]-z)/q;}
    }});
  const step=1/120;
  for(let j=0;j<55;j++)solve(step,0,0,7,.856);
  const settled=p.slice();
  let angularSpeed=0,carry=0,remaining=0;
  for(let i=0;i<p.length;i++)delta[i]=p[i]-ref[i];
  return {
    advance(dt,turn){
      if(Math.abs(turn)>.00001)remaining=2.4;
      if(remaining<=0)return false;
      const elapsed=max(0,min(.06,dt));
      carry+=elapsed;
      const speed=max(-6,min(6,turn/max(.001,dt)));
      while(carry>=step){
        carry-=step;
        const prev=angularSpeed;
        angularSpeed+=.14*(speed-angularSpeed);
        const da=angularSpeed-prev,c=cos(angularSpeed*step);
        // Inertial lag is tangential. There is no radial scale animation.
        for(let i=n*3;i<p.length;i+=3){
          const x=p[i],z=p[i+2];
          p[i]+=(1-c)*x-da*step*z;
          p[i+2]+=(1-c)*z+da*step*x;
        }
        solve(step,0,0,6,linen?.936:.912);
      }
      remaining=max(0,remaining-elapsed);
      const weight=smooth(remaining/.6);
      for(let i=0;i<p.length;i++)delta[i]=mix(settled[i],p[i],weight)-ref[i];
      return true;
    },
    bind(base){
      const weights=new Float32Array(base.length/3*4);
      for(let i=0,k=0;i<base.length;i+=3,k+=4){
        const a=((Math.atan2(base[i],base[i+2]*1.29)/tau+1)%1)*n;
        const v=h*clamp((W-base[i+1])/length),row=min(h-1,v|0);
        weights[k]=3*(row*n+(a|0));weights[k+1]=3*(row*n+((a|0)+1)%n);
        weights[k+2]=a%1;weights[k+3]=v-row;
      }
      return out=>{
        for(let i=0,k=0;i<base.length;i+=3,k+=4){
          const l=weights[k],r=weights[k+1],a=weights[k+2],b=weights[k+3];
          for(let c=0;c<3;c++){
            const u=l+c,v=r+c;
            out[i+c]=base[i+c]+mix(mix(delta[u],delta[v],a),mix(delta[u+3*n],delta[v+3*n],a),b);
          }
        }
      };
    }
  };
}
