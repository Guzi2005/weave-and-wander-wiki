import {previewCloth} from './library/wardrobe-cloth.js';
import {modeNames,clipKey,bodyActions} from './library/preview-actions.js';
import {createFigureViews} from './library/figure-views.js';
import {ukrainianCloth} from './library/ukrainian-cloth.js';
import {applyAvatarFlat} from './library/avatar-flat.js';
import * as T from './vendor/three/build/three.module.js';
import { GLTFLoader } from './vendor/three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from './library/preview-orbit.js';
import { createTurnSpring, createWearableLag } from './library/wearable-lag.js';
import { createBeadPhysics } from './bead-physics.js';
import { seatedClip } from './experience/character-sit.js';
import { createCharacterIdle } from './experience/character-idle.js';

let sharedClipsPromise=null;
function loadSharedClips(){
  return (sharedClipsPromise??=new GLTFLoader()
    .loadAsync('/assets/models/basic_shoes.glb')
    .then(g=>g.animations||[])
    .catch(err=>{sharedClipsPromise=null;throw err;}));
}
function filterClipForModel(clip,model){
  const tracks=clip.tracks.filter(track=>Boolean(model.getObjectByName(track.name.split('.')[0])));
  return tracks.length?new T.AnimationClip(clip.name,clip.duration,tracks):null;
}
let preferredMotionMode=(()=>{try{return sessionStorage.getItem('ww:viewer-motion')||'';}catch{return '';}})();
function savePreferredMotion(mode){
  preferredMotionMode=mode;
  try{sessionStorage.setItem('ww:viewer-motion',mode);}catch{}
}

// Godot exports visibility for alternate eye meshes; Three does not yet ship
// this extension. Honor its node state instead of showing both eye states.
export function nodeVisibility(parser) {
  return {
    name: 'KHR_node_visibility',
    afterRoot(gltf) {
      for (const scene of gltf.scenes) scene.traverse(object => {
        const index = parser.associations.get(object)?.nodes;
        const visible = parser.json.nodes?.[index]?.extensions?.KHR_node_visibility?.visible;
        if (typeof visible === 'boolean') object.visible = visible;
      });
    },
  };
}

// The exported hair cap starts at a small latitude circle. Close that ring
// at its pole while retaining the mesh's original skin weights and material.
function closeHairCrown(model){
  const geometry=model.getObjectByName('HairCap')?.geometry;
  if(!geometry)return;
  const positions=geometry.getAttribute('position');
  geometry.computeBoundingBox();
  const top=geometry.boundingBox.max.y;
  const rim=[];
  const bounds=new T.Box3();
  const point=new T.Vector3();
  for(let i=0;i<positions.count;i++){
    point.fromBufferAttribute(positions,i);
    if(Math.abs(point.y-top)>1e-6)continue;
    rim.push(i);
    bounds.expandByPoint(point);
  }
  const span=bounds.getSize(point);
  if(rim.length<8 || Math.max(span.x,span.z)>.016)return;
  const pole=bounds.getCenter(point);
  for(const i of rim)positions.setXYZ(i,pole.x,top,pole.z);
  positions.needsUpdate=true;
}

