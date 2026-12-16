import {types} from './isohedral-data.js';

const systems=new Map(),seeds=new Map();
export function registerSeed(key,cell){seeds.set(key,cell)}
const baseFor=key=>seeds.get(key)||types[key];
export function adjustable(d){
  return d.cornerKey!==undefined&&constraints(d.cornerKey).freedom>0;
}
const dot=(u,v)=>u.reduce((sum,x,i)=>sum+x*v[i],0);
const plus=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]);
const scale=(v,k)=>v.map(x=>x*k);
const tol=1e-8;

// Unknowns: displacements of the seed corners, then of the other tile
// centres, followed by changes in lattice width, height and column rise.
// Every coincident pair gives two linear equations, including across seams.
export function constraints(ih){
  if(systems.has(ih))return systems.get(ih);
  const {polygon,aspect,h,mirror,rule}=baseFor(ih);
  const n=polygon.length,w=2*(n+aspect.length-1),dim=w+3;
  const zero=()=>Array(dim).fill(0);
  const unit=i=>{const v=zero();v[i]=1;return v};
  const rows=[];
  function project(v){
    for(const row of rows)v=plus(v,row,-dot(v,row));
    return v;
  }
  function lock(v){
    const r=project(project(v)),len=Math.hypot(...r);
    if(len>tol)rows.push(scale(r,1/len));
  }
  const [cx,cy]=aspect[0].slice(4);
  for(const axis of [0,1])lock(zero().map((_,i)=>+(i<2*n&&i%2===axis)));
  if(!['p1','p2'].includes(rule))lock(unit(w+2));
  if(/^p[346]/.test(rule))lock(plus(unit(w+1),unit(w),-h));
  function orbit([a,b,c,d,x,y],j){
    return polygon.map(([u,v],i)=>{
      const X=zero(),Y=zero();
      X[2*i]=a;X[2*i+1]=c;Y[2*i]=b;Y[2*i+1]=d;
      if(j){X[2*(n+j-1)]=1;Y[2*(n+j-1)+1]=1}
      return {x:a*(u-cx)+c*(v-cy)+x,y:b*(u-cx)+d*(v-cy)+y,X,Y};
    });
  }
  const corners=aspect.flatMap(orbit);
  if(mirror){
    const [x,y]=mirror,a=x*x-y*y,b=2*x*y;
    corners.push(...orbit([a,b,b,-a,cx,cy],0));
  }
  const seen=new Map();
  for(const p of corners){
    const key=[p.x,p.y/h].map(x=>(Math.round(x*1e6)%1e6+1e6)%1e6).join('/');
    const q=seen.get(key);
    if(!q){seen.set(key,p);continue}
    const i=Math.round(p.x-q.x),j=Math.round((p.y-q.y)/h);
    lock(plus(plus(p.X,q.X,-1),unit(w),-i));
    lock(plus(plus(plus(p.Y,q.Y,-1),unit(w+1),-j),unit(w+2),-i));
  }
  const system={zero,w,project,unit,freedom:dim-rows.length-1};
  systems.set(ih,system);
  return system;
}

// Keep a finite rectangular repeat for PNG, SVG and garment textures even
// when a translation lattice becomes oblique.
export const divisions=24;
function fitRise(ih,v){
  const {project,unit,w}=constraints(ih),h=baseFor(ih).h;
  const slope=Math.round(divisions*v[w+2]/(h+v[w+1]))/divisions;
  const normal=project(plus(unit(w+2),unit(w+1),-slope));
  const weight=dot(normal,normal);
  return weight<tol?v:plus(v,normal,(slope*h-dot(v,normal))/weight);
}

export function geometry(ih,v){
  const base=baseFor(ih),{w}=constraints(ih);
  const width=1+v[w],height=base.h+v[w+1];
  const [cx,cy]=base.aspect[0].slice(4);
  const polygon=base.polygon.map(([x,y],i)=>[cx+(x-cx+v[2*i])/width,cy+(y-cy+v[2*i+1])/width]);
  const aspect=base.aspect.map(([a,b,c,d,x,y],j)=>{
    const i=2*(polygon.length+j-1);
    return [a,b,c,d,cx+(x-cx+(j?v[i]:0))/width,cy+(y-cy+(j?v[i+1]:0))/width];
  });
  return {...base,width,h:height/width,rise:Math.round(divisions*v[w+2]/height),polygon,aspect};
}

export function validCorners(ih,v){
  const {w,freedom,project}=constraints(ih);
  if(!freedom||!Array.isArray(v)||v.length!==w+3||!v.every(x=>Number.isFinite(x)&&Math.abs(x)<2))return false;
  const base=baseFor(ih),{width,h,polygon,aspect,rise}=geometry(ih,v);
  if(width<.45||width>1.8||h<base.h*.4||h>base.h*2.5||Math.abs(rise)>18)return false;
  if(Math.hypot(...plus(v,project(v),-1))>tol||Math.abs(v[w+2]-rise*h*width/divisions)>tol)return false;
  const [x,y]=aspect[0].slice(4);
  return polygon.every(([a,b],i)=>{
    const [c,d]=polygon[(i+1)%polygon.length],len=Math.hypot(c-a,d-b);
    // Keep the tile star-shaped around its centre and away from collapse.
    return len>.035&&((c-a)*(y-b)-(d-b)*(x-a))/len>.028;
  });
}

// Least-motion solution to the two mouse coordinates in the allowed subspace.
// A rank-one handle slides on its permitted axis.
export function dragCorner(ih,initial,index,dx,dy){
  const {zero,project,unit,freedom}=constraints(ih);
  if(!freedom)return initial;
  const v=initial||zero(),i=index*2,X=project(unit(i)),Y=project(unit(i+1));
  const a=X[i],b=X[i+1],c=Y[i+1],det=a*c-b*b;
  const delta=det>tol?plus(scale(X,(c*dx-b*dy)/det),Y,(a*dy-b*dx)/det):
    scale(plus(scale(X,dx),Y,dy),1/(a+c||1));
  let low=0,high=1,result=initial;
  for(let k=0;k<13;k++){
    const t=k?(low+high)/2:1,next=plus(v,delta,t);
    if(baseFor(ih).h+next.at(-2)>.05){
      const trial=fitRise(ih,next);
      if(validCorners(ih,trial)){
        result=trial;low=t;
        if(!k)break;
        continue;
      }
    }
    high=t;
  }
  return result;
}
