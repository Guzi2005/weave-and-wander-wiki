import * as T from '../../vendor/three/build/three.module.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from '../../library/preview-orbit.js';
import {attachSmoothUnderbody} from '../../library/garment-patterns-model.js';
import {skinStaticArmMeshesToHost} from '../../library/umbrella-hold.js';
import {poseBlouseArm} from '../../library/shoulder-motion.js';
import {applyAvatarFlat} from '../../library/avatar-flat.js';
import {createForm,bindDollPelvis,relaxWrist} from './mannequin.js';
import {dollPiece,syncDollHead,formHats} from './doll-outfit.js';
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

import {jointControls,legEnvelope} from './joint-controls.js';

// Leave a symmetric margin for the top and bottom toolbars without shifting the orbit pivot.
export function framingHeight(form,angles,w,h,margin){
  const height=form?.H??2.54;
  const reach=form?Math.max(form.span,form.S+(form.arm+.20)*Math.sin(Math.max(...angles)*Math.PI/180))+.085:1.06;
  const visible=Math.max(h*.47,h-2*margin);
  return Math.max(height*.63,height*.55*h/visible,reach*h/w);
}

export function preview(host,signal,select,notice,onReady){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.02,50);
  let renderer;
  try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}
  catch{renderer=new T.WebGLRenderer({alpha:true,antialias:false})}
  renderer.domElement.addEventListener('webglcontextrestored',()=>{dirty=true},{signal});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  host.append(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=true;controls.zoomToCursor=true;
  let homeDistance=0;
  controls.minPolarAngle=.46;controls.maxPolarAngle=2.6;
  const sun=new T.DirectionalLight('#fff8ef',1.7);
  sun.position.set(3,5,4);
  scene.add(sun,new T.HemisphereLight(0xffffff,0xe5ded3,1.65));
  let avatar,garment,lining,helper,inspect=false,bones=false,angles=[0,0],active='',last=0,frame=0,dirty=true,oldYaw=0;
  let doll,adult,bytes,heads,revision=0,measureLine,measureKey,bodyType='doll';
  const extras=new Map();
  let stack=[],hidden=new Set();
  const layerParts=()=>({current:garment,...Object.fromEntries(extras)});
  const bottom=m=>m.userData.gathered||m.userData.graph.slot==='bottom';
  const available=g=>!g.slot||bodyType==='doll'||g.slot==='hat'&&formHats.has(g.style);
  const footwear=[];
  function visibility(){
    const parts=layerParts();
    for(const [id,group] of Object.entries(parts))if(group)group.visible=!inspect&&!hidden.has(id)&&available(group.userData.graph);
    const visible=slot=>Object.values(parts).find(m=>m?.visible&&m.userData.graph.slot===slot);
    if(doll)syncDollHead(doll,visible('hat'),visible('braidStyle')?.children[0]);
    for(const [shoe,on] of footwear)shoe.visible=on&&!visible('shoes');
    if(lining&&host.classList.contains('at-live')){
      lining.material.color.set('#522932');lining.material.opacity=1;lining.material.depthWrite=true;
    }
    if(lining)lining.visible=!inspect&&!Object.values(parts).some(m=>m?.visible&&(m.userData.fit||m.userData.gathered||m.userData.graph?.slot==='bottom'));
    dirty=true;
  }
  function setLayers(items,kind,adapt,order,off){
    const key=kind+adapt;
    for(const [id,obj] of extras)if(!items.has(id)||obj.userData.sizeKey!==key||obj.userData.host!==avatar||obj.userData.recipe!==(items.get(id)?.apron??items.get(id)?.version)){
      dispose(obj);extras.delete(id);
    }
    for(const [id,g] of items)if(!extras.has(id)){
      let obj;
      if(g.apron)obj=plainApron(g.apron,avatar?.userData.form);
      else if(g.slot){
        obj=new T.Group();
        if(avatar&&available(g)){
          const piece=['top','bottom'].includes(g.slot)?extraPiece(avatar,g.slot,g.style,g.style==='pleated'?g.tint:undefined,false,{pleatedPreset:g.pleatedPreset}):dollPiece(avatar,g.slot,g.style);
          if(!piece)throw Error('未知衣橱款式 '+g.style);
          if(g.style==='pleated')piece.group.position.y=1.52-1.31;
          if(g.tint&&g.style!=='pleated')piece.group.traverse(m=>{
            if(!m.isMesh)return;
            for(const mat of [].concat(m.material))mat.color?.lerp(new T.Color(g.tint),.6);
          });
          obj.add(piece.group);obj.userData.advance=piece.advance;
          obj.userData.release=piece.dispose;
        }
        obj.userData.bindCloth=()=>{};obj.userData.reset=()=>obj.userData.advance?.(0,0,true);
      }else obj=assemble(adapt?fitGraph(g,kind):g,avatar);
      obj.userData.host=avatar;obj.userData.recipe=g.apron??g.version;
      for(const m of obj.children)if(m.material)m.material.wireframe=wire;
      obj.userData.sizeKey=key;obj.userData.graph=g;
      obj.userData.bindCloth(avatar,true);
      extras.set(id,obj);scene.add(obj);
    }
    hidden=off;
    const parts=layerParts();
    legs=null;
    visibility();
    stack=order.filter(id=>!off.has(id)&&parts[id]&&available(parts[id].userData.graph)).map(id=>parts[id]);
    if(avatar===doll&&doll)pose(angles);
    else if(avatar)for(const obj of stack)obj.userData.bindCloth(avatar,paused);
    for(const obj of stack)if(obj.userData.graph.apron){
      // A loose shirt above the skirt also supports the apron. Ignore
      // tucked panels below a waistband and detached sleeves.
      const inside=stack.slice(stack.indexOf(obj)+1);
      const under=inside.flatMap((m,i)=>{
        const graph=m.userData.graph;
        if(bottom(m))return [m];
        if(inside.slice(0,i).some(bottom))return [];
        if(graph.apron)return [m];
        if(graph.slot==='top')return [m];
        return m.children.filter(mesh=>graph.pieces?.[mesh.userData.index]?.place===(obj.userData.graph.apron.apronStyle?'back':'front'));
      });
      obj.userData.support(under,scene);
    }
  }
  // Keep the simulated positions intact. Project overlapping body panels
  // for this frame only, leaving sleeves and the editable cut untouched.
  const buffers=new WeakMap();
  let legs;
  renderer.localClippingEnabled=true;
  function renderStack(advance){
    const draw=()=>{
      advance();
      renderer.render(scene,camera);
    };
    const cloth=stack.filter(m=>!m.userData.graph.slot||['top','bottom'].includes(m.userData.graph.slot));
    if(inspect||!cloth.length||cloth.length===1&&!bottom(cloth[0])&&!cloth[0].userData.graph.apron)return draw();
    const form=avatar?.userData.form,waist=form?.waistY??(form?form.H*.611:1.52);
    const saved=[],v=new T.Vector3();
    const skirt=stack.findIndex(bottom);
    const center=skirt<0?0:stack[skirt].position.z;
    if((skirt>=0||stack.some(m=>m.userData.graph.apron))&&(form||joints.legsMoved()))legs??=legEnvelope(avatar,waist,center);
    const facing=stack[skirt]?.userData.gathered?stack[skirt].children.at(-1):null;
    const lip=facing?facing.geometry.attributes.position.getY(0)*stack[skirt].scale.y+stack[skirt].position.y:waist;
    const clips=[],cutPlane=new T.Plane(new T.Vector3(0,1,0),-lip+.08);
    // In each height / azimuth cell record the outermost cloth that has
    // already been fitted. Walk inside out and keep the two surfaces apart.
    const rows=100,cols=72,levels=new Float32Array(rows*cols);
    const cell=(y,x,z)=>Math.floor(y/(form?.H??2.6)*rows)*cols+Math.floor((Math.atan2(x,z)/(2*Math.PI)+1)%1*cols);
    // Dilate once per layer, then interpolate instead of snapping the
    // outer garment to discrete angular bins.
    const contactGrid=new Float32Array(rows*cols);
    const envelope=(row,col)=>contactGrid[row*cols+col%cols]||0;
    for(let i=stack.length-1;i>=0;i--){
      const obj=stack[i];
      if(!cloth.includes(obj))continue;
      obj.updateMatrixWorld(true);
      const apron=obj.userData.graph.apron;
      const lower=bottom(obj);
      const tuck=skirt>=0&&i>skirt&&!lower&&!apron;
      const over=skirt>i&&!lower&&!apron;
      if(stack.length===1&&!form&&!legs)continue;
      // Fabric tucked into the innermost waistband cannot push its rim
      // outward through the contact kernel from above.
      if(lower&&!stack.slice(i+1).some(bottom))levels.fill(0);
      contactGrid.fill(0);
      for(let k=0;k<levels.length;k++){
        if(!levels[k])continue;
        for(let n=-2;n<=2;n++){
          const row=(Math.floor(k/cols)+n)*cols;
          if(row<0||row>=levels.length)continue;
          for(let d=-1;d<=1;d++){
            const index=row+(k+d+cols)%cols;
            contactGrid[index]=Math.max(contactGrid[index],levels[k]-.005*Math.abs(n));
          }
        }
      }
      const next=levels.slice();
      const meshes=[];
      obj.traverseVisible(mesh=>{
        if(!mesh.isMesh||mesh.isInstancedMesh)return;
        const piece=obj.userData.graph.pieces?.[mesh.userData.index];
        if(lower||apron||obj.userData.graph.slot==='top'||['front','back'].includes(piece?.place))meshes.push(mesh);
      });
      for(const mesh of meshes){
        const ribbon=mesh.name==='Applied ribbon';
        if(mesh.isSkinnedMesh)mesh.skeleton.update();
        if(tuck&&!apron){
          for(const mat of [].concat(mesh.material)){
            clips.push(mat);
            mat.clippingPlanes=[cutPlane];
          }
        }
        const a=mesh.geometry.attributes.position,inv=mesh.matrixWorld.clone().invert();
        if(!buffers.has(a))buffers.set(a,a.array.slice());
        const buf=buffers.get(a);buf.set(a.array);saved.push([a,buf]);
        for(let j=0;j<a.count;j++){
          if(mesh.isSkinnedMesh)mesh.getVertexPosition(j,v);else v.fromBufferAttribute(a,j);
          v.applyMatrix4(mesh.matrixWorld);
          const ox=v.x,oz=v.z,oy=v.y;
          if(legs&&(lower||apron))v.y+=legs.lift(v);
          if(mesh.geometry.userData.armhole?.[j]||(obj.userData.graph.slot==='top'&&Math.abs(ox)>.38))continue;
          const below=waist-v.y;
          let scale=1;
          if(!apron&&(tuck||over)){
            const contact=T.MathUtils.smoothstep(lip-v.y,-.032,.004);
            const row=form?.profile[T.MathUtils.clamp(Math.round(100*v.y/form.H),0,61)];
            const x=row?.rx??.195+.065*hipBlend(v.y),z=row?.rz??.152+.02*hipBlend(v.y);
            const r=Math.hypot(v.x/x,(v.z-center)/z);
            if(tuck)scale*=1-contact*Math.max(0,1-.975/(r||1));
            else if(r>.2)scale+=contact*Math.max(0,(1.08+T.MathUtils.smoothstep(below,0,.32)*.55)/r-1);
          }
          v.x*=scale;v.z=center+(v.z-center)*scale;
          const c=cell(v.y,v.x,v.z-center),r=Math.hypot(v.x,v.z-center);
          if((!tuck||v.y>lip+.055)&&r>.005&&c>=0&&c<levels.length){
            const fy=v.y/(form?.H??2.6)*rows-.5,fa=(Math.atan2(v.x,v.z-center)/(2*Math.PI)+1)*cols-.5;
            const y0=Math.floor(fy),a0=Math.floor(fa);
            const mix=T.MathUtils.lerp;
            const inner=mix(
              mix(envelope(y0,a0),envelope(y0,a0+1),fa-a0),
              mix(envelope(y0+1,a0),envelope(y0+1,a0+1),fa-a0),fy-y0);
            let radius=inner?inner+(apron ? .016 : ribbon ? .015 : .009):0;
            if(legs&&(lower||apron))radius=Math.max(radius,legs(v)+(apron ? .012 : 0));
            if(form&&obj.userData.gathered&&below>.01){
              const t=T.MathUtils.clamp(Math.round(v.y/form.H*100),0,61);
              const {rx,rz,z}=form.profile[t];
              const limit=below>.055?((v.x/rx)**4+((v.z-z)/rz)**4)**.25:Math.hypot(v.x/rx,(v.z-z)/rz);
              if(limit>0&&limit<1){
                v.x/=limit;v.z=z+(v.z-z)/limit;
              }
            }
            if(apron){
              // Keep the cut width and pinned X. Resolve depth against the
              // already fitted layers, including the moving pleat crests.
              const side=apron.apronStyle?-1:1;
              if(!apron.apronStyle||v.z<center)v.z=center+side*Math.max(side*(v.z-center),Math.sqrt(Math.max(0,radius*radius-v.x*v.x)));
            }else{
              const k=Math.max(1,radius/Math.hypot(v.x,v.z-center));
              v.x*=k;v.z=center+(v.z-center)*k;
            }
            next[c]=Math.max(next[c],Math.hypot(v.x,v.z-center));
          }
          if(mesh.isSkinnedMesh){
            // Apply only the contact displacement in bind space. Do not
            // bake the live skeleton transform into the simulation buffer.
            const x=v.x-ox,y=v.y-oy,z=v.z-oz,m=inv.elements;
            a.setXYZ(j,a.getX(j)+m[0]*x+m[4]*y+m[8]*z,a.getY(j)+m[1]*x+m[5]*y+m[9]*z,a.getZ(j)+m[2]*x+m[6]*y+m[10]*z);
          }else{
            v.applyMatrix4(inv);a.setXYZ(j,v.x,v.y,v.z);
          }
        }
        a.needsUpdate=true;
      }
      levels.set(next);
    }
    draw();
    for(const mat of clips)mat.clippingPlanes=null;
    for(const [a,buf] of saved){a.array.set(buf);a.needsUpdate=true}
  }
  function fit(){
    const center=(avatar?.userData.form?.H??2.54)/2;
    controls.target.set(0,center,0);
    camera.position.set(0,center+.045,1);
    homeDistance=0;
    resize();
  }
  const poseBar=host.parentElement.querySelector('.fc-pose');
  const topBar=host.parentElement.querySelector('.fc-model-tools')||host.parentElement.querySelector('.fc-cloth');
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const form=avatar?.userData.form;
    const margin=Math.max(poseBar?.offsetHeight||0,topBar?.offsetHeight||0)+16;
    const y=framingHeight(form,angles,w,h,margin);
    // Fit the plane through the mannequin. Keep the user's orbit and relative dolly.
    const ratio=homeDistance?camera.position.distanceTo(controls.target)/homeDistance:1;
    homeDistance=y/Math.tan(T.MathUtils.degToRad(camera.fov*.5));
    camera.aspect=w/h;
    camera.far=Math.max(50,homeDistance*4);
    controls.minDistance=form?.38:Math.max(.9,homeDistance/4);
    controls.maxDistance=homeDistance/.7;
    camera.position.sub(controls.target).setLength(homeDistance*ratio).add(controls.target);
    camera.updateProjectionMatrix();
    controls.update();
    renderer.setSize(w,h);dirty=true;
  }
  const observer=new ResizeObserver(resize);
  for(const element of [host,poseBar,topBar])if(element)observer.observe(element);
  fit();
  function dispose(obj){
    obj?.userData.form?.appearance?.dispose?.();
    if(obj?.userData.release){obj.userData.release();obj.removeFromParent();return}
    obj?.traverse(n=>{if(obj.userData.gathered||obj.userData.paper||obj.userData.printed)n.material?.map?.dispose();n.geometry?.dispose();n.material?.dispose();n.skeleton?.dispose()});
    obj?.removeFromParent();
  }
  let poseChanged=false;
  function pose(values){
    poseChanged=true;
    legs=null;
    joints.restore();
    angles=values;
    if(!avatar)return;
    if(avatar.userData.form){
      avatar.userData.form.pose(angles,true);resize();
    }else for(const [i,side] of ['L','R'].entries()){
      // Leave room for the palm where the skirt reaches the resting hand.
      const clearance=inspect?0:Math.max(0,...stack.map(m=>m.userData.palmLift??0));
      poseBlouseArm(avatar,side,Math.max(angles[i],clearance));
      relaxWrist(avatar,side,angles[i],joints.followPalm);
    }
    joints.apply();
    avatar.updateMatrixWorld(true);
    avatar.userData.form?.updateContacts();
    if(!inspect)for(const obj of stack)obj.userData.bindCloth(avatar,paused);
    if(measureKey==='arm')measure('arm');
    dirty=true;
  }
  const surface=new T.MeshStandardMaterial({color:'#d4cbc1',side:T.DoubleSide,roughness:1});
  const originals=new Map();
  let relief=false;
  function shade(enabled){
    relief=enabled;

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
    dispose(helper);avatar=model;joints.bind(model,bodyType);
    if(model){
      model.visible=true;
      helper=new T.SkeletonHelper(model);
      if(model===doll){
        // Hem controls and the ground root are garment/scene guides, not legs.
        helper.bones=helper.bones.filter(b=>!b.name.startsWith('Hem')&&b.parent?.name!=='Root');
        helper.geometry.setDrawRange(0,2*helper.bones.filter(b=>b.parent?.isBone).length);
      }
      helper.material.vertexColors=false;
      helper.material.color.setHex(0xffffff);
      helper.material.depthTest=false;helper.renderOrder=10;scene.add(helper);
    }else helper=null;
    host.dataset.body=bodyType;
    if(model?.userData.form)angles=model.userData.form.rest.slice();
    check(inspect,bones);
    if(inspect)garment?.userData.bindCloth(model,true);
    measure(measureKey);
    if(reframe)fit();
  }
  async function setBody(kind,requested){
    const seq=++revision;
    if(kind==='doll'){
      bodyType=kind;activate(doll,true);dispose(adult);adult=null;return {};
    }
    if(!['child','female','male'].includes(kind))return;
    try{
      if(!bytes)bytes=fetch(new URL('./forms.bin?v=school10',import.meta.url),{signal}).then(r=>{
        if(!r.ok)throw Error('form');return r.arrayBuffer();
      });
      heads??=fetch(new URL('./portrait/heads.bin',import.meta.url),{signal})
        .then(r=>{if(!r.ok)throw Error('portrait');return r.arrayBuffer()})
        .catch(()=>{heads=null;return null});
      const [data,assets]=await Promise.all([bytes,heads]);
      if(seq!==revision||signal.aborted)return;
      const previous=adult,reframe=kind!==bodyType;
      adult=createForm(data,kind,assets,()=>{dirty=true},requested);bodyType=kind;scene.add(adult);
      activate(adult,reframe);dispose(previous);return adult.userData.form;
    }catch(e){
      if(!signal.aborted){bytes=null;notice((kind==='child'?'儿童':'成人')+'体模加载失败，请重试',true);console.error(e)}
    }
  }
  new GLTFLoader().load('/experience/profile-granddaughter.glb',({scene:model})=>{
    if(signal.aborted){dispose(model);return}
    doll=model;
    bindDollPelvis(model);
    model.traverse(n=>{if(/^shoe[LR]$/.test(n.name))footwear.push([n,n.visible])});
    const skin=attachSmoothUnderbody(model);
    skinStaticArmMeshesToHost(skin,model);
    applyAvatarFlat(model);
    model.traverse(n=>{if(n.isMesh)originals.set(n,n.material)});
    // Open cloth shell. Keep the waist fixed when changing the hem.
    const fitting=host.classList.contains('at-live');
    const short=host.classList.contains('fl-short');
    const waistY=fitting?1.84:1.46,hemY=fitting?.79:.88;
    lining=new T.Mesh(new T.CylinderGeometry(1,1,1,48,28,true),new T.MeshStandardMaterial({
      color:'#52686c',side:T.DoubleSide,transparent:true,opacity:.58,depthWrite:false,roughness:1
    }));
    const pos=lining.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const y=T.MathUtils.lerp(hemY,waistY,pos.getY(i)+.5);
      const hips=hipBlend(y);
      const curve=x=>Math.sign(x)*Math.abs(x)**(2/hipPower(hips));
      // Stay inside the solver's hip envelope, including between simulation vertices.
      // The exposed underskirt of a short top needs ease over both thighs.
      const ease=short?T.MathUtils.smoothstep(1.44-y,0,.29):0;
      const rx=fitting?.179+.059*hips+.053*ease:.188+.074*hips;
      const rz=fitting?.133+.012*hips+.027*T.MathUtils.smoothstep(y,1.48,1.68)+.049*ease:.138+.021*hips;
      pos.setXYZ(i,curve(pos.getX(i))*rx,y,hipCentre(hips)+curve(pos.getZ(i))*rz);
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
    if(action==='reset'){
      for(const obj of stack)obj.userData.reset();
      avatar?.userData.form?.appearance?.resetHair();
    }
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
  function update(p,prints){
    legs=null;
    const next=assemble(p,avatar,prints);next.userData.printed=!!prints;next.userData.graph=p;next.visible=!inspect;
    visibility();
    for(const mesh of next.children)mesh.userData.originalColor=mesh.material.color.clone();
    dispose(garment);garment=next;scene.add(next);visibility();highlight(active);
  }
  // Keep the targets in screen space for touch, even at wide zoom.
  let start;
  const joints=jointControls(host,camera,signal,()=>pose(angles));
  host.addEventListener('pointerdown',e=>start=e.button===0&&e.isPrimary&&e.target===renderer.domElement?[e.clientX,e.clientY]:null,{signal});
  host.addEventListener('pointercancel',()=>{start=null},{signal});
  host.addEventListener('pointerup',e=>{
    if(e.target!==renderer.domElement||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)return;
    start=null;
    const rect=host.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},camera);
    const hit=ray.intersectObjects(garment.children,false)[0];
    if(hit&&!inspect&&garment.visible)select(hit.object.userData.index);
    else joints.deselect();
  },{signal});
  controls.addEventListener('change',()=>dirty=true);
  function tick(now){
    const yaw=controls.getAzimuthalAngle(),delta=yaw-oldYaw;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    let moving=false;
    if(!paused&&!inspect&&host.clientWidth>0)for(let i=stack.length-1;i>=0;i--){
      const obj=stack[i];
      if(moving)obj.userData.wake?.();
      moving=obj.userData.advance?.((now-last)/1000,turn)||moving;
    }
    if(dirty&&avatar){
      // Subpixel flyaways break up at 1x. Reserve supersampling for a
      // close portrait and limit the extra pixel cost on large displays.
      const native=Math.min(2,devicePixelRatio);
      const close=avatar.userData.form&&camera.position.distanceTo(controls.target)<1.65;
      const pixels=host.clientWidth*host.clientHeight;
      const ratio=close?Math.max(native,Math.min(2,Math.sqrt(2600000/Math.max(1,pixels)))):native;
      if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    }
    const apply=avatar?.userData.form?.appearance;
    const advance=()=>apply?.advanceHair(paused?0:(now-last)/1000,paused?0:turn,poseChanged,inspect?null:stack,moving||dirty);
    // Sample after cloth simulation and layer separation, before renderStack
    // restores the unprojected cloth buffers.
    if(dirty||moving||poseChanged)renderStack(advance);
    else if(!paused&&host.clientWidth>0&&advance())renderStack(()=>{});
    poseChanged=false;
    if(dirty)joints.project(bones);
    oldYaw=yaw;last=now;dirty=false;frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
    shade(false);surface.dispose();originals.clear();
    dispose(helper);dispose(measureLine);dispose(adult);dispose(doll);dispose(garment);extras.forEach(dispose);renderer.dispose();
  },{once:true});
  function appearance(look){
    avatar?.userData.form?.appearance?.(look);dirty=true;
  }
  function portraitView(){
    const f=avatar?.userData.form;
    if(!f)return;
    controls.target.set(0,f.H-.074,.035);
    camera.position.copy(controls.target).add(new T.Vector3(.11,.008,Math.max(1.08,.71/camera.aspect)));
    controls.update();dirty=true;
  }
  function refreshPrint(i){
    const map=garment?.children[i]?.material.map;
    if(map)map.needsUpdate=true;
    dirty=true;
  }
  return {refreshPrint,appearance,portraitView,setLayers,layerParts,pose,resetJoints:joints.reset,highlight,update,fit,check,shade,physics,setBody,measure,get togaFit(){return garment?.userData.fit}};
}
