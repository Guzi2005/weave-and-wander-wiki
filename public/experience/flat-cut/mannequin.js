import * as T from '../../vendor/three/build/three.module.js';

// CC0 MakeHuman core geometry. See tools/build-flat-cut-forms.py for source and packing.
export const bodyFields={height:'身高',shoulder:'肩宽',bust:'胸围',waist:'腰围',hip:'臀围',arm:'臂长'};
const {smoothstep,lerp,clamp}=T.MathUtils;
const vec=(...args)=>new T.Vector3(...args);
export function readForm(bytes,kind){
  const [count,size]=new Uint32Array(bytes,0,2),indices=new Uint16Array(bytes,8,size);
  const pos=new Float32Array(bytes,8+size*2+(kind==='female'?0:(count+6)*12),(count+6)*3);
  const landmarks=Array.from({length:6},(_,i)=>vec().fromArray(pos,i*3));
  return {indices,landmarks,points:pos.subarray(18)};
}
// A tape follows the convex hull of the section, bridging the gap between the legs.
function section(points,indices,y){
  const ring=[];
  for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
    const a=indices[i+j]*3,b=indices[i+(j+1)%3]*3;
    if((points[a+1]>y)===(points[b+1]>y))continue;
    const t=(y-points[a+1])/(points[b+1]-points[a+1]),x=lerp(points[a],points[b],t);
    if(Math.abs(x)<(y>.69?.104:.14))ring.push([x,lerp(points[a+2],points[b+2],t)]);
  }
  ring.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function half(rows){
    const path=[];
    for(const c of rows){
      while(path.length>1){
        const a=path.at(-2),b=path.at(-1);
        if((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))break;
        path.pop();
      }
      path.push(c);
    }
    return path.slice(0,-1);
  }
  const hull=half(ring).concat(half(ring.reverse()));
  const length=hull.reduce((sum,p,i)=>sum+Math.hypot(p[0]-hull.at(i-1)[0],p[1]-hull.at(i-1)[1]),0);
  return {hull,length};
}
export function createForm(bytes,kind){
  const {indices,points,landmarks:[s,e,w,eye,knee,ankle]}=readForm(bytes,kind);
  const root=new T.Group(),H=kind==='female'?1.58979:1.7304,S=s.x*H,A=(s.distanceTo(e)+e.distanceTo(w))*H;
  const material=new T.MeshStandardMaterial({color:0xc9beb0,roughness:1,side:T.DoubleSide});
  const skin=new T.BufferGeometry(),attr=new T.BufferAttribute(new Float32Array(points.length),3);
  skin.setIndex(new T.BufferAttribute(indices,1));skin.setAttribute('position',attr);
  const surface=new T.Mesh(skin,material);
  surface.name='DressForm';root.add(surface);
  const zones={hip:.514,waist:.611,bust:kind==='female'?.729:.745};
  // Read the native mesh. Measurements drive drafting only, never the mannequin.
  const tape={},offset=.018*H;
  const dims={height:Math.round(H*100),shoulder:Math.round(200*S),arm:Math.round(A*100)};
  for(const [key,y] of Object.entries(zones)){
    const {hull,length}=section(points,indices,y);
    dims[key]=Math.round(length*H*100);
    tape[key]=hull.map(([x,z])=>vec(x*H,y*H,z*H-offset));
  }
  const bone=(parent,name,x,y,z)=>{
    const n=new T.Bone();n.name=name;parent.add(n);n.position.set(x,y,z);return n;
  };
  const base=bone(root,'Hips',0,.515*H,0),spine=bone(base,'Spine',0,.27*H,0);
  bone(spine,'Head',0,.15*H,0);
  const joints=[];
  const ratio=s.distanceTo(e)*H/A;
  for(const sign of [-1,1]){
    const side=sign<0?'L':'R';
    const upper=bone(spine,'UpperArm'+side,sign*S,(s.y-.785)*H,s.z*H-offset);
    const elbow=bone(upper,'Forearm'+side,0,-ratio*A,0);
    bone(elbow,'Hand'+side,0,-(1-ratio)*A,0);
    joints.push(upper);
    const leg=bone(base,'Thigh'+side,sign*.055*H,0,0);
    const lower=bone(leg,'Knee'+side,sign*(knee.x-.055)*H,(knee.y-.515)*H,knee.z*H-offset);
    bone(lower,'Ankle'+side,sign*(ankle.x-knee.x)*H,(ankle.y-knee.y)*H,(ankle.z-knee.z)*H);
    const ball=new T.Mesh(new T.SphereGeometry(.0078*H,16,10),material);
    ball.position.set(sign*eye.x*H,eye.y*H,eye.z*H-offset);root.add(ball);
  }
  const rest=new Float32Array(points.length),weights=new Float32Array(attr.count);
  const v=vec(),u=vec(),f=vec(),upperDir=e.clone().sub(s),lowerDir=w.clone().sub(e);
  for(let i=0;i<attr.count;i++){
    const {x,y}=v.fromArray(points,i*3);
    v.multiplyScalar(H);v.z-=offset;v.toArray(rest,i*3);
    const edge=s.x+(s.y-y)*.34;
    weights[i]=smoothstep(Math.abs(x),edge-.028,edge+.029)*(1-smoothstep(y,.82,.85));
  }
  function pose(angles){
    const transforms=angles.map((angle,i)=>{
      const theta=lerp(.175,Math.PI/2,angle/58);
      joints[i].rotation.z=(i?1:-1)*theta;
      const dir=vec(Math.sin(theta),-Math.cos(theta),0);
      const rot=axis=>new T.Quaternion().setFromUnitVectors(axis.clone().normalize(),dir);
      return {dir,q:rot(upperDir),r:rot(lowerDir)};
    });
    for(let i=0;i<attr.count;i++){
      v.fromArray(rest,i*3);
      if(weights[i]>0){
        const sign=Math.sign(v.x),{dir,q,r}=transforms[sign>0?1:0];
        u.fromArray(points,i*3);u.x=Math.abs(u.x);
        const t=smoothstep(u.x-u.y,e.x-e.y-.045,e.x-e.y+.045);
        f.copy(u).sub(e).applyQuaternion(r).multiplyScalar(H).addScaledVector(dir,ratio*A);
        u.sub(s).applyQuaternion(q).multiplyScalar(H).lerp(f,t);
        u.set((S+u.x)*sign,s.y*H+u.y,s.z*H-offset+u.z);
        v.lerp(u,weights[i]);
      }
      attr.setXYZ(i,v.x,v.y,v.z);
    }
    attr.needsUpdate=true;skin.computeVertexNormals();skin.boundingSphere=null;root.updateMatrixWorld(true);
  }
  // Precompute conservative horizontal contact envelopes for the cloth solver.
  const rows=Array.from({length:101},()=>({rx:.02,front:.02,back:.02}));
  for(let i=0;i<attr.count;i++){
    if(weights[i]>.18)continue;
    v.fromArray(rest,i*3);
    const row=rows[Math.round(v.y/H*100)];
    row.rx=Math.max(row.rx,Math.abs(v.x));row.front=Math.max(row.front,v.z);row.back=Math.max(row.back,-v.z);
  }
  const profile=rows.map((row,i)=>{
    const near=rows.slice(Math.max(0,i-1),i+2),max=k=>Math.max(...near.map(r=>r[k]));
    const front=max('front'),back=max('back');
    return {rx:max('rx')+.012,rz:(front+back)/2+.012,z:(front-back)/2};
  });
  const shoulderY=(s.y+.035)*H;
  root.userData.form={H,S,arm:A,shoulderY,profile,pose,tape,dims:Object.freeze(dims),armRadius:clamp(dims.bust*.00059,.049,.070)};
  pose([0,0]);
  return root;
}
