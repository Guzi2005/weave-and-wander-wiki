import {costumeInk,braidMaterial} from './avatar-flat.js';
import * as T from '../vendor/three/build/three.module.js';
import {buildBraidAssembly} from './braid-assembly.js';
import {coordinatesFromHeadLocal} from './braid-placement.js';
import {createAvatarAppearance} from './avatar-appearance.js';
import {createAvatarOutfit} from './avatar-outfit.js';
import {mountViewer} from '../viewer.js';
import {buildRibbonColliders} from './ribbon-contact.js';
import {createBraidMotion} from './braid-motion.js';
import {bunAccessory} from './braid-catalog.js';
import {mountBraidViewport} from './braid-viewport.js';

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
  if(bounds&&(['single','double','array','scalp'].includes(style)||['streamers','bow','single-loop'].includes(p.tie_style))){
    const top=Math.max(2.76,bounds.max.y+.08),bottom=Math.min(1.35,bounds.min.y-.12);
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
  let params=initialParams, mesh, viewer, shapeKey, pending=0,hairMotion;
  let mannequin,environment,bunMesh,bunKey;
  const hairMaterials=new Set();
  let previousStyle,previousFrameKey,restBounds,restEnds=[],appearanceAdapter,outfitAdapter,appearanceKey,savedBraidPose,savedBraidView;
  const rebuild=()=>{
    pending=0;
    if(!mesh)return;
    const {发辫色:braidColor,发色:hairColor,appearance={},node_section,motion,bun_accessory,ornament_yaw,ornament_height,ornament_scale,ornament_depth,...shape}=params;
    const nextAppearanceKey=JSON.stringify(appearance);
    if(nextAppearanceKey!==appearanceKey){
      appearanceAdapter?.update(appearance);
      outfitAdapter?.update(appearance);
      appearanceKey=nextAppearanceKey;
    }
    const color=braidColor || hairColor || '#29252b';
    for(const material of hairMaterials)material.color.set(hairColor || '#29252b');
    const key=JSON.stringify([shape,color]);
    if(key!==shapeKey){
      const next=buildBraidAssembly(params);
      mesh.geometry.dispose();mesh.geometry=next;
      hairMotion=createBraidMotion(next,params);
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
          {minWidth,center:editing && previousStyle!==style,fit:section==='shape'});
      }
      if(!editing)savedBraidPose=undefined;
      previousStyle=style;previousFrameKey=frameKey;
    }
    viewer?.invalidate();
  };
  if(!signal.aborted){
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
        const material=braidMaterial();
        mesh=new T.Mesh(new T.BufferGeometry(),material);
        mesh.name='InteractivePathBraid';
        model.getObjectByName('Head').add(mesh);
        bunMesh=new T.Mesh(new T.BufferGeometry(),material);
        model.getObjectByName('Head').add(bunMesh);
        rebuild();
      }
    });
  }
  signal.addEventListener('abort',()=>{cancelAnimationFrame(pending);outfitAdapter?.dispose();appearanceAdapter?.dispose();viewer?.cleanup();mesh=null;},{once:true});
  return next=>{params=next;if(mesh&&!pending)pending=requestAnimationFrame(rebuild);};
}
