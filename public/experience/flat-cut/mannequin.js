import {sizeForm} from './dimensions.js';
import {portrait} from './portrait.js';
import * as T from '../../vendor/three/build/three.module.js';
import {schoolForm,childZones,createChildForm,toddlerZones} from './child-form.js';

const bindHands=new WeakMap();
// Turn the doll's thumb edge forward at rest. Twist about the forearm
// in parent space so the wrist pivot and arm length stay fixed.
export function relaxWrist(model,side,lift,followPalm){
  const hand=model.getObjectByName('Hand'+side);
  const turn=(side==='L'?1:-1)*(1-T.MathUtils.smoothstep(lift,0,58));
  const axis=hand.position.clone().normalize();
  hand.quaternion.setFromAxisAngle(axis,turn*1.23);
  // The exported hand extends 10 cm above its joint. Distribute the
  // pronation along that overlap without shrinking the wrist cross-section.
  const mesh=model.getObjectByName(side==='L'?'Mitten':'Mitten2');
  if(!mesh?.isSkinnedMesh)return;
  let bind=bindHands.get(mesh);
  if(!bind){
    mesh.geometry=mesh.geometry.clone();
    const bone=mesh.skeleton.bones.indexOf(hand);
    if(bone<0)return;
    const pivot=new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[bone].clone().invert());
    bind={pivot,rest:mesh.geometry.attributes.position.clone()};
    bindHands.set(mesh,bind);
  }
  const {pivot,rest}=bind,pos=mesh.geometry.attributes.position,v=new T.Vector3();
  const sign=side==='L'?-1:1;
  const center=new T.Vector3(sign*.315,1.207,.033);
  const joint=new T.Vector3(sign*.315,1.17,.038);
  const bend=followPalm?.(hand);
  const partial=new T.Quaternion(),undo=bend?.clone().invert();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(rest,i);
    const t=T.MathUtils.smoothstep(v.y,1.135,1.225);
    v.sub(center).applyAxisAngle(axis,(1-t)*turn*1.23).add(center);
    if(bend){
      // The mitten is rigidly skinned. Keep its forearm overlap fixed,
      // blend through the wrist and let the palm carry the full rotation.
      partial.identity().slerp(bend,1-T.MathUtils.smoothstep(rest.getY(i),1.11,1.207));
      v.sub(joint).applyQuaternion(partial).add(joint);
      v.sub(pivot).applyQuaternion(undo).add(pivot);
    }
    v.sub(pivot).applyAxisAngle(axis,-turn*1.23).add(pivot);
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  pos.needsUpdate=true;mesh.geometry.computeVertexNormals();
}

