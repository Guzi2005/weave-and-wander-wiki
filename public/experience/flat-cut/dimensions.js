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

// Fair only the dense centre rings. Fit curvature to the surrounding
// surface in a tangent frame, without shrinking the entire cross section.
function fairChest(points,indices){
  for(const id of [1782,8454]){
    const center=new Vector3().fromArray(points,id*3);
    const nx=Math.sign(center.x)*.53,nz=Math.sqrt(1-nx*nx);
    const patch=new Map(),matrix=Array.from({length:6},()=>new Float64Array(7));
    const basis=(u,v)=>[1,u,v,u*u,u*v,v*v];
    for(let i=0;i<points.length;i+=3){
      const x=points[i]-center.x,y=points[i+1]-center.y,z=points[i+2]-center.z;
      if(Math.hypot(x,y,z)>.045)continue;
      const u=(x*nz-z*nx)/.03,v=y/.03,w=(x*nx+z*nz)/.03,r=Math.hypot(u,v);
      patch.set(i,{u,v,w,r,links:new Set()});
      if(r<.52||r>1.1)continue;
      const terms=basis(u,v);
      for(let a=0;a<6;a++){
        for(let b=0;b<6;b++)matrix[a][b]+=terms[a]*terms[b];
        matrix[a][6]+=terms[a]*w;
      }
    }
    for(let a=0;a<6;a++){
      const row=matrix[a],pivot=row[a];
      if(Math.abs(pivot)<1e-8)throw Error('Degenerate form patch');
      for(let b=a;b<=6;b++)row[b]/=pivot;
      for(const other of matrix)if(other!==row){
        const k=other[a];
        for(let b=a;b<=6;b++)other[b]-=k*row[b];
      }
    }
    for(let i=0;i<indices.length;i+=3)for(let k=0;k<3;k++){
      const a=patch.get(3*indices[i+k]),b=patch.get(3*indices[i+(k+1)%3]);
      if(a&&b){a.links.add(b);b.links.add(a);}
    }
    for(let pass=0;pass<24;pass++)for(const p of patch.values()){
      if(p.r>.48||!p.links.size)continue;
      let u=0,v=0;
      for(const q of p.links){u+=q.u;v+=q.v;}
      p.u=lerp(p.u,u/p.links.size,.55);p.v=lerp(p.v,v/p.links.size,.55);
    }
    for(const [i,{u,v,w,r}] of patch){
      if(r>=1)continue;
      const curve=basis(u,v).reduce((sum,b,j)=>sum+b*matrix[j][6],0);
      const h=lerp(curve,w,smoothstep(r,.52,1));
      points[i]=center.x+.03*(nz*u+nx*h);
      points[i+1]=center.y+.03*v;
      points[i+2]=center.z+.03*(nz*h-nx*u);
    }
  }
}

// All changes start from a fresh bind pose. Move the whole head and hands
// rigidly and apply the same joint displacement to their skin weights.
export function sizeForm(data,kind,request,zones,section,contact=false){
  const {links,positions,eye,joints,weights,indices}=data;
  const points=data.points=data.points.slice(),at=name=>positions[links.findIndex(([id])=>id===name)];
  const child=kind==='child',s=at('LeftArm'),elbow=at('LeftForeArm'),w=at('LeftHand');
  let H=0;
  for(let i=1;i<points.length;i+=3)H=Math.max(H,points[i]);
  if(kind==='female'&&!contact)fairChest(points,indices);
  else fair(points,indices);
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
  // Keep the original 79 cm size block while changing local curvature.
  if(kind==='female'&&!contact){
    const scale=.79/measure(zones.bust,H);
    for(let i=0;i<points.length;i+=3){
      const f=lerp(1,scale,(1-influence[i/3])*(1-smoothstep(Math.abs(points[i+1]/H-zones.bust),.012,.089)));
      points[i]*=f;points[i+2]*=f;
    }
  }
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
