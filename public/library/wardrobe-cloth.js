import * as T from '../vendor/three/build/three.module.js';

const {clamp,lerp,smoothstep}=T.MathUtils;
const columns=20,rows=22,waist=1.32,h=1/60;
const tau=Math.PI*2;
const panels=new Set([
  'LongSkirt','HemRibbon','FineHemRibbon','AoqunSkirt','QipaoBody','QipaoHemPiping',
  'LhasaSkirtWrap','MosuoPleatedSkirt','MosuoRaisedRedHemStripe','UkrOverskirtWoven',
  'UkrApron','UkrShirt','EstonianSkirt','Kiutkuub','Toot','SimunaApron','Alussark',
  'EstonianBelt','BeltTurn'
]);
const isPanel=name=>panels.has(name)||/^(PleatedSkirtLayer\d+|Chaobu(?:Body|Lining|Hem|Placket|Button\d+|Loop\d+))$/.test(name);

// A closed cloth surface shared by the skirt, lining, apron and trims.
// Its bones carry displacements, not absolute positions. Interpolating
// those leaves the fine gathers and the separation between layers intact.
function surface(model,host){
  const root=new T.Group(),points=[],edges=[];
  root.name='Drape';
  model.add(root);
  for(let j=0;j<=rows;j++)for(let i=0;i<columns;i++){
    const a=tau*i/columns,y=waist*(1-j/rows),fall=1-smoothstep(y,.1,waist);
    const rest=new T.Vector3((.277+.068*fall)*Math.sin(a),y,.03+(.17+.047*fall)*Math.cos(a));
    const bone=new T.Bone();
    root.add(bone);
    points.push({rest,bone,p:rest.clone(),prev:rest.clone(),goal:rest.clone(),
      w:1-smoothstep(y,.93,waist),front:Math.cos(a),side:Math.sin(a)});
  }
  const at=(i,j)=>points[j*columns+(i+columns)%columns];
  function link(a,b,k){
    if(a.w+b.w)edges.push({a,b,length:a.rest.distanceTo(b.rest),k:k/(a.w+b.w)});
  }
  for(let j=0;j<=rows;j++)for(let i=0;i<columns;i++){
    const a=at(i,j);
    link(a,at(i-1,j),.84);
    link(a,at(i-2,j),.13);
    if(j){
      link(a,at(i,j-1),.93);
      link(a,at(i+1,j-1),.35);
      link(a,at(i-1,j-1),.35);
    }
    if(j>1)link(a,at(i,j-2),.19);
  }
  // A one-piece chemise shares vertices with its animated bodice and sleeves.
  const skeleton=new T.Skeleton([...points.map(p=>p.bone),...host.bones],
    [...points.map(()=>new T.Matrix4()),...host.boneInverses]);
  return {points,edges,skeleton,dispose(){root.removeFromParent();skeleton.dispose()}};
}

function dress(mesh,skeleton){
  const matrix=new T.Matrix4();
  // The layered skirt editor exports metres measured up from its hem.
  if(mesh.name.startsWith('PleatedSkirtLayer')){
    const frame=mesh.skeleton.bones[0].parent;
    frame.updateMatrix();
    matrix.copy(frame.matrix);
  }
  const geo=mesh.geometry,pos=geo.attributes.position,v=new T.Vector3();
  const joints=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4);
  const shirt=mesh.name==='UkrShirt'&&mesh.userData.bodyCount;
  const remap=shirt&&mesh.skeleton.bones.map(b=>skeleton.bones.findIndex(j=>j.name===b.name));
  const spine=skeleton.bones.findIndex(b=>b.name==='Spine');
  for(let k=0;k<pos.count;k++){
    v.fromBufferAttribute(pos,k).applyMatrix4(matrix);
    if(shirt&&(k>=shirt||v.y>=waist)){
      for(let j=0;j<4;j++){
        const n=k*4+j;
        const index=remap[geo.attributes.skinIndex.getComponent(k,j)];
        joints[n]=index<0?spine:index;
        weights[n]=geo.attributes.skinWeight.getComponent(k,j);
      }
      continue;
    }
    if(v.y>waist&&spine>=0){
      joints[k*4]=spine;
      weights[k*4]=1;
      continue;
    }
    const u=T.MathUtils.euclideanModulo(Math.atan2(v.x,v.z-.03)/tau,1)*columns;
    const row=clamp((1-v.y/waist)*rows,0,rows);
    const i=Math.floor(u),j=Math.min(rows-1,Math.floor(row)),a=u-i,b=row-j;
    const left=j*columns+i,right=j*columns+(i+1)%columns;
    joints.set([left,right,left+columns,right+columns],k*4);
    weights.set([(1-a)*(1-b),a*(1-b),(1-a)*b,a*b],k*4);
  }
  geo.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  if(!mesh.isSkinnedMesh){
    const bound=new T.SkinnedMesh(geo,mesh.material);
    bound.name=mesh.name;
    bound.visible=mesh.visible;
    bound.renderOrder=mesh.renderOrder;
    bound.userData=mesh.userData;
    mesh.parent.add(bound);
    mesh.removeFromParent();
    mesh=bound;
  }
  mesh.bind(skeleton,matrix);
  mesh.frustumCulled=false;
  return mesh;
}

