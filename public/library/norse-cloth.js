import * as T from '../vendor/three/build/three.module.js';
import {buildRibbonColliders} from './ribbon-contact.js';

const {sin,cos,PI,hypot}=Math;
const {smoothstep:smooth,clamp}=T.MathUtils;
const cells=60,stride=cells+1;
// Walk the four cut edges in order. Each corner is shared by two sides.
const rim=Array.from({length:4*cells},(_,i)=>{
  const k=i%cells;
  return [k,cells+stride*k,stride*stride-1-k,stride*(cells-k)][Math.floor(i/cells)];
});
const step=1/60;
export const scarfFabrics={
  wool:{name:'羊毛',folds:9,depth:.037,grain:.052,drag:.91,bend:.44},
  linen:{name:'亚麻',folds:12,depth:.029,grain:.036,drag:.925,bend:.33},
  silk:{name:'丝绸',folds:15,depth:.021,grain:.012,drag:.952,bend:.16}
};

// The scarf and its two fastenings share a latitude on the head. Extra
// clearance is measured along the normal, including the sloping forehead.
export function ringPoint(p,a,offset=0,lift=0){
  const phi=p.latitude-T.MathUtils.degToRad(p.tilt)*cos(a)+offset/.33;
  return new T.Vector3((.307+lift)*sin(phi)*sin(a),.292+(.334+lift)*cos(phi),
    -.022+(.334+lift)*sin(phi)*cos(a));
}

function drape(p){
  const f=scarfFabrics[p.fabric],xyz=[],uv=[],indices=[],weight=[],shade=[];
  // Warp and weft have the same pitch. Moving the brow changes where the
  // square rests on the crown, never the length of any of its four edges.
  const edge=p.edge,pitch=edge/cells;
  const front=.34*(p.latitude-T.MathUtils.degToRad(p.tilt))+p.binding+p.brow;
  for(let r=0;r<=cells;r++){
    for(let i=0;i<=cells;i++){
      const x=(i-cells/2)*pitch,z=front-r*pitch;
      const radius=hypot(x,z),a=Math.atan2(x,z),b=Math.abs(a);
      const phi=p.latitude-T.MathUtils.degToRad(p.tilt)*cos(a)+p.binding/.33;
      const cap=.34*(phi-p.binding/.33)+p.binding;
      const c=Math.min(1,radius/cap),h=Math.max(0,radius-cap);
      const side=smooth(b,.45,1.5),back=smooth(b,1.58,2.9);
      // Guide the initial drape into broad pleats. Only the portion held
      // against the scalp is fixed. All free lengths come from the flat cut.
      const phase=f.folds*a+.55*sin(3*a+.7)+.21*sin(7*a)+1.4*h;
      const ridge=.81*cos(phase)+.19*sin(phase*2+.55);
      const point=ringPoint(p,a,p.binding,.014);
      if(h===0){
        const gather=p.fullness*ridge*.012*sin(PI*c)**.8*c;
        point.set((.321+gather)*sin(phi*c)*sin(a),.292+(.348+gather)*cos(phi*c),
          -.022+(.348+gather)*sin(phi*c)*cos(a));
      }else{
        const ease=smooth(h,0,.25),under=smooth(h,.22,.7);
        const fold=f.depth*p.fullness*(2.6*ridge+.4*cos(3*a+.7))*ease;
        const turn=(.28*side*(1-back)+.54*back*sin(b*2))*smooth(h,0,.75);
        const theta=a+Math.sign(a)*turn;
        const spread=.075*side*(1-back)*under-.088*back*under;
        const reach=.056*(1-Math.exp(-h*10))+fold+spread;
        const fall=h*.925;
        point.set(sin(theta)*(.321*sin(phi)+reach),point.y-fall,
          -.022+cos(theta)*(.348*sin(phi)+reach));
      }
      xyz.push(...point.toArray());
      uv.push(i/cells,1-r/cells);
      weight.push(smooth(h,.016,.155)*(.19+.81*side));
      const weave=f.grain*(sin(i*2.09+r*5.2)*.45+cos(i*2.4-r*7.12)*.55);
      shade.push((1+weave)*(1+.14*ridge*p.fullness*(.5*sin(PI*c)+smooth(h,0,.36))));
      if(!r||!i)continue;
      const k=r*stride+i;
      indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(xyz.length),3));
  g.setIndex(indices);
  g.userData.cutWidth=edge;
  return {g,shade,weight,pitch};
}

