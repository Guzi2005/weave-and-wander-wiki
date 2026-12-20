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
  ['folds','肩褶',3,9,1,'道'],['hip','髋部落差',38,70,1,'cm'],
  ['throwLength','回披余量',70,140,5,'cm'],['stiffness','挺度',5,95,1,'%'],['trim','缘宽',0,14,1,'cm']
];
export const togaDefaults={length:600,depth:300,folds:6,hip:54,throwLength:110,stiffness:38,...togaPresets[0].params};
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
  const p=normalizeToga(input),C=(p.length-p.throwLength-146)*.51;
  return {...p,C,Ps:C+36,Ph:C+36+p.hip,returnAt:p.length-p.throwLength};
}
export function togaRecipe(input){
  return {schema:'ww-node-recipe-v1',id:'toga',group:'garment-patterns',label:'托加',model:'toga',
    image:'/assets/node-styles/toga.webp',record_id:'WW-BIB-TOGA-2019',parameters:normalizeToga(input),
    pattern:{unit:'cm',...togaPattern(input)}};
}

export function togaDrawing(input){
  const {length:w,depth:h,C,Ps,Ph,returnAt,folds,color,border,trim}=togaPattern(input);
  const arc=`M0 0H${w}A${w/2} ${h} 0 0 1 0 0Z`;
  const line=(x,label,y)=>`<path d="M${x} 0V${h*Math.sqrt(1-(2*x/w-1)**2)}" stroke-dasharray="5 4"/><text x="${x}" y="${y}">${label}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}cm" height="${h}cm" viewBox="0 0 ${w} ${h}" role="img" aria-label="托加展开图，单位厘米">
    <defs><clipPath id="toga-cut"><path d="${arc}"/></clipPath></defs>
    <path d="${arc}" fill="${color}" stroke="${border}" stroke-width="${trim*2}" clip-path="url(#toga-cut)"/>
    <g fill="none" stroke="#4e5658" stroke-width="1.2"><path d="${arc}"/>
    ${Array.from({length:folds},(_,i)=>`<path d="M${C-12} ${(i+1)*h/(folds+2)}h24"/>`).join('')}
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
    const waist=clamp(.174+(1.53-r.y)*.142,.152,.207);
    pos.setXYZ(i,lerp(r.x+fold,waist,armhole)*sin(a),r.y,.018*t+(r.z+fold)*cos(a));
  }
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:'#b5a08c',side:T.DoubleSide}));
  mesh.name='TogaTunic';
  return mesh;
}

// Sample the trajectory of a weft line. Moving guides gather C over the left
// shoulder, wrap the far edge under the opposite arm and return over the front.
// +X is the model's left when viewed from the front. The cut stays connected.
const spans=[14,6,6,8,8,8,9,9,9,8,6,7,12];
const cols=spans.reduce((a,b)=>a+b),rows=48,stride=cols+1;
function stations(p){
  const {C,Ps,Ph,returnAt,length}=p;
  return [0,C*.78,C*.92,C,C+(Ps-C)*.38,Ps,lerp(Ps,Ph,.76),Ph,
    lerp(Ph,returnAt,.22),lerp(Ph,returnAt,.67),returnAt-10,returnAt,returnAt+(length-returnAt)*.18,length];
}
function guide(p,v,phase){
  const drop=(p.depth-300)*.0021,slack=(p.length-600)*.00095,hip=1.88-p.hip*.008;
  const wave=2*PI*(p.folds*v+.09*sin(v*PI));
  const ridge=sin(wave)*.022+sin(wave*2+.55)*.005;
  const fall=(a,b)=>lerp(a,b-drop,v);
  const gather=smoothstep(v,.01,.30);
  const front=.248+.044*v+ridge;
  const back=-.196-.048*v-ridge;
  const bottom=.40-slack,tail=1.88-p.throwLength*.0105;
  const t=smoothstep(v,0,.52);
  const points=[
    vec(.125,.55-slack,.231),
    vec(.119+.17*v,lerp(1.74,.51-slack-drop,v),.177+.039*v+ridge*.48),
    vec(.138+.17*v,fall(1.886,.42-slack),.087+.078*t+ridge*.4),
    vec(.151+.17*v,fall(1.888,.40-slack),-.014-.065*t),
    vec(lerp(.095,.245,v),fall(1.879,bottom),back*.88),
    vec(lerp(-.118,-.034,v),fall(1.86,bottom-.04),back),
    vec(-.214-.096*v-ridge,fall(hip+.15,bottom+.04),-.115-.021*v),
    vec(-.217-.13*v-ridge,fall(hip,bottom+.08),.012),
    vec(-.18-.052*v-ridge,fall(hip+.036,bottom+.01),front*.81),
    vec(.022+.135*v,fall(1.70,bottom+.06),front+.018+slack*.12),
    vec(.115+.255*v,fall(1.89,.66-slack),.194+.115*t+ridge),
    vec(.19+.262*v+.126*gather,fall(1.913,.65-slack),.015+.05*t+ridge),
    vec(.146+.295*v,fall(1.82,.57-slack),back-.066),
    vec(.065,tail,-.303)
  ];
  // A suspended bight between the right hip and the second shoulder.
  const sag=(.14+slack)*sin(PI*v)+.028*sin(wave+.5)*sin(PI*v);
  for(const k of [6,8,9,10])points[k].y-=sag*(k===9?1.55:.64);
  const lift=1-smoothstep(phase,1,2),throwFree=1-smoothstep(phase,2,3);
  for(let i=4;i<points.length;i++){
    const q=points[i],f=smoothstep(i,4,8)*lift;
    q.lerp(vec(.09-(i-3)*.19,i===13?.86:fall(1.84,.53)-.045*(i-4),i===13?-.4:-.34-.09*v+ridge),f);
    if(i>=8)q.lerp(vec(-.25-(i-7)*.18,i===13?.85:fall(hip+.05,.53)+.036*(i-8),i===13?.35:.32+.06*v+ridge),throwFree*(1-lift)*smoothstep(i,7,10));
  }
  return new T.CatmullRomCurve3(points,false,'catmullrom',.42);
}

function buildSheet(p,phase){
  const flat=[],target=[],uv=[],indices=[],color=[],locked=[],shades=[];
  const xs=stations(p),stops=[];
  spans.forEach((n,i)=>{for(let j=0;j<n;j++)stops.push([i+j/n,lerp(xs[i],xs[i+1],j/n)])});
  stops.push([spans.length,p.length]);
  const base=new T.Color(p.color),trim=new T.Color(p.border);
  for(let r=0;r<=rows;r++){
    const v=r/rows,path=guide(p,v,phase);
    for(let j=0;j<=cols;j++){
      const [s,x]=stops[j],u=x/p.length,h=p.depth*Math.sqrt(Math.max(0,4*u*(1-u)));
      const q=path.getPoint(s/spans.length);
      // The curved hem tapers to one vertex at each tip.
      const hem=1-smoothstep(Math.abs(s-9),0,2);
      q.y-=hem*.055*sin(PI*v);
      const a=vec((x-p.length*.5)*.0056,2.32-h*v*.0056,.38);
      if(phase<1)q.lerp(a,1-smoothstep(phase,0,1));
      flat.push(x*.0056,h*v*.0056);
      target.push(...q.toArray());
      uv.push(u,1-v*h/p.depth);
      const pin=r===0&&(x===p.C||s===spans.length&&phase<3||phase>=2&&(x===p.Ps||x===p.Ph)||phase===3&&x===p.returnAt);
      locked.push(pin?0:1);
      const amount=p.trim>0?clamp(p.trim*rows/Math.max(1,h)+.5-Math.min(r,rows-r),0,1):0;
      const dye=base.clone().lerp(trim,amount);
      shades.push(...dye.toArray());color.push(...dye.toArray());
      if(r===rows||j===cols)continue;
      const i=r*stride+j,b=i+stride;
      if(j>0)indices.push(i,j===cols-1?cols:i+1,b);
      if(j<cols-1)indices.push(j===0?0:b,i+1,b+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  for(const [name,array,size] of [['position',target,3],['color',color,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(array,size));
  const sheet=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  sheet.name='Toga';
  sheet.frustumCulled=false;
  return {sheet,target:new Float32Array(target),flat,locked,shades};
}

// Inextensibility, shear and bend constraints on one triangular sheet.
// The fitted guide represents unresolved gathers at the scale of the doll.
// Compression is allowed there, while the flat pattern limits extension.
function drape(p,state,phase,start){
  const {sheet,target:goal,flat,locked,shades}=state,g=sheet.geometry;
  const target=goal.slice();
  const {position,color}=g.attributes,x=position.array,prev=x.slice();
  const edges=[],stiff=p.stiffness/100;
  function link(i,j,k){
    const a=3*i,b=3*j;
    const length=hypot(target[a]-target[b],target[a+1]-target[b+1],target[a+2]-target[b+2]);
    const cut=hypot(flat[2*i]-flat[2*j],flat[2*i+1]-flat[2*j+1]);
    const rest=lerp(length,clamp(cut,length*.85,length*1.10),.50);
    edges.push(a,b,rest,k/(locked[i]+locked[j]||1));
  }
  for(let r=0;r<=rows;r++)for(let j=0;j<=cols;j++){
    const i=r*stride+j;
    if(j)link(i,i-1,.88);
    if(r)link(i,i-stride,.87);
    if(j&&r)link(i,i-stride-1,.37);
    if(r&&j<cols)link(i,i-stride+1,.37);
    if(j>1)link(i,i-2,.04+stiff*.48);
    if(r>1)link(i,i-2*stride,.04+stiff*.48);
  }
  const constraints=new Float32Array(edges);
  const finalLengths=start&&phase>0?constraints.slice():null;
  // During a step the grips travel with the guide. Rest constraints change
  // with it, so the cloth does not snap straight to the new pose.
  let travel=0;
  const origin=start&&phase>0?start.slice():null;
  const initial=origin?constraints.slice():null;
  if(origin){
    x.set(origin);prev.set(origin);
    for(let n=0;n<initial.length;n+=4){
      const a=initial[n],b=initial[n+1];
      initial[n+2]=hypot(x[a]-x[b],x[a+1]-x[b+1],x[a+2]-x[b+2]);
    }
  }
  function moveGrips(){
    const t=smoothstep(++travel,0,38);
    const lift=sin(t*PI);
    for(let i=0;i<x.length;i+=3){
      const far=smoothstep(i/3%stride,54,93);
      target[i]=lerp(origin[i],goal[i],t);
      target[i+1]=lerp(origin[i+1],goal[i+1],t)+lift*far*.29;
      target[i+2]=lerp(origin[i+2],goal[i+2],t)+lift*far*(phase===3?.45:-.19);
      if(!locked[i/3]){
        x[i]=target[i];x[i+1]=target[i+1];x[i+2]=target[i+2];
      }
    }
    for(let n=2;n<constraints.length;n+=4)constraints[n]=lerp(initial[n],finalLengths[n],t);
  }
  function solve(){
    for(let n=0;n<constraints.length;n+=4){
      const a=constraints[n],b=constraints[n+1];
      const dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2];
      const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(d<1e-7)continue;
      const f=(1-constraints[n+2]/d)*constraints[n+3];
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
      const rx=.194+.038*t+.05*leg-.07*shoulder,rz=.163+.032*t+.017*leg-.06*shoulder,cz=.018*t;
      const a=x[i]/rx,b=(x[i+2]-cz)/rz,d=a*a+b*b;
      if(d<1&&d>1e-9){
        const m=1/Math.sqrt(d);
        x[i]*=m;x[i+2]=cz+(x[i+2]-cz)*m;
      }
      // Keep the hip turn in the channel between the right arm and torso.
      // Outside this channel the folded cloth goes in front of or behind the arm.
      const column=i/3%stride;
      if(column>=88&&x[i]>0&&y>1.025&&y<1.86){
        const width=.247+.19*t-.054*shoulder;
        const clearance=clamp(1-Math.abs(x[i+2]-.028*t)/.155,0,1);
        x[i]=Math.max(x[i],width-.18*(1-clearance)**2);
      }
      if(column>=50&&column<=70&&x[i]<0&&y<1.62){
        const ease=smoothstep(y,.85,1.08);
        const gap=clamp((1.63-y)*.142+.182,.182,.235);
        const z=Math.abs(x[i+2]-cz);
        const limit=gap+.08*smoothstep(z,.036,.14);
        x[i]=lerp(x[i],Math.max(x[i],-limit),ease);
      }
      if(y<1.03||y>1.86)continue;
      const cx=side*(.144+.171*t),dx=x[i]-cx,dz=x[i+2]-.028*t;
      const r=.078+.016*t-.036*shoulder+(column>=88?.018:0),dd=dx*dx+dz*dz;
      if(dd<r*r&&dd>1e-9){
        const m=r/Math.sqrt(dd);
        x[i]=cx+dx*m;x[i+2]=.028*t+dz*m;
      }
    }
    for(let r=1;r<=rows;r++)for(const j of [0,cols]){
      const i=3*(r*stride+j);
      x[i]=x[3*j];x[i+1]=x[3*j+1];x[i+2]=x[3*j+2];
    }
  }
  function step(turn){
    for(let i=0;i<x.length;i+=3){
      if(!locked[i/3])continue;
      const free=clamp((1.91-target[i+1])*.62,0,1);
      const guide=(.065+.09*stiff)*(1-.88*free);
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
    for(let i=0;i<x.length;i+=3){
      const dot=-.39*normal[i]+.63*normal[i+1]+.67*normal[i+2];
      const v=phase===0?1:.5+.49*Math.abs(dot);
      for(let k=i;k<i+3;k++)color.array[k]=shades[k]*v;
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
