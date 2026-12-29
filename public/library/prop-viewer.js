import * as T from '../vendor/three/build/three.module.js';
import {OrbitControls} from './preview-orbit.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';

// The GLB clip is also usable in Godot. Scrub its translation directly so
// dragging, reversing and keyboard control all share the same end stops.
function bindDrawer({model,clip,canvas,camera,orbit,button,draw}){
  const drawer=model.getObjectByName('Drawer');
  const track=clip?.tracks.find(t=>t.name==='Drawer.position');
  if(!drawer||!track||!button)return;
  const slide=track.createInterpolant();
  const ray=new T.Raycaster(),events=new AbortController();
  const options={signal:events.signal,capture:true};
  let drag,frame,amount=0,target=0;
  const set=value=>{
    amount=T.MathUtils.clamp(value,0,1);
    drawer.position.fromArray(slide.evaluate(clip.duration*amount));
    button.dataset.open=String(Math.round(amount*100));
    button.textContent=(frame?target:amount)>0?'推回抽屉':'拉开抽屉';
    draw();
  };
  function stop(){
    cancelAnimationFrame(frame);
    frame=0;
  }
  function toggle(){
    const next=(frame?target:amount)>0?0:1;
    stop();
    target=next;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return set(target);
    const start=performance.now(),from=amount;
    const duration=Math.max(100,clip.duration*1000*Math.abs(target-from));
    function tick(now){
      const t=T.MathUtils.smoothstep(now-start,0,duration);
      frame=t<1?requestAnimationFrame(tick):0;
      set(from+(target-from)*t);
    }
    frame=requestAnimationFrame(tick);
  }
  button.hidden=false;
  button.addEventListener('click',toggle,options);
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary||drag||!orbit.enabled)return;
    const {left,top,width,height}=canvas.getBoundingClientRect();
    // Use the last rendered matrix, including the photograph's camera roll.
    ray.setFromCamera({x:2*(event.clientX-left)/width-1,y:1-2*(event.clientY-top)/height},camera);
    const hit=ray.intersectObject(model,true)[0];
    if(hit?.object!==drawer)return;
    stop();
    orbit.enabled=false;
    canvas.setPointerCapture(event.pointerId);
    const start=hit.point.clone().sub(drawer.position);
    const end=start.clone().add(new T.Vector3().fromArray(slide.evaluate(clip.duration)));
    const delta=end.project(camera).sub(start.project(camera));
    const axis=new T.Vector2(delta.x*width/2,-delta.y*height/2);
    // Viewed head-on, depth is foreshortened to a few pixels.
    if(axis.length()<18)axis.set(0,Math.max(50,height*.18));
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,amount,axis,moved:false};
  },options);
  canvas.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const offset=new T.Vector2(event.clientX-drag.x,event.clientY-drag.y);
    if(!drag.moved&&offset.length()<4)return;
    drag.moved=true;
    set(drag.amount+offset.dot(drag.axis)/drag.axis.lengthSq());
  },options);
  function finish(event){
    if(drag?.id!==event.pointerId)return;
    const tap=!drag.moved&&event.type==='pointerup';
    drag=null;
    orbit.enabled=true;
    if(tap)toggle();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,finish,options);
  return {
    reset(){stop();set(0);},
    dispose(){stop();events.abort();}
  };
}

