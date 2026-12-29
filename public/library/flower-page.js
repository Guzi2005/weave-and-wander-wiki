import {colorChip,syncChip} from './color-chip.js';
import {lineIcon} from './line-icons.js';
import {pouchId,pouchPresets,presetFields} from './tsubaki.js';
import {shapeControls,colorsFor,shapeFlower} from './flower-shape.js';
import {wearableGLB} from './garment-patterns-model.js';
import * as T from '../vendor/three/build/three.module.js';
import {OrbitControls} from './preview-orbit.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {flowers,flowerControls,loadFlower,flatColors,placeFlower,flowerPosition} from './flower-model.js';

function page(f){
  return breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['装饰花','#/asset/node-flowers'],f.label)+
    `<div class="flower-heading"><h1>${f.label}</h1>${nodeDownloads('data-flower-save')}</div>
    <div class="flower-desk">
      <canvas aria-label="装饰花预览，拖动旋转，试戴时点选头发或衣襟"></canvas>
      <section aria-label="装饰花试戴">
        <div>${[['solo','单看'],['chest','胸针'],['hair','发夹']].map(([key,label])=>`<button type="button" data-wear="${key}">${label}</button>`).join('')}</div>
        ${f.id===pouchId?`<div class="pouch-options">${pouchPresets.map(([id,label])=>`<button type="button" data-pouch="${id}">${label}</button>`).join('')}</div>`:''}
        <div data-location hidden>
          <div class="flower-planes">${['正面 · 左右上下','侧面 · 离面上下','俯视 · 左右离面'].map(title=>`<div><canvas width="300" height="300" aria-label="${title}"></canvas>${title}</div>`).join('')}</div>
          <small>正面点选发夹或胸针，侧面与俯视图拖动微调。</small>
        </div>
        ${f.id===pouchId?'<button type="button" data-sway>轻拨绳穗</button>':''}
        <div class="flower-palette node-color-list">${colorsFor(f.id).map(([key,label,color])=>colorChip(label,color,'name="'+key+'"')).join('')}</div>
        ${[...shapeControls(f.id),...flowerControls].map(([key,label,min,max,step,value])=>`<label>${label}<input type="range" name="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><input aria-label="${label}数值" data-number="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${value}"></label>`).join('')}
        <button type="button" data-reset-flower class="node-reset-icon" aria-label="还原" title="还原">${lineIcon('arrow-back-up')}</button>
      </section>
    </div>${f.id===pouchId?`<section data-ai-section="node-tsubaki-bag:structure"><h2>花与袋口</h2>
    <p><a href="#/region/world-392">日本</a>的缩缅细工（ちりめん細工）中，椿袋把束口袋藏在山茶花里。五片花瓣各用表、里两片布缝合翻正。黄色布条抽褶后卷成花蕊，白色花心包住花蕊。转到背面，可以看到内袋的开口、穿绳的口缘和抽褶的绿色花萼。两根绳尾各缀一枚花苞。</p>
    <p>图样见<a href="#/asset/WW-BIB-JP-TSURUSHI-2011">《いちばんよくわかるちりめん細工つるし飾りの基礎》</a>第 20–23 页，实物大纸样见第 104 页，绳端装饰另见第 94 页。第 1–3 款由高橋公子制作，第 4 款及制作解说为岩本弘子，第 5 款为藤本保子。模型据所供图页重建，花布纹样与绳结为示意，胸针与发夹为本站试戴方式。</p>
    <p><a href="https://japan-toy-museum.org/archives/5989">日本玩具博物馆 · 井上重義刊行说明及跨页书影</a>　<a href="https://chirimenzaiku.org/about/gallery-revivedworks.php">缩缅细工作品图录</a></p></section>`:''}`;
}

async function mount(root,signal,f){
  const desk=root.querySelector('.flower-desk'), canvas=desk.querySelector('canvas');
  const locator=desk.querySelector('[data-location]'),[map,side,top]=locator.querySelectorAll('canvas');
  const state={flower:f.id,flowerUse:'solo'};
  const defaults=()=>Object.assign(state,f.id===pouchId?presetFields("stripe"):{},Object.fromEntries([...flowerControls,...shapeControls(f.id),...colorsFor(f.id)].map(a=>[a[0],a.at(-1)])));
  defaults();
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,20),front=cam.clone();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  const orbit=new OrbitControls(cam,canvas);
  orbit.enablePan=false;
  front.position.set(0,2.02,5);
  front.left=front.bottom=-.72;
  front.right=front.top=.72;
  front.updateProjectionMatrix();
  let flower,avatar,head,spine,frame=0,lastTime=0,impulse=0,yaw;
  function swing(time){
    frame=0;
    const dt=lastTime?Math.min(.05,(time-lastTime)/1000):1/60;
    lastTime=time;
    const moving=flower?.userData.advance?.(dt,impulse);
    impulse=0;
    if(moving){
      renderer.render(scene,cam);
      frame=requestAnimationFrame(swing);
    }else lastTime=0;
  }
  function wake(kick){
    if(!flower?.userData.advance||signal.aborted)return;
    impulse+=kick;
    if(!frame)frame=requestAnimationFrame(swing);
  }
  const sway=desk.querySelector('[data-sway]');
  if(sway)sway.onclick=()=>wake(.72);
  function diagram(canvas,camera,radius){
    const ctx=canvas.getContext('2d'),size=canvas.width;
    renderer.setSize(size,size,false);renderer.render(scene,camera);
    ctx.clearRect(0,0,size,size);ctx.drawImage(renderer.domElement,0,0);
    const p=flower.getWorldPosition(new T.Vector3()).project(camera);
    ctx.beginPath();ctx.arc((1+p.x)*size/2,(1-p.y)*size/2,radius,0,Math.PI*2);
    ctx.lineWidth=8;ctx.strokeStyle='#fff';ctx.stroke();
    ctx.lineWidth=4;ctx.strokeStyle='#087775';ctx.stroke();
  }
  const observer=new ResizeObserver(()=>draw());
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame);observer.disconnect();orbit.dispose();renderer.dispose();
    scene.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}});
  },{once:true});
  function draw(event){
    if(!flower||signal.aborted||!canvas.clientWidth)return;
    const w=canvas.clientWidth,h=canvas.clientHeight||1,solo=state.flowerUse==='solo';
    shapeFlower(flower,state);
    avatar.visible=!solo;
    if(solo){
      scene.add(flower);
      flower.position.setScalar(0);
      flower.scale.setScalar(state.flowerScale);
      flower.rotation.set(f.id===pouchId?0:.18,-.18,T.MathUtils.degToRad(state.flowerTurn));
    }else{
      placeFlower(flower,state,head,spine);
      if(event?.type!=='change'){
        diagram(map,front,23);
        const center=flower.getWorldPosition(new T.Vector3());
        const normal=new T.Vector3(0,0,1).applyQuaternion(flower.getWorldQuaternion(new T.Quaternion()));
        center.addScaledVector(normal,-state.flowerZ*.001);
        const right=new T.Vector3(0,1,0).cross(normal).normalize();
        const up=normal.clone().cross(right);
        for(const [view,direction,vertical] of [[side,right,up],[top,up,normal.clone().negate()]]){
          const camera=new T.OrthographicCamera(-.18,.18,.18,-.18,4.82,6);
          camera.position.copy(center).addScaledVector(direction,5);
          camera.up.copy(vertical);camera.lookAt(center);
          diagram(view,camera,13);
        }
      }
    }
    const r=(solo?(f.id==='mosuo-flower' ? .265 : f.id===pouchId ? .138 : .157):.77)*Math.max(1,h/w);
    cam.left=-r*w/h;cam.right=-cam.left;cam.bottom=-r;cam.top=r;cam.updateProjectionMatrix();
    const ratio=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(w*ratio,h*ratio,false);
    renderer.render(scene,cam);
    const angle=orbit.getAzimuthalAngle();
    const delta=angle-(yaw??angle);
    wake(Math.atan2(Math.sin(delta),Math.cos(delta)));
    yaw=angle;
  }
  function sync(reset=false){
    desk.querySelectorAll('[data-pouch]').forEach(b=>b.setAttribute('aria-pressed',String(state.bagStyle===b.dataset.pouch)));
    locator.hidden=state.flowerUse==='solo';
    desk.querySelectorAll('[data-wear]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wear===state.flowerUse)));
    desk.querySelectorAll('input[name]').forEach(i=>{
      i.parentElement.hidden=locator.hidden&&['flowerX','flowerY','flowerZ'].includes(i.name);
      i.value=state[i.name];
      if(i.type==='color')syncChip(i);
      if(i.type==='range')i.nextElementSibling.value=i.value;
    });
    if(reset){
      orbit.target.set(0,locator.hidden?0:2.02,0);
      cam.position.copy(orbit.target);cam.position.z+=5;cam.zoom=1;orbit.update();
    }
    draw();
  }
  function pick(e,camera){
    if(locator.hidden||!avatar)return;
    const box=e.currentTarget.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX-box.left)*2/box.width-1,1-(e.clientY-box.top)*2/box.height),camera);
    const cap=avatar.getObjectByName('HairCap'),shell=avatar.getObjectByName('TailoredShell');
    const hit=ray.intersectObjects([cap,shell,avatar.getObjectByName('Head2')],false)[0];
    if(!hit||hit.object.name==='Head2')return;
    const hair=hit.object===cap;
    const point=(hair?head:spine).worldToLocal(hit.point);
    Object.assign(state,flowerPosition(hair,point),{flowerUse:hair?'hair':'chest'});
    sync();
  }
  map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);pick(e,front)};
  map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))pick(e,front)};
  for(const plane of [side,top]){
    let start;
    plane.onpointerdown=e=>{
      plane.setPointerCapture(e.pointerId);
      start={x:e.clientX,y:e.clientY,...state};
    };
    plane.onpointermove=e=>{
      if(!plane.hasPointerCapture(e.pointerId))return;
      const dx=(e.clientX-start.x)/plane.clientWidth,dy=(e.clientY-start.y)/plane.clientHeight;
      const clamp=(n,min,max)=>Math.round(T.MathUtils.clamp(n,min,max));
      state.flowerZ=clamp(start.flowerZ+360*(plane===side?-dx:dy),-10,30);
      if(plane===side)state.flowerY=clamp(start.flowerY+100*dy,0,100);
      else state.flowerX=clamp(start.flowerX+100*dx,0,100);
      sync();
    };
  }
  let down;
  canvas.onpointerdown=e=>{down=e.button===0&&e.isPrimary?[e.clientX,e.clientY]:null};
  canvas.onpointercancel=()=>{down=null};
  canvas.onpointerup=e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5)pick(e,cam)};
  desk.querySelectorAll('[data-pouch]').forEach(b=>b.onclick=()=>{Object.assign(state,presetFields(b.dataset.pouch));sync()});
  desk.oninput=e=>{
    const i=e.target;
    if(i.dataset.number){
      if(!i.validity.valid||!i.value)return;
      state[i.dataset.number]=i.valueAsNumber;
    }else state[i.name]=i.type==='color'?i.value:i.valueAsNumber;
    sync();
  };
  desk.onchange=()=>sync();
  desk.querySelectorAll('[data-wear]').forEach(b=>b.onclick=()=>{state.flowerUse=b.dataset.wear;sync(true)});
  desk.querySelector('[data-reset-flower]').onclick=()=>{defaults();sync(true)};
  root.querySelectorAll('[data-flower-save]').forEach(a=>{
    a.download=f.id+'.'+a.dataset.flowerSave;
    if(a.dataset.flowerSave==='glb')a.onclick=e=>{
      if(!flower)return e.preventDefault();
      const model=flower.clone();
      model.position.setScalar(0);model.scale.setScalar(state.flowerScale);
      model.rotation.set(0,0,T.MathUtils.degToRad(state.flowerTurn));
      const url=URL.createObjectURL(new Blob([wearableGLB(model,f.id,state)],{type:'model/gltf-binary'}));
      a.href=url;setTimeout(()=>URL.revokeObjectURL(url),5000);
    };
    else a.onclick=()=>{a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({id:f.id,parameters:state,record_id:f.source},null,2))};
  });
  sync(true);
  try{
    const [node,body]=await Promise.all([loadFlower(f.id),new GLTFLoader().loadAsync('/experience/profile-granddaughter.glb')]);
    if(signal.aborted)return;
    flower=node;avatar=flatColors(body.scene);
    avatar.traverse(n=>{if(/^(Petal\d+|FlowerCenter|ClosedEye2?|_MeshInstance3D_6)$/.test(n.name))n.visible=false});
    head=avatar.getObjectByName('Head');spine=avatar.getObjectByName('Spine');
    scene.add(avatar);
    orbit.addEventListener('change',draw);
    observer.observe(canvas);
    sync(true);
  }catch(err){if(!signal.aborted){desk.textContent='装饰花预览加载失败';console.error(err)}}
}
export const flowerEditors=flowers.map(f=>[f.id,{page:()=>page(f),mount:(root,signal)=>mount(root,signal,f)}]);