export function mountViewer(container, options={}) {
  const root=options.root||container.parentElement, c=id=>root.querySelector('#'+id);
  const state={mode:'idle',pace:1,paused:false,modelReady:false};
  const listeners=[];
  // 重挂载时沿用现有控件值，保持动作/节奏/暂停状态连续。
  {const modeInit=c('motion-mode');if(modeInit?.value)state.mode=modeInit.value;else if(!options.portraitArea&&!options.staticPose&&preferredMotionMode)state.mode=preferredMotionMode;
  const pace=c('pace');if(pace)state.pace=Number(pace.value);
  const pauseInit=c('pause-motion');if(pauseInit)state.paused=pauseInit.textContent==='继续动作';}
  let needsRender=true,portraitTransition=null;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let cropHeight=options.portraitHeight,cropWidth=options.portraitMinWidth||0;
  let disposed=false, frame=0, elapsed=0, model, mixer, currentAction, request=0;
  let characterIdle=null;
  let beadPhysics=null;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(28,1,.01,100);
  let aspect=1;
  const originalMaterials=new Map(), flatMaterials=new Map();
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true});}
  catch{renderer=new T.WebGLRenderer({antialias:false,alpha:true});}
  renderer.setClearColor(0x000000,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.NoToneMapping;renderer.toneMappingExposure=1;
  renderer.domElement.setAttribute('aria-label','可拖动旋转、滚轮缩放的游戏资产三维预览');
  container.replaceChildren(renderer.domElement);
  container.dataset.renderStyle=options.physicalMaterials?'physical':'flat';
  let crownLight;
  if(options.physicalMaterials){
    const key=new T.DirectionalLight(0xfff5e7,2.25),rim=new T.DirectionalLight(0xe2eeff,1.6);
    key.position.set(-4,5,4);rim.position.set(3,2,-3);
    // A grazing light across the shallow crease keeps the dark felt legible.
    crownLight=active=>{
      key.position.set(...(active?[-2,1.4,-5]:[-4,5,4]));
      key.intensity=active?9:2.25;
    };
    scene.add(key,rim,new T.HemisphereLight(0xffffff,0xeaded1,1.35));
    renderer.domElement.setAttribute('aria-label','馆藏三维复原，可拖动旋转、滚轮缩放');
  }
  const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=.4;orbit.maxDistance=12;orbit.minZoom=.35;orbit.maxZoom=8;
  orbit.addEventListener('change',()=>{needsRender=true;});
  const pivot=new T.Group();scene.add(pivot);
  // OrbitControls owns elevation, pan and pinch. Horizontal dragging turns
  // the physical frame, so a stationary camera still sees cloth lag behind.
  orbit.minAzimuthAngle = orbit.maxAzimuthAngle = 0;
  let panMode=false;
  function setPanMode(active){
    panMode=!!active;
    orbit.mouseButtons.LEFT=panMode?T.MOUSE.PAN:T.MOUSE.ROTATE;
    orbit.touches.ONE=panMode?T.TOUCH.PAN:T.TOUCH.ROTATE;
  }
  const pointers = new Map();
  const canvas = renderer.domElement;
  if(options.onError)on(canvas,'webglcontextlost',event=>{
    event.preventDefault();
    if(!disposed)options.onError(Object.assign(Error('WebGL context lost'),{name:'WebGLContextLost'}));
  });
  options.onViewport?.({camera,canvas});
  const takeCamera=()=>{portraitTransition=null;};
  on(canvas,'wheel',takeCamera);
  on(canvas,'pointerdown', e => {takeCamera();if (e.button === 0) pointers.set(e.pointerId,e.clientX);});
  on(canvas,'pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const dx = e.clientX - pointers.get(e.pointerId);
    pointers.set(e.pointerId,e.clientX);
    if (!panMode && pointers.size === 1 && !e.ctrlKey && !e.shiftKey && !e.metaKey){
      pivot.rotation.y += dx * Math.PI * 2 / Math.max(240,options.framingArea?.clientWidth??canvas.clientWidth);
      needsRender=true;
    }
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture'])
    on(canvas,event,e => pointers.delete(e.pointerId));
  if(options.pickSurface){
    const ray=new T.Raycaster(),ndc=new T.Vector2();
    let gesture=null;
    on(canvas,'pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || !options.pickSurface.armed()){gesture=null;return;}
      gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    on(canvas,'pointermove',e=>{
      if(gesture?.id===e.pointerId && Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5)gesture=null;
    });
    on(canvas,'pointercancel',()=>{gesture=null;});
    on(canvas,'pointerup',e=>{
      const tap=gesture;gesture=null;
      if(!tap || tap.id!==e.pointerId || !model || !options.pickSurface.armed() ||
        Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)return;
      const rect=canvas.getBoundingClientRect();
      ndc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
      scene.updateMatrixWorld(true);camera.updateMatrixWorld();
      ray.setFromCamera(ndc,camera);
      const objects=options.pickSurface.targets.map(name=>model.getObjectByName(name)).filter(node=>node?.visible);
      const hit=ray.intersectObjects(objects,false)[0];
      if(hit)options.pickSurface.accept(model,hit.point);
    });
  }
  let wearableLag=null,ukr=null,drape=null,lastYaw=0;
  let callbackYaw=0, hems=[], previousLag=0;
  const turnSpring=createTurnSpring();
  let hips=null;
  const hipsRotation=new T.Quaternion(),forward=new T.Vector3();
  function garmentYaw(){
    if(!hips)return pivot.rotation.y;
    forward.set(0,0,1).applyQuaternion(hips.getWorldQuaternion(hipsRotation));
    return forward.x*forward.x+forward.z*forward.z>1e-6?Math.atan2(forward.x,forward.z):pivot.rotation.y;
  }
  function resetCloth(){lastYaw=garmentYaw();turnSpring.reset(lastYaw);ukr?.reset();drape?.advance(0,0,true,benchRoot.visible)}
  function simulateCloth(dt) {
    const yaw=garmentYaw(),delta=yaw-lastYaw;
    lastYaw=yaw;
    if(ukr?.advance(dt,Math.atan2(Math.sin(delta),Math.cos(delta))))needsRender=true;
    if(drape?.advance(dt,Math.atan2(Math.sin(delta),Math.cos(delta)),false,benchRoot.visible))needsRender=true;
    const clothLag=turnSpring.advance(yaw,dt);
    if(hems.length && Math.abs(previousLag-clothLag)>.00001)needsRender=true;
    previousLag=clothLag;
    if(wearableLag?.(clothLag))needsRender=true;
    for(const hem of hems) {
      const x=hem.rest.x, z=hem.rest.z;
      hem.delta.set(x*(Math.cos(clothLag)-1)+z*Math.sin(clothLag),0,
        z*(Math.cos(clothLag)-1)-x*Math.sin(clothLag));
      hem.bone.position.add(hem.delta);
    }
  }
  const benchRoot=new T.Group();pivot.add(benchRoot);benchRoot.position.z=-.30;benchRoot.visible=false;
  let benchRequest;
  function ensureBench(){
    return benchRequest??=new GLTFLoader().loadAsync('/assets/guide/props/rest-bench.glb').then(({scene:bench})=>{
      if(disposed){release(bench);return;}
      // Unlit figure previews still need the upholstery atlas and vertex colours.
      if(!options.physicalMaterials)bench.traverse(node=>{
        if(!node.isMesh)return;
        const original=node.material;
        node.material=new T.MeshBasicMaterial({map:original.map,vertexColors:true,side:T.DoubleSide});
        original.dispose();
      });
      benchRoot.add(bench);
      delete container.dataset.benchError;
      needsRender=true;
    }).catch(()=>{container.dataset.benchError='true';benchRequest=null;});
  }
  const floor=new T.Mesh(new T.CircleGeometry(1.3,64),new T.MeshBasicMaterial({color:0xdad2c1}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.015;floor.visible=false;scene.add(floor);
  const grid=new T.GridHelper(3.2,16,0xbeb6a3,0xd8d1c2);grid.position.y=-.01;grid.visible=false;scene.add(grid);
  const actions={},outputs=options.outputs||{};
  function on(target,event,fn){if(target){target.addEventListener(event,fn);listeners.push([target,event,fn]);}}
  function clearStyle(){
    for(const [mesh,material] of originalMaterials)mesh.material=material;
    originalMaterials.clear();
    for(const material of flatMaterials.values())material.dispose();
    flatMaterials.clear();
  }
  function release(object,seen=new Set()) {
    object?.traverse(n => {
      if (!(n.isMesh || n.isLine || n.isPoints)) return;
      for (const resource of [n.skeleton, n.geometry]) {
        if (resource && !seen.has(resource)) { seen.add(resource); resource.dispose(); }
      }
      for (const material of [].concat(n.material || [])) {
        if (seen.has(material)) continue;
        seen.add(material);
        for (const texture of Object.values(material)) {
          if (!texture?.isTexture || seen.has(texture)) continue;
          seen.add(texture);
          // GLTFLoader uses ImageBitmap; GPU disposal alone retains its CPU data.
          const bitmap = texture.source?.data;
          if (bitmap?.close && !seen.has(bitmap)) { seen.add(bitmap); bitmap.close(); }
          texture.dispose();
        }
        material.dispose();
      }
    });
  }
  function sync(){
    benchRoot.visible=!!actions[state.mode] && ['sit','lie'].includes(state.mode);
    if(benchRoot.visible)ensureBench();
    if(outputs.pace)outputs.pace.textContent=state.pace.toFixed(2)+'×';
    const key=actions[state.mode]?state.mode:'idle',next=actions[key]||actions.idle;
    if(next!==currentAction){currentAction?.stop();currentAction=next;currentAction?.reset().play();needsRender=true;}
    if(currentAction)currentAction.timeScale=key==='walk'?state.pace:1;
    for(const button of root.querySelectorAll('[data-motion-choice]')){
      const id=button.dataset.motionChoice;
      button.hidden=!actions[id]&&!['idle','turn'].includes(id);
      button.setAttribute('aria-pressed',String(state.mode===id));
    }
    const pause=root.querySelector('[data-motion-pause]');
    if(pause){pause.dataset.paused=String(state.paused);pause.title=state.paused?'继续动作':'暂停动作';pause.setAttribute('aria-label',pause.title);}
    if(c('motion-status'))c('motion-status').textContent=state.modelReady?`${state.paused?'已暂停':modeNames[state.mode]} · 拖动旋转 / 滚轮缩放`:'正在读取游戏模型…';
    container.dataset.motion=state.mode;container.dataset.paused=String(state.paused);
  }
  let modelSize=new T.Vector3(1,2.8,1);
  function fitHome(){
    const height=cropHeight
      ?Math.max(cropHeight,cropWidth/aspect)
      :1.15*Math.max(modelSize.y,.5,modelSize.x/aspect,modelSize.z/aspect);
    camera.aspect=aspect;
    camera.updateProjectionMatrix();
    const distance=height/(2*Math.tan(T.MathUtils.degToRad(camera.fov)/2))+modelSize.z/2;
    homeCamera=homeTarget.clone().add(new T.Vector3(0,options.portraitLift??.15,distance));
    orbit.minDistance=Math.max(.05,distance*.15);
    orbit.maxDistance=Math.max(12,distance*4);
  }
  let homeTarget=new T.Vector3(0,1.4,0),homeCamera=new T.Vector3(0,1.7,6);
  let secondaryReset=true,clothDirty=false;
  function setAngle(degrees){pivot.rotation.y=degrees*Math.PI/180;callbackYaw=pivot.rotation.y;resetCloth();needsRender=true;container.dataset.angle=pivot.rotation.y.toFixed(4);beadPhysics?.reset();secondaryReset=true;}
  function resetView(){crownLight?.(false);needsRender=true;setAngle(options.initialYaw||0);resetCloth();elapsed=0;camera.zoom=1;camera.updateProjectionMatrix();camera.position.copy(homeCamera);orbit.target.copy(homeTarget);orbit.update();}
  function inspect(yaw,height,zoom=1,lift=0,x){
    if(!state.modelReady)return;
    resetView();
    setAngle(yaw);
    if(height===undefined)return;
    crownLight?.(model.getObjectByName('FeltShell')&&lift>1);
    if(x!==undefined)camera.position.x=orbit.target.x=x;
    orbit.target.y=height;
    camera.position.y=height+lift;
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
    orbit.update();
  }
  async function load(url){
    const serial=++request;state.modelReady=false;container.dataset.modelReady='false';container.dataset.animationTime='0.000';sync();
    try{
      const modelUrl=new URL(url,location.href);
      const version=new URL(import.meta.url).searchParams.get('v');
      if(version&&modelUrl.origin===location.origin)modelUrl.searchParams.set('v',version);
      const loader=new GLTFLoader().register(nodeVisibility);
      const parse=async data=>{
        const dir=new URL('.',modelUrl).href;
        if(!Array.isArray(data))return loader.parseAsync(data,dir);
        const scene=new T.Group();
        for(const part of data){
          if(disposed||request!==serial){release(scene);throw Error('Cancelled');}
          scene.add((await loader.parseAsync(part,dir)).scene);
        }
        return {scene,animations:[]};
      };
      const gltf=options.createModel?{scene:options.createModel(),animations:[]}:
        options.readBinary?await parse(await options.readBinary(modelUrl)):await loader.loadAsync(modelUrl.href);
      if(!options.staticPose&&gltf.scene.children.some(m=>/^LhasaSkirtWrap/.test(m.name))&&
          gltf.scene.children.some(m=>/^Mitten/.test(m.name))){
        const [{rigLhasa},donor]=await Promise.all([
          import('./library/lhasa-preview-rig.js'),
          new GLTFLoader().register(nodeVisibility).loadAsync('/experience/profile-granddaughter.glb')
        ]);
        rigLhasa(gltf.scene,donor.scene);
        release(donor.scene);
      }
      if(!options.createModel&&!options.staticPose&&gltf.scene.getObjectByName('Hips')&&gltf.scene.getObjectByName('Spine')){
        const donorClips=await loadSharedClips().catch(()=>[]);
        const have=new Set(gltf.animations.map(c=>clipKey(c.name)).filter(Boolean));
        for(const clip of donorClips){
          const key=clipKey(clip.name);
          if(key&&!['sit','lie'].includes(key)&&!have.has(key)){
            const adapted=filterClipForModel(clip,gltf.scene);
            if(adapted){gltf.animations.push(adapted);have.add(key);}
          }
        }
      }
      if(disposed||serial!==request){release(gltf.scene);return;}
      if(model){drape?.dispose();drape=null;clearStyle();beadPhysics?.dispose();beadPhysics=null;mixer?.stopAllAction();mixer?.uncacheRoot(model);pivot.remove(model);release(model);}
      model=gltf.scene;
      hips=model.getObjectByName('Hips');
      closeHairCrown(model);
      if(!options.physicalMaterials)applyAvatarFlat(model,originalMaterials,flatMaterials);
      else model.traverse(o=>{
        if(o.material?.map)o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      });
      options.prepareModel?.(model,renderer);
      const bounds=new T.Box3().setFromObject(model);
      if(!options.staticPose){
        const clips=bodyActions(model);
        if(clips.length)gltf.animations=gltf.animations.filter(c=>!['sit','lie','jump'].includes(clipKey(c.name))).concat(clips);
        const sit=seatedClip(model,gltf.animations);
        if(sit&&!gltf.animations.includes(sit))gltf.animations.push(sit);
      }
      characterIdle=options.staticPose || gltf.animations.some(clip=>clip.name.endsWith('idle'))?null:createCharacterIdle(model);
      pivot.add(model);mixer=new T.AnimationMixer(model);currentAction=null;
      ukr=ukrainianCloth(model,{preview:true});
      if(!options.staticPose&&!options.portraitArea&&!options.createModel)drape=previewCloth(model);
      lastYaw=garmentYaw();
      // Preserve animated hem bones, but skip the extra rigid turn spring.
      hems=ukr||drape?[]:['HemL','HemR','HemFront','HemBack'].map(name=>model.getObjectByName(name))
        .filter(Boolean).map(bone=>({bone,rest:bone.position.clone(),delta:new T.Vector3()}));
      wearableLag=options.createModel || options.portraitArea ? null : createWearableLag(model);
      beadPhysics=createBeadPhysics(model,scene);
      beadPhysics?.setFurnitureRoot?.(benchRoot);
      updatePhysicsParameters();
      container.dataset.beadPhysics=String(!!beadPhysics?.active);
      for(const key of Object.keys(actions))delete actions[key];
      for(const clip of gltf.animations){const key=clipKey(clip.name);if(key){actions[key]=mixer.clipAction(clip);if(['sit','lie'].includes(key)){actions[key].setLoop(T.LoopOnce,1);actions[key].clampWhenFinished=true;}}}
      if(!actions[state.mode]&&!['idle','turn'].includes(state.mode))state.mode='idle';
      const select=c('motion-mode');
      if(select?.tagName==='SELECT'){
        select.replaceChildren();
        for(const [id,label] of Object.entries(modeNames)){
          if(id==='turn'||actions[id]||(id==='idle'&&options.allowStatic))select.add(new Option(id==='idle'&&!actions.idle&&!characterIdle?'静止':label,id));
        }
        if(state.mode!=='turn'&&!actions[state.mode])state.mode='idle';
        select.value=state.mode;
      }
      if(!options.allowStatic&&(!actions.idle||!actions.walk))throw Error('模型缺少 idle / walk 动画');
      const size=bounds.getSize(new T.Vector3());
      modelSize.copy(size);homeTarget=options.target?.clone() || bounds.getCenter(new T.Vector3());
      if(options.bustPortrait){
        const figure=new T.Box3().setFromObject(model,true);
        const height=figure.max.y-figure.min.y;
        figure.getCenter(homeTarget);
        homeTarget.y=figure.max.y-height*.19;
        cropHeight=height*.42;
        cropWidth=height*.32;
      }
      if(options.focusNodes?.length){
        pivot.rotation.y=T.MathUtils.degToRad(options.initialYaw||0);
        scene.updateMatrixWorld(true);
        const region=new T.Box3();
        for(const name of options.focusNodes){
          const part=model.getObjectByName(name);
          if(part)region.expandByObject(part,true);
        }
        if(!region.isEmpty()){
          region.getCenter(homeTarget);
          homeTarget.y+=options.focusOffsetY??0;
          const span=region.getSize(new T.Vector3());
          cropHeight=span.y*1.2;cropWidth=span.x*1.2;
        }
      }
      fitHome();
      state.modelReady=true;options.onReady?.();figures.changed();container.dataset.modelReady='true';container.dataset.modelUrl=url;container.dataset.clips=gltf.animations.map(c=>c.name).join(',');
      resetView();sync();
      if(options.staticPose){mixer.update(0);state.paused=true;setAngle(options.initialYaw || 0);needsRender=true;sync();}
    }catch(e){if(disposed||serial!==request)return;container.dataset.modelReady='false';if(c('motion-status'))c('motion-status').textContent='模型加载失败：'+e.message;options.onError?.(e);}
  }
  on(c('motion-mode'),'click',event=>{
    const choice=event.target.closest('[data-motion-choice]');
    if(choice){if(state.mode===choice.dataset.motionChoice)currentAction?.reset().play();state.mode=choice.dataset.motionChoice;savePreferredMotion(state.mode);state.paused=false;elapsed=0;pivot.position.y=0;pivot.rotation.z=0;sync();}
    if(event.target.closest('[data-motion-pause]')){state.paused=!state.paused;sync();}
  });
  on(c('motion-mode'),'change',e=>{state.mode=e.target.value;savePreferredMotion(state.mode);beadPhysics?.reset();sync();});
  function updatePhysicsParameters(){beadPhysics?.setParameters?.({damping:Number(c('physics-damping')?.value??.08),gravityScale:Number(c('physics-gravity')?.value??1),beadDiameter:Number(c('bead-size')?.value??.008)});}
  for(const id of ['physics-damping','physics-gravity','bead-size'])on(c(id),'input',updatePhysicsParameters);
  on(c('reset-physics'),'click',()=>{updatePhysicsParameters();beadPhysics?.reset();});
  for(const[id,key]of[['pace','pace']])on(c(id),'input',e=>{state[key]=Number(e.target.value);sync();});
  on(c('pause-motion'),'click',e=>{state.paused=!state.paused;e.target.textContent=state.paused?'继续动作':'暂停动作';sync();});
  on(c('reset-view'),'click',resetView);
  on(c('replay-motion'),'click',()=>{elapsed=0;currentAction?.reset().play();mixer?.update(0);beadPhysics?.reset();state.paused=false;if(c('pause-motion'))c('pause-motion').textContent='暂停动作';sync();});
  on(c('step-motion'),'click',()=>{state.paused=true;if(c('pause-motion'))c('pause-motion').textContent='继续动作';advanceMotion(1/60);simulateCloth(1/60);sync();});
  on(c('motion-progress'),'input',e=>{if(!currentAction)return;state.paused=true;currentAction.paused=false;currentAction.time=Number(e.target.value)*currentAction.getClip().duration;mixer.update(0);clothDirty=true;beadPhysics?.reset();if(c('pause-motion'))c('pause-motion').textContent='继续动作';sync();});
  root.querySelectorAll('[data-pace]').forEach(b=>on(b,'click',()=>{state.mode='walk';state.pace=Number(b.dataset.pace);c('motion-mode').value='walk';c('pace').value=state.pace;sync();}));
  // The viewer itself also has data-angle. Only buttons are angle presets;
  // otherwise clicks that bubble from the canvas unexpectedly rotate the model.
  root.querySelectorAll('button[data-angle]').forEach(b=>on(b,'click',()=>setAngle(Number(b.dataset.angle))));
  let viewportDirty=true, bufferDue=0, bufferWidth=0, bufferHeight=0;
  const resize=new ResizeObserver(()=>{
    viewportDirty=true;
    // While the menu moves, CSS sizes the canvas. Reallocate its GPU buffer
    // after layout settles, immediately before drawing into the new buffer.
    bufferDue=performance.now()+(options.staticPose && !reducedMotion.matches?80:0);
  });
  function updateViewport(now){
    if(!viewportDirty && !bufferDue)return;
    const w=container.clientWidth,h=container.clientHeight;
    if(!w||!h)return;
    if(viewportDirty){
      viewportDirty=false;
      const area=options.framingArea||options.portraitArea;
      const frameHeight=Math.max(1,area?.clientHeight??h);
      const frameWidth=Math.max(1,area?.clientWidth??w);
      aspect=frameWidth/frameHeight;
      // Expand the projection into the space behind the glass while keeping
      // the unobstructed rectangle as the portrait's framing reference.
      if(options.framingArea){
        // Use the layout slot for the lens, but draw beyond it up to the
        // edges of the canvas. The slot can move when a toolbar opens.
        const frame=area.getBoundingClientRect(),view=container.getBoundingClientRect();
        camera.setViewOffset(frameWidth,frameHeight,view.left-frame.left,view.top-frame.top,w,h);
      }else if(area)camera.setViewOffset(frameWidth,frameHeight,frameWidth-w,frameHeight-h,w,h);
      const previousDistance=homeCamera.distanceTo(homeTarget);
      fitHome();
      if(previousDistance>0){
        camera.position.sub(orbit.target).multiplyScalar(homeCamera.distanceTo(homeTarget)/previousDistance).add(orbit.target);
        orbit.update();
      }
      needsRender=true;
    }
    if(!bufferWidth||now>=bufferDue){
      bufferDue=0;
      if(w!==bufferWidth||h!==bufferHeight){
        renderer.setSize(w,h,false);
        bufferWidth=w;bufferHeight=h;needsRender=true;
      }
    }
  }
  resize.observe(container);
  if(options.portraitArea)resize.observe(options.portraitArea);
  if(options.framingArea)resize.observe(options.framingArea);
  for(const element of options.frameWatch||[])resize.observe(element);
  function advanceMotion(delta){
    if(!state.modelReady)return;
    elapsed+=delta;mixer.update(delta);
    if(state.mode==='turn')pivot.rotation.y+=1.2*(Math.sin(elapsed*1.7)-Math.sin((elapsed-delta)*1.7));
    container.dataset.angle=pivot.rotation.y.toFixed(4);container.dataset.animationTime=mixer.time.toFixed(3);

  }
  let previous=performance.now();
  function animate(now){
    if(disposed)return;frame=requestAnimationFrame(animate);const delta=Math.min((now-previous)/1000,.08);previous=now;
    for(const hem of hems) { hem.bone.position.sub(hem.delta); hem.delta.set(0,0,0); }
    if(!state.paused)advanceMotion(delta);
    characterIdle?.(elapsed,!reducedMotion.matches && state.mode==='idle'?1:0);
    updateViewport(now);
    if(portraitTransition)advancePortrait(now);
    if(!state.paused||clothDirty||Math.abs(garmentYaw()-lastYaw)>1e-6)simulateCloth(delta);
    clothDirty=false;
    if(options.onFrame && state.modelReady){
      const turn=pivot.rotation.y-callbackYaw;
      callbackYaw=pivot.rotation.y;
      const moved=options.onFrame(delta,callbackYaw,Math.atan2(Math.sin(turn),Math.cos(turn)),{
        paused:state.paused&&!options.staticPose,reset:secondaryReset||Boolean(portraitTransition)
      });
      if(moved)needsRender=true;
      figures.advance(delta,moved);
      secondaryReset=false;
    }
    if(beadPhysics?.update(delta))needsRender=true;
    if(currentAction&&c('motion-progress'))c('motion-progress').value=String(currentAction.time/currentAction.getClip().duration);
    orbit.update();
    if(options.staticPose && !needsRender)return;
    needsRender=false;
    container.dataset.angle=pivot.rotation.y.toFixed(4);
    renderer.render(scene,camera);
    container.dataset.triangles=String(renderer.info.render.triangles);
    container.dataset.drawCalls=String(renderer.info.render.calls);
  }
  const figures=createFigureViews(renderer,scene,()=>state.modelReady&&!disposed?model:null);
  frame=requestAnimationFrame(animate);load(options.modelUrl||'/experience/profile-granddaughter.glb');
  function portraitPose(){
    return {camera:camera.position.clone(),target:orbit.target.clone(),zoom:camera.zoom,yaw:pivot.rotation.y,
      height:cropHeight,minWidth:cropWidth,home:homeTarget.clone()};
  }
  function mixPortrait(from,to,t){
    cropHeight=T.MathUtils.lerp(from.height,to.height,t);
    cropWidth=T.MathUtils.lerp(from.minWidth,to.minWidth,t);
    homeTarget.lerpVectors(from.home,to.home,t);
    camera.position.lerpVectors(from.camera,to.camera,t);
    orbit.target.lerpVectors(from.target,to.target,t);
    camera.zoom=Math.exp(T.MathUtils.lerp(Math.log(from.zoom),Math.log(to.zoom),t));
    const turn=to.yaw-from.yaw;
    pivot.rotation.y=t===1?to.yaw:from.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*t;
    callbackYaw=pivot.rotation.y;
    fitHome();needsRender=true;
  }
  function advancePortrait(now){
    const {from,to,start}=portraitTransition;
    const t=reducedMotion.matches?1:T.MathUtils.clamp((now-start)/480,0,1);
    mixPortrait(from,to,t*t*(3-2*t));
    if(t===1)portraitTransition=null;
  }
  function transitionTo(to){
    const now=performance.now();
    if(portraitTransition)advancePortrait(now);
    portraitTransition={from:portraitPose(),to,start:now};
    if(reducedMotion.matches||!state.modelReady){
      mixPortrait(portraitTransition.from,to,1);portraitTransition=null;orbit.update();
    }
  }
  function setPortraitFrame(height,target,yaw,{minWidth=0,center=false,fit=false}={}){
    if(!options.staticPose)return;
    const pose=portraitPose(),shift=target.clone().sub(homeTarget);
    options.portraitHeight=height;options.portraitMinWidth=minWidth;options.target=target.clone();
    pose.height=height;pose.minWidth=minWidth;pose.home.copy(target);
    if(center){
      pose.zoom=1;pose.target.copy(target);
      const distance=fit?Math.max(height,minWidth/aspect)/(2*Math.tan(T.MathUtils.degToRad(camera.fov)/2))+modelSize.z/2:Math.max(3,height,minWidth/aspect);
      pose.camera.copy(target).add(new T.Vector3(0,.15,distance));
    }else{
      pose.target.add(shift);pose.camera.add(shift);
    }
    if(yaw!==undefined)pose.yaw=T.MathUtils.degToRad(yaw);
    transitionTo(pose);
  }
  function restorePortraitPose(pose){
    options.portraitHeight=pose.height;options.portraitMinWidth=pose.minWidth;options.target=pose.home.clone();
    transitionTo(pose);
  }
  function refit({fullBody,height=options.portraitHeight,minWidth=options.portraitMinWidth}={}){
    if(fullBody!==undefined){cropHeight=fullBody?undefined:height;cropWidth=fullBody?0:minWidth||0;}
    if(!model)return;
    const bounds=new T.Box3().setFromObject(model),oldDistance=homeCamera.distanceTo(homeTarget),offset=camera.position.clone().sub(orbit.target);
    bounds.getSize(modelSize);bounds.getCenter(homeTarget);fitHome();
    camera.position.copy(homeTarget).add(offset.multiplyScalar(homeCamera.distanceTo(homeTarget)/Math.max(.01,oldDistance)));
    orbit.target.copy(homeTarget);orbit.update();needsRender=true;
  }
  function captureFrame(){
    if(disposed || !state.modelReady || !container.clientWidth || !container.clientHeight)return null;
    updateViewport(Infinity);
    const canvas=renderer.domElement,side=Math.min(canvas.width,canvas.height);
    const image=document.createElement('canvas');
    image.width=image.height=256;
    const previousYaw=pivot.rotation.y;
    try{
      pivot.rotation.y=T.MathUtils.degToRad(-30);
      scene.updateMatrixWorld(true);
      const bounds=new T.Box3().setFromObject(model,true);
      const height=bounds.max.y-bounds.min.y;
      const target=bounds.getCenter(new T.Vector3());
      target.y=bounds.max.y-height*.215;
      const view=camera.clone();
      view.clearViewOffset();
      view.aspect=canvas.width/canvas.height;
      view.zoom=1;
      view.updateProjectionMatrix();
      const distance=height*.49/(2*Math.tan(T.MathUtils.degToRad(view.fov)/2)*Math.min(1,view.aspect));
      view.position.copy(target).add(new T.Vector3(0,.035*height,distance));
      view.lookAt(target);
      renderer.render(scene,view);
      image.getContext('2d').drawImage(canvas,(canvas.width-side)/2,(canvas.height-side)/2,side,side,0,0,256,256);
      return image;
    }finally{
      pivot.rotation.y=previousYaw;
      renderer.render(scene,camera);
    }
  }
  function projectBone(name){
    const bone=model?.getObjectByName(name);
    if(!bone)return null;
    const p=bone.getWorldPosition(new T.Vector3()).project(camera),rect=canvas.getBoundingClientRect();
    return {x:rect.left+(1+p.x)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2};
  }
  return{state,load,resetView,inspect,setPanMode,refit,projectBone,captureFrame,figures,setPortraitFrame,portraitPose,restorePortraitPose,isPortraitTransitioning:()=>Boolean(portraitTransition),invalidate(){clothDirty=true;needsRender=true;figures.changed();},cleanup(){if(disposed)return;disposed=true;drape?.dispose();figures.dispose();model?.userData.tasselPhysics?.dispose();request++;cancelAnimationFrame(frame);resize.disconnect();listeners.forEach(([t,e,f])=>t.removeEventListener(e,f));beadPhysics?.dispose();mixer?.stopAllAction();if(mixer&&model)mixer.uncacheRoot(model);orbit.dispose();clearStyle();release(scene);renderer.dispose();if(!renderer.getContext().isContextLost())renderer.forceContextLoss();container.replaceChildren();}};
}
export function cleanup(handle){handle?.cleanup();}
