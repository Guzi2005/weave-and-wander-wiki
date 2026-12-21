import {unit,measurements,patternMesh,cutDepth} from './toga-pattern.js';
import * as T from '../vendor/three/build/three.module.js';
import {wearableGLB} from './garment-patterns-model.js';

const {clamp,lerp,smoothstep}=T.MathUtils;
const {sin,cos,PI,hypot}=Math;
const vec=(...xyz)=>new T.Vector3(...xyz);
export const togaPresets=[
  {id:'virilis',label:'本白',params:{color:'#eee6d3',border:'#916e4e',trim:0}},
  {id:'praetexta',label:'紫缘',params:{color:'#fff5df',border:'#782949',trim:7}},
  {id:'slate',label:'石青',params:{color:'#6b8491',border:'#dbb67b',trim:4}}
];
export const togaSpecs=[
  ['length','布长',480,660,5,'cm'],['depth','弧深',200,330,5,'cm'],
  ['folds','肩褶',3,9,1,'道'],['lambda','半列距',3,11,1,'cm'],['hip','髋部落差',38,70,1,'cm'],
  ['throwLength','回披余量',70,140,5,'cm'],['stiffness','挺度',5,95,1,'%'],['trim','缘宽',0,14,1,'cm']
];
export const togaDefaults={length:600,depth:300,folds:6,lambda:7,hip:54,throwLength:110,stiffness:38,...togaPresets[0].params};
export function normalizeToga(input={}){
  const p={...togaDefaults};
  for(const [key,,lo,hi] of togaSpecs){
    if(Number.isFinite(input[key]))p[key]=clamp(Math.round(input[key]),lo,hi);
  }
  for(const key of ['color','border'])if(/^#[a-f\d]{6}$/i.test(input[key]))p[key]=input[key];
  return p;
}

// Coordinates along the straight selvedge, in cm. C, Ps and Ph follow fig. 5.
// The shoulder span and shoulder-to-hip distance are scaled to the Wiki figure.
export function togaPattern(input){
  return measurements(normalizeToga(input));
}
export function togaRecipe(input){
  return {schema:'ww-node-recipe-v1',id:'toga',group:'garment-patterns',label:'托加',model:'toga',
    image:'/assets/node-styles/toga.webp',record_id:'WW-BIB-TOGA-2019',parameters:normalizeToga(input),
    pattern:{unit:'cm',...togaPattern(input)}};
}

export function togaDrawing(input){
  const {length:w,depth:h,C,Ps,Ph,returnAt,color,border,trim}=togaPattern(input);
  const {points,faces,triples}=patternMesh(togaPattern(input),false);
  let net='';
  for(let i=0;i<faces.length;i+=3)net+='M'+faces.slice(i,i+3).map(k=>points[k].join(',')).join('L')+'Z';
  const arc=`M0 0H${w}A${w/2} ${h} 0 0 1 0 0Z`;
  const line=(x,label,y)=>`<path d="M${x} 0V${h*Math.sqrt(1-(2*x/w-1)**2)}" stroke-dasharray="5 4"/><text x="${x}" y="${y}">${label}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}cm" height="${h}cm" viewBox="0 0 ${w} ${h}" role="img" aria-label="托加展开图，单位厘米">
    <defs><clipPath id="toga-cut"><path d="${arc}"/></clipPath></defs>
    <path d="${arc}" fill="${color}" stroke="${border}" stroke-width="${trim*2}" clip-path="url(#toga-cut)"/>
    <g fill="none" stroke="#4e5658" stroke-width="1.2"><path d="${arc}"/>
    <path d="${net}" stroke-width=".54" opacity=".65"/>
    ${triples[3].flatMap(col=>col.filter((_,i)=>i%2===0).map(id=>`<circle cx="${points[id][0]}" cy="${points[id][1]}" r="2.4" fill="#ad3642"/>`)).join('')}
    <g text-anchor="middle" font-size="15" font-family="sans-serif" fill="#233637" stroke="#fff" stroke-width="3" paint-order="stroke">
      ${[[C,'C',30],[Ps,'Ps',54],[Ph,'Ph',30],[returnAt,'回披',30]].map(([x,k,y])=>line(x,k,y)).join('')}
      <text x="${w*.53}" y="${h*.66}">${w} × ${h} cm</text>
    </g></g></svg>`;
}

// The short tunic is a separate lining on the figure, never a second toga panel.
function tunic(){
  const rings=[[1.925,.103,.094],[1.897,.146,.11],[1.82,.185,.135],[1.69,.202,.157],[1.53,.201,.156],
    [1.36,.207,.15],[1.25,.226,.178],[1.1,.257,.188],[.85,.264,.194],[.76,.27,.195]];
  const path=new T.CatmullRomCurve3(rings.map(([y,x,z])=>vec(x,y,z)));
  const points=path.getPoints(36).map(p=>vec(p.x,p.y,0));
  const g=new T.LatheGeometry(points,64),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
    const t=i%points.length/36,a=Math.floor(i/points.length)*PI/32;
    const r=path.getPoint(t),fold=.006*t*cos(14*a);
    const armhole=smoothstep(1.82-r.y,0,.21)*smoothstep(r.y,.81,1.18);
    const waist=clamp(.202+(1.53-r.y)*.166,.191,.259);
    const ease=smoothstep(1.31-r.y,0,.28);
    pos.setXYZ(i,(lerp(r.x+fold,waist,armhole)+.025*ease)*sin(a),r.y,.012*t+(r.z+.017+.035*ease+fold)*cos(a));
  }
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:'#b5a08c',side:T.DoubleSide}));
  mesh.name='TogaTunic';
  return mesh;
}