const wardrobeOwners=new WeakSet();
export function createWardrobeCloth(model,bones,{preview=false}={}){
  const hips=bones.get('Hips');
  const legs=['L','R'].map(side=>({
    thigh:bones.get('Thigh'+side),shin:bones.get('Shin'+side),foot:bones.get('Foot'+side),
    hip:new T.Vector3(),knee:new T.Vector3(),ankle:new T.Vector3()
  }));
  let host=model.getObjectByName('Calf')?.skeleton;
  if(preview&&!host)model.traverse(m=>{if(!host&&m.isSkinnedMesh)host=m.skeleton});
  if(!host||!hips||legs.some(l=>!l.thigh||!l.shin||!l.foot))return null;
  if(!preview)wardrobeOwners.add(model);
  const cloth=surface(model,host),{points,edges,skeleton}=cloth;
  const inverse=new T.Matrix4(),offset=new T.Vector3(),d=new T.Vector3(),axis=new T.Vector3();
  const spine=host.bones.indexOf(bones.get('Spine')),torso=new T.Matrix4();
  const authored=[],tops=[],fringe=[];
  let accumulator=0,quiet=0,first=true;
  const frame=new T.Quaternion(),unrotate=new T.Quaternion(),previousFrame=new T.Quaternion();
  const pelvis=new T.Vector3(),base=new T.Vector3(0,1.14,0),last=new T.Vector3(),velocity=new T.Vector3();
  const accel=new T.Vector3(),gravity=new T.Vector3(0,-9.81,0),world=new T.Vector3(),normal=new T.Vector3();
  let seated=false;
  function local(point){return point.sub(pelvis).applyQuaternion(unrotate).add(base)}
  function plane(p,clearance){
    world.copy(p).sub(base).applyQuaternion(frame).add(pelvis);
    const overBench=seated&&Math.abs(world.x)<1.88&&world.z>-.8&&world.z<.19;
    const floor=(overBench?.742:.022)+clearance;
    if(world.y<floor)p.addScaledVector(normal,floor-world.y);
  }

  const draped=name=>isPanel(name)||(preview&&/^Ukr(SashWrap|Tassel[LR])$/.test(name));
  function bind(mesh){
    if(!draped(mesh.name)||mesh.skeleton===skeleton)return mesh;
    if(preview)mesh.userData.ownsClothMotion=true;
    return dress(mesh,skeleton);
  }
  function fit(wardrobe){
    const pending=[];
    fringe.length=0;
    tops.length=0;
    authored.length=0;
    model.traverse(node=>{
      if(node.isMesh&&draped(node.name))pending.push(node);
      if(/^(Aoqun|Qipao|Chaobu|SmoothUnderbody)$/.test(node.name))tops.push(node);
    });
    // Maximum protrusion from the cage, sampled once per attached panel.
    // Include the thick pleats on the underside when lying on the seat.
    for(const point of points)point.back=0;
    for(const mesh of pending){
      const bound=bind(mesh);
      if(preview&&bound.visible){
        const {position,skinIndex,skinWeight}=bound.geometry.attributes;
        if(/^Ukr(?:Tassel[LR]|SashWrap)$/.test(bound.name)){
          const indices=[];
          for(let i=0;i<position.count;i++){
            const y=position.getY(i),z=position.getZ(i);
            if(y>=waist||z<=.18)continue;
            const separation=clamp(z-.25,.018,.065)*smoothstep(waist-y,0,.21);
            indices.push({i,y,separation,leg:legs[position.getX(i)<0?0:1]});
          }
          fringe.push({position,indices});
        }
        for(let i=0;i<position.count;i++)for(let k=0;k<4;k++){
          const pt=points[skinIndex.getComponent(i,k)];
          if(pt&&skinWeight.getComponent(i,k)>.06)pt.back=Math.max(pt.back,pt.rest.z-position.getZ(i));
        }
      }
      if(bound.morphTargetDictionary?.RestSit!==undefined)authored.push(bound);
    }
    if(!preview)for(const group of wardrobe.children){
      if(group.getObjectByName('LhasaSkirtWrap')||group.getObjectByName('LhasaShirtBodyLeft')||
        group.getObjectByName('ShirtCollar'))tops.push(group);
    }
    first=true;
  }

  // Work in the pelvis frame. The camera's scale and the user's turn
  // must never be counted as leg motion. The ankle joint is offset toward
  // the toes, so use the shin axis for the centre of the lower leg.
  function pose(){
    model.updateWorldMatrix(true,false);
    inverse.copy(model.matrixWorld).invert();
    hips.getWorldPosition(pelvis).applyMatrix4(inverse);
    offset.subVectors(pelvis,base);
    if(preview){
      model.getWorldQuaternion(frame).invert().multiply(hips.getWorldQuaternion(unrotate));
      unrotate.copy(frame).invert();
      normal.set(0,1,0).applyQuaternion(unrotate);
    }
    for(const l of legs){
      local(l.thigh.getWorldPosition(l.hip).applyMatrix4(inverse));
      local(l.shin.getWorldPosition(l.knee).applyMatrix4(inverse));
      local(l.ankle.set(0,l.foot.position.y,0).applyMatrix4(l.shin.matrixWorld).applyMatrix4(inverse));
    }
    if(spine>=0){
      const bone=host.bones[spine];
      bone.updateWorldMatrix(true,false);
      torso.multiplyMatrices(inverse,bone.matrixWorld).multiply(host.boneInverses[spine]);
      for(const top of tops)torso.decompose(top.position,top.quaternion,top.scale);
    }
    // An authored sitting shape would bend the same fabric twice.
    for(const m of authored)m.morphTargetInfluences[m.morphTargetDictionary.RestSit]=0;
    let change=0;
    for(const {rest,goal,front,side} of points){
      const y=rest.y;
      // Across the centre front, follow the leading leg. The back follows
      // the trailing leg so that alternating steps don't split the fabric.
      const centre=1-smoothstep(Math.abs(side),0,.72);
      const leg=legs[side<0?0:1],other=legs[side<0?1:0];
      const {hip,knee,ankle}=leg;
      const along=clamp((1.10-y)/.50,0,1),below=clamp((.60-y)/.45,0,1);
      const lift=clamp((knee.z-hip.z)/.45,0,1);
      const lap=lift*smoothstep(y,.43,.68)*(1-smoothstep(y,1.08,1.31));
      const back=1-smoothstep(front,-.55,.65);
      const travel=along*(1-.32*back*lap);
      d.copy(rest);
      d.x+=(knee.x-hip.x)*travel+(ankle.x-knee.x)*below+.052*side*lap;
      d.y+=(knee.y-.60)*travel+(ankle.y-knee.y+.45)*below;
      d.z+=(knee.z-hip.z)*travel+(ankle.z-knee.z)*below;
      // The front rolls over the thigh. The underside takes a shorter
      // path back to the bearing surface below the pelvis.
      d.y+=lap*lerp(.165,-.09,back);
      d.z+=lap*(.078*front+.06*smoothstep(y,.61,.83)*(1-smoothstep(y,.90,1.12)));
      d.z+=lift*.10*(1-smoothstep(y,.35,.60));
      const gap=lerp(other.knee.z-knee.z,other.ankle.z-ankle.z,below);
      if(gap*front>0)d.z+=gap*travel*centre;
      change=Math.max(change,d.distanceToSquared(goal));
      goal.copy(d);
    }
    return change;
  }

  function project(p,a,b,r){
    axis.subVectors(b,a);
    d.subVectors(p,a);
    d.addScaledVector(axis,-clamp(d.dot(axis)/Math.max(axis.lengthSq(),1e-8),0,1));
    const q=d.lengthSq();
    if(q<r*r&&q>1e-12)p.addScaledVector(d,r/Math.sqrt(q)-1);
  }

  function step(spin){
    for(const {p,prev,goal,w} of points){
      if(!w){p.copy(goal);prev.copy(p);continue}
      d.subVectors(p,prev).multiplyScalar(.86).clampLength(0,.033);
      prev.copy(p);
      p.add(d).lerp(goal,.095);
      p.addScaledVector(gravity,h*h*w);
      p.x-=spin*prev.z*w;
      p.z+=spin*prev.x*w;
    }
    for(let iter=0;iter<4;iter++){
      for(const {a,b,length,k} of edges){
        d.subVectors(b.p,a.p);
        const dist=d.length();
        if(dist<1e-7)continue;
        d.multiplyScalar(k*(dist-length)/dist);
        a.p.addScaledVector(d,a.w);
        b.p.addScaledVector(d,-b.w);
      }
      for(const {p,goal,w,side,back} of points){
        if(!w)continue;
        d.subVectors(p,goal).clampLength(0,.046*w);
        p.copy(goal).add(d);
        const l=legs[side<0?0:1];
        for(const leg of legs){
          if(Math.abs(p.x-leg.hip.x)>.25)continue;
          project(p,leg.hip,leg.knee,.138);
          project(p,leg.knee,leg.ankle,.118);
        }
        // Keep the side seams outside the rounded upper thigh and pelvis.
        const seat=clamp((l.knee.z-l.hip.z)/.45,0,1);
        const rim=seat*smoothstep(p.y,.935,1.075)*(1-smoothstep(p.y,1.17,1.32));
        const r=Math.hypot(p.x/.348,p.z/.222);
        if(rim>0&&r<1&&r>.001){
          const scale=1+rim*(1/r-1);
          p.x*=scale;p.z*=scale;
        }
        if(preview)plane(p,back*Math.max(0,normal.z));
      }
    }
  }

  function advance(dt,turn=0,reset=false,onSeat=false){
    let change=pose();
    if(preview){
      const span=clamp(dt,1/240,.08);
      d.subVectors(pelvis,last).multiplyScalar(1/span);
      accel.subVectors(d,velocity).multiplyScalar(1/span).clampLength(0,42);
      if(first||reset){accel.setScalar(0);d.setScalar(0)}
      velocity.copy(d);last.copy(pelvis);
      gravity.set(0,-9.81,0).sub(accel).applyQuaternion(unrotate);
      if(seated!==onSeat||velocity.lengthSq()>1e-6||accel.lengthSq()>.01||frame.angleTo(previousFrame)>1e-4)quiet=1.25;
      previousFrame.copy(frame);seated=onSeat;
    }
    const snap=first||reset||change>.12**2;
    first=false;
    if(snap){
      for(const {p,prev,goal} of points){p.copy(goal);prev.copy(goal)}
      accumulator=0;
    }
    if(snap||change>1e-9||Math.abs(turn)>1e-5)quiet=1.25;
    if(quiet>0){
      accumulator+=clamp(dt,0,.067);
      const spin=clamp(turn/Math.max(dt,h),-6,6)*h*.25;
      if(snap){
        step(0);
        accumulator=0;
      }else while(accumulator>=h){step(spin);accumulator-=h;quiet-=h}
    }
    // The offset between tassels and apron follows the thigh normal
    // as it rolls from vertical to horizontal. Preserve their shared seam.
    for(const {position,indices} of fringe){
      for(const {i,y,separation,leg} of indices){
        const rise=clamp((leg.knee.z-leg.hip.z)/.5,0,1);
        position.setY(i,y+separation*rise);
      }
      position.needsUpdate=true;
    }
    for(const {bone,p,rest} of points){
      if(preview){
        bone.quaternion.copy(frame);
        bone.position.subVectors(p,rest).sub(base).applyQuaternion(frame).add(pelvis);
      }else bone.position.subVectors(p,rest).add(offset);
    }
    return quiet>0;
  }
  return {bind,fit,advance,dispose(){if(!preview)wardrobeOwners.delete(model);cloth.dispose()}};
}

// Attach only once to a loaded preview. Garments in the profile editor have
// their own binding lifecycle and must not be rebound by a portrait viewer.
export function previewCloth(model){
  // prepareModel can already have bound these meshes. Rebinding a second
  // time treats the drape skeleton as the original skirt and loses its waist.
  if(wardrobeOwners.has(model))return null;
  const bones=new Map();
  let found=false;
  model.traverse(n=>{
    if(n.isBone)bones.set(n.name,n);
    if(n.isMesh&&n.visible&&isPanel(n.name))found=true;
  });
  if(!found)return null;
  const cloth=createWardrobeCloth(model,bones,{preview:true});
  cloth?.fit(model);
  return cloth;
}