// Cache body sections in model space. Only the head-to-torso transform
// changes during idle motion, so the collision geometry needn't be rebuilt.
export function scarfContact(model,head){
  let body;
  const frame=new T.Matrix4(),inverse=new T.Matrix4(),next=new T.Matrix4();
  const point=new T.Vector3(),gravity=new T.Vector3();
  return {
    gravity,
    invalidate(){body=null;},
    update(){
      head.updateWorldMatrix(true,false);
      next.copy(model.matrixWorld).invert().multiply(head.matrixWorld);
      if(body&&frame.elements.every((v,i)=>Math.abs(v-next.elements[i])<1e-6))return false;
      body??=buildRibbonColliders(model);
      frame.copy(next);inverse.copy(frame).invert();
      gravity.set(0,-1,0).transformDirection(inverse);
      return true;
    },
    project(array,i,pad){
      point.fromArray(array,i).applyMatrix4(frame);
      body.project(point,pad);
      point.applyMatrix4(inverse).toArray(array,i);
    }
  };
}

function pushOutside(arr,i,cx,cy,cz,x,y,z){
  const dx=(arr[i]-cx)/x,dy=(arr[i+1]-cy)/y,dz=(arr[i+2]-cz)/z;
  const d=dx*dx+dy*dy+dz*dz;
  if(d>=1||d<1e-10)return;
  const k=1/Math.sqrt(d);
  arr[i]=cx+dx*x*k;arr[i+1]=cy+dy*y*k;arr[i+2]=cz+dz*z*k;
}

// Roll the free edge around the local cloth tangent. Its cross section is
// reconstructed from the solved rim so it follows folds without extra springs.
function rolledHem(mesh,fabric){
  const {position,normal,color}=mesh.geometry.attributes;
  const profile=[[.009,.0005,.93],[.006,.002,1.12],[.002,.0025,1.04],[0,.001,.87],[0,-.001,.72],[.004,-.002,.85]];
  const cols=rim.length;
  const count=profile.length*cols,indices=[];
  const g=new T.BufferGeometry();
  const vertices=new T.Float32BufferAttribute(new Float32Array(count*3),3);
  const colors=new T.Float32BufferAttribute(new Float32Array(count*3),3);
  g.setAttribute('position',vertices);g.setAttribute('color',colors);
  for(let j=1;j<profile.length;j++)for(let i=0;i<cols;i++){
    const a=j*cols+i,b=j*cols+(i+1)%cols;
    indices.push(a-cols,a,b,b,b-cols,a-cols);
  }
  g.setIndex(indices);
  const hem=new T.Mesh(g,mesh.material.clone());
  hem.name='NorseRolledHem';mesh.add(hem);
  const edge=new T.Vector3(),tangent=new T.Vector3(),inward=new T.Vector3(),n=new T.Vector3();
  const scale=fabric==='wool'?1:fabric==='silk'?.53:.78;
  return ()=>{
    for(let i=0;i<cols;i++){
      const k=rim[i];
      edge.fromBufferAttribute(position,k);
      tangent.fromBufferAttribute(position,rim[(i+1)%cols]).sub(inward.fromBufferAttribute(position,rim[(i+cols-1)%cols])).normalize();
      n.fromBufferAttribute(normal,k);
      inward.crossVectors(n,tangent).normalize();
      profile.forEach(([width,lift,tone],j)=>{
        const v=i+j*cols;
        vertices.setXYZ(v,edge.x+scale*(width*inward.x+lift*n.x),
          edge.y+scale*(width*inward.y+lift*n.y),edge.z+scale*(width*inward.z+lift*n.z));
        colors.setXYZ(v,tone*color.getX(k),tone*color.getY(k),tone*color.getZ(k));
      });
    }
    vertices.needsUpdate=colors.needsUpdate=true;g.computeBoundingSphere();
  };
}