// Initial placement for the constraint solver. Each branch follows a portion
// of the straight edge. v runs across the cloth from selvedge to curved hem.
function place(p,x,v,phase){
  const {length:L,C,Ps,Ph,returnAt:R,folds}=p;
  const wave=cos(2*PI*folds*v),ridge=(1-wave)/2;
  const gather=vec(.162+.009*(p.m-1)*v,1.867-.19*ridge,.098*sin(PI*v));
  // Once the cloth is on the shoulder, release the lower gathers.
  if(phase>=2){
    const release=smoothstep(v,.04,1);
    gather.y-=1.36*release;
    gather.x+=.18*sin(PI*v)-.01*release;
    gather.z*=.36;
  }
  if(x>=C){
    const t=(x-C)/(L-C),drop=unit*(x-C);
    return gather.lerp(vec(.14-.14*t+.24*v*(1-t),1.867-drop-1.32*v*(1-t),
      .19+.035*t+.022*sin(6*PI*v)+.014*cos(13*t)),smoothstep(t,0,.31));
  }
  if(phase===1){
    const t=(C-x)/C;
    return gather.lerp(vec(.16+1.7*t,1.87-.45*t-v*cutDepth(p,x)*.005,-.27-.05*wave),smoothstep(t,0,.18));
  }
  const back=vec(-.162-.12*v,1.867-1.59*v,-.065-.15*sin(PI*v/2));
  if(x>=Ps){
    const t=(C-x)/(C-Ps);
    const q=gather.lerp(back,t);
    const fall=smoothstep(t,0,.48);
    q.z-=sin(PI*t)*(.16+.14*v+.026*wave);
    q.y-=.19*v*(fall-t);
    q.x+=.03*v*sin(PI*t);
    return q;
  }
  const hip=vec(-.215-.093*v,1.867-p.hip*unit-1.11*v,0);
  if(x>=Ph){
    const t=(Ps-x)/(Ps-Ph);
    const q=back.lerp(hip,t);
    q.z-=sin(PI*t)*(.064+.031*wave);
    q.y-=sin(PI*t)*.07;
    return q;
  }
  if(phase===2){
    const t=(Ph-x)/Ph;
    return hip.lerp(vec(-.23-1.58*t,1.37-1.12*v*cutDepth(p,x)/cutDepth(p,Ph)-.58*t,.1+.05*wave*(1-t)),smoothstep(t,0,.15));
  }
  const over=vec(.158+.30*v,1.901-1.17*v,.045);
  if(x<=R){
    const t=1-x/R;
    const q=over.lerp(vec(.08-.25*t+.34*v*(1-t),1.9-unit*R*t-(1.18-.63*t)*v*Math.min(1,cutDepth(p,x)/100),
      -.261+.034*(1-t)*cos(5*PI*v+2*t)),smoothstep(t,0,.43));
    q.y=Math.max(.155,q.y);
    return q;
  }
  const s=(Ph-x)/(Ph-R),arch=sin(PI*s);
  const q=hip.lerp(over,s);
  // Leave surplus length under the right arm for the hanging folds.
  q.x+=.028*(2*s-1)*arch;
  q.y-=(.085+.103*v)*arch+.057*v*sin(PI*s*2)+.074*sin(PI*v)*sin(2*PI*s);
  q.z+=Math.pow(arch,.63)*(.30+.03*v+.036*wave+.018*cos(10*s+v*5));
  return q;
}

