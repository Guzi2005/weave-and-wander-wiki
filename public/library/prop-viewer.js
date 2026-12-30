import * as T from '../vendor/three/build/three.module.js';
import {OrbitControls} from './preview-orbit.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';

// Scrub the GLB's rigid-part tracks directly. This also works when GLTFLoader
// inserts a group for a door with separate wood, metal and glass meshes.
function bindParts({model,animations,cloth,canvas,camera,orbit,pair,draw}){
  const panel=pair?.querySelector('.prop-actions');
  const parts=new Map();
  const ray=new T.Raycaster(),events=new AbortController();
  const options={signal:events.signal,capture:true};
  const cover=cloth?.scene.getObjectByName('Cover');
  const fold=cloth?.animations.find(a=>a.name==='FoldCorner');
  const weights=fold?.tracks.find(t=>t.name.endsWith('.morphTargetInfluences'))?.createInterpolant();
  const clothButton=pair?.querySelector('[data-cloth]');
  function showCloth(visible){
    if(!cloth)return;
    cloth.scene.visible=visible;
    if(clothButton)clothButton.textContent=visible?'隐藏盖布':'显示盖布';
  }
  if(clothButton&&cloth){
    clothButton.hidden=false;
    clothButton.addEventListener('click',()=>{showCloth(!cloth.scene.visible);draw();},options);
  }
  let drag,frame;
  function set(p,amount){
    p.amount=T.MathUtils.clamp(amount,0,1);
    // One reversible timeline keeps the hem clear until the door shuts.
    const time=p.amount*(p.duration+p.lead);
    if(p.lead){
      const values=weights.evaluate(Math.min(time,p.lead));
      values.forEach((value,i)=>cover.morphTargetInfluences[i]=value);
    }
    p.node[p.field].fromArray(p.curve.evaluate(Math.max(0,time-p.lead)));
    if(!p.button)return;
    p.button.dataset.open=String(Math.round(p.amount*100));
    const open=(p.playing?p.target:p.amount)>0;
    if(panel)p.button.setAttribute('aria-pressed',open);
    else if(p.field==='quaternion')p.button.textContent=open?'关上柜门':'打开柜门';
    else p.button.textContent=open?'推回抽屉':'拉开抽屉';
  }
  function tick(now){
    frame=0;
    for(const p of parts.values()){
      if(!p.playing)continue;
      const t=T.MathUtils.smoothstep(now-p.start,0,p.ms);
      p.playing=t<1;
      set(p,p.from+(p.target-p.from)*t);
      if(p.playing&&!frame)frame=requestAnimationFrame(tick);
    }
    draw();
  }
  function move(p,target){
    p.from=p.amount;
    p.target=target;
    p.ms=Math.max(100,(p.duration+p.lead)*1000*Math.abs(target-p.from));
    p.start=performance.now();
    p.playing=p.amount!==target&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    set(p,p.playing?p.amount:target);
    if(p.playing&&!frame)frame=requestAnimationFrame(tick);
  }
  function toggle(p){
    move(p,(p.playing?p.target:p.amount)>0?0:1);
    draw();
  }
  for(const clip of animations){
    if(!clip.name.startsWith('Open'))continue;
    const name=clip.name.slice(4),node=model.getObjectByName(name);
    const track=clip.tracks.find(t=>t.name===name+'.position'||t.name===name+'.quaternion');
    if(!node||!track)continue;
    const button=panel?panel.querySelector('[data-part="'+CSS.escape(name)+'"]'):pair?.querySelector(name==='Door'?'[data-door]':'[data-drawer]');
    const lead=name==='Door'&&cover&&weights?fold.duration:0;
    const p={node,button,lead,field:track.name.split('.')[1],duration:clip.duration,curve:track.createInterpolant()};
    parts.set(node,p);
    set(p,0);
    if(button){
      button.hidden=false;
      button.addEventListener('click',()=>toggle(p),options);
    }
  }
  if(!parts.size)return;
  if(panel){
    panel.hidden=false;
    for(const button of panel.querySelectorAll('[data-all]')){
      button.addEventListener('click',()=>{
        for(const p of parts.values())move(p,Number(button.dataset.all));
        draw();
      },options);
    }
  }
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary||drag||!orbit.enabled)return;
    const {left,top,width,height}=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(event.clientX-left)/width-1,y:1-2*(event.clientY-top)/height},camera);
    const hit=ray.intersectObject(model,true)[0];
    let node=hit?.object;
    while(node&&!parts.has(node))node=node.parent;
    const p=parts.get(node);
    if(!p)return;
    drag={p,id:event.pointerId,x:event.clientX,y:event.clientY,amount:p.amount,moved:false};
    // A door responds to taps. Drags on its broad face still orbit the camera.
    if(p.field!=='position')return;
    orbit.enabled=false;
    canvas.setPointerCapture(event.pointerId);
    const start=hit.point.clone().sub(node.position);
    const end=start.clone().add(new T.Vector3().fromArray(p.curve.evaluate(p.duration)));
    start.add(new T.Vector3().fromArray(p.curve.evaluate(0)));
    const delta=end.project(camera).sub(start.project(camera));
    const axis=new T.Vector2(delta.x*width/2,-delta.y*height/2);
    if(axis.length()<18)axis.set(0,Math.max(50,height*.18));
    drag.axis=axis;
  },options);
  canvas.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const offset=new T.Vector2(event.clientX-drag.x,event.clientY-drag.y);
    if(!drag.moved&&offset.length()<4)return;
    drag.moved=true;
    if(!drag.axis)return;
    drag.p.playing=false;
    set(drag.p,drag.amount+offset.dot(drag.axis)/drag.axis.lengthSq());
    draw();
  },options);
  function finish(event){
    if(drag?.id!==event.pointerId)return;
    if(!drag.moved&&event.type==='pointerup')toggle(drag.p);
    if(drag.axis)orbit.enabled=true;
    drag=null;
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,finish,options);
  return {
    pose(open=[],partial={}){
      cancelAnimationFrame(frame);
      frame=0;
      showCloth(true);
      for(const p of parts.values()){
        p.playing=false;
        set(p,partial[p.node.name]??(open.includes(p.node.name)?1:0));
      }
    },
    dispose(){cancelAnimationFrame(frame);events.abort();}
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
  scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xe0dacf,asset.cloth?1.38:1.8));
  if(asset.game){
    key.shadow.bias=-.0005;
    key.shadow.normalBias=.012;
    key.shadow.mapSize.set(2048,2048);
  }
  if(asset.parts||asset.cloth){
    key.position.set(-3,3,2);
    key.intensity=2.45;
    key.shadow.mapSize.set(2048,2048);
    key.shadow.normalBias=.0008;
    const fill=new T.DirectionalLight(0xe4edff,1.18);
    if(asset.rakingLight)fill.position.set(-2.8,.4,1.6);
    else if(asset.cloth)fill.position.set(2.6,.1,1.3);
    else fill.position.set(1.2,-.4,2.8);
    scene.add(fill);
  }
  if(asset.frontFill){
    // Low frontal light keeps the drawer's four bevels readable under the lip.
    const fill=new T.DirectionalLight(0xfff4e0,.98);
    fill.position.set(-2,.23,2);
    scene.add(fill);
    rim.position.set(.27,1.35,-3.95);
    rim.color.set(0xc4d9ff);
    rim.intensity=.43;
    key.intensity=1.65;
  }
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
  let parts,detailView,stopped=false,span=0,centerY=0,selected=asset.initial;
  const draw=()=>{
    if(!span||stopped)return;
    const rotation=camera.quaternion.clone();
    camera.rotateZ(T.MathUtils.degToRad(asset.views[selected].roll||0));
    renderer.render(scene,camera);
    camera.quaternion.copy(rotation);
  };
  let frame={x:0,y:0,zoom:1};
  const project=()=>{
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;
    if(asset.proof){
      // Match object-fit:contain and the photo's transform in CSS pixels.
      const {width,height,focal,cx,cy}=asset.proof;
      const scale=Math.min(w/width,h/height)*frame.zoom;
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*focal*scale)));
      camera.setViewOffset(w,h,(width/2-cx)*scale-frame.x,(height/2-cy)*scale-frame.y,w,h);
    }else{
      camera.zoom=asset.game?Math.min(1,w/h*.65):Math.min(1,w/h*(asset.parts?1.04:asset.views[selected].focusHeight==null?1.22:1));
      camera.setViewOffset(w,h,0,h*.008,w,h);
    }
    camera.updateProjectionMatrix();
    draw();
  };
  const observer=new ResizeObserver(()=>{
    renderer.setSize(host.clientWidth,host.clientHeight,false);
    project();
  });
  observer.observe(host);
  orbit.addEventListener('change',draw);
  function view(index,detail){
    if(asset.views[index].target)detail=asset.views[index];
    selected=index;
    detailView=detail;
    if(!span)return;
    const {azimuth,elevation,focusHeight}=asset.views[index];
    camera.fov=detail?.fov??asset.views[index].fov??22.65;
    if(asset.views[index].open)parts?.pose(asset.views[index].open,asset.views[index].partial);
    if(detail){
      orbit.target.fromArray(detail.target);
      orbit.minDistance=.18;
      camera.position.setFromSphericalCoords(detail.distance,T.MathUtils.degToRad(90-(detail.elevation??0)),
        T.MathUtils.degToRad(detail.azimuth??0)).add(orbit.target);
    }else{
      if(asset.details||asset.game)orbit.target.set(asset.views[index].focusX??0,centerY,0);
      orbit.target.y=focusHeight??centerY;
      orbit.minDistance=span*.8;
      camera.position.setFromSphericalCoords(span*asset.views[index].distance,T.MathUtils.degToRad(90-elevation),T.MathUtils.degToRad(azimuth)).add(orbit.target);
    }
    orbit.update();
    project();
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
      case 'Home':view(selected,detailView);break;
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
    parts?.dispose();
    orbit.dispose();
    key.shadow.dispose();
    release(scene);
    renderer.dispose();
    canvas.remove();
  }
  const loader=new GLTFLoader();
  loader.loadAsync(asset.model).then(async ({scene:model,animations})=>{
    if(stopped){release(model);return;}
    scene.add(model);
    const cloth=asset.cloth?await loader.loadAsync(asset.cloth):null;
    if(stopped){if(cloth)release(cloth.scene);return;}
    if(cloth)scene.add(cloth.scene);
    for(const root of [model,cloth?.scene])root?.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=!o.material.transparent;
      if(o.material.map)o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    });
    const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
    box.getCenter(orbit.target);
    if(asset.turned)orbit.target.set(0,orbit.target.y,0);
    centerY=orbit.target.y;
    floor.position.y=box.min.y-.001;
    span=Math.max(size.y,Math.hypot(size.x,size.z));
    Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span});
    key.shadow.camera.updateProjectionMatrix();
    orbit.maxDistance=span*8;
    for(const button of host.closest('figure')?.querySelectorAll('[data-detail]')||[])button.hidden=false;
    parts=bindParts({model,animations,cloth,canvas,camera,orbit,draw,pair:host.closest('.prop-pair')});
    view(selected);
    host.dataset.ready='true';
    const status=host.closest('.prop-pair')?.querySelector('[data-hint]');
    if(status)status.textContent='';
  }).catch(error=>{
    if(stopped)return;
    console.error(error);
    dispose();
    onError();
  });
  return {view,dispose,reset(){parts?.pose();view(selected);},
    setFrame(next){frame=next;project();}};
}
