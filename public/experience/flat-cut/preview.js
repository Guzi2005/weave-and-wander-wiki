import * as T from '../../vendor/three/build/three.module.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from '../../vendor/three/addons/controls/OrbitControls.js';
import {attachSmoothUnderbody} from '../../library/garment-patterns-model.js';
import {skinStaticArmMeshesToHost} from '../../library/umbrella-hold.js';
import {poseBlouseArm} from '../../library/shoulder-motion.js';
import {applyAvatarFlat} from '../../library/avatar-flat.js';
import {linenPanels,partOf} from './panels.js';

export function drape(p){
  const {root,points,count,solve}=linenPanels({pattern:p});
  solve(9.81,1,undefined,(i,q)=>{
    if(i>=count||points[i].rest.y>1.76)return false;
    // Rounded clearance over both thighs. A narrow ellipse clips their outer corners.
    const hips=1-T.MathUtils.smoothstep(q.y,1.22,1.67);
    const n=2+hips;
    const r=(Math.abs(q.x/(.207+.112*hips))**n+Math.abs(q.z/(.16+.06*hips))**n)**(1/n);
    if(r>0&&r<1){q.x/=r;q.z/=r}
    return true;
  });
  return root;
}

export function preview(host,signal,select,notice){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,50);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  host.append(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;controls.minZoom=.7;controls.maxZoom=4;
  controls.minPolarAngle=.46;controls.maxPolarAngle=2.6;
  const sun=new T.DirectionalLight('#fff8ef',1.7);
  sun.position.set(3,5,4);
  scene.add(sun,new T.HemisphereLight(0xffffff,0xe5ded3,1.65));
  let avatar,garment,angle=0,active='',last=0,frame=0,dirty=true,oldYaw=0;
  function fit(){
    camera.position.set(0,1.48,5);
    camera.zoom=1;controls.target.set(0,1.36,0);
    controls.update();resize();
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const y=Math.max(1.53,1.02*h/w);
    Object.assign(camera,{top:y,bottom:-y,left:-y*w/h,right:y*w/h});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h);dirty=true;
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);fit();
  function dispose(obj){
    obj?.traverse(n=>{n.geometry?.dispose();n.material?.dispose();n.skeleton?.dispose()});
    obj?.removeFromParent();
  }
  function pose(value){
    angle=value;
    if(!avatar)return;
    for(const side of ['L','R'])poseBlouseArm(avatar,side,angle);
    avatar.updateMatrixWorld(true);dirty=true;
  }
  new GLTFLoader().load('/experience/profile-granddaughter.glb',({scene:model})=>{
    if(signal.aborted){dispose(model);return}
    avatar=model;
    const skin=attachSmoothUnderbody(model);
    skinStaticArmMeshesToHost(skin,model);
    applyAvatarFlat(model);
    const lining=new T.Mesh(new T.CylinderGeometry(1,1,1,48,36),new T.MeshStandardMaterial({color:'#52686c',side:T.DoubleSide}));
    const pos=lining.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const y=1.005+pos.getY(i)*.91;
      const hips=1-T.MathUtils.smoothstep(y,1.22,1.65);
      const curve=x=>Math.sign(x)*Math.abs(x)**(2/(2+hips));
      pos.setXYZ(i,curve(pos.getX(i))*(.197+.102*hips),y,curve(pos.getZ(i))*(.147+.047*hips));
    }
    lining.geometry.computeVertexNormals();
    model.add(lining);
    scene.add(model);
    pose(angle);garment?.userData.bindCloth(model);
  },undefined,()=>notice('体模未能加载，可继续编辑纸样',true));
  function highlight(id){
    active=id;
    for(const mesh of garment.children){
      mesh.material.emissive.set(partOf(mesh.name)===id?0x10372e:0);
      mesh.material.wireframe=false;
    }
    dirty=true;
  }
  function update(p){
    const next=drape(p);
    if(avatar)next.userData.bindCloth(avatar);
    dispose(garment);garment=next;scene.add(next);highlight(active);
  }
  let start;
  host.addEventListener('pointerdown',e=>start=[e.clientX,e.clientY],{signal});
  host.addEventListener('pointerup',e=>{
    if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)return;
    const rect=host.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},camera);
    const hit=ray.intersectObjects(garment.children)[0];
    if(hit)select(partOf(hit.object.name));
  },{signal});
  controls.addEventListener('change',()=>dirty=true);
  function tick(now){
    const yaw=controls.getAzimuthalAngle(),delta=yaw-oldYaw;
    const moving=garment?.userData.advance((now-last)/1000,Math.atan2(Math.sin(delta),Math.cos(delta)));
    if(dirty||moving)renderer.render(scene,camera);
    oldYaw=yaw;last=now;dirty=false;frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
    dispose(avatar);dispose(garment);renderer.dispose();
  },{once:true});
  return {pose,highlight,update,fit};
}