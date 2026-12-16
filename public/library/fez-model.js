import * as T from '../vendor/three/build/three.module.js';
import {wearableGLB} from './garment-patterns-model.js';

// Millimetres. Height and base diameter follow V&A T.111-1971. The taper,
// tuft and crown rounding are visual estimates from FIT figure 1.
export const fezDefaults={
  style:'fes',color:'#b52c38',height:150,diameter:200,taper:73,tilt:0,
  tassel:true,silk:'#27242c',length:160,width:36,angle:78
};
export const fezLooks={
  red:{...fezDefaults},
  naoussa:{...fezDefaults,style:'naoussa',color:'#832231',height:176,diameter:196,taper:80,angle:-84,length:157,width:36,silk:'#151515'},
  plain:{...fezDefaults,color:'#85202a',tassel:false,height:136,taper:79},
  midnight:{...fezDefaults,color:'#292835',silk:'#171620',taper:84,height:126,angle:-72}
};
const {sin,cos,PI}=Math;
function felt(p,h,r,t){
  // Cross-section runs from the interior of the crown around the open lip
  // and back to the centre. The felt folds under at both outside corners.
  const soft=p.style==='naoussa';
  // The Naoussa crown arches up from the sides to the sewn attachment.
  const rings=soft?[
    [0,h-5,.5],[t*.42,h*.91-5,.52],[t*.78,h*.75-5,.5],[t-6,h*.57,.48],[r-6,5,.48],
    [r-5,0,.6],[r-1,0,.8],[r,3,.94],[r,9,1],[r*.96,h*.23,1],
    [t+4,h*.44,1],[t,h*.59,1],[t*.94,h*.69,1],[t*.77,h*.79,1],
    [t*.53,h*.9,1],[t*.29,h*.975,1],[t*.12,h*.995,1],[0,h,1]
  ]:[
    [0,h-6,.5],[t-10,h-6,.5],[t-6,h-10,.52],[r-6,5,.48],[r-5,1,.51],
    [r-3,0,.62],[r-1,0,.78],[r,1,.94],[r,3,1],[r-1,7,.98],
    [t+2,h-12,1],[t+1,h-7,1],[t-1,h-4,1],[t-4,h-1,1],[t-11,h,1],[0,h,1]
  ];
  const xyz=[],colors=[],tri=[],cols=96;
  let previous;
  for(const [radius,y,shade] of rings){
    const start=xyz.length/3;
    for(let i=0;i<(radius?cols:1);i++){
      const a=2*PI*i/cols;
      const rise=y/h;
      const fold=soft ? (sin(5*a+rise*2)+.6*cos(9*a-rise*2))*sin(PI*rise) : 0;
      const wall=radius+2.6*fold;
      const sag=soft ? radius/r*(2*sin(3*a+rise)+4*rise*cos(a+.7)) : 0;
      xyz.push(wall*sin(a),y+sag,wall*cos(a)*1.04);
      const v=shade*(radius ? .78+.19*cos(a+.78)+.03*sin(a*3)+fold*.047 : .96);
      colors.push(v,v,v);
    }
    if(previous!==undefined)for(let i=0;i<cols;i++){
      const next=(i+1)%cols;
      if(start-previous===1)tri.push(previous,start+next,start+i);
      else if(!radius)tri.push(previous+i,previous+next,start);
      else tri.push(previous+i,previous+next,start+i,start+i,previous+next,start+next);
    }
    previous=start;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(tri);geo.computeVertexNormals();
  const shell=new T.Mesh(geo,new T.MeshBasicMaterial({color:p.color,vertexColors:true,side:T.DoubleSide}));
  shell.name='FezFelt';
  return shell;
}

// The ibik is part of the felt. Unfastening the silk leaves it on the flat top.
function ibik(group,p,h){
  const profile=[[0,-2],[6,-2],[5,2],[4.5,8],[4,11],[2.7,12],[0,12]];
  const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),28);
  const peg=new T.Mesh(geo,new T.MeshBasicMaterial({color:p.color}));
  peg.name='FezIbik';peg.position.y=h;group.add(peg);
}