// Rigid props in metres, Y up, front facing +Z. Draw only on interaction.
export function mountPropViewer(host,asset,onError){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  const canvas=renderer.domElement;
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label',asset.title+'，拖动或按方向键旋转，滚轮或加减键缩放');
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  host.append(canvas);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(22.65,1,.01,50);
  const orbit=new OrbitControls(camera,canvas);
  orbit.enablePan=false;
  const key=new T.DirectionalLight(0xfff4e4,2.15);
  key.position.set(-2,4,3);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias=.002;
  const rim=new T.DirectionalLight(0xfff7e5,.55);
  rim.position.set(3,1,-2);
  scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xe0dacf,1.8));
  if(asset.turned){
    // A low fill brings out turned profiles shaded by an overhanging seat.
    const fill=new T.DirectionalLight(0xfff6ef,1.04);
    fill.position.set(-1,.45,3);
    key.intensity=1.82;
    key.shadow.radius=3;
    rim.position.set(-1.14,2.2,-3);
    rim.intensity=.60;
    scene.add(fill);
  }
  const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShadowMaterial({opacity:.055}));
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  scene.add(floor);
  let drawer,stopped=false,span=0,centerY=0,selected=asset.initial;
  const draw=()=>{
    if(!span||stopped)return;
    const rotation=camera.quaternion.clone();
    camera.rotateZ(T.MathUtils.degToRad(asset.views[selected].roll||0));
    renderer.render(scene,camera);
    camera.quaternion.copy(rotation);
  };
  const resize=()=>{
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.zoom=Math.min(1,w/h*(asset.views[selected].focusHeight==null?1.22:1));
    camera.setViewOffset(w,h,0,h*.008,w,h);
    camera.updateProjectionMatrix();
    draw();
  };
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  orbit.addEventListener('change',draw);
  function view(index){
    selected=index;
    if(!span)return;
    const {azimuth,elevation,focusHeight}=asset.views[index];
    orbit.target.y=focusHeight??centerY;
    camera.position.setFromSphericalCoords(span*asset.views[index].distance,T.MathUtils.degToRad(90-elevation),T.MathUtils.degToRad(azimuth)).add(orbit.target);
    orbit.update();
    resize();
  }
  canvas.onkeydown=event=>{
    const direction=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    switch(event.key){
      case 'ArrowLeft': direction.theta-=.15;break;
      case 'ArrowRight': direction.theta+=.15;break;
      case 'ArrowUp': direction.phi-=.12;break;
      case 'ArrowDown': direction.phi+=.12;break;
      case '+': case '=': direction.radius/=1.15;break;
      case '-': direction.radius*=1.15;break;
      case 'Home':view(selected);break;
      default:return;
    }
    event.preventDefault();
    direction.phi=T.MathUtils.clamp(direction.phi,.01,Math.PI-.01);
    camera.position.setFromSpherical(direction).add(orbit.target);
    orbit.update();
  };
  function release(root){
    const resources=new Set();
    root.traverse(o=>{
      if(!o.isMesh)return;
      resources.add(o.geometry);
      for(const mat of [o.material].flat()){
        resources.add(mat);
        for(const value of Object.values(mat))if(value?.isTexture)resources.add(value);
      }
    });
    for(const resource of resources){
      if(resource.isTexture)resource.image?.close?.();
      resource.dispose();
    }
  }
  function dispose(){
    if(stopped)return;
    stopped=true;
    observer.disconnect();
    drawer?.dispose();
    orbit.dispose();
    key.shadow.dispose();
    release(scene);
    renderer.dispose();
    canvas.remove();
  }
  new GLTFLoader().loadAsync(asset.model).then(({scene:model,animations})=>{
    if(stopped){release(model);return;}
    model.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=true;
      if(o.material.map)o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    });
    scene.add(model);
    const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
    box.getCenter(orbit.target);
    if(asset.turned)orbit.target.set(0,orbit.target.y,0);
    centerY=orbit.target.y;
    floor.position.y=box.min.y-.001;
    span=Math.max(size.y,Math.hypot(size.x,size.z));
    Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span});
    key.shadow.camera.updateProjectionMatrix();
    orbit.minDistance=span*.8;
    orbit.maxDistance=span*8;
    drawer=bindDrawer({model,clip:animations.find(a=>a.name==='OpenDrawer'),
      canvas,camera,orbit,draw,button:host.closest('figure')?.querySelector('[data-drawer]')});
    view(selected);
    host.dataset.ready='true';
  }).catch(error=>{
    if(stopped)return;
    console.error(error);
    dispose();
    onError();
  });
  return {view,dispose,reset(){drawer?.reset();view(selected);}};
}
