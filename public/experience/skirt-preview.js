import {wovenSurface} from './skirt-weave.js';
import * as T from '../vendor/three/build/three.module.js';
import {OrbitControls} from '../library/preview-orbit.js';
import {createFigureViews} from '../library/figure-views.js';
import {createProfileModelRig,mountProfileWardrobe} from '../library/profile-wardrobe.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {buildLayerMesh,waistInfluence,layerRanges,paintLayer,effectiveDrape,SKIRT_ROWS} from './skirt-model.js';
import {groundProfile} from './skirt-ground.js';
import {legRadius,legTexture,applyLegContact} from './skirt-leg-contact.js';
import {buildProjection} from './skirt-projections.js';
import {rolledSkirtMaterial} from './skirt-roll.js';
import {createSkirtRig} from './skirt-rig.js';
import {appendSeatedMorph} from './character-sit.js';

const modes=['skirt','fan','flat'];
const smooth=t=>t*t*(3-2*t);
const turn=x=>Math.atan2(Math.sin(x),Math.cos(x));
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

export function mountSkirtPreview(host,initial){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.25;
  const canvas=renderer.domElement;host.append(canvas);
  canvas.setAttribute('aria-label','百褶裙预览，左键拖动旋转，右键拖动平移，滚轮缩放');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.01,100);
  const orbit=new OrbitControls(camera,canvas);
  orbit.enableDamping=true;orbit.minDistance=.12;orbit.maxDistance=34;
  orbit.minAzimuthAngle=orbit.maxAzimuthAngle=0;orbit.maxPolarAngle=Math.PI*.88;
  scene.add(new T.HemisphereLight(0xe9f1ff,0x5b625c,2.2));
  const key=new T.DirectionalLight(0xffeed9,3.1);key.position.set(-2.2,3,3);scene.add(key);
  const rim=new T.DirectionalLight(0xb5d9ed,2.4);rim.position.set(2,1,-2);scene.add(rim);
  const group=new T.Group();scene.add(group);
  let personRig,personPanel,look={},personOptions={},shadowStrength=.34;
  const avatar=new T.Group();group.add(avatar);
  const figures=createFigureViews(renderer,scene,()=>avatar.children[0]);
  const legMap=legTexture();
  const avatarScale=.78,waistJoint=1.31;
  const avatarBounds=new T.Box3(vec(-.445,.009,-.318),vec(.445,2.647,.38));
  const pickOccluder=new T.MeshBasicMaterial({color:0,toneMapped:false,side:T.DoubleSide});

  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,6,64,64,64);
  gradient.addColorStop(0,'#000000ff');gradient.addColorStop(.55,'#00000050');gradient.addColorStop(1,'#00000000');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.024;scene.add(shadow);
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  const events=new AbortController(),signal=events.signal;
  let rig,panels=[],shapeKey='',dimensions='',frame=0,dirty=true,disposed=false;
  let mode='skirt',morph=null,savedSkirt,fan=0,flat=0,auto=false,pointerYaw=0,lastTime=0,cameraManual=false;
  let bounds={};
  const weights=new T.Vector2();
  const legWeights=new T.Vector2();
  let seated=false,seatWeight=0;
  const fingers=new Map();
  orbit.addEventListener('change',()=>{dirty=true;});
  function takeCamera(){
    cameraManual=true;
    // A visitor may orbit while the solid is returning. For a diagram the
    // unfolding must finish facing front; carry changes in zoom/pan through it.
    if(morph && mode==='skirt')morph.manual=true;
  }
  canvas.addEventListener('pointerdown',e=>{
    takeCamera();
    if(e.button===0)fingers.set(e.pointerId,e.clientX);
  },{signal});
  canvas.addEventListener('wheel',takeCamera,{signal,passive:true});
  canvas.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return;
    const dx=e.clientX-fingers.get(e.pointerId);fingers.set(e.pointerId,e.clientX);
    if(mode==='skirt'&&fingers.size===1&&!e.ctrlKey&&!e.shiftKey){
      const yaw=dx*Math.PI*2/Math.max(240,canvas.clientWidth);
      group.rotation.y+=yaw;pointerYaw+=yaw;dirty=true;
    }
  },{signal});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>fingers.delete(e.pointerId),{signal});
  // At rest the visible shader uses exactly the built-in morph and skin
  // positions. Render their IDs at the selected pixel with the same depth test.
  const pickTarget=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  const pickPixel=new Uint8Array(4),pickCamera=camera.clone();
  const crop=new T.Matrix4(),clearColor=new T.Color();
  let tap=null;
  canvas.addEventListener('pointerdown',e=>{
    tap=e.button===0&&e.isPrimary&&fingers.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)tap=null;
  },{signal});
  for(const type of ['pointercancel','lostpointercapture','wheel'])canvas.addEventListener(type,()=>{tap=null;},{signal});
  canvas.addEventListener('pointerup',e=>{
    const start=tap;tap=null;
    if(!start||start.id!==e.pointerId||morph||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    if(!(x>=0&&x<1&&y>=0&&y<1))return;
    const w=canvas.width,h=canvas.height;
    crop.set(w,0,0,w-2*Math.floor(x*w)-1, 0,h,0,2*Math.floor(y*h)+1-h, 0,0,1,0, 0,0,0,1);
    pickCamera.copy(camera);
    pickCamera.projectionMatrix.premultiply(crop);
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),shadowVisible=shadow.visible;
    renderer.getClearColor(clearColor);
    try{
      shadow.visible=false;
      avatar.traverse(o=>{if(o.isMesh){o.userData.pickSurface=o.material;o.material=pickOccluder;}});
      for(const p of panels)p.mesh.material=p.pickMaterial;
      renderer.setRenderTarget(pickTarget);renderer.setClearColor(0,0);renderer.render(scene,pickCamera);
      renderer.readRenderTargetPixels(pickTarget,0,0,1,1,pickPixel);
    }finally{
      avatar.traverse(o=>{if(o.isMesh){o.material=o.userData.pickSurface;delete o.userData.pickSurface;}});
      for(const p of panels)p.mesh.material=p.material;
      shadow.visible=shadowVisible;renderer.setRenderTarget(previous);renderer.setClearColor(clearColor,alpha);
    }
    const index=pickPixel[0]-1;
    if(index>=0&&index<panels.length)canvas.dispatchEvent(new CustomEvent('skirt-layer-pick',{bubbles:true,detail:{index}}));
  },{signal});
  function pose(){return {camera:camera.position.clone(),target:orbit.target.clone(),yaw:group.rotation.y};}
  function home(view){
    const box=bounds[view],size=box.getSize(vec()),target=box.getCenter(vec());
    const vertical=view==='skirt'?Math.max(size.y,size.x*.25):size.y;
    const distance=Math.max(vertical,size.x/Math.max(.12,camera.aspect))*1.15/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))+
      (view==='skirt'?size.z*.48:.015);
    return {camera:target.clone().add(vec(0,view==='skirt'?.12:0,1).normalize().multiplyScalar(distance)),
      target,yaw:view==='skirt'?-.42:0};
  }
  function assignPose(p){
    orbit.target.copy(p.target);camera.position.copy(p.camera);group.rotation.y=p.yaw;orbit.update();dirty=true;
  }
  function styleMode(){
    const strength=Math.max(0,1-fan-flat);
    avatar.visible=strength>.001;
    const sit=seatWeight*strength;
    avatar.traverse(o=>{if(o.isMesh){
      for(const mat of [].concat(o.material)){
        if(!surface.has(mat))surface.set(mat,{opacity:mat.opacity,transparent:mat.transparent});
        const original=surface.get(mat);
        mat.opacity=original.opacity*strength;
        mat.transparent=original.transparent||strength<1;
      }
      const offset=seatInstances.get(o);
      if(offset)o.position.copy(offset.origin).addScaledVector(offset.travel,sit);
      if(o.userData.seatIndex!==undefined)o.morphTargetInfluences[o.userData.seatIndex]=sit;
    }});
    for(const p of panels){
      p.mesh.morphTargetInfluences[0]=fan;p.mesh.morphTargetInfluences[1]=flat;
      p.mesh.morphTargetInfluences[p.seatIndex]=sit;
    }
    shadow.visible=strength>.002;shadow.material.opacity=strength*shadowStrength;
    weights.set(fan,flat);
    legWeights.set(fan+sit,flat);
    dirty=true;
  }
  function tween(now){
    if(!morph)return;
    const t=motionPreference.matches?1:T.MathUtils.clamp((now-morph.start)/680,0,1),u=smooth(t);
    fan=T.MathUtils.lerp(morph.fan,mode==='fan'?1:0,u);
    flat=T.MathUtils.lerp(morph.flat,mode==='flat'?1:0,u);
    if(!morph.manual){
      const a=morph.from,b=morph.to;
      if(morph.last && mode!=='skirt' && cameraManual){
        const pan=orbit.target.clone().sub(morph.last.target);
        const ratio=camera.position.distanceTo(orbit.target)/Math.max(.001,morph.last.distance);
        for(const p of [a,b]){
          const offset=p.camera.clone().sub(p.target).multiplyScalar(ratio);
          p.target.add(pan);p.camera.copy(p.target).add(offset);
        }
      }
      orbit.target.lerpVectors(a.target,b.target,u);camera.position.lerpVectors(a.camera,b.camera,u);
      group.rotation.y=t===1?b.yaw:a.yaw+turn(b.yaw-a.yaw)*u;
      morph.last={target:orbit.target.clone(),distance:camera.position.distanceTo(orbit.target)};
    }
    styleMode();
    if(t===1){morph=null;host.dataset.transition='idle';}
  }
  function setView(view){
    if(!modes.includes(view)||view===mode)return;
    const now=performance.now();
    if(morph)tween(now);
    if(mode==='skirt'&&(!morph||!savedSkirt))savedSkirt=pose();
    const from=pose();mode=view;invalidateLayout();cameraManual=false;
    orbit.enableRotate=view==='skirt';
    morph={from,to:view==='skirt'&&savedSkirt?savedSkirt:home(view),fan,flat,start:now,manual:false};
    host.dataset.view=view;host.dataset.transition='running';tween(now);
  }
  function resetView(){
    morph=null;fan=Number(mode==='fan');flat=Number(mode==='flat');
    host.dataset.transition='idle';cameraManual=false;pointerYaw=0;rig?.reset();
    assignPose(home(mode));styleMode();
    if(mode==='skirt')savedSkirt=null;
  }
  function clear(){
    for(const p of panels){p.mesh.removeFromParent();p.mesh.geometry.dispose();p.mesh.material.map.dispose();p.mesh.material.dispose();p.pickMaterial.dispose();}
    panels=[];
    rig?.dispose();
  }
  function averageNormal(a,ai,b,bi){
    const x=a.getX(ai)+b.getX(bi),y=a.getY(ai)+b.getY(bi),z=a.getZ(ai)+b.getZ(bi),length=Math.hypot(x,y,z)||1;
    a.setXYZ(ai,x/length,y/length,z/length);b.setXYZ(bi,x/length,y/length,z/length);
  }
  function stitchNormals(){
    for(const name of modes){
      for(let i=0;i<panels.length;i++){
        const p=panels[i],normal=p.normals[name],w=p.columns+1;
        if(i>0){
          const prev=panels[i-1];
          for(let k=0;k<w;k++)averageNormal(prev.normals[name],prev.rows*w+k,normal,k);
        }
        if(name==='skirt')for(let r=0;r<=p.rows;r++)averageNormal(normal,r*w,normal,r*w+p.columns);
      }
    }
  }
  function paint(p,layer){
    const key=JSON.stringify([layer.palette,layer.trim,layer.direction,layer.repeat,layer.pattern,layer.syncPleats,layer.pleats]);
    if(key===p.paintKey)return;
    const image=p.mesh.material.map.image;
    paintLayer(image.getContext('2d'),layer,image.width,image.height);
    p.mesh.material.map.needsUpdate=true;p.paintKey=key;dirty=true;
  }
  function build(next){
    clear();bounds=Object.fromEntries(modes.map(mode=>[mode,new T.Box3()]));
    avatar.scale.setScalar(avatarScale);
    // Keep the pattern and its rig in skirt space. The floor and collision
    // samples follow the wearer, so a positive rise lifts both waist and hem.
    avatar.position.y=(next.length-(next.rise??0))/100-waistJoint*avatarScale;
    avatar.updateMatrix();
    bounds.skirt.copy(avatarBounds).applyMatrix4(avatar.matrix);
    const floor=avatar.position.y+avatarBounds.min.y*avatarScale;
    shadow.position.y=floor-.002;
    const cloth=effectiveDrape(next);
    const ranges=layerRanges(next);rig=createSkirtRig(next,floor);group.add(rig.root);
    panels=next.layers.map((layer,i)=>{
      const [top,bottom]=ranges[i],length=next.length/100;
      const rows=length*(1-bottom)<floor+.055
        ? Math.max(SKIRT_ROWS,Math.ceil(length*(bottom-top)/.009)):SKIRT_ROWS;
      const data=buildLayerMesh(next,i,rows),g=new T.BufferGeometry(),normals={};
      const original=new T.Float32BufferAttribute(data.positions,3);
      // Use the pattern's centre-front u=.5 in all three poses.
      // Fit the circular paper waist to the game's wider, shallower torso.
      // Blend out the extra radius towards the hem, leaving both paper poses intact.
      for(let j=0;j<original.count;j++){
        const x=-original.getX(j),z=-original.getZ(j);
        const radius=Math.hypot(x,z),height=T.MathUtils.clamp(original.getY(j)/(next.length/100),0,1);
        const fit=waistInfluence(next,height)/Math.max(.001,radius);
        const fittedWaist=next.waist/(200*Math.PI);
        const y=original.getY(j);
        const contact=y<floor+.06?groundProfile(y,floor,Math.atan2(x,z),cloth):null;
        const spread=(contact?.out??0)/Math.max(.001,radius);
        const px=x*(1+fit*(.291*avatarScale-fittedWaist*1.035)+spread);
        const pz=z*(1+fit*(.208*avatarScale-fittedWaist*.97)+spread);
        const py=contact?.y??y;
        const bodyHeight=(py-avatar.position.y)/avatarScale;
        const limit=bodyHeight<waistJoint?avatarScale*legRadius(Math.atan2(px,pz),bodyHeight):0;
        const push=Math.max(1,limit/Math.max(.00001,Math.hypot(px,pz)));
        original.setXYZ(j,px*push,py,pz*push);
      }
      g.setAttribute('position',original);g.setAttribute('uv',new T.Float32BufferAttribute(data.uvs,2));
      g.setIndex(data.indices);g.computeVertexNormals();normals.skirt=g.attributes.normal;
      bounds.skirt.union(new T.Box3().setFromBufferAttribute(original));
      const targets=[],targetNormals=[];
      for(const view of ['fan','flat']){
        const attr=new T.BufferAttribute(buildProjection(next,i,view,rows),3);
        const target=new T.BufferGeometry();target.setAttribute('position',attr);target.setIndex(g.index);
        target.computeVertexNormals();normals[view]=target.attributes.normal;
        targets.push(attr);targetNormals.push(normals[view]);
        bounds[view].union(new T.Box3().setFromBufferAttribute(attr));
      }
      g.morphAttributes.position=targets;g.morphAttributes.normal=targetNormals;
      rig.skin(g,data.rows,data.columns,ranges[i]);
      const image=document.createElement('canvas');image.width=2048;image.height=512;
      const texture=new T.CanvasTexture(image);texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      const material=new T.MeshStandardMaterial({map:texture,roughness:.87,side:T.DoubleSide});
      const mesh=new T.SkinnedMesh(g,rolledSkirtMaterial(material,next,ranges[i],weights,layer));
      group.add(mesh);mesh.bind(rig.skeleton,new T.Matrix4());mesh.frustumCulled=false;
      const pickMaterial=new T.MeshBasicMaterial({color:new T.Color((i+1)/255,0,0),side:T.DoubleSide,toneMapped:false});
      wovenSurface(mesh.material,next.hem*12,next.length*12*(ranges[i][1]-ranges[i][0]));
      applyLegContact(mesh.material,legMap,avatar,legWeights);
      applyLegContact(pickMaterial,legMap,avatar,legWeights);
      return {mesh,material:mesh.material,pickMaterial,normals,rows:data.rows,columns:data.columns};
    });
    stitchNormals();
    const toBody=avatar.matrix.clone().invert();
    for(const p of panels){
      p.seatIndex=appendSeatedMorph(p.mesh,toBody,'cloth');
      bounds.skirt.union(new T.Box3().setFromBufferAttribute(p.mesh.geometry.morphAttributes.position[p.seatIndex]));
    }
    shadow.scale.setScalar(Math.max(.32,next.hem/365));
    styleMode();
  }
  function update(next){
    const {layers,...construction}=next;
    const geometryKey=JSON.stringify([construction,layers.map(l=>[l.height,l.pleats,l.depth,l.release])]);
    if(shapeKey!==geometryKey){invalidateLayout();build(next);shapeKey=geometryKey;personRig?.apply(look,personOptions);}
    panels.forEach((p,i)=>paint(p,next.layers[i]));
    host.dataset.layers=String(next.layers.length);host.dataset.pleats=next.layers.map(l=>l.pleats).join(',');
    const sizeKey=[next.waist,next.hem,next.length,next.rise??0].join(':');
    if(dimensions!==sizeKey){dimensions=sizeKey;savedSkirt=null;if(morph)morph.to=home(mode);else if(!cameraManual)assignPose(home(mode));}
    dirty=true;
  }
  const studio=host.closest('.xp-studio'),shell=host.closest('.xp-app-shell');
  const overlays=[shell?.querySelector('.xp-hud'),...(studio?.querySelectorAll('.xp-inspector,.xp-stage-tools,.xp-drawer-bookmarks,.xp-drawer-toggle,.xp-scene-caption')||[])].filter(Boolean);
  const lens=new T.Vector3(0,0,1),goal=lens.clone();
  let measureUntil=0,firstLayout=true;
  function invalidateLayout(){measureUntil=performance.now()+500;}
  function measureLayout(){
    const frame=host.getBoundingClientRect(),w=frame.width,h=frame.height;
    if(!w||!h||!bounds[mode])return;
    const blocked=[];
    for(const element of overlays){
      if(element.matches('.xp-inspector')&&!studio.classList.contains('tools-open'))continue;
      const css=getComputedStyle(element),r=element.getBoundingClientRect();
      if(css.visibility==='hidden'||css.display==='none'||!r.width||!r.height||
        r.right<=frame.left||r.left>=frame.right||r.bottom<=frame.top||r.top>=frame.bottom)continue;
      blocked.push({l:Math.max(0,r.left-frame.left-8),r:Math.min(w,r.right-frame.left+8),
        t:Math.max(0,r.top-frame.top-8),b:Math.min(h,r.bottom-frame.top+8)});
    }
    const size=bounds[mode].getSize(vec());
    const extentY=mode==='skirt'?size.y+.12*size.z:size.y;
    const natural=Math.min(w/Math.max(size.x,.001),h/Math.max(extentY,.001))/1.15;
    const left=[0,...blocked.map(v=>v.r)],right=[w,...blocked.map(v=>v.l)];
    const top=[0,...blocked.map(v=>v.b)],bottom=[h,...blocked.map(v=>v.t)];
    let best=-Infinity;
    for(const l of left)for(const r of right)for(const t of top)for(const b of bottom){
      if(l>=r||t>=b||blocked.some(v=>v.l<r&&v.r>l&&v.t<b&&v.b>t))continue;
      const scale=Math.min(1,(r-l)/Math.max(1,natural*size.x*1.06),(b-t)/Math.max(1,natural*extentY*1.06));
      const centerOffset=Math.abs((r+l)/w-1);
      const score=scale+.12*(r-l)*(b-t)/(w*h)-.44*centerOffset;
      if(score>best){best=score;goal.set((r+l)/w-1,1-(b+t)/h,scale);}
    }
    if(best===-Infinity)goal.set(0,0,1);
    if(firstLayout){lens.copy(goal);firstLayout=false;dirty=true;}
  }
  const layoutObserver=new MutationObserver(invalidateLayout);
  if(studio)layoutObserver.observe(studio,{attributes:true,attributeFilter:['class']});
  const overlayResize=new ResizeObserver(invalidateLayout);
  overlays.forEach(e=>overlayResize.observe(e));
  shell?.addEventListener('transitionend',invalidateLayout,{signal});
  const resize=new ResizeObserver(()=>{
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    invalidateLayout();renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    if(morph)morph.to=mode==='skirt'&&savedSkirt?savedSkirt:home(mode);else if(!cameraManual)assignPose(home(mode));dirty=true;
  });
  resize.observe(host);
  function animate(time){
    if(disposed)return;
    frame=requestAnimationFrame(animate);
    const elapsed=Math.max(0,Math.min(.08,(time-lastTime)/1000||0));lastTime=time;
    tween(time);
    if(seatWeight!==Number(seated)){
      const step=motionPreference.matches?1:elapsed/.38;
      seatWeight=seated?Math.min(1,seatWeight+step):Math.max(0,seatWeight-step);
      styleMode();
    }
    let delta=pointerYaw;pointerYaw=0;
    if(auto&&mode==='skirt'&&!morph){const step=elapsed*1.75;group.rotation.y+=step;delta+=step;dirty=true;}
    const strength=Math.max(0,1-fan-flat);
    const changed=strength>0&&personRig?.tickIdle(elapsed,true,elapsed?delta/elapsed:0);
    if(changed)dirty=true;
    figures.advance(elapsed,changed);
    const moving=rig.step(elapsed,elapsed>0?delta/elapsed:0,strength*(1-seatWeight));
    if(moving)dirty=true;
    orbit.update();
    if(time<=measureUntil)measureLayout();
    if(lens.distanceToSquared(goal)>1e-9){
      lens.lerp(goal,motionPreference.matches?1:1-Math.exp(-elapsed*16));dirty=true;
    }
    if(dirty){
      // Optical framing stays independent of the visitor's orbit and zoom.
      camera.updateProjectionMatrix();
      const m=camera.projectionMatrix.elements;
      m[0]*=lens.z;m[5]*=lens.z;m[8]-=lens.x;m[9]-=lens.y;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.render(scene,camera);dirty=false;
    }
  }
  host.dataset.view='skirt';host.dataset.transition='idle';
  const surface=new WeakMap(),seatInstances=new WeakMap();
  function preparePerson(){
    if(disposed)return;
    avatar.updateWorldMatrix(true,true);
    const inverse=avatar.matrixWorld.clone().invert();
    avatar.children[0]?.traverseVisible(o=>{
      if(!o.isMesh||o.userData.seatGeometry===o.geometry.uuid||!o.geometry.attributes.position)return;
      // Instanced beads use per-instance transforms, not vertex morph targets.
      if(o.isInstancedMesh){
        if(!seatInstances.has(o)){
          const basis=new T.Matrix3().setFromMatrix4(inverse.clone().multiply(o.parent.matrixWorld)).invert();
          const travel=vec(0,-.32,.055).applyMatrix3(basis);
          seatInstances.set(o,{origin:o.position.clone(),travel});
        }
        return;
      }
      // At full-body scale the refraction buffer samples outside the tiny iris.
      for(const mat of [].concat(o.material)){
        if(mat.name==='Cornea'){mat.transparent=true;mat.opacity=.23;}
      }
      for(const mat of [].concat(o.material))if(mat.isMeshBasicMaterial)mat.toneMapped=false;
      const local=inverse.clone().multiply(o.matrixWorld);
      o.userData.seatGeometry=o.geometry.uuid;
      o.userData.seatIndex=appendSeatedMorph(o,local,'auto');
    });
    styleMode();figures.changed();
  }
  function mountPerson(panel,state,change,user,skirtControls){
    const admin=user?.role==='admin';
    personOptions={isAdmin:admin,user:user&&{...user,workshopLook:null}};
    look=state;
    personPanel=mountProfileWardrobe({skirtPanel:panel,skirtControls,stage:host,getLayerParts:()=>personRig?.layerParts(),getState:()=>look,isAdmin:()=>admin,
      getViewer:()=>({figures}),onChange(next){look=next;change(next);personRig?.apply(look,personOptions);}});

  }
  new GLTFLoader().load(new URL('./shelf-avatar.glb',import.meta.url).href,({scene:model})=>{
    if(disposed){model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return;}
    avatar.add(model);
    personRig=createProfileModelRig(model,{externalSkirt:()=>panels.map(p=>p.mesh),invalidate:preparePerson,onError:console.error});
    personRig.apply(look,personOptions);
  });
  if(!host.classList.contains('xp-model')){
    const tools=document.createElement('div');tools.className='wear-node-panel';host.append(tools);
    mountPerson(tools,{},()=>{},null,{person:()=>{},presets:()=>host.closest('.yi-skirt')?.querySelector('[data-yi-open]')?.click()});
  }
  update(initial);frame=requestAnimationFrame(animate);
  return {update,setView,resetView,mountPerson,
    setBackground(value){shadowStrength=value==='black' ? .86 : value==='classic' ? .51 : .34;styleMode();},
    setSeated(value){seated=Boolean(value);},setTurntable(value){auto=Boolean(value);},
    cleanup(){
      disposed=true;cancelAnimationFrame(frame);events.abort();resize.disconnect();overlayResize.disconnect();layoutObserver.disconnect();orbit.dispose();clear();
      shadow.geometry.dispose();shadow.material.map.dispose();shadow.material.dispose();renderer.dispose();
      personPanel?.dispose();figures.dispose();personRig?.dispose();
      avatar.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const mat of [].concat(o.material))mat.dispose();}});
      pickOccluder.dispose();legMap.dispose();
      pickTarget.dispose();renderer.forceContextLoss();canvas.remove();
    }
  };
}
