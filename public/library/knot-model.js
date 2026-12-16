import * as T from '../vendor/three/build/three.module.js';
import {ornaments,cordDiameter} from './knot-patterns.js';
import {contact} from './knot-contact.js';

const tau=2*Math.PI;
const polar=(a,r)=>new T.Vector3(Math.sin(a)*r,Math.cos(a)*r,0);
export const defaults={pattern:'29aug03c',diameter:cordDiameter.initial,tightness:.72,mirror:false};
export function patternOf(id){return ornaments.find(o=>o.id===id)||ornaments.find(o=>o.id===defaults.pattern);}

// Integer tangles, numerator closure: T(2,n). Negative values mirror the diagram.
export function conwayInteger(text){
  if(!/^-?[1-9]$/.test(String(text)))throw Error('请输入 1 至 9 或对应负数');
  const n=Math.abs(+text);
  return {n,step:2,copies:1,points:Array.from({length:32},(_,i)=>[i/16,67+21*Math.cos(Math.PI*i/16)]),mirror:+text<0};
}
function planar({n,step,points,copies}){
  const paths=[];
  for(let copy=0;copy<copies;copy++){
    const seen=new Set();
    for(let i=0;i<n;i++){
      if(seen.has(i))continue;
      const anchors=[];
      for(let j=i;!seen.has(j);j=(j+step)%n){
        seen.add(j);
        for(const [a,r] of points)anchors.push(polar((j+a+copy/copies)*tau/n,r*.01));
      }
      const spline=new T.CatmullRomCurve3(anchors,true);
      spline.arcLengthDivisions=anchors.length*15;
      const count=Math.ceil(spline.getLength()/.022);
      paths.push(spline.getSpacedPoints(count).slice(0,-1));
    }
  }
  return paths;
}
const cross=(a,b)=>a.x*b.y-a.y*b.x;
const next=(path,i)=>path[(i+1)%path.length];
function weave(paths,d,mirror){
  // Sort crossings along each line. Opposite visits share a sign variable.
  const events=paths.map(()=>[]),links=[];
  paths.forEach((path,k)=>path.forEach((p,i)=>{
    const q=next(path,i),u=q.clone().sub(p);
    for(const {a,v,j,l} of links){
      if(Math.abs(a.x-p.x)>.05||Math.abs(a.y-p.y)>.05)continue;
      if(k===l&&(i-j===1||i-j===path.length-1))continue;
      const det=cross(u,v);
      if(Math.abs(det)<1e-9)continue;
      const w=a.clone().sub(p),s=cross(w,v)/det,t=cross(w,u)/det;
      if(s<0||s>=1||t<0||t>=1)continue;
      const pair={};
      events[k].push({at:i+s,pair,side:1});
      events[l].push({at:j+t,pair,side:-1});
    }
    links.push({a:p,v:u,j:i,l:k});
  }));
  let count=0;
  events.forEach((row,k)=>{
    const path=paths[k],len=path.length;
    row.sort((a,b)=>a.at-b.at);
    const fixed=row.findIndex(e=>e.pair.sign);
    let over=fixed<0?(mirror?-1:1):row[fixed].pair.sign*row[fixed].side*(-1)**fixed;
    for(const e of row){
      e.pair.sign??=over*e.side;
      e.height=e.pair.sign*e.side*d*.57;
      over=-e.pair.sign*e.side;
      count++;
    }
    if(!row.length)return;
    let j=0;
    path.forEach((p,i)=>{
      while(j<row.length&&row[j].at<i)j++;
      const a=row.at(j-1),b=row[j%row.length];
      const left=i-a.at+(j?0:len),right=b.at-i+(j===row.length?len:0);
      const t=(1-Math.cos(Math.PI*left/(left+right||1)))/2;
      p.z=T.MathUtils.lerp(a.height,b.height,t)*Math.exp(-.008*Math.min(left,right)**2);
    });
  });
  return count/2;
}