function silkBundle(group,p,h,r,t){
  const heading=T.MathUtils.degToRad(p.angle),soft=p.style==='naoussa';
  if(!soft){
    const tie=new T.Mesh(new T.TorusGeometry(5,1.45,8,32),new T.MeshBasicMaterial({color:p.silk}));
    tie.name='FezTie';tie.rotation.x=PI/2;tie.position.y=h+4;group.add(tie);
  }
  const geo=new T.BufferGeometry(),sides=6,steps=26,strands=72,indices=[],tones=[],bundle=[];
  const points=soft?[
    [0,h-1],[t*.27,h*.981],[t*.55,h*.912],[t*.83,h*.79],[t+5,h*.704],[t+10,h*.57]
  ]:[
    [4.5,h+4],[t*.55,h+6],[t-6,h+4],[t+5,h-2],[t+10,h-16]
  ];
  const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)));
  const spine=path.getSpacedPoints(10);
  if(soft){
    const knot=new T.Mesh(new T.SphereGeometry(1,20,14),new T.MeshBasicMaterial({color:p.silk}));
    const {x,y}=spine[7];
    knot.name='FezKnot';knot.position.set(x*sin(heading),y,x*cos(heading)*1.04);
    knot.scale.setScalar(p.width*.22);group.add(knot);
  }
  const lip=spine[10],drop=h-lip.y;
  for(let j=11;j<=steps;j++){
    const w=(j-10)/(steps-10),d=drop+(Math.max(drop+6,p.length)-drop)*w;
    const radial=soft ? lip.x+Math.max(0,r+8-lip.x)*T.MathUtils.smoothstep(w,0,1) : lip.x+(r-t)*(Math.min(h,d)-drop)/h;
    spine.push(new T.Vector3(radial,h-d,0));
  }
  const verts=new T.Float32BufferAttribute(new Float32Array(strands*(steps+1)*sides*3),3);
  for(let i=0;i<strands;i++){
    const theta=i*2.399963,rad=Math.sqrt((i+.5)/strands);
    const u=cos(theta)*rad,v=sin(theta)*rad;
    const dye=.36+.47*(.5+.5*sin(i*27))+.17*rad;
    for(let j=0;j<=steps;j++){
      const s=j/steps,w=Math.max(0,(j-10)/(steps-10));
      const width=p.width*(soft ? .11+.32*T.MathUtils.smoothstep(j,6,10)+.1*w : .13+.29*Math.min(j/6,1)+.14*w);
      for(let side=0;side<sides;side++){
        const a=2*PI*side/sides;
        const k=tones.length/3,b=k-side+(side+1)%sides;
        const tone=dye*(.8+.2*cos(a));
        tones.push(tone,tone,tone);
        bundle.push(u*width+cos(a)*width*(.16-.075*w**4)+w*sin(i*5+s*6)*1.7+w**4*2*cos(i*8),
          v*width*.32+sin(a)*width*.064, w**4*(sin(i*77)*4+u*u*4+2*cos(i*20)));
        if(j)indices.push(k-sides,b-sides,k,b-sides,b,k);
        if(side>=2 && (j===0||j===steps)){
          if(j===0)indices.push(k-side,k,k-1);
          else indices.push(k-side,k-1,k);
        }
      }
    }
  }
  geo.setAttribute('position',verts);geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));geo.setIndex(indices);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:p.silk,vertexColors:true,side:T.DoubleSide}));
  mesh.name='FezSilk';mesh.frustumCulled=false;group.add(mesh);
  const sway=new Float64Array(steps+1),velocity=sway.slice();
  function pose(){
    for(let j=0;j<=steps;j++){
      const point=spine[j],a=heading+sway[j],sn=sin(a),cs=cos(a);
      const normal=T.MathUtils.smoothstep(j,6,10)*PI/2;
      const uv=sin(normal),ny=cos(normal);
      const flare=Math.max(0,(j-10)/(steps-10))**2;
      const lift=flare*Math.abs(sway[j])*18;
      for(let i=0;i<strands;i++)for(let side=0;side<sides;side++){
        const k=(i*(steps+1)+j)*sides+side,u=bundle[k*3],v=bundle[k*3+1];
        const outside=soft
          ? t+4+(r-t-4)*T.MathUtils.clamp(1-point.y/(h*.44),0,1)
          : t+(r-t)*T.MathUtils.clamp(1-point.y/h,0,1);
        const x=Math.max(point.x+v*uv+lift,point.y<h&&(!soft||j>=10)?outside+1:0);
        verts.setXYZ(k,x*sn+u*cs,point.y+v*ny+bundle[k*3+2]+lift*.3,(x*cs-u*sn)*1.04);
      }
    }
    verts.needsUpdate=true;
  }
  pose();
  group.userData.advance=(dt,yaw,turn=0,{reset=false}={})=>{
    if(reset){sway.fill(0);velocity.fill(0);pose();return true;}
    if(!turn&&!velocity.some(v=>v!==0))return false;
    const time=Math.min(.08,dt),n=Math.max(1,Math.ceil(time*120)),step=time/n;
    for(let i=0;i<n;i++)for(let j=9;j<=steps;j++){
      const w=(j-8)/(steps-8),k=140*160/p.length;
      sway[j]-=turn*w/n;
      velocity[j]+=step*(k*(.72*sway[j-1]-sway[j])-10*velocity[j]);
      sway[j]=T.MathUtils.clamp(sway[j]+step*velocity[j],-.8*w,.8*w);
      if(!turn&&Math.abs(velocity[j])+Math.abs(sway[j])<.0003)velocity[j]=sway[j]=0;
    }
    pose();return true;
  };
}

