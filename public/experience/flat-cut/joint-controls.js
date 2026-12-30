import {Quaternion, Vector3, MathUtils} from '../../vendor/three/build/three.module.js';

const limbs=[
  ['UpperArm','肩','Forearm',150],['Forearm','肘','Hand',140],['Hand','腕',null,65],
  ['Thigh','髋','Shin',105],['Shin','膝','Foot',135],['Foot','踝',null,45]
];

// Orthographic screen rotation, expressed in the joint parent's frame.
// The joint rotates without translating its pivot or its parent.
export function rotationInView(bone,camera,initial,radians,limit){
  const axis=new Vector3(0,0,1).applyQuaternion(camera.getWorldQuaternion(new Quaternion()))
    .applyQuaternion(bone.parent.getWorldQuaternion(new Quaternion()).invert());
  const q=new Quaternion().setFromAxisAngle(axis,radians).multiply(initial).normalize();
  const rest=new Quaternion(),angle=rest.angleTo(q);
  return angle>limit?rest.slerp(q,limit/angle):q;
}

// Signed twist about the view normal. Changing the view only changes the
// readout. Turning the dial retains the swing set from other views.
export function screenTwist(bone,camera,q){
  const axis=camera.getWorldDirection(new Vector3()).negate()
    .applyQuaternion(bone.parent.getWorldQuaternion(new Quaternion()).invert());
  return 2*Math.atan2(axis.x*q.x+axis.y*q.y+axis.z*q.z,q.w);
}

