import {applyAvatarFlat} from '../../library/avatar-flat.js';
import * as THREE from '../../vendor/three/build/three.module.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {braceContact,braceTravel,seatedClip,seatContact} from '../character-sit.js';
import {createCharacterIdle} from '../character-idle.js';

import {createTurnSpring,createWearableLag} from '../../library/wearable-lag.js';

const defaultModel = '/assets/models/lhasa_ensemble.glb';

function release(model) {
  const resources = new Set();
  model.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    if (node.skeleton) resources.add(node.skeleton);
    for (const material of [node.material].flat().filter(Boolean)) {
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) resources.add(value);
      }
    }
  });
  for (const resource of resources) {
    if (resource.isTexture) resource.source?.data?.close?.();
    resource.dispose();
  }
}

export function createFigureView(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  camera.position.z = 10;
  const pivot = new THREE.Group();
  scene.add(pivot, new THREE.HemisphereLight(0xfffaf0, 0xb4aea2, 2));
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 64;
  const ink = stamp.getContext('2d');
  const gradient = ink.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(38,31,24,.34)');
  gradient.addColorStop(1,'rgba(38,31,24,0)');
  ink.fillStyle = gradient;
  ink.fillRect(0,0,64,64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1,1),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(stamp), transparent:true, depthWrite:false, side:THREE.DoubleSide}));
  shadow.rotation.x = -Math.PI/2;
  shadow.position.y = -.002;
  pivot.add(shadow);
  const up = new THREE.Vector3(0,1,0), normal = new THREE.Vector3();
  const light = new THREE.DirectionalLight(0xfff2dd, 2.4);
  light.position.set(-2, 3, 4);
  scene.add(light);
  let generation = 0, model = null, width = 0, height = 0, footprint = 1;
  let avatar, mixer, sit, idle, idleTime=0, seatWeight=0, lastDraw=0;
  const turnSpring=createTurnSpring();
  let wearableLag;
  let seatPieces=[],seatDepth=0;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const bentFootDelta=new THREE.Vector3(), inverseTilt=new THREE.Quaternion();
  const foot=new THREE.Vector3(), contact=new THREE.Vector3();
  const handFromSeat=new THREE.Vector3().subVectors(braceContact,seatContact);

  let rig, rest=[], previousYaw=0;
  async function load(choice) {
    const ticket = ++generation;
    const profile=choice.kind!=='preset';
    const [{scene: next,animations},wardrobe] = await Promise.all([
      new GLTFLoader().loadAsync(profile?'/experience/profile-granddaughter.glb':defaultModel),
      profile?import('../../library/profile-wardrobe.js'):null
    ]);
    if (ticket !== generation) { release(next); return false; }
    if(profile)applyAvatarFlat(next);
    bentFootDelta.set(0,0,0);
    const box = new THREE.Box3().setFromObject(next, true);
    const size = box.getSize(new THREE.Vector3());
    if (!(size.y > 0 && Math.max(size.x,size.z) > 0) || !Number.isFinite(size.length())) {
      release(next);
      throw new Error('角色没有可显示的立体模型。');
    }
    const center = box.getCenter(new THREE.Vector3());
    const group = new THREE.Group();
    group.scale.setScalar(1 / size.y);
    const clip=seatedClip(next,animations);
    mixer?.stopAllAction();
    mixer=new THREE.AnimationMixer(next);
    sit=clip && mixer.clipAction(clip);
    if (sit) {sit.setLoop(THREE.LoopOnce,1).play();sit.clampWhenFinished=true;sit.paused=true;}
    const sole=next.getObjectByName('FlatSole');
    if (sit && sole) {
      const soleBounds=new THREE.Box3(), rest=soleBounds.setFromObject(sole,true).getCenter(new THREE.Vector3());
      sit.time=clip.duration;mixer.update(0);
      soleBounds.setFromObject(sole,true).getCenter(bentFootDelta).sub(rest);
      sit.time=0;mixer.update(0);
    }
    rig?.dispose();
    rig=profile?wardrobe.createProfileModelRig(next,{invalidate:()=>canvas.dispatchEvent(new Event('redraw'))}):null;
    rest=[];
    next.traverse(b=>{if(b.isBone&&['Head','Neck'].includes(b.name))rest.push([b,b.quaternion.clone()]);});
    rig?.apply(choice.wardrobe,{user:choice.user,isAdmin:choice.user?.role==='admin'});
    wearableLag=profile?null:createWearableLag(next);
    seatPieces=[];
    next.traverse(mesh=>{
      const {Seated:deep,Perched:shallow}=mesh.morphTargetDictionary??{};
      if (deep!==undefined && shallow!==undefined) seatPieces.push({weights:mesh.morphTargetInfluences,deep,shallow});
    });
    idle=createCharacterIdle(next);
    foot.set(center.x,box.min.y,center.z);
    avatar=next;
    seatWeight=0;seatDepth=0;lastDraw=0;
    next.position.copy(foot).negate();
    group.add(next);
    if (model) { pivot.remove(model); release(model); }
    model = group;
    footprint = Math.max(size.x,size.z)/size.y;
    shadow.scale.setScalar(footprint);
    pivot.add(model);
    return true;
  }
  function draw(pose, yaw, now=performance.now()) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (width !== w || height !== h) {
      renderer.setSize(w, h, false);
      width = w; height = h;
    }
    if (!pose || !model) { lastDraw=0;seatDepth=0;renderer.clear(); return; }
    const dt=lastDraw?Math.max(0,now-lastDraw):0;
    seatWeight=sit?(pose.seat??Number(pose.kind==='shoulder')):0;
    const crouch=pose.crouch??0;
    const bend=(1-seatWeight)*.33*crouch;
    if (lastDraw) idleTime+=Math.min(dt,180)/1000;
    lastDraw=now;
    for(const [bone,q] of rest) bone.quaternion.copy(q);
    if (sit) {
      const tuck=(1-seatWeight)*.20*(pose.tuck??0);
      if (seatPieces.length) {
        // Perch on arrival. A level shoulder allows the knees to rise as the
        // figure settles; a banked shoulder brings the feet farther down.
        const incline=Math.hypot(pose.normal.x,pose.normal.z);
        const depth=1-THREE.MathUtils.smoothstep(incline,.08,.33);
        if (!seatWeight) seatDepth=0;
        else seatDepth+=(depth-seatDepth)*(1-Math.exp(-Math.min(dt,180)*seatWeight/680));
        const shallowWeight=seatWeight*(1-seatDepth);
        for (const {weights,deep,shallow} of seatPieces) {
          weights[deep]=seatWeight-shallowWeight+bend+tuck;
          weights[shallow]=shallowWeight;
        }
      } else {
        sit.time=(seatWeight+bend+tuck)*sit.getClip().duration;
        mixer.update(0);
      }
      avatar.position.copy(contact.lerpVectors(foot,seatContact,seatWeight)).addScaledVector(bentFootDelta,bend).negate();
    }
    const {x,y} = pose;
    const groundY = pose.kind === 'palm' ? y + (pose.diameter ?? 0) * 0.035 : y;
    let size = pose.diameter !== undefined ? pose.diameter/footprint : Math.min(pose.height??h*.59, w*.75/footprint);
    const frameFit=pose.frameFit??Number(pose.kind==='heart' || pose.kind==='shoulder');
    const fitted=Math.min(size,Math.max(1,groundY*.92/(1-.36*seatWeight)));
    size=THREE.MathUtils.lerp(size,fitted,frameFit);
    camera.left = -x / size;
    camera.right = (w - x) / size;
    camera.top = groundY / size;
    camera.bottom = (groundY - h) / size;
    camera.updateProjectionMatrix();
    // Keep a standing palm figure firmly upright while seated shoulders still bank gently.
    const upright = pose.kind === 'palm' ? .94 : .66 * seatWeight;
    normal.copy(pose.normal).lerp(up,upright).normalize();
    pivot.quaternion.setFromUnitVectors(up,normal);
    // Lift in screen-up coordinates so a banked palm cannot push the hop sideways.
    const lift=pose.lift??0;
    model.position.copy(up).applyQuaternion(inverseTilt.copy(pivot.quaternion).invert()).multiplyScalar(lift/size);
    model.scale.y=model.scale.x*(1-.042*crouch);
    const airborne=Math.min(1,lift/Math.max(1,pose.diameter??size));
    shadow.material.opacity=1-.82*airborne;
    model.rotation.y = yaw+(pose.heading??0);
    if(!dt)turnSpring.reset(model.rotation.y);
    const turn=turnSpring.advance(model.rotation.y,dt/1000);
    wearableLag?.(turn);
    const delta=model.rotation.y-previousYaw;
    previousYaw=model.rotation.y;
    rig?.tickIdle(dt/1000,motion.matches,dt?Math.atan2(Math.sin(delta),Math.cos(delta)):0,!dt);
    // Express the tracked shoulder plane in avatar space after balancing
    // and manual turning. The heel of the planted hand is behind the hip.
    normal.copy(pose.normal).applyQuaternion(inverseTilt.copy(pivot.quaternion).invert())
      .applyQuaternion(inverseTilt.copy(model.quaternion).invert());
    const braceHeight=THREE.MathUtils.clamp(-normal.dot(handFromSeat)/normal.y,-braceTravel,braceTravel);
    idle?.(idleTime,motion.matches?0:1-airborne,braceHeight);
    renderer.render(scene, camera);
  }
  function portrait(){
    // Capture only the rendered avatar in preview mode. The camera feed is
    // a separate video and never enters this canvas.
    if(!model||!width||!height)return;
    const image=document.createElement('canvas');
    image.width=image.height=112;
    const scale=canvas.width/width;
    const x=-camera.left*scale/(camera.right-camera.left)*width;
    const size=canvas.height/(camera.top-camera.bottom);
    const y=camera.top*size;
    image.getContext('2d').drawImage(canvas,x-.22*size,y-1.065*size,.44*size,.44*size,0,0,112,112);
    return image.toDataURL('image/webp',.88);
  }
  function dispose() {
    generation++;
    rig?.dispose();
    if (model) release(model);
    release(shadow);
    renderer.dispose();
  }
  return {load, draw, dispose, portrait, dress:state=>rig?.apply(state)};
}