export function buildFez(input={},worn=true){
  const p={...(input.style==='naoussa'?fezLooks.naoussa:fezDefaults),...input},r=p.diameter/2,t=r*p.taper/100;
  const hat=new T.Group();hat.name='Fez';
  hat.add(felt(p,p.height,r,t));
  if(p.style==='fes')ibik(hat,p,p.height);
  if(p.tassel)silkBundle(hat,p,p.height,r,t);
  const root=new T.Group();root.name='FezHeadwear';
  root.add(hat);
  root.userData.advance=hat.userData.advance;
  root.rotation.z=T.MathUtils.degToRad(p.tilt);
  if(worn){
    const scale=.319/100;
    root.position.set(0,.292,-.022);
    hat.scale.setScalar(scale);
    // Seat the inside wall against the doll's head even on short,
    // strongly tapered hats. Rotate around the skull, not the lip.
    let seat=.103;
    for(let k=0;k<=20;k++){
      const depth=(p.height-6)*k/20,inside=(r-6+(t-r)*k/20)*scale;
      seat=Math.max(seat,Math.sqrt(Math.max(0,.332**2-inside**2))-depth*scale);
    }
    hat.position.y=seat;
  }else hat.scale.setScalar(.001);
  return root;
}
export function fezGLB(params){
  return wearableGLB(buildFez(params,false),'fez',params);
}
export function fezRecipe(params){
  const greek=params?.style==='naoussa';
  const reference=greek?{record_id:'WW-LEN-FEZ',source:'https://www.searchculture.gr/aggregator/edm/DigLykEllNaousa/000174-1602?language=en'}:{record_id:'WW-FIT-FEZ'};
  return {schema:'ww-node-recipe-v1',id:'fez',label:greek?'纳乌萨菲兹帽':'菲兹帽',model:'fez',...reference,parameters:{...(greek?fezLooks.naoussa:fezDefaults),...params}};
}