export function jointControls(host,camera,signal,repose){
  const byForm=new Map(),bases=new WeakMap(),handles=[];
  let model,offsets,shown,drag;
  const rad=Math.PI/180;
  const bar=host.parentElement.querySelector('.fc-pose');
  const dials=bar.querySelectorAll('[data-bend]');
  let limb='UpperArm';
  function refreshDials(){
    if(limb==='UpperArm')return;
    for(const input of dials){
      const key=limb+input.dataset.bend,bone=model?.getObjectByName(key);
      input.disabled=!bone;
      const angle=bone?Math.round(screenTwist(bone,camera,offsets.get(key)||new Quaternion())/rad):0;
      input.value=angle;
      input.nextElementSibling.value=angle+'°';
      input.style.setProperty('--fill',(50+50*angle/input.max)+'%');
    }
  }
  function choose(name){
    limb=name;
    for(const b of bar.querySelectorAll('[data-limb]'))b.setAttribute('aria-pressed',String(b.dataset.limb===name));
    for(const input of bar.querySelectorAll('[data-arm]'))input.parentElement.hidden=name!=='UpperArm';
    const [,label,,limit]=limbs.find(row=>row[0]===name);
    for(const input of dials){
      input.parentElement.hidden=name==='UpperArm';
      input.min=-limit;input.max=limit;
      input.setAttribute('aria-label',(input.dataset.bend==='L'?'左':'右')+label);
      input.title='沿当前视图旋转，双击还原';
    }
    project(shown);
  }
  for(const b of bar.querySelectorAll('[data-limb]'))b.addEventListener('click',()=>choose(b.dataset.limb),{signal});
  for(const input of dials){
    input.addEventListener('input',()=>{
      const key=limb+input.dataset.bend,bone=model?.getObjectByName(key);
      if(!bone)return;
      const q=offsets.get(key)||new Quaternion();
      offsets.set(key,rotationInView(bone,camera,q,input.valueAsNumber*rad-screenTwist(bone,camera,q),input.max*rad));
      repose();refreshDials();
    },{signal});
    input.addEventListener('dblclick',()=>{offsets?.delete(limb+input.dataset.bend);repose()},{signal});
  }
  function restore(){
    for(const {bone} of handles)if(bone&&bases.has(bone))bone.quaternion.copy(bases.get(bone));
  }
  function bind(next,kind){
    restore();drag=null;model=next;
    if(!byForm.has(kind))byForm.set(kind,new Map());
    offsets=byForm.get(kind);
    for(const h of handles)h.bone=model?.getObjectByName(h.key);
  }
  function apply(){
    for(const {bone,key} of handles)if(bone){
      bases.set(bone,bone.quaternion.clone());
      if(offsets.has(key))bone.quaternion.premultiply(offsets.get(key));
    }
  }
  function project(enabled){
    shown=enabled;refreshDials();
    const projected=[];
    for(const {el,bone,key} of handles){
      el.hidden=!bone||(!enabled&&!key.startsWith('Hand')&&!key.startsWith('Forearm'));
      if(el.hidden)continue;
      const p=bone.getWorldPosition(new Vector3()).project(camera);
      el.style.left=(p.x+1)*50+'%';el.style.top=(1-p.y)*50+'%';
      projected.push({el,p});
      el.classList.toggle('visible',enabled||(limb!=='UpperArm'&&key.startsWith(limb)));
      const degrees=Math.round((offsets.get(key)?.angleTo(new Quaternion())||0)/rad);
      el.dataset.angle=degrees+'°';
      el.setAttribute('aria-valuenow',degrees);
    }
    // In profile the two sides overlap. Prefer the nearer joint, while
    // keeping both keyboard reachable and preserving active pointer capture.
    for(const {el,p} of projected){
      const behind=projected.some(h=>h.p.z<p.z&&Math.hypot((h.p.x-p.x)*host.clientWidth,(h.p.y-p.y)*host.clientHeight)<34);
      el.style.pointerEvents=behind&&!drag?'none':'';
    }
  }
  for(const side of ['L','R'])for(const [name,title,end,max] of limbs){
    const el=document.createElement('button'),key=name+side;
    const h={el,key};handles.push(h);
    el.type='button';el.className='fc-joint';el.hidden=true;el.dataset.joint=key;
    const label=(side==='L'?'左':'右')+title;
    el.title=label+' · 沿视图旋转，双击还原';
    el.setAttribute('role','slider');el.setAttribute('aria-label',label);
    el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax',max);
    host.append(el);
    const clear=()=>{offsets.delete(key);repose()};
    el.addEventListener('dblclick',clear,{signal});
    el.addEventListener('keydown',e=>{
      const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1}[e.key];
      if(e.key==='Home'||e.key==='Delete'){e.preventDefault();clear();return}
      if(!step)return;
      e.preventDefault();
      offsets.set(key,rotationInView(h.bone,camera,offsets.get(key)||new Quaternion(),step*rad*(e.shiftKey?5:1),max*rad));
      repose();
    },{signal});
    el.addEventListener('pointerdown',e=>{
      if(drag||e.button!==0||!h.bone)return;
      e.stopPropagation();
      if(name==='Hand'||name==='Forearm')choose(name);
      const bone=h.bone;
      const pivot=bone.getWorldPosition(new Vector3());
      const tip=end&&model.getObjectByName(end+side);
      const dir=tip?tip.getWorldPosition(new Vector3()).sub(pivot):
        pivot.clone().sub(bone.parent.getWorldPosition(new Vector3()));
      const v=dir.applyQuaternion(camera.getWorldQuaternion(new Quaternion()).invert());
      const length=Math.hypot(v.x,v.y);
      const pixels=host.clientHeight*camera.zoom/(camera.top-camera.bottom);
      const radius=MathUtils.clamp(length*pixels,38,140);
      // Use a virtual lever so pressing the exact pivot never causes a jump.
      const x=length<.015?0:v.x/length,y=length<.015?-1:v.y/length;
      const initial=offsets.get(key)||new Quaternion();
      el.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,move:event=>{
        const dx=event.clientX-e.clientX,dy=e.clientY-event.clientY;
        const tangent=x*dy-y*dx;
        const turn=Math.atan2(tangent,Math.max(.2*radius,radius+x*dx+y*dy))+.36*tangent/radius;
        offsets.set(key,rotationInView(bone,camera,initial,MathUtils.clamp(turn,-2.6,2.6),max*rad));
        repose();
      }};
    },{signal});
    el.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)drag.move(e)},{signal});
    el.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId){drag=null;project(shown)}},{signal});
  }
  const legsMoved=()=>handles.some(({key})=>/^(Thigh|Shin|Foot)/.test(key)&&offsets?.get(key)?.w<.999999);
  return {bind,restore,apply,project,legsMoved,reset(){offsets?.clear();drag=null}};
}