// Relax against nearby non-adjacent segments. Keep the planar guide as a
// weak spring so tightening preserves the petal tips and local crossing order.
function settle(paths,d,tension){
  const segments=[],pairs=[],cells=new Map(),cell=d*2+.05;
  for(const path of paths)path.forEach((p,i)=>{
    const q=next(path,i),x=Math.floor(p.x/cell),y=Math.floor(p.y/cell);
    const entry={p,q,path,i,rest:p.clone(),prev:path.at(i-1)};
    for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++){
      const bucket=cells.get(a*1000+b);
      if(!bucket)continue;
      for(const e of bucket){
        const dist=i-e.i;
        if(e.path===path&&Math.min(dist,path.length-dist)*.022<d*1.45+.022)continue;
        if(p.distanceToSquared(e.p)<cell*cell)pairs.push([entry,e]);
      }
    }
    const key=x*1000+y;
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(entry);segments.push(entry);
  });
  const mid=new T.Vector3();
  for(let pass=0;pass<22;pass++){
    if(pass<17)for(const {p,prev,q,rest} of segments){
      mid.lerpVectors(prev,q,.5);
      p.lerp(mid,.28+.24*tension).lerp(rest,.09-.07*tension);
      p.z*=1-.13*tension;
    }
    for(const [a,b] of pairs)contact(a.p,a.q,b.p,b.q,d*1.018);
  }
}
export function knotPaths(input={}){
  const pattern=input.conway?conwayInteger(input.conway):patternOf(input.pattern);
  const diameter=T.MathUtils.clamp(Number(input.diameter)||defaults.diameter,cordDiameter.min,cordDiameter.max);
  const paths=planar(pattern);
  // Pull in the inner bights before collision detection, retaining the tips.
  const tension=T.MathUtils.clamp(Number(input.tightness??defaults.tightness)||0,0,1);
  for(const path of paths)for(const p of path){
    p.multiplyScalar(1+(.72-tension)*.46*(1-T.MathUtils.smoothstep(p.length(),.1,1)));
  }
  const crossings=weave(paths,diameter,!!input.mirror!==!!pattern.mirror);
  settle(paths,diameter,tension);
  return {paths,crossings,diameter};
}
export function buildOrnament(input={}){
  const group=new T.Group(),pattern=patternOf(input.pattern);
  group.name='DecorativeKnot';
  const {paths,crossings,diameter}=knotPaths(input);
  group.userData={crossings,strands:paths.length};
  const mat=new T.MeshStandardMaterial({color:input.color||pattern.color,roughness:.78});
  for(const [i,path] of paths.entries()){
    const curve=new T.CatmullRomCurve3(path,true);
    curve.arcLengthDivisions=path.length*3;
    const mesh=new T.Mesh(new T.TubeGeometry(curve,path.length,diameter/2,10,true),mat);
    mesh.name='Cord-'+(i+1);group.add(mesh);
  }
  return group;
}

// Hang at a real crest. Two short bridle legs share the load for a split top.
export function ornamentPendant(motif,options){
  const root=new T.Group();
  const model=buildOrnament({pattern:motif.id,color:options.knotColor,diameter:options.knotDiameter});
  const points=model.children.flatMap(m=>m.geometry.parameters.path.points);
  const max=Math.max(...points.map(v=>v.y));
  const crest=points.filter(p=>max-p.y<.045).sort((a,b)=>Math.abs(a.x)-Math.abs(b.x))[0];
  const top=max+.075,scale=.055;
  const anchors=[crest];
  if(Math.abs(crest.x)>.08){
    const other=points.filter(v=>v.x*crest.x<0).sort((a,b)=>b.y-a.y)[0];
    if(other)anchors.push(other);
  }
  for(const p of anchors){
    const axis=new T.LineCurve3(new T.Vector3(0,top,0),p);
    model.add(new T.Mesh(new T.TubeGeometry(axis,2,.019,8),model.children[0].material));
  }
  model.scale.setScalar(scale);
  model.position.y=-top*scale;
  root.add(model);
  const sites=points.filter((_,i)=>i%5===0).map(p=>({local:p.clone().multiplyScalar(scale).add(model.position),radius:.008}));
  return {root,rig:{sites}};
}