export function createVeil(p,contact){
  const {g,shade,weight,pitch}=drape(p),fabric=scarfFabrics[p.fabric];
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:p.color,side:T.DoubleSide,vertexColors:true}));
  mesh.name='NorseScarf';
  const pos=g.attributes.position,arr=pos.array,prev=arr.slice(),rest=arr.slice();
  g.computeVertexNormals();
  const colors=g.attributes.color,updateHem=rolledHem(mesh,p.fabric);
  const constraints=[];
  function link(a,b,length,strength){
    const wa=weight[a],wb=weight[b];
    if(!(wa+wb))return;
    // The pinned strip gathers the slack of a flat weave around the curved
    // head. Blend out this local compression across the first few courses.
    const gathered=hypot(arr[3*a]-arr[3*b],arr[3*a+1]-arr[3*b+1],arr[3*a+2]-arr[3*b+2]);
    const target=T.MathUtils.lerp(Math.min(gathered,length),length,Math.min(wa,wb));
    constraints.push(3*a,3*b,target,strength*wa/(wa+wb),strength*wb/(wa+wb));
  }
  for(let r=0;r<=cells;r++)for(let i=0;i<=cells;i++){
    const k=r*stride+i;
    if(i)link(k,k-1,pitch,.96);
    if(r)link(k,k-stride,pitch,.96);
    if(r&&i){
      link(k,k-stride-1,pitch*Math.SQRT2,.36);
      link(k-1,k-stride,pitch*Math.SQRT2,.36);
    }
    if(i>1)link(k,k-2,pitch*2,fabric.bend*.48);
    if(r>1)link(k,k-2*stride,pitch*2,fabric.bend*.48);
  }
  const links=new Float32Array(constraints);
  function relax(){
    for(let a=0;a<links.length;a+=5){
      const i=links[a],j=links[a+1];
      const x=arr[i]-arr[j],y=arr[i+1]-arr[j+1],z=arr[i+2]-arr[j+2];
      const amount=1-links[a+2]/Math.sqrt(x*x+y*y+z*z+1e-14);
      const m=links[a+3]*amount,n=links[a+4]*amount;
      arr[i]-=m*x;arr[i+1]-=m*y;arr[i+2]-=m*z;
      arr[j]+=n*x;arr[j+1]+=n*y;arr[j+2]+=n*z;
    }
  }
  // Distance links alone allow a tight alternating zigzag. Resist discrete
  // curvature along both yarn axes, including along the free selvages.
  const flex=.058+.23*fabric.bend;
  function bend(k,d){
    const a=3*(k-d),b=3*k,c=3*(k+d);
    for(let axis=0;axis<3;axis++){
      const amount=flex*(arr[a+axis]+arr[c+axis]-2*arr[b+axis]);
      arr[b+axis]+=weight[k]*amount;
      arr[a+axis]-=weight[k-d]*amount*.5;
      arr[c+axis]-=weight[k+d]*amount*.5;
    }
  }
  function smoothBends(){
    for(let k=0;k<pos.count;k++){
      if(!weight[k])continue;
      if(k%stride!==0&&k%stride!==cells)bend(k,1);
      if(k>=stride&&k<pos.count-stride)bend(k,stride);
    }
  }
  function collide(){
    for(let k=0;k<pos.count;k++){
      if(!weight[k])continue;
      const i=3*k;
      if(arr[i+1]>-.065){
        pushOutside(arr,i,0,.292,-.022,.322,.346,.348);
        pushOutside(arr,i,Math.sign(arr[i])*.267,.237,.01,.072,.091,.066);
      }
      if(arr[i+1]<.095){
        if(contact)contact.project(arr,i,.013);
        else pushOutside(arr,i,0,-.65,-.035,.425,.59,.225);
      }
    }
  }
  // Non-neighbour folds must not swap sides as excess fabric gathers.
  const buckets=new Map(),nextInCell=new Int32Array(pos.count),cell=.026,thickness=.016;
  function separate(){
    buckets.clear();
    for(let k=0;k<pos.count;k++){
      if(!weight[k])continue;
      const i=k*3;
      if(arr[i+1]>.18)continue;
      const x=Math.floor(arr[i]/cell),y=Math.floor(arr[i+1]/cell),z=Math.floor(arr[i+2]/cell);
      const key=x+128*y+16384*z;
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
        for(let j=buckets.get(key+a+128*b+16384*c);j>0;j=nextInCell[j/3]){
          const other=j/3;
          if(k-other<=2*stride+2&&Math.abs(k%stride-other%stride)<=2)continue;
          const dx=arr[i]-arr[j],dy=arr[i+1]-arr[j+1],dz=arr[i+2]-arr[j+2];
          const d2=dx*dx+dy*dy+dz*dz;
          if(d2>=thickness*thickness||d2<1e-10)continue;
          const push=.5*(thickness/Math.sqrt(d2)-1);
          arr[i]+=dx*push;arr[i+1]+=dy*push;arr[i+2]+=dz*push;
          arr[j]-=dx*push;arr[j+1]-=dy*push;arr[j+2]-=dz*push;
        }
      }
      nextInCell[k]=buckets.get(key)??0;
      buckets.set(key,i);
    }
  }
  let omega=0,elapsed=0,pendingTurn=0,awake=1.65;
  function solve(speed){
    const turn=clamp(speed-omega,-4,4);
    omega=speed;
    const gravity=contact?.gravity;
    const drag=fabric.drag,restore=(.002+fabric.bend*.003)/p.edge;
    for(let k=0;k<pos.count;k++){
      if(!weight[k])continue;
      const i=k*3,x=arr[i],y=arr[i+1],z=arr[i+2];
      const w=weight[k],spin=turn*step*.54,flare=speed*speed*step*step*.23;
      const gravityStep=step*step*3.5;
      arr[i]+=drag*(x-prev[i])+w*(x*flare-z*spin+(rest[i]-x)*restore+(gravity?.x??0)*gravityStep);
      arr[i+1]+=drag*(y-prev[i+1])+w*((rest[i+1]-y)*restore+(gravity?.y??-1)*gravityStep);
      arr[i+2]+=drag*(z-prev[i+2])+w*(z*flare+x*spin+(rest[i+2]-z)*restore+(gravity?.z??0)*gravityStep);
      prev[i]=x;prev[i+1]=y;prev[i+2]=z;
    }
    for(let iter=0;iter<4;iter++){
      relax();
      if(iter===2){smoothBends();separate();}
      if(iter%2)collide();
    }
  }
  function refresh(){
    pos.needsUpdate=true;
    g.computeVertexNormals();
    const normals=g.attributes.normal.array;
    for(let k=0;k<pos.count;k++){
      const i=k*3;
      const value=clamp(.75+.34*normals[i+1]-.27*normals[i]+.15*normals[i+2],.36,1.18)*shade[k];
      const light=value>.9?.9+.45*(value-.9):value;
      colors.setXYZ(k,light,light,light);
    }
    colors.needsUpdate=true;
    g.computeBoundingSphere();
    updateHem();
  }
  contact?.update();
  collide();
  prev.set(arr);
  refresh();
  function advance(dt,turn=0,reset=false){
    const changed=contact?.update();
    if(reset){
      arr.set(rest);omega=elapsed=pendingTurn=turn=0;
      collide();prev.set(arr);refresh();
    }
    if(reset||changed||turn)awake=1.65;
    if(awake<=0||!(dt>0))return reset;
    const duration=Math.min(.067,dt);
    pendingTurn+=turn*duration/dt;
    elapsed+=duration;
    const speed=clamp(pendingTurn/elapsed,-7,7);
    let moved=false;
    while(elapsed>=step){
      solve(speed);elapsed-=step;awake-=step;moved=true;
    }
    pendingTurn=speed*elapsed;
    if(moved)refresh();
    return moved||reset;
  }
  return {mesh,advance};
}