function buildSheet(p,phase){
  const {points,faces,triples,grips}=patternMesh(p);
  const target=[],uv=[],shades=[],flat=[],locked=new Float32Array(points.length).fill(1);
  const dye=new T.Color(p.color),trim=new T.Color(p.border);
  for(const [x,z] of points){
    const depth=cutDepth(p,x),v=depth?z/depth:0;
    const q=phase?place(p,x,v,phase):vec((x-p.length/2)*.0056,2.32-z*.0056,.38);
    target.push(q.x,q.y,q.z);
    flat.push(x*unit,z*unit);
    uv.push(x/p.length,1-z/p.depth);
    const dist=Math.min(z,(1-hypot(2*x/p.length-1,z/p.depth))*p.depth);
    shades.push(...(p.trim&&dist<p.trim?trim:dye).toArray());
  }
  const gathered=[];
  for(const col of triples[3])for(let k=0;k<p.m;k+=2){
    const id=col[k];
    gathered.push([id,k]);
    if(phase>=2&&k>0)continue;
    locked[id]=0;
    if(phase){
      const [x]=points[id];
      target[id*3]=.162+k*.009;
      target[id*3+1]=1.867-.05*(k/(p.m-1))**2;
      target[id*3+2]=(x-p.C)*unit;
    }
  }
  if(phase>=2)locked[grips[1]]=locked[grips[2]]=0;
  if(phase===3)locked[grips[0]]=0;
  const g=new T.BufferGeometry();
  g.setIndex(faces);
  for(const [name,array,size] of [['position',target,3],['color',shades,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(array,size));
  const sheet=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  sheet.name='Toga';
  sheet.frustumCulled=false;
  return {sheet,target:new Float32Array(target),flat,locked,shades,gathered};
}

// Each triangle shares its three structural links with its neighbours.
// Across an interior edge a softer diagonal resists bending.
function drape(p,state,phase,start){
  const {sheet,target:goal,flat,locked,shades,gathered}=state,g=sheet.geometry;
  const target=goal.slice();
  const {position,color}=g.attributes,x=position.array,prev=x.slice();
  const edges=[],stiff=p.stiffness/100,opposite=new Map();
  function link(i,j,k){
    const cut=hypot(flat[2*i]-flat[2*j],flat[2*i+1]-flat[2*j+1]);
    edges.push(3*i,3*j,cut,k/(locked[i]+locked[j]||1));
  }
  const ids=g.index.array;
  for(let i=0;i<ids.length;i+=3)for(let j=0;j<3;j++){
    const a=ids[i+j],b=ids[i+(j+1)%3],c=ids[i+(j+2)%3];
    const key=Math.min(a,b)*locked.length+Math.max(a,b);
    if(opposite.has(key))link(opposite.get(key),c,.018+stiff*.13);
    else {link(a,b,.82);opposite.set(key,c)}
  }
  const constraints=new Float32Array(edges);
  let travel=0;
  const origin=start?.length===x.length?start.slice():null;
  if(origin){x.set(origin);prev.set(origin)}
  function moveGrips(){
    const t=smoothstep(++travel,phase===1?11:0,38);
    const slide=phase===1?.38*sin(PI*smoothstep(travel,12,38)):0;
    const lift=sin(t*PI);
    for(let i=0;i<x.length;i+=3){
      const far=1-smoothstep(flat[2*i/3]/unit,p.returnAt,p.Ph);
      target[i]=lerp(origin[i],goal[i],t)+slide;
      target[i+1]=lerp(origin[i+1],goal[i+1],t)+lift*far*.52;
      target[i+2]=lerp(origin[i+2],goal[i+2],t)+lift*far*(phase===3?.45:-.19);
      if(!locked[i/3])x.set(target.subarray(i,i+3),i);
    }
    if(phase===1)for(const [id,k] of gathered){
      x[3*id+2]+=k*.09*smoothstep(travel,0,11)*(1-t);
    }
  }
  function solve(){
    for(let n=0;n<constraints.length;n+=4){
      const a=constraints[n],b=constraints[n+1];
      const dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2];
      const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(d<1e-7)continue;
      // At display resolution, sub-grid folds allow compression.
      const f=(1-constraints[n+2]/d)*constraints[n+3]*(d<constraints[n+2]?.012:1);
      const l=f*locked[a/3],r=f*locked[b/3];
      x[a]+=dx*l;x[a+1]+=dy*l;x[a+2]+=dz*l;
      x[b]-=dx*r;x[b+1]-=dy*r;x[b+2]-=dz*r;
    }
  }
  function contact(){
    for(let i=0;i<x.length;i+=3){
      if(!locked[i/3])continue;
      const y=x[i+1],side=Math.sign(x[i]);
      x[i+1]=Math.max(.17,y);
      if(y>1.93)continue;
      const shoulder=smoothstep(y,1.78,1.93);
      const t=clamp((1.86-y)/.64,0,1);
      const leg=smoothstep(1.38-y,0,.32);
      const rx=.204+.038*t+.072*leg-.07*shoulder,rz=.178+.032*t+.044*leg-.06*shoulder,cz=.018*t;
      const a=x[i]/rx,b=(x[i+2]-cz)/rz,d=a*a+b*b;
      if(d<1&&d>1e-9){
        const m=1/Math.sqrt(d);
        x[i]*=m;x[i+2]=cz+(x[i+2]-cz)*m;
      }
      // Keep the hip turn in the channel between the right arm and torso.
      // Outside this channel the folded cloth goes in front of or behind the arm.
      const along=flat[2*i/3]/unit;
      if(Math.abs(along-p.returnAt)<25&&x[i]>0&&y>1.025&&y<1.86&&Math.abs(x[i+2]-.028*t)<.155){
        const width=.247+.19*t-.054*shoulder;
        const clearance=clamp(1-Math.abs(x[i+2]-.028*t)/.155,0,1);
        x[i]=Math.max(x[i],width-.46*(1-clearance)**2);
      }
      if(Math.abs(along-p.Ph)<26&&x[i]<0&&y<1.62){
        const ease=smoothstep(y,.85,1.08);
        const gap=Math.max(rx,clamp((1.63-y)*.142+.182,.182,.235));
        const z=Math.abs(x[i+2]-cz);
        const limit=gap+.08*smoothstep(z,.036,.14);
        x[i]=lerp(x[i],Math.max(x[i],-limit),ease);
      }
      if(y<1.03||y>1.86)continue;
      if(side<0&&Math.abs(along-p.Ph)<26&&y<1.39)continue;
      const cx=side*(.144+.171*t),dx=x[i]-cx,dz=x[i+2]-.028*t;
      const r=.078+.016*t-.036*shoulder+(along<=p.returnAt+25?.018:0),dd=dx*dx+dz*dz;
      if(dd<r*r&&dd>1e-9){
        const m=r/Math.sqrt(dd);
        x[i]=cx+dx*m;x[i+2]=.028*t+dz*m;
      }
    }
  }
  function step(turn){
    for(let i=0;i<x.length;i+=3){
      if(!locked[i/3])continue;
      const free=clamp((1.91-target[i+1])*.62,0,1);
      const guide=(.12+.06*stiff)*(1-.74*free);
      const wind=turn*free*.26,dx=x[i],dz=x[i+2];
      for(let j=i;j<i+3;j++){
        const current=x[j];
        x[j]+=(current-prev[j])*.866+(target[j]-current)*guide;
        prev[j]=current;
      }
      x[i]-=dz*wind;x[i+2]+=dx*wind;
      x[i+1]-=.00165;
    }
    for(let k=0;k<3;k++){solve();contact()}
  }
  function update(){
    position.needsUpdate=true;g.computeVertexNormals();
    const normal=g.attributes.normal.array;
    // Average lighting over the triangle one-ring, including fan vertices.
    const light=new Float32Array(locked.length),count=new Uint16Array(locked.length);
    for(let i=0;i<x.length;i+=3){
      const dot=-.39*normal[i]+.63*normal[i+1]+.67*normal[i+2];
      light[i/3]=Math.abs(dot);
    }
    const total=light.slice();
    for(let pass=0;pass<2;pass++){
      count.fill(0);
      for(let i=0;i<ids.length;i+=3)for(let j=0;j<3;j++){
        const a=ids[i+j];
        total[a]+=light[ids[i+(j+1)%3]]+light[ids[i+(j+2)%3]];
        count[a]+=2;
      }
      for(let i=0;i<light.length;i++)light[i]=total[i]/(1+count[i]);
      total.set(light);
    }
    for(let i=0;i<light.length;i++){
      const v=.45+.55*light[i];
      for(let k=i*3;k<i*3+3;k++)color.array[k]=shades[k]*v;
    }
    color.needsUpdate=true;
  }
  if(phase>0&&!origin)for(let n=0;n<25;n++)step(0);
  update();
  const settled=x.slice();
  let remaining=origin?102:0,accumulator=0,pending=0;
  return (dt,yaw,turn,{reset=false}={})=>{
    if(!phase)return false;
    if(reset&&!origin){
      x.set(settled);prev.set(settled);remaining=accumulator=pending=0;update();return true;
    }
    if(Number.isFinite(turn)&&Math.abs(turn)>.00001){
      pending+=clamp(turn,-.2,.2);
      remaining=76;
    }
    if(!remaining||!(dt>0))return false;
    accumulator=Math.min(accumulator+dt*60,3);
    const count=Math.floor(accumulator);
    if(count){
      for(let n=0;n<count;n++){
        if(origin&&travel<38)moveGrips();
        step(pending/count);
      }
      remaining=Math.max(0,remaining-count);
      pending=0;accumulator-=count;update();
    }
    return true;
  };
}

export function buildToga(input={},phase=3,start){
  const p=togaPattern(input),group=new T.Group();
  const state=buildSheet(p,phase);
  group.name='RomanToga';
  if(phase>0)group.add(tunic());
  group.add(state.sheet);
  if(phase>0)group.userData.advance=drape(p,state,phase,start);
  else {state.sheet.geometry.computeVertexNormals();group.userData.advance=()=>false}
  return group;
}

export function togaGLB(input){
  const group=buildToga(input);
  group.getObjectByName('TogaTunic').visible=false;
  return wearableGLB(group,'toga',normalizeToga(input));
}
