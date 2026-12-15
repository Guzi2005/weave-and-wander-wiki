import * as T from '../vendor/three/build/three.module.js';
import {buildBraidAssembly,hairInkTone} from './braid-assembly.js';
import {coordinatesFromHeadLocal,placementMatrix} from './braid-placement.js';
import {createAvatarAppearance} from './avatar-appearance.js';
import {createAvatarOutfit} from './avatar-outfit.js';
import {mountViewer} from '../viewer.js';
import {buildRibbonColliders} from './ribbon-contact.js';
import {createBraidMotion} from './braid-motion.js';
import {bunAccessory} from './braid-catalog.js';
import {mountBraidViewport} from './braid-viewport.js';

const up = new T.Vector3(0,1,0);
const paperLight = new T.Vector3(-.55,.8,.65);
const tau = 2*Math.PI;
// Older node datasets predate the two working parameters; keep their geometry unchanged.
const fallback = {
  '圈数':2, '编织股数':3, '辫半宽 / m':.12, '交叉节距 / m':.35,
  '径向厚度 / m':.06, '单股粗细倍率':1, '交叉相位 / °':0, '纤维纹理强度':.5
};
const param = (p,key) => {
  const value=Number(p[key]);
  return Number.isFinite(value)?value:fallback[key];
};

