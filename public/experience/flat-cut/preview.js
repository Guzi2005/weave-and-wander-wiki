import * as T from '../../vendor/three/build/three.module.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from '../../vendor/three/addons/controls/OrbitControls.js';
import {attachSmoothUnderbody} from '../../library/garment-patterns-model.js';
import {skinStaticArmMeshesToHost} from '../../library/umbrella-hold.js';
import {poseBlouseArm} from '../../library/shoulder-motion.js';
import {applyAvatarFlat} from '../../library/avatar-flat.js';
import {createForm,bindDollPelvis,relaxWrist} from './mannequin.js';
import {extraPiece} from '../../library/profile-wardrobe-nodes.js';
import {plainApron} from '../../library/plain-apron.js';
import {fitGraph} from './graph.js';
import {assemble,hipBlend,hipPower,hipCentre} from './assembly.js';
import {linenPanels} from './panels.js';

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

export function preview(host,signal,select,notice,onReady,moveArm){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,50);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  host.append(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=true;controls.zoomToCursor=true;controls.minZoom=.7;controls.maxZoom=4;
  controls.minPolarAngle=.46;controls.maxPolarAngle=2.6;
  const sun=new T.DirectionalLight('#fff8ef',1.7);
  sun.position.set(3,5,4);
  scene.add(sun,new T.HemisphereLight(0xffffff,0xe5ded3,1.65));
  let avatar,garment,lining,helper,inspect=false,bones=false,angles=[0,0],active='',last=0,frame=0,dirty=true,oldYaw=0;
  let doll,adult,bytes,revision=0,measureLine,measureKey,bodyType='doll';
  const extras=new Map();
  let stack=[],hidden=new Set();
  const layerParts=()=>({current:garment,...Object.fromEntries(extras)});
  function visibility(){
    const parts=layerParts();
    for(const [id,group] of Object.entries(parts))if(group)group.visible=!inspect&&!hidden.has(id);
    if(lining)lining.visible=!inspect&&!Object.values(parts).some(m=>m?.visible&&(m.userData.fit||m.userData.gathered));
    dirty=true;
  }
  function setLayers(items,kind,adapt,order,off){
    const key=kind+adapt;
    for(const [id,obj] of extras)if(!items.has(id)||obj.userData.sizeKey!==key||obj.userData.host!==avatar||obj.userData.recipe!==items.get(id)?.apron){
      dispose(obj);extras.delete(id);
    }
    for(const [id,g] of items)if(!extras.has(id)){
      let obj;
      if(g.apron)obj=plainApron(g.apron,avatar?.userData.form);
      else if(g.slot){
        obj=new T.Group();
        if(avatar&&kind==='doll'){
          const piece=extraPiece(avatar,g.slot,g.style,undefined,false,{});
          obj.add(piece.group);obj.userData.advance=piece.advance;
          obj.userData.release=piece.dispose;
        }
        obj.userData.bindCloth=()=>{};obj.userData.reset=()=>obj.userData.advance?.(0,0,true);
      }else obj=assemble(adapt?fitGraph(g,kind):g,avatar);
      obj.userData.host=avatar;obj.userData.recipe=g.apron;
      for(const m of obj.children)if(m.material)m.material.wireframe=wire;
      obj.userData.sizeKey=key;obj.userData.graph=g;
      obj.userData.bindCloth(avatar,true);
      extras.set(id,obj);scene.add(obj);
    }
    hidden=off;
    const parts=layerParts();
    stack=order.filter(id=>!off.has(id)).map(id=>parts[id]);
    for(const obj of stack)if(obj.userData.graph.apron){
      // A loose shirt above the skirt also supports the apron. Ignore
      // tucked panels below a waistband and detached sleeves.
      const inside=stack.slice(stack.indexOf(obj)+1);
      const under=inside.flatMap((m,i)=>{
        const graph=m.userData.graph;
        if(m.userData.gathered||graph.slot==='bottom')return [m];
        if(inside.slice(0,i).some(layer=>layer.userData.gathered))return [];
        if(graph.slot==='top')return [m];
        return m.children.filter(mesh=>graph.pieces?.[mesh.userData.index]?.place==='front');
      });
      obj.userData.support(under,scene);
    }
    visibility();
    if(avatar===doll&&doll)pose(angles);
    else if(avatar)for(const obj of stack)obj.userData.bindCloth(avatar,paused);
  }
  // Keep the simulated positions intact. Project overlapping body panels
  // for this frame only, leaving sleeves and the editable cut untouched.
  const buffers=new WeakMap();
  renderer.localClippingEnabled=true;
  function renderStack(){
    if(inspect||!stack.length||stack.length===1&&!stack[0].userData.gathered)return renderer.render(scene,camera);
    const form=avatar?.userData.form,waist=form?form.H*.611:1.52;
    const saved=[],v=new T.Vector3();
    const skirt=stack.findIndex(m=>m.userData.gathered);
    const center=skirt<0?0:stack[skirt].position.z;
    const facing=stack[skirt]?.children.at(-1);
    const lip=facing?facing.geometry.attributes.position.getY(0)*stack[skirt].scale.y+stack[skirt].position.y:waist;
    const clips=[],cutPlane=new T.Plane(new T.Vector3(0,1,0),-lip+.001);
    // In each height / azimuth cell record the outermost cloth that has
    // already been fitted. Walk inside out and keep the two surfaces apart.
    const rows=100,cols=72,levels=new Float32Array(rows*cols);
    const cell=(y,x,z)=>Math.floor(y/(form?.H??2.6)*rows)*cols+Math.floor((Math.atan2(x,z)/(2*Math.PI)+1)%1*cols);
    for(let i=stack.length-1;i>=0;i--){
      const obj=stack[i];
      obj.updateMatrixWorld(true);
      if(obj.userData.graph.apron||obj.userData.graph.slot)continue;
      const like=stack.slice(i+1).filter(m=>!m.userData.graph.apron&&!!m.userData.gathered===!!obj.userData.gathered).length;
      const tuck=skirt>=0&&i>skirt&&!obj.userData.gathered;
      const over=skirt>i&&!obj.userData.gathered;
      if(stack.length===1&&!form)continue;
      const next=levels.slice();
      for(const mesh of obj.children){
        const piece=obj.userData.graph.pieces[mesh.userData.index];
        if(!obj.userData.gathered&&!['front','back'].includes(piece?.place))continue;
        if(tuck){
          clips.push(mesh.material);
          mesh.material.clippingPlanes=[cutPlane];
        }
        const a=mesh.geometry.attributes.position,inv=mesh.matrixWorld.clone().invert();
        if(!buffers.has(a))buffers.set(a,a.array.slice());
        const buf=buffers.get(a);buf.set(a.array);saved.push([a,buf]);
        for(let j=0;j<a.count;j++){
          v.fromBufferAttribute(a,j).applyMatrix4(mesh.matrixWorld);
          const below=waist-v.y;
          let scale=1+.045*like;
          if(tuck||over){
            const contact=T.MathUtils.smoothstep(lip-v.y,-.07,0);
            const row=form?.profile[T.MathUtils.clamp(Math.round(100*v.y/form.H),0,61)];
            const x=row?.rx??.195+.065*hipBlend(v.y),z=row?.rz??.152+.02*hipBlend(v.y);
            const r=Math.hypot(v.x/x,(v.z-center)/z);
            if(tuck)scale*=1-contact*Math.max(0,1-1.02/(r||1));
            else if(r>.2)scale+=contact*Math.max(0,(1.08+T.MathUtils.smoothstep(below,0,.32)*.55)/r-1);
          }
          v.x*=scale;v.z=center+(v.z-center)*scale;
          const c=cell(v.y,v.x,v.z-center),r=Math.hypot(v.x,v.z-center);
          if(!tuck&&r>.005&&c>=0&&c<levels.length){
            const row=Math.floor(c/cols)*cols;
            const inner=Math.max(levels[c],levels[row+(c+1)%cols],levels[row+(c+cols-1)%cols]);
            let radius=inner?inner+.009:0;
            if(form&&obj.userData.gathered&&below>.01){
              const t=T.MathUtils.clamp(Math.round(v.y/form.H*100),0,61);
              const {rx,rz,z}=form.profile[t];
              const limit=below>.055?((v.x/rx)**4+((v.z-z)/rz)**4)**.25:Math.hypot(v.x/rx,(v.z-z)/rz);
              if(limit>0&&limit<1){
                v.x/=limit;v.z=z+(v.z-z)/limit;
              }
            }
            const k=Math.max(1,radius/Math.hypot(v.x,v.z-center));
            v.x*=k;v.z=center+(v.z-center)*k;
            next[c]=Math.max(next[c],Math.hypot(v.x,v.z-center));
          }
          v.applyMatrix4(inv);a.setXYZ(j,v.x,v.y,v.z);
        }
        a.needsUpdate=true;
      }
      levels.set(next);
    }
    renderer.render(scene,camera);
    for(const mat of clips)mat.clippingPlanes=null;
    for(const [a,buf] of saved){a.array.set(buf);a.needsUpdate=true}
  }
  function fit(){
    const center=(avatar?.userData.form?.H??2.54)/2;
    camera.position.set(0,center+.05,5);
    camera.zoom=1;controls.target.set(0,center,0);
    controls.update();resize();
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const form=avatar?.userData.form;
    const y=form?Math.max(form.H*.65,(Math.max(form.span,form.S+(form.arm+.20)*Math.sin(Math.max(...angles)*Math.PI/180))+.085)*h/w):Math.max(1.62,1.06*h/w);
    Object.assign(camera,{top:y,bottom:-y,left:-y*w/h,right:y*w/h});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h);dirty=true;
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);fit();
  function dispose(obj){
    if(obj?.userData.release){obj.userData.release();obj.removeFromParent();return}
    obj?.traverse(n=>{if(obj.userData.gathered)n.material?.map?.dispose();n.geometry?.dispose();n.material?.dispose();n.skeleton?.dispose()});
    obj?.removeFromParent();
  }
  function pose(values){
    angles=values;
    if(!avatar)return;
    if(avatar.userData.form){
      avatar.userData.form.pose(angles);resize();
    }else for(const [i,side] of ['L','R'].entries()){
      // Leave room for the palm where the skirt reaches the resting hand.
      const clearance=inspect?0:Math.max(0,...stack.map(m=>m.userData.palmLift??0));
      poseBlouseArm(avatar,side,Math.max(angles[i],clearance));
      relaxWrist(avatar,side,angles[i]);
    }
    avatar.updateMatrixWorld(true);
    if(!inspect)for(const obj of stack)obj.userData.bindCloth(avatar,paused);
    if(measureKey==='arm')measure('arm');
    dirty=true;
  }
  const surface=new T.MeshStandardMaterial({color:'#d4cbc1',side:T.DoubleSide,roughness:1});
  const originals=new Map();
  let relief=false;
  function shade(enabled){
    relief=enabled;
    if(adult)adult.getObjectByName('DressForm').material.color.set(inspect&&enabled?0xeeeae2:0xc9beb0);
    for(const [mesh,material] of originals)mesh.material=inspect&&enabled?surface:material;
    dirty=true;
  }
  function check(show,skeleton){
    inspect=show;bones=skeleton;
    visibility();
    if(helper)helper.visible=bones;
    shade(relief);pose(angles);
  }
  function measure(key){
    measureKey=key;dispose(measureLine);measureLine=null;dirty=true;
    const f=avatar?.userData.form;
    if(!f||!key)return;
    const pts=f.tape[key];
    const pair=pts?[...pts,pts[0]]:key==='height'?[new T.Vector3(-f.span-.02,0,0),new T.Vector3(-f.span-.02,f.H,0)]:
      key==='shoulder'?[-1,1].map(sign=>new T.Vector3(sign*f.S,f.shoulderY,.01)):
      ['UpperArmR','ForearmR','HandR'].map(n=>avatar.getObjectByName(n).getWorldPosition(new T.Vector3()));
    measureLine=new T.Line(new T.BufferGeometry().setFromPoints(pair),new T.LineBasicMaterial({color:0xb44527,depthTest:false}));
    measureLine.renderOrder=12;scene.add(measureLine);
  }
  function activate(model,reframe){
    if(avatar)avatar.visible=false;
    dispose(helper);avatar=model;
    if(model){
      model.visible=true;
      helper=new T.SkeletonHelper(model);
      if(model===doll){
        // Hem controls and the ground root are garment/scene guides, not legs.
        helper.bones=helper.bones.filter(b=>!b.name.startsWith('Hem')&&b.parent?.name!=='Root');
        helper.geometry.setDrawRange(0,2*helper.bones.filter(b=>b.parent?.isBone).length);
      }
      helper.material.vertexColors=false;
      helper.material.color.setHex(0x337e82);
      helper.material.depthTest=false;helper.renderOrder=10;scene.add(helper);
    }else helper=null;
    host.dataset.body=bodyType;
    if(model?.userData.form)angles=model.userData.form.rest.slice();
    check(inspect,bones);
    if(inspect)garment?.userData.bindCloth(model,true);
    measure(measureKey);
    if(reframe)fit();
  }
  async function setBody(kind){
    const seq=++revision;
    if(kind==='doll'){
      bodyType=kind;activate(doll,true);dispose(adult);adult=null;return {};
    }
    try{
      if(!bytes)bytes=fetch(new URL('./forms.bin?v=mixamo',import.meta.url),{signal}).then(r=>{
        if(!r.ok)throw Error('form');return r.arrayBuffer();
      });
      const data=await bytes;
      if(seq!==revision||signal.aborted)return;
      const previous=adult,reframe=kind!==bodyType;
      adult=createForm(data,kind);bodyType=kind;scene.add(adult);
      activate(adult,reframe);dispose(previous);return adult.userData.form;
    }catch(e){
      if(!signal.aborted){bytes=null;notice('成人体模加载失败，请重试',true);console.error(e)}
    }
  }
  new GLTFLoader().load('/experience/profile-granddaughter.glb',({scene:model})=>{
    if(signal.aborted){dispose(model);return}
    doll=model;
    bindDollPelvis(model);
    const skin=attachSmoothUnderbody(model);
    skinStaticArmMeshesToHost(skin,model);
    applyAvatarFlat(model);
    model.traverse(n=>{if(n.isMesh)originals.set(n,n.material)});
    lining=new T.Mesh(new T.CylinderGeometry(1,1,1,48,36),new T.MeshStandardMaterial({color:'#52686c',side:T.DoubleSide}));
    const pos=lining.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const y=1.005+pos.getY(i)*.91;
      const hips=hipBlend(y);
      const curve=x=>Math.sign(x)*Math.abs(x)**(2/hipPower(hips));
      pos.setXYZ(i,curve(pos.getX(i))*(.188+.074*hips),y,hipCentre(hips)+curve(pos.getZ(i))*(.138+.021*hips));
    }
    lining.geometry.computeVertexNormals();
    model.add(lining);
    scene.add(model);model.visible=bodyType==='doll';
    if(model.visible){activate(doll,false);onReady?.()}
  },undefined,()=>notice('体模未能加载，可继续编辑纸样',true));
  let wire=false,paused=false;
  function physics(action,value){
    if(action==='wire'){
      wire=value;
      for(const obj of extras.values())for(const m of obj.children)if(m.material)m.material.wireframe=wire;
    }
    if(action==='pause')paused=value;
    if(action==='wear'){
      garment.userData.wear?.(value);
      if(paused)garment.userData.reset();
    }
    if(action==='fasten'){
      garment.userData.fasten?.(value);
      if(paused)garment.userData.reset();
    }
    if(action==='reset')for(const obj of stack)obj.userData.reset();
    if(action==='stiffness')garment.userData.stiffness(value);
    highlight(active);
  }
  function highlight(id){
    active=id;
    for(const mesh of garment.children){
      mesh.material.emissive?.set(mesh.userData.index===id?0x163934:0);
      mesh.material.wireframe=wire;
      if(wire)mesh.material.color.set('#426064');
      else mesh.material.color.copy(mesh.userData.originalColor);
    }
    dirty=true;
  }
  function update(p){
    const next=assemble(p,avatar);next.userData.graph=p;next.visible=!inspect;
    if(lining)lining.visible=!inspect&&!p.toga&&!next.userData.gathered;
    for(const mesh of next.children)mesh.userData.originalColor=mesh.material.color.clone();
    dispose(garment);garment=next;scene.add(next);highlight(active);
  }
  // Keep the targets in screen space for touch, even at wide zoom.
  const handles=[];
  let start,drag;
  for(const [i,side] of ['L','R'].entries())for(const name of ['Hand','Forearm']){
    const el=document.createElement('button');
    el.className='fc-joint';
    const label=(i?'右':'左')+(name==='Hand'?'腕':'肘');
    el.title='拖动'+label+'调整抬臂';
    el.setAttribute('role','slider');
    el.setAttribute('aria-label',label+'抬臂');
    el.setAttribute('aria-valuemin','0');
    el.hidden=true;
    host.append(el);
    handles.push({el,i,side,name});
    const max=()=>avatar.userData.form?90:58;
    el.addEventListener('keydown',e=>{
      const change={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1}[e.key];
      if(!change&&!['Home','End'].includes(e.key))return;
      e.preventDefault();
      moveArm(i,T.MathUtils.clamp(change?angles[i]+change*(e.shiftKey?5:1):e.key==='Home'?0:max(),0,max()));
    },{signal});
    el.addEventListener('pointerdown',e=>{
      if(drag||e.button!==0||!avatar)return;
      e.stopPropagation();
      const joint=n=>avatar.getObjectByName(n+side).getWorldPosition(new T.Vector3());
      const pivot=joint('UpperArm'),end=joint(name),axis=end.clone().sub(pivot);
      const sign=i?1:-1;
      const angle=v=>Math.atan2(v.x*sign,-v.y)*180/Math.PI;
      const offset=angle(axis)-angles[i];
      const project=v=>v.clone().project(camera);
      const radius=Math.abs(project(pivot.clone().add(new T.Vector3(0,axis.length(),0))).y-project(pivot).y)*host.clientHeight/2;
      const front=new T.Vector3(0,0,1).applyQuaternion(camera.quaternion);
      const plane=new T.Plane(new T.Vector3(0,0,1),-end.z);
      const point=event=>{
        const r=host.getBoundingClientRect(),ray=new T.Raycaster();
        ray.setFromCamera({x:2*(event.clientX-r.left)/r.width-1,y:1-2*(event.clientY-r.top)/r.height},camera);
        return ray.ray.intersectPlane(plane,new T.Vector3());
      };
      const origin=point(e),initial=angles[i];
      el.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,move:event=>{
        const pos=point(event);
        let value=initial+(e.clientY-event.clientY)*max()/Math.max(40,radius);
        if(origin&&pos&&Math.abs(front.z)>.28){
          const v=pos.sub(origin).add(axis);
          v.x=sign*Math.max(0,v.x*sign);
          value=angle(v)-offset;
        }
        moveArm(i,Math.round(T.MathUtils.clamp(value,0,max())));
      }};
    },{signal});
    el.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)drag.move(e)},{signal});
    el.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null},{signal});
  }
  function projectArms(){
    for(const {el,i,side,name} of handles){
      const joint=avatar?.getObjectByName(name+side);
      el.hidden=!joint||(!bones&&name!=='Hand');
      if(el.hidden)continue;
      const p=joint.getWorldPosition(new T.Vector3()).project(camera);
      el.style.left=(p.x+1)*50+'%';el.style.top=(1-p.y)*50+'%';
      el.classList.toggle('visible',bones);
      el.setAttribute('aria-valuenow',angles[i]);
      el.setAttribute('aria-valuemax',avatar.userData.form?90:58);
    }
  }
  host.addEventListener('pointerdown',e=>start=e.target===renderer.domElement?[e.clientX,e.clientY]:null,{signal});
  host.addEventListener('pointerup',e=>{
    if(e.target!==renderer.domElement||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)return;
    start=null;
    const rect=host.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},camera);
    const hit=ray.intersectObjects(garment.children,false)[0];
    if(hit&&!inspect&&garment.visible)select(hit.object.userData.index);
  },{signal});
  controls.addEventListener('change',()=>dirty=true);
  function tick(now){
    const yaw=controls.getAzimuthalAngle(),delta=yaw-oldYaw;
    let moving=false;
    if(!paused&&!inspect&&host.clientWidth>0)for(let i=stack.length-1;i>=0;i--){
      const obj=stack[i];
      if(moving)obj.userData.wake?.();
      moving=obj.userData.advance?.((now-last)/1000,Math.atan2(Math.sin(delta),Math.cos(delta)))||moving;
    }
    if(dirty||moving)renderStack();
    if(dirty)projectArms();
    oldYaw=yaw;last=now;dirty=false;frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
    shade(false);surface.dispose();originals.clear();
    dispose(helper);dispose(measureLine);dispose(adult);dispose(doll);dispose(garment);extras.forEach(dispose);renderer.dispose();
  },{once:true});
  return {setLayers,layerParts,pose,highlight,update,fit,check,shade,physics,setBody,measure,get togaFit(){return garment?.userData.fit}};
}