// CC0 MakeHuman core geometry. See tools/build-flat-cut-forms.py for source and packing.
export const bodyFields={height:'身高',shoulder:'肩宽',bust:'胸围',waist:'腰围',hip:'臀围',arm:'臂长'};
const {lerp,clamp}=T.MathUtils;
const vec=(...args)=>new T.Vector3(...args);
function levels(kind){
  if(kind==='child')return childZones;
  if(kind==='toddler')return toddlerZones;
  return {hip:.514,waist:.611,bust:kind==='female'?.729:.745};
}
export function readForm(bytes,kind,requested,contact=false){
  const data=rawForm(bytes,kind);
  if(kind!=='toddler')sizeForm(data,kind,requested,levels(kind),section,contact);
  return data;
}
function rawForm(bytes,kind){
  if(kind!=='female'&&kind!=='male'&&kind!=='child'&&kind!=='toddler')throw Error('未知人台');
  const [count,size,jsonBytes]=new Uint32Array(bytes,0,3);
  const links=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,12,jsonBytes)));
  const indices=new Uint16Array(bytes,12+jsonBytes,size);
  const joints=new Uint8Array(bytes,indices.byteOffset+indices.byteLength,count*4);
  const weights=new Float32Array(bytes,joints.byteOffset+joints.byteLength,count*4);
  const stride=(count+links.length+1)*3;
  const base=weights.byteOffset+weights.byteLength;
  const block=offset=>{
    const pos=new Float32Array(bytes,offset,stride);
    return {
      positions:links.map((_,i)=>vec().fromArray(pos,i*3)),
      eye:vec().fromArray(pos,links.length*3),
      points:pos.subarray((links.length+1)*3)
    };
  };
  if(kind==='child')return {indices,links,joints,weights,...schoolForm(links,joints,weights,block(base+stride*8))};
  if(kind==='toddler'){
    const adapted=createChildForm({
      links,joints,weights,
      female:block(base),
      male:block(base+stride*4)
    });
    return {indices,links,positions:adapted.positions,joints,weights,eye:adapted.eye,
      points:adapted.points,colors:adapted.colors,armMask:adapted.armMask,
      zones:adapted.zones,eyeRadius:adapted.eyeRadius,eyeColor:adapted.eyeColor};
  }
  const {positions,eye,points}=block(base+(kind==='female'?0:stride*4));
  return {indices,links,positions,joints,weights,eye,points};
}
// A tape follows the convex hull of the section, bridging the gap between the legs.
function section(points,indices,y,limit,skip){
  const ring=[];
  for(let i=0;i<indices.length;i+=3){
    const ia=indices[i],ib=indices[i+1],ic=indices[i+2];
    if(skip&&(skip[ia]||skip[ib]||skip[ic]))continue;
    const tri=[ia,ib,ic];
    for(let j=0;j<3;j++){
      const a=tri[j]*3,b=tri[(j+1)%3]*3;
      if((points[a+1]>y)===(points[b+1]>y))continue;
      const t=(y-points[a+1])/(points[b+1]-points[a+1]),x=lerp(points[a],points[b],t);
      if(Math.abs(x)<limit)ring.push([x,lerp(points[a+2],points[b+2],t)]);
    }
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
// A fitted knit layer shares the bind pose, never the skin material or the
// collision surface. Keep its upper edge below the neckline and off the arms.
function baseLayer(body,H,shoulderY,child){
  const {position,normal,skinIndex,skinWeight}=body.geometry.attributes;
  const limb=body.skeleton.bones.map(b=>/Arm|Hand|Finger|Thumb|Index|Middle|Ring|Pinky|Forearm/.test(b.name));
  const g=new T.BufferGeometry(),band=new T.BufferAttribute(new Float32Array(position.count),1);
  const p=position.clone(),indices=body.geometry.index.array,faces=[];
  const top=shoulderY-H*(child?.067:.053),hem=H*.405;
  for(let i=0;i<position.count;i++){
    let arm=0;
    for(let n=0;n<4;n++)if(limb[skinIndex.array[4*i+n]])arm+=skinWeight.array[4*i+n];
    const y=position.getY(i),d=Math.min(top-y,y-hem,H*(.46-arm));
    band.setX(i,d);
    p.setXYZ(i,p.getX(i)+normal.getX(i)*.0008,p.getY(i)+normal.getY(i)*.0008,p.getZ(i)+normal.getZ(i)*.0008);
  }
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if(Math.max(band.getX(a),band.getX(b),band.getX(c))>=0)faces.push(a,b,c);
  }
  g.setIndex(faces);
  for(const [key,value] of Object.entries({position:p,normal,skinIndex,skinWeight,band}))g.setAttribute(key,value);
  const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.74,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float band; varying float vBand;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBand=band;');
    shader.fragmentShader='varying float vBand;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      if(vBand<0.) discard;`);
  };
  const layer=new T.SkinnedMesh(g,mat);
  layer.bind(body.skeleton,body.bindMatrix);
  layer.name='FittingKnit';layer.frustumCulled=false;
  body.add(layer);
  return layer;
}

