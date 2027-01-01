import {MathUtils,Vector3} from '../../vendor/three/build/three.module.js';
const {smoothstep,clamp,lerp}=MathUtils;

export function limits(key,base){
  const range=key==='height'?.09:key==='shoulder'||key==='arm'?.12:.15;
  return [Math.ceil(base*(1-range)),Math.floor(base*(1+range))];
}

// Local fairing on the common hm08 topology. Redistribute the closely spaced
// tip rings first so the projection onto the neighbouring surface cannot fold.
function fair(points,indices){
  const centers=[1782,8454].map(i=>new Vector3().fromArray(points,3*i));
  const v=new Vector3(),local=new Map();
  for(let i=0;i<points.length;i+=3){
    v.fromArray(points,i);
    const r=v.distanceTo(centers[Number(v.x>0)]);
    if(r<.043)local.set(i,{weight:1-smoothstep(r,.015,.043),around:new Set()});
  }
  for(let i=0;i<indices.length;i+=3)for(let k=0;k<3;k++){
    const a=local.get(indices[i+k]*3);
    if(a)for(let j=1;j<=2;j++)a.around.add(indices[i+(k+j)%3]*3);
  }
  const next=points.slice();
  for(let step=0;step<46;step++){
    for(const [i,{weight,around}] of local){
      v.set(0,0,0);
      for(const j of around){v.x+=points[j];v.y+=points[j+1];v.z+=points[j+2]}
      v.multiplyScalar(1/around.size);
      next[i]=lerp(points[i],v.x,.39*weight);
      next[i+1]=lerp(points[i+1],v.y,.39*weight);
      next[i+2]=lerp(points[i+2],v.z,.85*weight);
    }
    points.set(next);
  }
}

// All changes start from a fresh bind pose. Move the whole head and hands
// rigidly and apply the same joint displacement to their skin weights.
export function sizeForm(data,kind,request,zones,section){
  const {links,positions,eye,joints,weights,indices}=data;
  const points=data.points=data.points.slice(),at=name=>positions[links.findIndex(([id])=>id===name)];
  const child=kind==='child',s=at('LeftArm'),elbow=at('LeftForeArm'),w=at('LeftHand');
  let H=0;
  for(let i=1;i<points.length;i+=3)H=Math.max(H,points[i]);
  fair(points,indices);
  const arms=links.map(([name])=>/Arm|Hand/.test(name));
  const influence=new Float32Array(points.length/3);
  for(let i=0;i<joints.length;i++)if(arms[joints[i]])influence[i>>2]+=weights[i];
  const skip=data.armMask||influence.map(a=>Number(a>.48));
  if(kind==='female')for(let i=0;i<points.length;i+=3){
    const u=Math.abs(points[i]),y=points[i+1]/H,z=points[i+2];
    const blend=smoothstep(y,.637,.724)*(1-smoothstep(y,.724,.81))*(1-influence[i/3]);
    points[i+2]-=.010*blend*smoothstep(z,.018,.136);
    points[i]*=1-.012*blend*smoothstep(u,.025,.135);
  }
  const arm=s.distanceTo(elbow)+elbow.distanceTo(w);
  const measure=(h,height)=>section(points,indices,h*height,height,skip).length;
  const base={height:Math.round(H*100),shoulder:Math.round(200*s.x),arm:Math.round(arm*100)};
  for(const [key,h] of Object.entries(zones))base[key]=Math.round(measure(h,H)*100);
  data.defaults=base;
  data.armMask=skip;
  const target=key=>Number.isFinite(request?.[key])?clamp(Math.round(request[key]),...limits(key,base[key])):base[key];
  if(Object.keys(base).every(k=>target(k)===base[k]))return;
  const dy=(target('height')-base.height)/100,dx=(target('shoulder')-base.shoulder)/200;
  const stretch=(target('arm')-base.arm)/(100*arm);
  const rise=y=>dy*(lerp(y/H,1,smoothstep(y,.74*H,.855*H)));
  const delta=links.map(([name],i)=>{
    const sign=name.startsWith('Left')?1:-1,p=positions[i];
    if(arms[i]){
      const anchor=at((sign>0?'Left':'Right')+'Arm');
      const end=name.includes('Hand')?at((sign>0?'Left':'Right')+'Hand'):p;
      return end.clone().sub(anchor).multiplyScalar(stretch).add(new Vector3(sign*dx,rise(anchor.y),0));
    }
    return new Vector3(0,rise(p.y),0);
  });
  for(let i=0;i<points.length;i+=3){
    const a=influence[i/3],y=points[i+1],x=points[i];
    points[i]+=Math.sign(x)*dx*smoothstep(Math.abs(x),.04,s.x)*smoothstep(y/H,.735,.8)*(1-smoothstep(y/H,.81,.86))*(1-a);
    points[i+1]+=rise(y)*(1-a);
    for(let j=i/3*4;j<i/3*4+4;j++)if(arms[joints[j]]){
      const d=delta[joints[j]];
      points[i]+=weights[j]*d.x;points[i+1]+=weights[j]*d.y;points[i+2]+=weights[j]*d.z;
    }
  }
  positions.forEach((p,i)=>p.add(delta[i]));eye.y+=dy;
  H+=dy;
  const levels=[.37,zones.hip,zones.waist,zones.bust,child?.773:.8];
  for(let pass=0;pass<3;pass++){
    const ratios=[1,...['hip','waist','bust'].map(k=>target(k)/(measure(zones[k],H)*100)),1];
    for(let i=0;i<points.length;i+=3){
      const y=points[i+1]/H;
      if(y<=levels[0]||y>=levels[4])continue;
      const n=levels.findIndex(h=>h>=y);
      const scale=lerp(1,lerp(ratios[n-1],ratios[n],smoothstep(y,levels[n-1],levels[n])),1-influence[i/3]);
      points[i]*=scale;points[i+2]*=scale;
    }
  }
}
