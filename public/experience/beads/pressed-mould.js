import {hasDie} from './czech.js';
import {dieFor} from './dies.js';
// The rim at z=0 follows the workshop's original flower and bird outlines.
// Distances and die depths use the same local units as beadStamp (18 across).
const birdStart=[-12.8,-4.6];
const birdSegments=[
  [-9.9,-4.1,-6.7,-2.1,-3,-1.1],[-.7,-.4,.5,-1.3,1.6,-4.2],[3.3,-8.3,9.3,-9.1,10.6,-4.8],
  [13,-3.7],[10.6,-2.1],[10.6,1.8,8.5,5.9,4.2,7],[.5,8.1,-4.3,6.6,-6.6,3.8],
  [-7.6,2.6,-8.2,1.6,-9.4,1.2],[-12,.7],[-10.1,-.9],[-11.5,-1.6,-12.5,-3,...birdStart],
];
function outline(shape){
  let start=birdStart,segments=birdSegments;
  if(shape==='czechFlower'){
    start=[-2.7,-3.72];
    segments=Array.from({length:5},(_,i)=>{
      const a=i*2*Math.PI/5,c=Math.cos(a),s=Math.sin(a);
      return [[-6.7,-10.7],[4.8,-13],[2.7,-3.72]].flatMap(([x,y])=>[x*c-y*s,x*s+y*c]);
    });
  }
  const points=[start];
  for(const controls of segments){
    const [x,y]=points.at(-1);
    if(controls.length===2){points.push(controls);continue;}
    const [ax,ay,bx,by,ex,ey]=controls;
    for(let i=1;i<=12;i++){
      const t=i/12,u=1-t;
      points.push([u*u*u*x+3*u*u*t*ax+3*u*t*t*bx+t*t*t*ex,u*u*u*y+3*u*u*t*ay+3*u*t*t*by+t*t*t*ey]);
    }
  }
  points.push(start);
  return points;
}
function signedDistance(loop,x,y){
  let minimum=Infinity,inside=false;
  for(let i=1;i<loop.length;i++){
    const [ax,ay]=loop[i-1],[bx,by]=loop[i],dx=bx-ax,dy=by-ay;
    const t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    minimum=Math.min(minimum,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
    if((ay>y)!==(by>y)&&x<ax+(y-ay)*dx/dy)inside=!inside;
  }
  return (inside?1:-1)*Math.sqrt(minimum);
}
const bump=(t)=>Math.exp(-t*t);
function flowerDie(x,y){
  const r=Math.hypot(x,y),a=Math.atan2(x,-y);
  const petal=(1+Math.cos(5*a-.12))/2;
  const recess=.18*bump((r-2.35)/.65)+.14*(1-petal)**3*bump((r-3.8)/2);
  const lobes=1.0*bump((r-5.8)/3.1)*petal;
  const rib=.42*bump((r-4.8)/2.3)*Math.max(0,Math.cos(5*a))**5;
  const heart=1.12*Math.exp(-((r/1.85)**4))-.30*bump(r/.65);
  return {height:lobes+rib+heart-.43*bump((r-2.35)/.55),recess};
}
function birdDie(x,y){
  const u=Math.max(0,Math.min(1,(x+6.8)/12.7));
  const width=Math.max(.1,3.4*Math.sin(Math.PI*u)**.7*(.65+.65*u));
  const v=(y-(-1.65+2.05*u-.55*Math.sin(Math.PI*u)))/width;
  // The shoulder stands proud; the feathers die into the tail, with two shallow grooves.
  const wing=1.48*Math.sin(Math.PI*u)**.58*Math.max(0,1-v*v)**.60;
  const grooves=.70*bump((u-.48)/.29)*(bump((v-.42)/.25)+.82*bump((v+.22)/.23))
    +.72*Math.sin(Math.PI*u)*bump((Math.abs(v)-1)/.24);
  const eye=Math.hypot(x-7.7,y+4.3);
  const recess=.32*grooves+.52*bump(eye/.76);
  const height=wing-grooves+.58*bump((x-4.1)/5)*bump((y-2.3)/3.5)
    +.38*bump(eye/1.65)-1.2*bump(eye/.86);
  return {height,recess};
}
const bore=.82;
const meshes=new Map();
export function pressedMould(shape,form={},method='pressed'){
  const custom=hasDie(shape)||shape==='clover',key=JSON.stringify([shape,form.relief,form.fullness,form.count,form.pattern,form.imprint,method]);
  if(meshes.has(key))return meshes.get(key);
  const flower=shape==='czechFlower';
  const {loop,die}=custom?dieFor(shape,form):{loop:outline(shape),die:flower?flowerDie:birdDie};
  const edgeDepth=flower?1.07:1.43,mid=.98;
  const clover=shape==='clover',rimWidth=clover?1.9+Math.min(.65,form.fullness??.65):1.7;
  function height(d,relief,displacement=0){
    const rim=Math.max(0,Math.min(1,d/rimWidth));
    const bevel=Math.sqrt(rim*(2-rim));
    // Roll the acrylic edge tangentially into each broad face.
    const z=mid+edgeDepth*bevel+(clover?bevel:rim)*relief;
    if(method==='table'&&shape==='plumpFlower')return Math.min(z,4.04);
    if(method==='table'&&custom){
      // Grind the plateau before cutting the impression into either face.
      const offset=rim*displacement;
      return Math.min(z-offset,2.59)+rim*.42*(relief-displacement)+offset;
    }
    return z;
  }
  const vertices=[],indices=[],cavities=[],edges=[],cache=new Map();
  function vertex(p,layer){
    const {x,y,d}=p,key=p.id+':'+layer;
    if(cache.has(key))return cache.get(key);
    const sign=Math.sign(layer);
    const relief=die(x,y);
    const z=Math.abs(layer)===1?height(d,relief.height,relief.displacement):Math.sqrt(Math.max(0,bore*bore-y*y));
    const index=vertices.push([x,y,sign*z])-1;
    edges.push(Math.abs(layer)===1?Math.max(0,1-d/1.9):1);
    if(custom){cavities.push(relief.recess);cache.set(key,index);return index;}
    const r=.64;
    const concavity=(die(x-r,y).height+die(x+r,y).height+die(x,y-r).height+die(x,y+r).height)/4-relief.height;
    cavities.push(Math.min(.64,relief.recess+Math.max(0,concavity)*.70)*Math.min(1,Math.max(0,d)));
    cache.set(key,index);return index;
  }
  function face(a,b,c,kind){
    if(a!==b&&b!==c&&a!==c)indices.push({v:[a,b,c],kind});
  }
  function wall(a,b,upper,lower){
    const i=vertex(a,lower),j=vertex(b,lower),k=vertex(b,upper),l=vertex(a,upper);
    face(i,j,k,'rim');face(i,k,l,'rim');
  }
  const points=new Map();
  function point(x,y,d){
    const id=Math.round(x*1e5)+','+Math.round(y*1e5);
    if(!points.has(id))points.set(id,{x,y,d:d??signedDistance(loop,x,y),id});
    return points.get(id);
  }
  // Clip a triangular grid to the approved contour. The y rows follow the bore,
  // so its wall meets both openings exactly and the cord can pass through.
  function clip(triangle,inBore){
    const polygon=[];
    for(let i=0;i<3;i++){
      const a=triangle[i],b=triangle[(i+1)%3];
      if(a.d>=0)polygon.push(a);
      if((a.d>0)!==(b.d>0)){
        const t=a.d/(a.d-b.d);
        polygon.push(point(a.x+t*(b.x-a.x),a.y+t*(b.y-a.y),0));
      }
    }
    if(polygon.length<3)return;
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length];
      if(Math.abs(a.d)<1e-6&&Math.abs(b.d)<1e-6){
        if(inBore){wall(a,b,1,2);wall(a,b,-2,-1);}
        else wall(a,b,1,-1);
      }
    }
    for(let i=2;i<polygon.length;i++){
      const a=polygon[0],b=polygon[i-1],c=polygon[i];
      face(vertex(a,1),vertex(b,1),vertex(c,1),'die');
      face(vertex(c,-1),vertex(b,-1),vertex(a,-1),'die');
      if(inBore){
        face(vertex(c,2),vertex(b,2),vertex(a,2),'bore');
        face(vertex(a,-2),vertex(b,-2),vertex(c,-2),'bore');
      }
    }
  }
  const step=['seahorse','birdCoin','dragonfly','clover'].includes(shape)?.235:custom?.355:.65,ys=[];
  for(let y=-11.95;y< -bore-.25;y+=step)ys.push(y);
  for(let i=0;i<=6;i++)ys.push(-bore*Math.cos(i*Math.PI/6));
  for(let y=bore+.75*step;y<13;y+=step)ys.push(y);
  const rows=ys.map(y=>Array.from({length:Math.ceil(30/step)},(_,i)=>point(-14.57+i*step,y)));
  for(let j=1;j<rows.length;j++)for(let i=1;i<rows[j].length;i++){
    const a=rows[j-1][i-1],b=rows[j-1][i],c=rows[j][i],d=rows[j][i-1];
    const inside=Math.abs((a.y+c.y)/2)<bore;
    clip([a,b,c],inside);clip([a,c,d],inside);
  }
  // Average face normals on each continuous surface. The hole has its own normals.
  const normals=vertices.map(()=>[0,0,0]);
  for(const {v:[a,b,c]} of indices){
    const p=vertices[a],q=vertices[b],r=vertices[c];
    const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],ex=r[0]-p[0],ey=r[1]-p[1],ez=r[2]-p[2];
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
    for(const i of [a,b,c]){normals[i][0]+=nx;normals[i][1]+=ny;normals[i][2]+=nz;}
  }
  const mesh={vertices,indices,cavities,edges,normals:normals.map(n=>{const len=Math.hypot(...n)||1;return n.map(v=>v/len);})};
  if(meshes.size>=18)meshes.delete(meshes.keys().next().value);
  meshes.set(key,mesh);return mesh;
}
