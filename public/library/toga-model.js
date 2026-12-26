import {fitToga} from './toga-fit.js';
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
export function togaPattern(input,fit){
  return measurements(normalizeToga(input),fit);
}
export function togaRecipe(input,fit){
  return {schema:'ww-node-recipe-v1',id:'toga',group:'garment-patterns',label:'托加',model:'toga',
    image:'/assets/node-styles/toga.webp',record_id:'WW-BIB-TOGA-2019',parameters:normalizeToga(input),
    pattern:{unit:'cm',...togaPattern(input,fit)}};
}

export function togaDrawing(input,fit){
  const {length:w,depth:h,C,Ps,Ph,returnAt,color,border,trim}=togaPattern(input,fit);
  const {points,faces,triples}=patternMesh(togaPattern(input,fit),false);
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

// Warp paths are suspended between the two shoulder passes and the hip.
// Compute the dip of a hanging span from the slack left after the turn
// around the body. The shoulders pinch the fabric, folds fan out below.
function warp(p,fit,v,phase){
  const {C,Ps,Ph,returnAt:R,length:L}=p;
  const [sx,sy,sz]=fit.left,[rx,ry,rz]=fit.right;
  const shoulder=sy+.012,hip=ry-p.hip*unit;
  const chest=fit.chest??.191,depth=fit.depth??.139,waist=fit.pelvis??.255;
  const hem=Math.max(fit.sole+.19,shoulder-1.51-(p.depth-300)*.0024-(L-600)*.00065);
  const cloth=(Ph-R)*unit;
  const chord=hypot(sx+chest,shoulder-hip,2*depth);
  const slack=Math.max(0,cloth-chord);
  const spread=clamp(.19+slack*.19,.19,.37);
  const loose=smoothstep(v,0,.36);
  const phaseAngle=2*PI*(p.folds*(v+.046*sin(PI*v))+.05*sin(PI*v));
  const ridge=(cos(phaseAngle)-.32*cos(2*phaseAngle))*(.032+.002*p.lambda);
  const reach=lerp(chest+.024,waist+.07,v);
  const A=vec(sx,shoulder,sz),B=vec(rx,ry+.014,rz-.081);
  const H=vec(-reach,hip,0),D=vec(sx+.022,shoulder+.018,sz+.014);
  const h=(y,offset=0)=>lerp(y,hem+offset,v);
  const near=depth+.115+.05*v,far=-depth-.095-.045*v;
  const gather=phase===1;
  const Y=gather?sy-.06*v-.16*(1-cos(phaseAngle))*.5:h(A.y,.02);
  const X=sx+(gather?.11*v:.22*v+.064*loose);
  const knots=[];
  const add=(x,q)=>knots.push([x,q]);
  if(phase<3){
    const origin=phase===1?C:Ph;
    const end=phase===1?1.68:-1.46,z=phase===1?-.37:.36;
    add(0,vec(end,1.10,z));
    add(origin*.27,vec(.86*end,h(1.44,.20),z+ridge));
    add(origin*.62,vec(.54*end,h(1.53,.09),z+ridge));
    if(gather)add(C-.14*C,vec(.43,h(1.75,.04),z+ridge));
    else add(Ph-22,vec(-reach-.13,h(hip+.04,.09),.24+ridge));
  }else{
    const end=shoulder-R*unit;
    add(0,vec(.045,end,-depth-.20));
    add(R*.43,vec(.105+.32*v,h(lerp(end,shoulder,.59),.14),far-.118+.025*v));
    add(R-Math.min(37,R*.39),vec(sx+.015+.30*v,h(shoulder-.082,.19),far-.068));
    add(R,vec(D.x+.31*v+.056*loose,h(D.y,.27),D.z+.02*v));
    add(R+Math.min(36,(Ph-R)*.16),vec(sx-.06+.25*v,h(shoulder-.119,.28),near+.016+.097*loose+ridge*.45));
    // Parabolic catenary approximation. Vertices follow the bias of each
    // hanging span, with the deepest point below the line joining H and D.
    for(const t of [.76,.52,.28]){
      const bow=4*t*(1-t);
      const drop=bow*(.43*spread+.10*sin(PI*v))*(1-.65*v);
      const pinch=1-.56*t*t;
      const y=lerp(h(hip,.07),h(shoulder,.27),t)-drop+
        .26*t*t*sin(PI*v)+ridge*.30*bow;
      add(lerp(Ph,R,t),vec(lerp(-reach,sx+.25*v,t),y,
        near+.08*bow+ridge*bow*pinch-.11*(1-t)**3));
    }
    add(Ph-Math.min(10,(Ph-R)*.17),vec(-reach+.008,h(hip-.025,.04),.16+.04*v+ridge*.36));
  }
  if(!gather){
    add(Ph,vec(H.x,h(H.y,.054),H.z));
    add(lerp(Ph,Ps,.36),vec(-chest-.106*v,h(lerp(hip,B.y,.36),.038),far+.026+ridge*.6));
    add(Ps,vec(B.x-.10*v,h(B.y,-.015),B.z-.16*loose));
    add(lerp(Ps,C,.48),vec(.012,h(ry-.079,-.022),far-.04-ridge*.57));
    add(C-p.lambda,vec(sx*.71+.14*v,h(shoulder-.038,.008),far*.71-.05*v));
  }
  add(C,vec(X,Y,sz));
  add(C+p.lambda,vec(sx+.16*v,h(shoulder-.035,.03),.13+.09*loose));
  add(C+(L-C)*.24,vec(sx*.86+.178*v,h(shoulder-.29,.055),.21+.055*v+ridge*.35));
  add(C+(L-C)*.68,vec(.145+.13*v,h(shoulder-.92,.035),.226+.056*v));
  add(L,vec(.14,Math.max(fit.sole+.14,hem+.04),.19));
  const curve=new T.CatmullRomCurve3(knots.map(k=>k[1]),false,'catmullrom',.39);
  return x=>{
    let j=0;
    while(j+2<knots.length&&knots[j+1][0]<x)j++;
    const t=(x-knots[j][0])/(knots[j+1][0]-knots[j][0]);
    return curve.getPoint((j+t)/(knots.length-1));
  };
}



function buildSheet(p,phase,fit){
  const {points,faces,triples,grips,rows}=patternMesh(p);
  const curves=Array.from({length:rows+1},(_,i)=>warp(p,fit,i/rows,phase));
  const target=[],uv=[],shades=[],flat=[],locked=new Float32Array(points.length).fill(1);
  const dye=new T.Color(p.color),trim=new T.Color(p.border);
  for(const [x,z] of points){
    const depth=cutDepth(p,x),v=depth?z/depth:0;
    const q=phase?curves[Math.round(v*rows)](x):vec((x-p.length/2)*.0056,2.32-z*.0056,.38);
    if(phase){
      const tip=x<p.length/2?0:p.length;
      if(Math.abs(x-tip)<26){
        const t=Math.sqrt(Math.abs(x-tip)/26);
        q.lerp(curves[0](tip),1-t);
      }
    }
    target.push(q.x,q.y,q.z);
    flat.push(x*unit,z*unit);
    uv.push(x/p.length,1-z/p.depth);
    const dist=Math.min(z,(1-hypot(2*x/p.length-1,z/p.depth))*p.depth);
    shades.push(...dye.clone().lerp(trim,p.trim?smoothstep(p.trim-dist,-2,2):0).toArray());
  }
  const gathered=[];
  for(const col of triples[3])for(let k=0;k<p.m;k+=2){
    const id=col[k];
    gathered.push([id,k]);
    if(phase>=2&&(k>0||col!==triples[3][1]))continue;
    locked[id]=0;
    if(phase===1){
      const [x]=points[id];
      target[id*3]=fit.left[0]+k*.009;
      target[id*3+1]=fit.left[1]-.05*(k/(p.m-1))**2;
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
  return {sheet,target:new Float32Array(target),flat,locked,shades,gathered,rows};
}

// Each triangle shares its three structural links with its neighbours.
// Across an interior edge a softer diagonal resists bending.
function drape(p,state,phase,start,fit){
  const {sheet,target:goal,flat,locked,shades,gathered}=state,g=sheet.geometry;
  const target=goal.slice(),stride=state.rows+1;
  // A curvature penalty in the two yarn directions damps saw-tooth modes
  // that stretch-only links cannot constrain on the compressed side.
  function relax(){
    for(let i=1;i<locked.length-1;i++){
      if(!locked[i])continue;
      const k=3*i,j=(i-1)%stride;
      const a=k-3*stride,b=k+3*stride;
      const across=j>0&&j<stride-1;
      const along=a>=3&&b<x.length-3;
      const l=along?(flat[2*i]-flat[2*(i-stride)])/(flat[2*(i+stride)]-flat[2*(i-stride)]):0;
      for(let d=0;d<3;d++){
        const u=k+d;
        if(along)x[u]+=(lerp(x[a+d],x[b+d],l)-x[u])*.132;
        if(across)x[u]+=((x[u-3]+x[u+3])*.5-x[u])*(.054+stiff*.076);
      }
    }
  }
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
      if(d<=constraints[n+2])continue;
      const f=(1-constraints[n+2]/d)*constraints[n+3];
      const l=f*locked[a/3],r=f*locked[b/3];
      x[a]+=dx*l;x[a+1]+=dy*l;x[a+2]+=dz*l;
      x[b]-=dx*r;x[b+1]-=dy*r;x[b+2]-=dz*r;
    }
  }
  const chest=fit.chest??.191,depth=fit.depth??.139,pelvis=fit.pelvis??.255;
  const hipY=fit.hipY??1.14;
  function contact(){
    for(let i=0;i<x.length;i+=3){
      if(!locked[i/3])continue;
      const y=x[i+1],along=flat[2*i/3]/unit;
      x[i+1]=Math.max(fit.sole+.07,y);
      const shoulderY=fit.left[1];
      if(y>shoulderY+.05)continue;
      const shoulder=smoothstep(y,shoulderY-.13,shoulderY+.05);
      const leg=smoothstep(hipY+.31-y,0,.40);
      const t=clamp((shoulderY-y)/.65,0,1);
      const outside=phase===3&&along<p.returnAt+Math.min(65,(p.Ph-p.returnAt)*.55);
      const radius=lerp(chest+.026,pelvis+.075,leg)-.085*shoulder;
      const rz=depth+.054+.083*leg-.035*shoulder,cz=.018*t;
      const a=x[i]/radius,b=(x[i+2]-cz)/rz,d=a*a+b*b;
      if(d<1&&d>1e-9){
        const m=1/Math.sqrt(d);
        x[i]*=m;x[i+2]=cz+(x[i+2]-cz)*m;
      }
      // The return passes outside the covered arm. The inner pass lies
      // between tunic and return. Do not switch sides as folds move.
      const level=clamp(Math.round((y-1)*50),0,47);
      const ring=fit.profiles?.[1][level];
      const span=ring?.outer??(.227+.182*t-.07*shoulder);
      const clearance=smoothstep(y,1,1.18)*(1-.70*shoulder);
      if(phase===3&&along>=p.C&&along<=p.C+p.lambda*5&&y>1.32){
        const under=smoothstep(along,p.C,p.C+p.lambda)*smoothstep(y,1.32,1.55);
        x[i+2]-=under*Math.max(0,x[i+2]-depth-.066);
      }
      if(outside&&along>p.returnAt&&x[i]>0){
        const front=smoothstep(along,p.returnAt+12,p.returnAt+42);
        x[i+2]+=front*Math.max(0,depth+.104+.041*t-x[i+2]);
      }
      if(outside&&x[i]>0&&fit.arm){
        // Project onto the two actual arm segments. Across the return, the
        // selvedge rolls from behind the shoulder over the crest to the front.
        const theta=clamp((along-p.returnAt)/20,-1,1)*PI/2;
        for(const {a,axis,length2,radius,palm} of fit.arm){
          const t=clamp(((x[i]-a.x)*axis.x+(x[i+1]-a.y)*axis.y+(x[i+2]-a.z)*axis.z)/length2,0,1);
          const dx=x[i]-a.x-axis.x*t,dy=x[i+1]-a.y-axis.y*t;
          const dz=x[i+2]-a.z-axis.z*t;
          if(palm){
            // The folded edge must clear the fingertips as it rolls over the palm.
            const front=radius+.046;
            if(Math.abs(dz)<front&&dx>-.045&&Math.abs(dy)<front){
              const edge=Math.sqrt(front*front-dy*dy);
              x[i]+=Math.max(0,edge-dx)*(1-smoothstep(Math.abs(dz),.015,front));
            }
            const lateral=hypot(dx,dy);
            if(lateral<front&&Math.abs(dz)<front+.06){
              const side=along>p.returnAt?1:-1;
              x[i+2]+=side*Math.max(0,Math.sqrt(front*front-lateral*lateral)-side*dz);
            }
            continue;
          }
          const length=Math.sqrt(length2),up=(dy*axis.x-dx*axis.y)/length;
          const dist=up*cos(theta)+dz*sin(theta);
          const margin=radius+.017-dist;
          if(margin<=0||dx*dx+dy*dy+dz*dz>(radius+.16)**2)continue;
          const weight=1-smoothstep(hypot(dx,dy,dz),radius+.046,radius+.16);
          x[i]-=weight*margin*cos(theta)*axis.y/length;
          x[i+1]+=weight*margin*cos(theta)*axis.x/length;
          x[i+2]+=weight*margin*sin(theta);

        }
      }else if(outside&&x[i]>0){
        const z=Math.abs(x[i+2]-(ring?(ring.front+ring.back)/2:.028*t));
        const width=span+.036-.29*smoothstep(z,.05,.217);
        x[i]+=clearance*Math.max(0,width-x[i]);
      }
      if(phase===2&&along<p.Ph&&x[i]<0){
        const arm=fit.profiles?.[0][level];
        const turn=smoothstep(p.Ph-along,0,13);
        x[i+2]+=turn*Math.max(0,(arm?.front??.1)+.04-x[i+2]);
      }
      if(along>p.Ph-43&&along<p.Ps&&x[i]<0){
        const arm=fit.profiles?.[0][level];
        const gap=Math.max(radius,arm?-arm.inner-.006:.198+.05*t);
        const z=Math.abs(x[i+2]-cz);
        const limit=gap+.13*smoothstep(z,.05,.18);
        x[i]+=smoothstep(y,.87,1.10)*Math.max(0,-limit-x[i]);
      }
    }
  }
  function step(turn){
    for(let i=0;i<x.length;i+=3){
      if(!locked[i/3])continue;
      const free=clamp((1.91-target[i+1])*.62,0,1);
      const guide=(.030+.026*stiff)*(1-.59*free);
      const wind=turn*free*.26,dx=x[i],dz=x[i+2];
      for(let j=i;j<i+3;j++){
        const current=x[j];
        x[j]+=(current-prev[j])*.866+(target[j]-current)*guide;
        prev[j]=current;
      }
      x[i]-=dz*wind;x[i+2]+=dx*wind;
      x[i+1]-=.0011;
    }
    relax();
    for(let k=0;k<7;k++){solve();if(k%3===0)contact()}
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

export function buildToga(input={},phase=3,start,fit=fitToga(),withTunic=true){
  const p=togaPattern(input,fit),group=new T.Group();
  const state=buildSheet(p,phase,fit);
  group.name='RomanToga';
  if(phase>0&&withTunic)group.add(tunic());
  group.add(state.sheet);
  if(phase>0)group.userData.advance=drape(p,state,phase,start,fit);
  else {state.sheet.geometry.computeVertexNormals();group.userData.advance=()=>false}
  return group;
}

export function togaGLB(input,fit){
  const group=buildToga(input,3,null,fit);
  group.getObjectByName('TogaTunic').visible=false;
  return wearableGLB(group,'toga',normalizeToga(input));
}