export function createForm(bytes,kind,assets,redraw,requested){
  const {indices,points,links,positions,joints,weights,eye,colors,armMask,eyeRadius,eyeColor,defaults}=readForm(bytes,kind,requested);
  const child=kind==='child'||kind==='toddler';
  const get=name=>positions[links.findIndex(([id])=>id===name)];
  const s=get('LeftArm'),e=get('LeftForeArm'),w=get('LeftHand');
  const root=new T.Group(),skin=new T.BufferGeometry();
  // The garment solver reads the joints and cross sections. It never writes the body.
  skin.setIndex(new T.BufferAttribute(indices,1));
  skin.setAttribute('position',new T.BufferAttribute(points,3));
  if(colors)skin.setAttribute('color',new T.BufferAttribute(colors,3));
  skin.computeVertexNormals();skin.computeBoundingBox();
  const {min,max}=skin.boundingBox,H=max.y-min.y,S=s.x,A=s.distanceTo(e)+e.distanceTo(w);
  const material=child
    ?new T.MeshStandardMaterial({color:0xffffff,roughness:1,side:T.DoubleSide,vertexColors:!!colors})
    :new T.MeshStandardMaterial({color:0xc9beb0,roughness:1,side:T.DoubleSide});
  skin.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
  skin.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  const surface=new T.SkinnedMesh(skin,material);
  surface.frustumCulled=false;
  surface.name='DressForm';root.add(surface);
  const tape={},dims={height:Math.round(H*100),shoulder:Math.round(200*S),arm:Math.round(A*100)};
  const zones=levels(kind);
  const waistY=H*zones.waist;
  for(const [key,h] of Object.entries(zones)){
    const y=h*H,skip=armMask;
    const limit=H;
    const {hull,length}=section(points,indices,y,limit,skip);
    dims[key]=Math.round(length*100);
    tape[key]=hull.map(([x,z])=>vec(x,y,z));
  }

  // MPFB's Mixamo rig uses anatomical left (+X). The editor labels screen sides.
  const bones=links.map(([name])=>{
    const bone=new T.Bone(),side=name.startsWith('Left')?'R':'L';
    const limb=name.replace(/^(Left|Right)/,'');
    const alias={Arm:'UpperArm',ForeArm:'Forearm',Hand:'Hand',Shoulder:'Clavicle',UpLeg:'Thigh',Leg:'Shin',Foot:'Foot'}[limb];
    bone.name=alias?alias+side:name;
    bone.userData.rigName='mixamorig:'+name;
    return bone;
  });
  links.forEach(([,parent],i)=>{
    const bone=bones[i];
    bone.position.copy(positions[i]);
    if(parent>=0)bone.position.sub(positions[parent]);
    (parent>=0?bones[parent]:root).add(bone);
  });
  root.updateMatrixWorld(true);
  surface.bind(new T.Skeleton(bones));
  const skull=root.getObjectByName('Head');
  const shoulderY=s.y+.035*H;
  const knit=kind!=='toddler'&&baseLayer(surface,H,shoulderY,child);
  const appearance=kind==='toddler'?null:portrait(skull,get('Head'),eye,points,shoulderY,kind,surface,assets,redraw,knit);
  if(!appearance){
    const eyeMaterial=new T.MeshStandardMaterial({color:eyeColor.getHex(),roughness:.6});
    for(const sign of [-1,1]){
      const ball=new T.Mesh(new T.SphereGeometry(eyeRadius,16,10),eyeMaterial);
      ball.position.set(sign*eye.x,eye.y,eye.z).sub(get('Head'));skull.add(ball);
    }
  }
  const rest=[],limbs=['L','R'].map((side,i)=>{
    const [clav,arm,elbow,hand]=['Clavicle','UpperArm','Forearm','Hand'].map(n=>root.getObjectByName(n+side));
    const sign=i?1:-1;
    const theta=Math.atan2(Math.abs(elbow.position.x),-elbow.position.y);
    rest.push(Math.round(theta*180/Math.PI));
    return angle=>{
      const down=1-T.MathUtils.smoothstep(angle,0,rest[i]);
      const delta=(angle+17*down-rest[i])*Math.PI/180;
      const lift=Math.max(0,delta)*.24;
      clav.rotation.z=sign*lift;
      arm.rotation.z=sign*(delta-lift);
      const t=T.MathUtils.smoothstep(angle,rest[i],90);
      const axis=(down?vec(sign*.19,-1,.09).normalize():vec(sign,0,0)).applyAxisAngle(vec(0,0,1),-sign*delta);
      elbow.quaternion.identity().slerp(new T.Quaternion().setFromUnitVectors(hand.position.clone().normalize(),axis),t+down);
    };
  });
  // Heights sampled on the posed shoulder, excluding the neck and head.
  const shoulders=new Float32Array(81),sample=vec();
  const shoulderAt=x=>shoulders[clamp(40+Math.round(x*100),1,79)];
  const headBase=child?get('Head').y:Infinity;
  const sampleLow=child?s.y-.09*H:s.y-.105;
  const sampleHigh=child?Math.min(shoulderY+.04*H,headBase-.012*H):shoulderY+.045;
  const sampleMinX=child?Math.max(.024,S*.32):.052;
  function pose(angles=rest,deferContact=false){
    limbs.forEach((move,i)=>move(angles[i]));
    root.updateMatrixWorld(true);
    if(!deferContact)updateContacts();
  }
  function updateContacts(){
    surface.skeleton.update();
    shoulders.fill(0);
    for(let i=0;i<points.length;i+=3){
      if(points[i+1]<sampleLow||points[i+1]>sampleHigh||Math.abs(points[i])<sampleMinX)continue;
      surface.getVertexPosition(i/3,sample);
      const bin=40+Math.round(sample.x*100);
      for(let j=Math.max(0,bin-2);j<=Math.min(80,bin+2);j++)shoulders[j]=Math.max(shoulders[j],sample.y);
    }
  }
  pose();
  const restPad=child?H*.012:.02;
  // Keep the calibrated collision envelope for existing flat-cut patterns.
  // Render and measure the refined surface independently of the solver grid.
  const envelope=kind==='female'?readForm(bytes,kind,requested,true).points:points;
  const rows=Array.from({length:101},()=>({rx:restPad,front:restPad,back:restPad}));
  for(let i=0;i<points.length;i+=3){
    const x=Math.abs(envelope[i]),y=envelope[i+1],z=envelope[i+2];
    if(child){if(armMask[i/3]||y>headBase)continue;}
    else if(x>S+(s.y-y)*.34-.014*H)continue;
    const row=rows[Math.round(y/H*100)];
    row.rx=Math.max(row.rx,x);row.front=Math.max(row.front,z);row.back=Math.max(row.back,-z);
  }
  const profilePad=child?H*.007:.012;
  const profile=rows.map((row,i)=>{
    const near=rows.slice(Math.max(0,i-1),i+2),largest=k=>Math.max(...near.map(r=>r[k]));
    const front=largest('front'),back=largest('back');
    return {rx:largest('rx')+profilePad,rz:(front+back)/2+profilePad,z:(front-back)/2};
  });
  const waistRings=Array.from({length:7},(_,i)=>{
    const y=child?H*(zones.waist+i*.011):H*.611+i*.01;
    const limit=H,skip=armMask;
    return section(points,indices,y,limit,skip).hull.map(([x,z])=>vec(x,y,z));
  });
  root.userData.form={kind,appearance,waistY,waistRings,H,S,rest,pose,updateContacts,arm:A,span:Math.max(max.x,-min.x),shoulderY,shoulderAt,profile,tape,
    defaults:Object.freeze(defaults),dims:Object.freeze(dims),armRadius:child?clamp(dims.bust*.00059,.020,.042):clamp(dims.bust*.00059,.049,.070)};
  return root;
}

// Rebind only the editor's own GLB instance. Keep the spine, knees, feet and
// rest mesh in place when relocating the pelvis and femoral pivots.
export function bindDollPelvis(model){
  const thighs=model.getObjectByName('PreviewThigh')?.geometry;
  const hips=model.getObjectByName('Hips');
  if(!thighs||!hips)return;
  thighs.computeBoundingBox();
  const {min,max}=thighs.boundingBox;
  const height=max.y-min.y;
  function pivot(bone,y){
    const offset=y-bone.getWorldPosition(vec()).y;
    bone.position.y+=offset;
    for(const child of bone.children)child.position.y-=offset;
    bone.updateWorldMatrix(true,true);
  }
  model.updateMatrixWorld(true);
  pivot(hips,max.y-height*.16);
  for(const side of ['L','R'])pivot(model.getObjectByName('Thigh'+side),max.y-height*.23);
  const skeletons=new Set();
  model.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton)});
  for(const skeleton of skeletons){skeleton.calculateInverses();skeleton.update()}
}
