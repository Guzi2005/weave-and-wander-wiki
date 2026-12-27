import {armSectionAt} from './garment-patterns-model.js';

const {sin,cos,abs,exp,min,max,hypot}=Math;
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};

// Relative angular velocity changes when the wearer accelerates. Integrate in small
// steps even when a browser drops frames. Pose from rest to avoid cumulative drift.
function oscillator(gain,paint){
  let speed=0,angle=0,last=0,flare=0;
  return (dt,yaw,turn=0,{reset=false}={})=>{
    if(reset){speed=angle=last=flare=0;paint(0,0);return true}
    if(!(dt>0)||!gain)return false;
    const omega=min(7,max(-7,turn/dt));
    if(!omega&&!last&&!speed&&!angle&&!flare)return false;
    speed+=(last-omega)*gain;
    last=omega;
    const time=min(.08,dt),n=Math.ceil(time*120),h=time/n;
    for(let i=0;i<n;i++){
      speed-=(65*angle+9*speed)*h;
      angle+=speed*h;
      flare+=(gain*omega*omega*.0016-flare)*(1-exp(-7*h));
    }
    if(abs(angle)+abs(speed)+flare<.00015)angle=speed=flare=0;
    paint(.48*Math.tanh(angle/.48),flare);
    return true;
  };
}
export function bonnetMotion(cap,p){
  const ties=cap.children.filter(m=>m.name==='Ribbon').map(m=>m.geometry.attributes.position);
  const rest=ties.map(a=>a.array.slice());
  cap.userData.advance=oscillator((p.swing??62)/100,(angle,flare)=>{
    ties.forEach((a,k)=>{
      const v=rest[k];
      for(let i=0;i<a.count;i++){
        const d=.18-v[i*3+1],q=angle*d*3;
        a.setXYZ(i,v[i*3]+sin(q)*d,.18-cos(q)*d,v[i*3+2]-flare*d);
      }
      a.needsUpdate=true;
    });
  });
  return cap;
}

// Section radii of the fitted blouse. The side zone lies between torso and sleeve.
const body=[[.55,.321,.21,.03],[1.04,.304,.20,.033],[1.19,.274,.19,.025],
  [1.35,.229,.164,.011],[1.49,.217,.156,.005],[1.65,.211,.155,0],[1.75,.21,.154,0],
  [1.86,.18,.137,0],[1.91,.15,.123,0],[1.95,.112,.101,0]];
function section(y){
  const j=body.findIndex(r=>r[0]>=y);
  if(j<=0)return body[j===0?0:body.length-1];
  const a=body[j-1],b=body[j],t=(y-a[0])/(b[0]-a[0]);
  return a.map((v,k)=>v+(b[k]-v)*t);
}
// A reversed outfit needs the actual sweep of the inner skirt, including trim.
// Bin elliptical radii by height, closing the small vertical gaps between mesh rows.
function skirtEnvelope(group){
  const bins=new Float32Array(204);
  for(const m of group.children){
    if(!m.isMesh||/^(Rubakha|Sarafan)/.test(m.name))continue;
    const a=m.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      const y=a.getY(i),k=Math.round(y*100);
      const radius=hypot(a.getX(i),a.getZ(i)/.85);
      for(let j=max(0,k-2);j<=k+2;j++)bins[j]=max(bins[j],radius);
    }
  }
  return bins;
}
export function dressMotion(group,p){
  const cap=group.getObjectByName('Povoynik'),parts=[];
  const outside=p.outerShirt&&!p.noShirt&&!p.shirtOnly;
  const envelope=outside&&p.wrap?skirtEnvelope(group):null;
  for(const m of group.children){
    if(!m.isMesh||/^Sarafan(Sleeve|Cuff)/.test(m.name))continue;
    const shirt=m.name.startsWith('Rubakha');
    const a=m.geometry.attributes.position;
    const vertices=[];
    for(let i=0;i<a.count;i++){
      const y=a.getY(i);
      if(y>1.936)continue;
      const [,w,d,z0]=section(y),[,arm,,r]=armSectionAt(y);
      const outer=shirt===outside&&!p.shirtOnly&&!p.noShirt;
      const t=smooth((1.74-y)/1.41);
      const gap=outer?p.gap*.001:0;
      let x=a.getX(i),z=a.getZ(i);
      if(p.wrap&&outer){
        // With the blouse outside, enclose the skirt including its deepest gathers.
        const radius=envelope?.[Math.round(y*100)]||0;
        const space=radius?radius+.009+gap:0;
        const center=radius?0:z0;
        const extent=hypot(x/max(w+gap,space),(z-center)/max(d+gap,.85*space));
        if(extent>0&&extent<1){
          const k=1+(1/extent-1)*smooth((1.938-y)/.031);
          x*=k;z=center+(z-center)*k;
        }
      }
      const sideLimit=arm-r-.02+gap;
      const sideWeight=smooth((y-1.02)/.16)*smooth(((shirt?1.61:1.81)-y)/.17);
      vertices.push({i,x,z,t,sideLimit,sideWeight,w,d,z0,gap});
    }
    parts.push({a,vertices,shirt});
  }
  const paint=(angle,flare)=>{
    for(const {a,vertices,shirt} of parts){
      for(const v of vertices){
        const {i,t,w,d,z0,gap}=v;
        const theta=angle*t*(shirt ? .76 : 1),c=cos(theta),s=sin(theta);
        let x=(v.x*c+v.z*s)*(1+flare*t),z=(v.z*c-v.x*s)*(1+flare*t);
        if(p.collision&&v.sideWeight){
          // Project out of the hanging arm, then keep clearance over the front/back.
          const k=v.sideWeight*smooth((.136-abs(z-.02))/.06);
          x-=Math.sign(x)*max(0,abs(x)-v.sideLimit)*k;
          const limit=(d+gap)*Math.sqrt(max(0,1-(x/(w+gap))**2));
          z+=Math.sign(z-z0)*max(0,limit-abs(z-z0))*k*smooth(abs(z-z0)/.065);
        }
        a.setX(i,x===0?0:x);a.setZ(i,z===0?0:z);
      }
      a.needsUpdate=true;
    }
  };
  paint(0,0);
  const advance=oscillator(p.swing/100,paint);
  group.userData.advance=(...args)=>{
    const moved=advance(...args);
    return cap?.userData.advance(...args)||moved;
  };
  return group;
}