// Mirror doll_costume.gdshader on the viewer's unlit pigment materials.
function costumeInk(material) {
  material.onBeforeCompile = shader => {
    const varyings = 'varying vec3 inkPosition; varying vec3 inkNormal;\n';
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      inkPosition = position;
      inkNormal = mat3(modelMatrix) * normal;
    `);
    shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <opaque_fragment>', `
      float grain = fract(sin(dot(floor(inkPosition*220.),vec3(17.13,91.17,43.71)))*43758.5453);
      float fade = 1.-smoothstep(.35,1.1,length(fwidth(inkPosition*220.)));
      float level = clamp((dot(normalize(inkNormal),normalize(vec3(-.55,.8,.65)))+.45)/1.4,0.,1.);
      outgoingLight *= (.94+.06*floor(level*2.)/2.)*(1.+(grain-.5)*.075*fade);
      #include <opaque_fragment>
    `);
  };
}

// Godot serializes each Curve3D knot as incoming handle, outgoing handle, position.
async function loadKnots(id, signal) {
  const response = await fetch('/assets/node-styles/'+id+'.tres',{signal});
  if(!response.ok)throw Error('盘辫路径读取失败');
  const values = /"points": PackedVector3Array\(([^)]+)\)/.exec(await response.text())[1].split(',').map(Number);
  const knots=[];
  for(let i=0;i<values.length;i+=9)knots.push({
    incoming:new T.Vector3().fromArray(values,i),outgoing:new T.Vector3().fromArray(values,i+3),
    position:new T.Vector3().fromArray(values,i+6)
  });
  return knots;
}

function centerPath(knots, loops) {
  const points=[...knots];
  if(loops===3){
    // Extend the second wrap along its existing ellipse before the tucked end.
    const lift=.13;
    const lastTurn=knots.slice(25,49).map(k=>({...k,position:k.position.clone().addScaledVector(up,lift)}));
    const last=knots.at(-1);
    points.splice(-1,1,...lastTurn,{...last,position:last.position.clone().addScaledVector(up,lift)});
  }
  const path=new T.CurvePath();
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    path.add(new T.CubicBezierCurve3(a.position,a.position.clone().add(a.outgoing),b.position.clone().add(b.incoming),b.position));
  }
  return path;
}

// Port of PathBraid.build_geometry: interlaced elliptic orbits in model metres.
function plait(path, p) {
  const broad=param(p,'圈数')>1, width=Math.max(.01,param(p,'辫半宽 / m'));
  const depth=Math.max(.01,param(p,'径向厚度 / m'));
  const pitch=Math.max(.05,param(p,'交叉节距 / m')), count=Math.max(2,Math.round(param(p,'编织股数')));
  const fiber=T.MathUtils.clamp(param(p,'纤维纹理强度'),0,1);
  const thickness=T.MathUtils.clamp(param(p,'单股粗细倍率'),.25,2);
  const phase=T.MathUtils.degToRad(param(p,'交叉相位 / °'));
  const length=path.getLength();
  const samples=Math.ceil(length/pitch*20), sides=12;
  const axis=path.computeFrenetFrames(samples,false);
  const frames=Array.from({length:samples+1},(_,i)=>{
    const t=i/samples,along=path.getTangent(t);
    const x=broad?up.clone().addScaledVector(along,-along.y).normalize():axis.normals[i];
    return {position:path.getPoint(t),x,y:along.clone().cross(x),taper:1-.58*T.MathUtils.smoothstep(t,broad?.94:.88,1)};
  });
  const vertices=[],colors=[],indices=[];
  for(let strand=0;strand<count;strand++){
    const centers=frames.map((frame,i)=>{
      const theta=tau*(length*i/samples/pitch+strand/count)+phase;
      return frame.position.clone().addScaledVector(frame.x,Math.sin(theta)*width*.62*frame.taper)
        .addScaledVector(frame.y,Math.sin(theta*2)*depth*.62*frame.taper);
    });
    const base=vertices.length/3;
    for(let i=0;i<=samples;i++){
      const tangent=centers[Math.min(samples,i+1)].clone().sub(centers[Math.max(0,i-1)]).normalize();
      const x=frames[i].x.clone().addScaledVector(tangent,-frames[i].x.dot(tangent)).normalize();
      const y=tangent.clone().cross(x);
      for(let j=0;j<sides;j++){
        const angle=tau*j/sides;
        const offset=x.clone().multiplyScalar(1.12*Math.cos(angle)).addScaledVector(y,.82*Math.sin(angle));
        const point=centers[i].clone().addScaledVector(offset,width*(broad?.46:.5)*frames[i].taper*thickness);
        vertices.push(point.x,point.y,point.z);
        const shade=(1-strand%3*.07)*(broad&&offset.dot(paperLight)<.05?.67:1)*(1-fiber*(.11+.09*Math.sin(j*2.4+i*.035)*Math.sin(j*5.3)));
        const tone=hairInkTone(shade);
        colors.push(tone,tone,tone);
        if(i<samples){
          const a=base+i*sides+j,b=base+i*sides+(j+1)%sides;
          indices.push(a,b,a+sides,b,b+sides,a+sides);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  return g;
}

const sectionNames=new Set(['shape','weave','ribbon','color']);

function nodeFrame(p,style,yaw,bounds,ends){
  // Frame in the same coordinate system as the camera after the model turns.
  const rotation=new T.Matrix4().makeRotationY(T.MathUtils.degToRad(yaw));
  const box=bounds.clone().applyMatrix4(rotation);
  const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const hanging=!['bun','crown','wreath'].includes(style);
  const section=p.node_section;
  if(section==='shape'){
    box.expandByPoint(new T.Vector3(-.34,2.04,0));box.expandByPoint(new T.Vector3(.34,2.68,0));
    box.getSize(size);box.getCenter(center);
    return {height:Math.max(1.16,size.y+.31),target:center,minWidth:Math.max(.96,size.x+.20),yaw};
  }
  if(section==='color'){
    // Keep the underlying fringe and an adjoining stretch of braid in view.
    center.y=hanging?2.37:T.MathUtils.lerp(2.32,center.y,.48);
    center.x*=.45;
    return {height:1.09,target:center,minWidth:Math.max(.91,size.x*.82),yaw};
  }
  if(section==='ribbon'&&!p.strand_materials){
    // The ribbon leaves its braid at the actual guide endpoint. Retain one
    // section above that exit plus the extension below, even on a long tail.
    const exit=ends.length?ends.reduce((sum,point)=>sum.add(point),new T.Vector3())
      .multiplyScalar(1/ends.length).applyMatrix4(rotation):new T.Vector3(center.x,box.min.y+.12,center.z);
    if(hanging){
      const upper=Math.min(box.max.y,exit.y+T.MathUtils.clamp(size.y*.23,.16,.34));
      center.set(exit.x,(upper+box.min.y)/2,exit.z);
      return {height:Math.max(.62,upper-box.min.y+.18),target:center,minWidth:Math.max(.58,size.x+.10),yaw};
    }
    center.lerp(exit,.52);
    return {height:Math.max(.66,size.y*.73+.12),target:center,minWidth:Math.max(.73,size.x*.79),yaw};
  }
  // At long lengths inspect a working section, keeping the entire short knot
  // in view for a bun or crown. This makes crossing changes legible.
  if(hanging)center.y=T.MathUtils.lerp(box.max.y,box.min.y,.38);
  return {height:hanging?T.MathUtils.clamp(size.y*.69,.69,1.10):Math.max(.72,size.y+.18),
    target:center,minWidth:Math.max(.73,size.x+.12),yaw};
}

export function braidPortraitFrame(p,bounds=null,ends=[]){
  const edit=p.appearance?.editCategory;
  const categories={
    skin:[1.38,2.21,.98,-12],hair:[1.32,2.47,1.03,-14],face:[.97,2.31,.79,0],
    earrings:[.91,2.28,.88,-27],jewelry:[.87,1.94,.74,-10],
    top:[1.40,1.57,1.04,-8],bottom:[1.48,.91,1.39,-9],
    socks:[1.05,.44,.83,-20],shoes:[.71,.23,.80,-27],ensemble:[3.24,1.51,1.4,0]
  };
  if(edit || p.appearance?.framing==='full'){
    const [height,y,minWidth,yaw]=categories[edit]||categories.ensemble;
    return {height,target:new T.Vector3(0,y,0),minWidth,yaw};
  }
  const style=p.style||'crown';
  const basicYaw={crown:-16,single:-33,double:0,wreath:138,bun:157,array:155,scalp:144}[style]??0;
  const yaw=p.weave_mode==='ponytail'?(style==='single'?142:24):
    p.drape==='back'?(style==='single'?164:180):basicYaw;
  if(bounds && sectionNames.has(p.node_section))return nodeFrame(p,style,yaw,bounds,ends);
  if(bounds&&['streamers','bow','single-loop'].includes(p.tie_style)){
    const top=Math.max(2.86,bounds.max.y+.06),bottom=Math.min(1.35,bounds.min.y-.10);
    return {height:top-bottom,target:new T.Vector3(0,(top+bottom)/2,0),minWidth:bounds.max.x-bounds.min.x+.20,yaw};
  }
  if(style==='bun'||style==='wreath')return {height:1.27,target:new T.Vector3(0,2.28,0),yaw};
  if(style==='crown')return {height:1.82,target:new T.Vector3(0,2.21,0),yaw};
  const tail=Number(p.ribbon_slot)>=0?Number(p.ribbon_tail)||0:0;
  const bottom=Math.min(1.35,2.30-(Number(p.length)||.68)-tail);
  const top=2.86;
  return {height:top-bottom+.13,target:new T.Vector3(0,(top+bottom)/2,0),yaw};
}

export function mountBraidRenderer(container,initialParams,signal) {
  mountBraidViewport(container,signal);
  let params=initialParams, mesh, viewer, paths, shapeKey, pending=0,hairMotion;
  let mannequin,environment,bunMesh,bunKey;
  const hairMaterials=new Set();
  const crownPlacement=new T.Matrix4();
  let previousStyle,previousFrameKey,restBounds,restEnds=[],appearanceAdapter,outfitAdapter,appearanceKey,savedBraidPose,savedBraidView;
  const rebuild=()=>{
    pending=0;
    if(!mesh)return;
    const loops=Math.round(param(params,'圈数'));
    const {发辫色:braidColor,发色:hairColor,appearance={},node_section,motion,bun_accessory,ornament_yaw,ornament_height,ornament_scale,ornament_depth,...shape}=params;
    const nextAppearanceKey=JSON.stringify(appearance);
    if(nextAppearanceKey!==appearanceKey){
      appearanceAdapter?.update(appearance);
      outfitAdapter?.update(appearance);
      appearanceKey=nextAppearanceKey;
    }
    const color=braidColor || hairColor || '#29252b';
    const legacy=!params.style && !params.weave_mode;
    mesh.material.color.set(legacy?color:0xffffff);
    for(const material of hairMaterials)material.color.set(hairColor || '#29252b');
    const key=JSON.stringify([shape,legacy?'':color]);
    if(key!==shapeKey){
      const crown=!params.style||params.style==='crown';
      const path=crown?centerPath(paths[loops===1?0:1],loops):null;
      const next=legacy?plait(path,params):buildBraidAssembly(params,path);
      mesh.geometry.dispose();mesh.geometry=next;
      hairMotion=createBraidMotion(next,params);
      if(crown)mesh.matrix.copy(placementMatrix(params)).multiply(crownPlacement);
      else mesh.matrix.identity();
      mesh.matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
      next.computeBoundingBox();
      const boneOrigin=new T.Vector3(0,2.02,.035);
      restBounds=next.boundingBox.clone().applyMatrix4(mesh.matrix).translate(boneOrigin);
      restEnds=(next.userData.endTransforms||[]).map(matrix=>
        new T.Vector3().setFromMatrixPosition(matrix).applyMatrix4(mesh.matrix).add(boneOrigin));
      shapeKey=key;
    }
    if(mesh.geometry.userData.ribbonMotion?.length||mesh.geometry.userData.hairMotionRanges?.length){
      environment??=buildRibbonColliders(mannequin);
      mannequin.updateWorldMatrix(true,true);
      const matrix=mannequin.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      hairMotion.setContact({matrix,environment,twist:()=>outfitAdapter?.skirtTwist||0});
    }
    const ornament=bunAccessory.variants.find(v=>v.id===bun_accessory);
    bunMesh.visible=Boolean(ornament);
    const nextBunKey=ornament&&JSON.stringify([ornament.id,color,ornament_yaw,ornament_height,ornament_scale,ornament_depth]);
    if(ornament&&nextBunKey!==bunKey){
      bunMesh.geometry.dispose();
      bunMesh.geometry=buildBraidAssembly({...ornament.parameters,发辫色:color,attachment_azimuth:Number(ornament_yaw),attachment_elevation:Number(ornament_height),bun_scale:Number(ornament_scale),bun_depth:Number(ornament_depth)});
      bunKey=nextBunKey;
    }
    hairMotion?.configure(motion);
    const frame=braidPortraitFrame(params,restBounds,restEnds),minWidth=frame.minWidth??1.04;
    const avatar=appearance.editCategory||(appearance.framing==='full'?'ensemble':'');
    const section=sectionNames.has(node_section)?node_section:'';
    const editing=Boolean(avatar||section);
    const braidView=(params.style||'crown')+'-'+(params.weave_mode==='ponytail'?'pony':params.drape||'front');
    const style=avatar?'edit-avatar-'+avatar:section?'edit-node-'+section+'-'+braidView:braidView;
    const frameKey=[style,frame.height,minWidth,...frame.target.toArray(),frame.yaw].map(v=>typeof v==='number'?v.toFixed(2):v).join('/');
    if(viewer && frameKey!==previousFrameKey){
      const wasEditing=previousStyle?.startsWith('edit-');
      if(editing && previousStyle && !wasEditing &&
        (!savedBraidPose || !viewer.isPortraitTransitioning())){
        savedBraidPose=viewer.portraitPose();
        savedBraidView=braidView;
      }
      if(wasEditing && !editing && savedBraidPose && savedBraidView===braidView){
        viewer.restorePortraitPose(savedBraidPose);
      }else{
        viewer.setPortraitFrame(frame.height,frame.target,previousStyle===style?undefined:frame.yaw,
          {minWidth,center:editing && previousStyle!==style});
      }
      if(!editing)savedBraidPose=undefined;
      previousStyle=style;previousFrameKey=frameKey;
    }
    viewer?.invalidate();
  };
  Promise.all(['legacy-single','double-yak'].map(id=>loadKnots(id,signal))).then(result=>{
    if(signal.aborted)return;
    paths=result;
    const frame=braidPortraitFrame(params);
    viewer=mountViewer(container,{
      portraitArea:container.parentElement.querySelector('.braid-frame'),root:container,modelUrl:'/experience/profile-granddaughter.glb',staticPose:true,
      initialYaw:frame.yaw,portraitHeight:frame.height,target:frame.target,
      pickSurface:{
        armed:()=>container.dataset.pickHead==='true',
        targets:['Head2','HairCap'],
        accept(model,worldPoint){
          const head=model.getObjectByName('Head');
          const point=head.worldToLocal(worldPoint.clone());
          const coords=coordinatesFromHeadLocal(point);
          if(coords.elevation < -25)return;
          delete container.dataset.pickHead;
          container.dispatchEvent(new CustomEvent('braid-attachment-pick',{bubbles:true,detail:coords}));
        }
      },
      onFrame(dt,yaw,spin,motion){
        const hairMoved=hairMotion?.advance(dt,spin,motion);
        const jewelryMoved=appearanceAdapter?.advance(dt,yaw,spin);
        const outfitMoved=outfitAdapter?.advance?.(dt,yaw,spin);
        return hairMoved || jewelryMoved || outfitMoved;
      },
      onError:error=>{container.textContent='模型加载失败：'+error.message;},
      prepareModel(model){
        mannequin=model;
        const hw=model.getObjectByName('headwear');if(hw)hw.visible=false;
        model.traverse(node=>{
          if(!node.isMesh)return;
          if(/^(LowBun\d*|_MeshInstance3D_8)$/.test(node.name))node.visible=false;
          for(const mat of [].concat(node.material))costumeInk(mat);
        });
        const hair=model.getObjectByName('HairCap');
        if(hair)for(const material of [].concat(hair.material))hairMaterials.add(material);
        appearanceAdapter=createAvatarAppearance(model,costumeInk);
        outfitAdapter=createAvatarOutfit(model,{styleMaterial:costumeInk,invalidate:()=>{environment=null;if(mesh&&!pending)pending=requestAnimationFrame(rebuild);appearanceAdapter?.refitJewelry();viewer?.invalidate();},
          onError:error=>container.dispatchEvent(new CustomEvent('avatar-outfit-error',{bubbles:true,detail:error}))});
        const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
        costumeInk(material);
        mesh=new T.Mesh(new T.BufferGeometry(),material);
        mesh.name='InteractivePathBraid';
        const slot=model.getObjectByName('HeadwearSlot')||model.getObjectByName('Head');
        slot.add(mesh);
        model.updateMatrixWorld(true);
        model.getObjectByName('Head').attach(mesh);
        bunMesh=new T.Mesh(new T.BufferGeometry(),material);
        model.getObjectByName('Head').add(bunMesh);
        mesh.updateMatrix();crownPlacement.copy(mesh.matrix);
        rebuild();
      }
    });
  }).catch(error=>{if(!signal.aborted)container.textContent='盘辫加载失败：'+error.message;});
  signal.addEventListener('abort',()=>{cancelAnimationFrame(pending);outfitAdapter?.dispose();appearanceAdapter?.dispose();viewer?.cleanup();mesh=null;},{once:true});
  return next=>{params=next;if(mesh&&!pending)pending=requestAnimationFrame(rebuild);};
}
