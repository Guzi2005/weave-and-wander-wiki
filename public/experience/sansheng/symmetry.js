import {geometry,divisions,registerSeed} from './corners.js';
import {types} from './isohedral-data.js';
// Isometries in SVG/canvas order. Hexagonal lattices use a centred rectangular repeat.
export const bands=[
  ['f1','平移','p1'],['fv','左右镜映','p1m1'],['fh','上下镜映','p11m'],['fg','滑移','p11g'],
  ['f2','半转','p2'],['f2g','镜映滑移','p2mg'],['f2m','双镜映','p2mm']
];
export const planes=[
  ['p1','平移'],['pm','单镜'],['pg','滑移'],['cm','错行镜映'],
  ['p2','半转'],['pmm','双镜'],['pmg','镜映滑移'],['pgg','双滑移'],['cmm','错行双镜'],
  ['p3','三旋'],['p3m1','三旋边镜'],['p31m','三旋角镜'],
  ['p4','四旋'],['p4m','四旋镜映'],['p4g','四旋滑移'],['p6','六旋'],['p6m','六旋镜映']
];
export const rules=[...bands,...planes];
const R=Math.sqrt(3),identity=[1,0,0,1,0,0];
export const point=([a,b,c,d,x,y],[u,v])=>[a*u+c*v+x,b*u+d*v+y];
export const inverse=([a,b,c,d,x,y])=>[a,c,b,d,-a*x-b*y,-c*x-d*y];
export function compose([a,b,c,d,x,y],[e,f,g,h,i,j]){
  return [a*e+c*f,b*e+d*f,a*g+c*h,b*g+d*h,a*i+c*j+x,b*i+d*j+y];
}
const move=(x,y)=>[1,0,0,1,x,y];
const rot=n=>[Math.cos(n),Math.sin(n),-Math.sin(n),Math.cos(n),0,0];
const left=[-1,0,0,1,1,0],down=[1,0,0,-1,0,1],glide=[1,0,0,-1,.5,1];
const half=[-1,0,0,-1,1,1],quarter=[0,1,-1,0,1,0],offset=move(.5,.5),hex=move(.5,R/2);
const tri=rot(2*Math.PI/3),six=rot(Math.PI/3);
const generators={
  f1:[],fv:[left],fh:[down],fg:[glide],f2:[half],f2g:[left,glide],f2m:[left,down],
  p1:[],pm:[left],pg:[glide],cm:[left,offset],p2:[half],pmm:[left,down],pmg:[left,glide],
  pgg:[compose(offset,left),compose(offset,down)],cmm:[left,down,offset],
  p3:[tri,hex],p3m1:[tri,hex,left],p31m:[tri,hex,[1,0,0,-1,0,0]],
  p4:[quarter],p4m:[quarter,left],p4g:[quarter,compose(offset,left)],p6:[six,hex],p6m:[six,hex,left]
};
const seed={
  f1:[.5,.5],fv:[.25,.5],fh:[.5,.25],fg:[.25,.5],f2:[.25,.5],f2g:[.125,.25],f2m:[.25,.25],
  p1:[.5,.5],pm:[.25,.5],pg:[.25,.5],cm:[.25,.25],p2:[.25,.5],pmm:[.25,.25],
  pmg:[.125,.25],pgg:[.25,.14],cmm:[.125,.25],p4:[.25,.25],p4m:[.14645,.35355],p4g:[.14645,.14645],
  p3:[.33,.05],p3m1:[1/3,0],p31m:[.31,.16],p6:[.33,.09],p6m:[.3943,.1057]
};
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const wrap=(n,size)=>n-Math.floor(n/size+1e-7)*size;
// Canonical representative of a transformed seed in the rectangular cell.
function applyGenerator(g,m,s,h){
  const n=compose(g,m),[x,y]=point(n,s);
  n[4]+=wrap(x,1)-x;
  n[5]+=wrap(y,h)-y;
  return n;
}
function orbit(id,h,s){
  const group=[identity];
  for(const m of group)for(const g of generators[id]){
    const n=applyGenerator(g,m,s,h);
    if(!group.some(t=>distance(point(t,s),point(n,s))<1e-6)){
      if(group.length>=24)throw Error('无法闭合的对称群');
      group.push(n);
    }
  }
  return group;
}
// Expand a rule as a program of elementary operations. Keep the renderer’s
// original group order intact: its indices also determine the colour cycle.
export function ruleProgram(id,brick,corners){
  const {group,s,h,band,rise=0}=domain(id,brick,corners);
  const drift=rise*h/divisions;
  const marks=[group[0]],steps=[],seen=new Map([[0,0]]);
  function emit(op,copies,angle=0){
    steps.push({op,angle,copies});
  }
  function expand(g,unwrapped){
    const copies=[];
    for(const [i,from] of [...seen]){
      const input=unwrapped.get(i)||group[i];
      const [tx,ty]=point(compose(g,input),s);
      const j=group.findIndex(m=>{
        const [x,y]=point(m,s),col=Math.round(tx-x),dy=ty-y-col*drift;
        return Math.hypot(tx-x-col,dy-h*Math.round(dy/h))<1e-6;
      });
      if(j<0)throw Error('连续变换超出单元');
      if(seen.has(j))continue;
      unwrapped.set(j,compose(g,input));
      seen.set(j,marks.length);
      copies.push({from,to:marks.length});
      marks.push(group[j]);
    }
    if(!copies.length)return false;
    const [a,b,c,d]=g;
    if(a*d-b*c<0){
      // Resolve a glide into reflection normal to its axis, then a
      // translation parallel to it, including any cell wrap.
      const slides=[];
      for(const pair of copies){
        const start=point(marks[pair.from],s),end=point(marks[pair.to],s);
        const dx=end[0]-start[0],dy=end[1]-start[1];
        const x=((1+a)*dx+c*dy)/2,y=(b*dx+(1+d)*dy)/2;
        if(Math.hypot(x,y)<1e-7)continue;
        pair.mid=compose(move(-x,-y),marks[pair.to]);
        slides.push({...pair,replace:true});
      }
      emit('reflect',copies);
      if(slides.length)emit('slide',slides);
    }else if(Math.abs(a-1)<1e-7)emit('offset',copies);
    else emit('rotate',copies,Math.atan2(b,a));
    return true;
  }
  while(seen.size<group.length){
    const before=seen.size;
    for(const g of brick>=100||corners?group.slice(1):generators[id]){
      // Take powers around the same centre before wrapping into the cell.
      const unwrapped=new Map();
      while(expand(g,unwrapped)){ /* finish this generator's successive powers */ }
    }
    if(before===seen.size)throw Error('连续方式缺少生成元');
  }
  function repeat(op,count,x,y){
    const base=marks.slice();
    for(let i=1;i<count;i++){
      const copies=base.map((m,j)=>({
        from:j+(i-1)*base.length,to:marks.push(compose(move(i*x,i*y),m))-1
      }));
      emit(op,copies);
    }
  }
  repeat('across',group.length===1||id==='fh'?3:group.length<=4?2:1,1,drift);
  if(!band&&group.length<4)repeat('down',2,0,h);
  return {marks,steps,indices:[...seen.keys()]};
}
// Bisect neighbouring sites to obtain a fundamental tile. Each edge has an
// inverse image on the master tile, including self-paired half-turn edges.
function bisect(poly,[x,y],[u,v]){
  const side=([a,b])=>(a-(x+u)/2)*(u-x)+(b-(y+v)/2)*(v-y);
  const result=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],a=side(p),b=side(q);
    if(a<=1e-8)result.push(p);
    if(a*b<0&&Math.abs(a)>1e-8&&Math.abs(b)>1e-8)
      result.push([p[0]+(q[0]-p[0])*a/(a-b),p[1]+(q[1]-p[1])*a/(a-b)]);
  }
  return result;
}
const cache=new Map();
// Additional Voronoi seeds change the tile and edge pairing, preserving the group.
export const bricks={
  pg:[[7/24,1/3]],p2:[[1/3,1/4]],pmg:[[1/8,11/24]],
  pgg:[[5/24,5/24],[1/4,1/4]],cmm:[[1/8,1/8]],
  p3:[[1/4,5*R/12]],p31m:[[3/8,5*R/24]],p4:[[5/24,7/24]],
  p4g:[[1/24,5/24]],p6:[[1/6,R/6],[1/4,5*R/12]]
};
// IH codes are stored above 100 to keep older seed indices stable.
// Edge frame = [orbit, tangent direction, inward normal sign, symmetry].
// Symmetry 1 folds at the midpoint, 2 makes a half-turn there.
function isohedral(id,ih,corners,seedCell){
  const {rule,h,polygon,aspect,edges:frames,mirror,width=1,rise=0}=corners?geometry(ih,corners):types[ih];
  if(rule!==id)throw Error('基砖与对称群不匹配');
  const s=aspect[0].slice(4);
  const group=aspect.map(([a,b,c,d,x,y])=>[a,b,c,d,x-a*s[0]-c*s[1],y-b*s[0]-d*s[1]]);
  let radius=Infinity;
  const edges=polygon.map((p,i)=>{
    const q=polygon[(i+1)%polygon.length],length=distance(p,q);
    const nx=(p[1]-q[1])/length,ny=(q[0]-p[0])/length;
    radius=Math.min(radius,Math.abs((s[0]-p[0])*nx+(s[1]-p[1])*ny));
    if(seedCell)return {...seedCell.edges[i],p,q,nx,ny,length};
    const [family,dir,sign,sym]=frames[i],mates=[];
    frames.forEach(([key,t,n],edge)=>{
      if(key!==family)return;
      if(edge!==i)mates.push({edge,reverse:t!==dir,sign:n*sign});
      if(sym)mates.push({edge,reverse:t===dir,sign:n*sign*(sym===2?-1:1)});
    });
    const {edge:pair,reverse}=mates[0];
    return {p,q,nx,ny,length,family,sym,mates,pair,reverse};
  });
  // The fixed line of the reflection component runs midway between
  // the seed and its glided image. The parallel displacement gives direction.
  const glides=[];
  for(const m of group){
    const [a,b,c,e]=m;
    if(a*e-b*c>=0)continue;
    const [x,y]=point(m,s),dx=x-s[0],dy=y-s[1];
    const u=((1+a)*dx+c*dy)/2,v=(b*dx+(1+e)*dy)/2;
    if(Math.hypot(u,v)<1e-7)continue;
    const start=[s[0]+(dx-u)/2,s[1]+(dy-v)/2];
    glides.push([start,[start[0]+u,start[1]+v]]);
  }
  const result={id,cornerKey:ih,ih:seedCell?undefined:ih,h,s,band:false,edges,group,radius,glides,width,rise};
  if(mirror){
    const [x,y]=mirror,a=x*x-y*y,b=2*x*y;
    result.reflect=compose(move(...s),compose([a,b,b,-a,0,0],move(-s[0],-s[1])));
    const v=(u,w)=>[s[0]+x*u-y*w,s[1]+y*u+x*w];
    result.half='M'+[v(-3,0),v(3,0),v(3,3),v(-3,3)].join('L')+'Z';
    result.axis=[v(-2,0),v(2,0)];
  }
  return result;
}
export function domain(id,brick=0,corners){
  if(corners&&brick>=100)return isohedral(id,brick-100,corners);
  const key=id+':'+brick;
  if(corners)return isohedral(id,key,corners,domain(id,brick));
  if(cache.has(key))return cache.get(key);
  if(!Object.hasOwn(generators,id))throw Error('未知的连续方式');
  if(brick>=100){
    const result=isohedral(id,brick-100);
    cache.set(key,result);return result;
  }
  const band=id.startsWith('f'),h=/^p[36]/.test(id)?R:1,s=brick?bricks[id][brick-1]:seed[id],group=orbit(id,h,s);
  const neighbours=[];
  let polygon=[[-2,band?0:-2],[2,band?0:-2],[2,band?1:3],[-2,band?1:3]];
  for(const m of group)for(let i=-1;i<=1;i++)for(let j=band?0:-1;j<=(band?0:1);j++){
    const t=compose(move(i,j*h),m),q=point(t,s);
    if(distance(q,s)<1e-6)continue;
    neighbours.push(t);polygon=bisect(polygon,s,q);
  }
  let radius=Infinity;
  const edges=polygon.map((p,i)=>{
    const q=polygon[(i+1)%polygon.length],length=distance(p,q);
    const nx=(p[1]-q[1])/length,ny=(q[0]-p[0])/length;
    radius=Math.min(radius,Math.abs((s[0]-p[0])*nx+(s[1]-p[1])*ny));
    const mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
    const other=neighbours.find(m=>Math.abs(distance(mid,point(m,s))-distance(mid,s))<1e-7);
    if(!other)return {p,q,length,nx,ny,pair:-1};
    const inv=inverse(other),start=point(inv,p),end=point(inv,q);
    const pair=polygon.findIndex((v,j)=>distance(v,start)<1e-6&&distance(polygon[(j+1)%polygon.length],end)<1e-6||
      distance(v,end)<1e-6&&distance(polygon[(j+1)%polygon.length],start)<1e-6);
    if(pair<0)throw Error('接边失败 '+id);
    const reverse=distance(polygon[pair],end)<1e-6;
    return {p,q,length,nx,ny,pair,reverse,locked:pair===i&&!reverse};
  });
  const result={id,h,s,band,edges,group,radius};
  if(!band){
    result.cornerKey=key;
    registerSeed(key,{rule:id,h,polygon,aspect:group.map(m=>[...m.slice(0,4),...point(m,s)])});
  }
  cache.set(key,result);
  return result;
}
export function vertex(edge,t,bend,r){
  return [edge.p[0]*(1-t)+edge.q[0]*t+edge.nx*bend*r,edge.p[1]*(1-t)+edge.q[1]*t+edge.ny*bend*r];
}
export function edgeKnots(shape,controls,i){
  const e=shape.edges[i],knots=[];
  for(const c of controls){
    if(c.edge===i)knots.push(c);
    if(e.mates){
      for(const mate of e.mates)if(mate.edge===c.edge)knots.push({...c,t:mate.reverse?1-c.t:c.t,bend:mate.sign*c.bend});
    }else if(c.edge===e.pair)knots.push({...c,t:e.reverse?1-c.t:c.t,bend:-c.bend});
  }
  return knots.sort((a,b)=>a.t-b.t);
}