// Sample the posed skin once per pose. Spread the radial support around
// knees and calves, letting the lower rows hang past a bent leg.
export function legEnvelope(model,waist,center){
  const rows=96,cols=96,depth=new Float32Array(rows*cols);
  const p=new Vector3(),unit=waist/rows,step=cols/(2*Math.PI);
  const bin=(x,z)=>Math.atan2(x,z-center)*step+cols;
  model.traverseVisible(m=>{
    if(!m.isSkinnedMesh)return;
    m.skeleton.update();
    const bones=m.skeleton.bones.map(b=>/^(Thigh|Shin|Foot|LeftToe|RightToe)/.test(b.name));
    if(!bones.includes(true))return;
    const a=m.geometry.attributes.skinIndex,w=m.geometry.attributes.skinWeight;
    for(let i=0;i<a.count;i++){
      if(!(bones[a.getX(i)]&&w.getX(i)>.12||bones[a.getY(i)]&&w.getY(i)>.12||
           bones[a.getZ(i)]&&w.getZ(i)>.12||bones[a.getW(i)]&&w.getW(i)>.12))continue;
      m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld);
      const row=Math.round(p.y/unit);
      if(row<0||row>=rows)continue;
      const col=Math.round(bin(p.x,p.z)),r=Math.hypot(p.x,p.z-center)+unit*1.65;
      for(let k=-17;k<=17;k++){
        const index=row*cols+(col+k)%cols;
        depth[index]=Math.max(depth[index],r*Math.cos(k*Math.PI/36)**2);
      }
    }
  });
  for(let i=cols;i<depth.length;i++)depth[i]=Math.max(depth[i],depth[i-cols]-unit*.82);
  for(let i=depth.length-cols-1;i>=0;i--)depth[i]=Math.max(depth[i],depth[i+cols]-unit*.45);
  // Parameterise each meridian by fabric length. A bent knee consumes
  // some of the drop, so fabric below it must rise rather than stretch.
  // Keep the waist pinned during high flexion. Use this same contour
  // for both arc length and contact so uplift includes the slope to the hip.
  for(let i=0;i<depth.length;i++){
    const drop=waist-Math.floor(i/cols)*unit;
    depth[i]*=MathUtils.smoothstep(drop,0,waist*.26);
  }
  const lift=meridianLift(depth,rows,cols,unit);
  const sample=(grid,v)=>{
    const row=MathUtils.clamp(v.y/unit,0,rows-1),col=bin(v.x,v.z);
    const c=Math.floor(col),t=col-c;
    const at=j=>MathUtils.lerp(grid[j*cols+c%cols],grid[j*cols+(c+1)%cols],t);
    return MathUtils.lerp(at(Math.floor(row)),at(Math.ceil(row)),row%1);
  };
  const support=v=>sample(depth,v)*MathUtils.smoothstep(waist-v.y,0,.04*waist);
  support.lift=v=>sample(lift,v)*MathUtils.smoothstep(waist-v.y,0,.15*waist);
  return support;
}

export function meridianLift(depth,rows,cols,unit){
  const lift=new Float32Array(depth.length),dist=new Float32Array(rows);
  for(let c=0;c<cols;c++){
    let upper=rows-1;
    for(let j=rows-2;j>=0;j--){
      // Ignore small variations in the scanned skin and cloth ease.
      const rise=Math.max(0,Math.max(unit*14,depth[j*cols+c])-Math.max(unit*14,depth[(j+1)*cols+c])-.14*unit);
      dist[j]=dist[j+1]+Math.hypot(unit,rise);
      const length=(rows-1-j)*unit;
      while(upper>j+1&&dist[upper-1]<length)upper--;
      const t=(length-dist[upper])/(dist[upper-1]-dist[upper]);
      lift[j*cols+c]=(upper-t-j)*unit;
    }
  }
  // Spread load to neighbouring warp yarns around the knee.
  const result=new Float32Array(lift.length);
  for(let i=0;i<lift.length;i++){
    const row=i-i%cols;
    for(let k=-12;k<=12;k++)result[i]+=lift[row+(i+k+cols)%cols]*(13-Math.abs(k))/169;
  }
  return result;
}
