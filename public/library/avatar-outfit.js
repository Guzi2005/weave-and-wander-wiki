import {waistTieGeometry} from './tied-strip.js';
import {makeSockPair} from './avatar-tailoring.js';
import * as T from '../vendor/three/build/three.module.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';

const slots=['top','bottom','shoes'];
const basic={top:'shirt',bottom:'trousers',shoes:'basic_shoes'};

// Multi-primitive GLTF nodes become Groups. Labels on the exported parent
// distinguish clothing from skin, joints, hair and expressions.
function fileFor(slot,choice){
  if(!choice||choice==='default')return null;
  if(choice==='mosuo')return 'mosuo_ensemble';
  if(choice==='lhasa')return 'lhasa_bola';
  if(choice==='ukrainian')return 'ukrainian_ensemble';
  return choice==='basic'?basic[slot]:null;
}
function underShoe(mesh){return /^(FlatSole|ShoeUpper|InstepStrap)/.test(mesh.name);}
const nativeTop=/^(TailoredShell|StandingCollar|CuffBinding\d*|CuffThickness\d*|SleeveLining\d*|Petal\d+|FlowerCenter|Button\d+)$/;
const nativeBottom=/^(LongSkirt|HemRibbon|FineHemRibbon|WaistRibbon)$/;
function garmentSlot(node,source){
  if(source==='native'){
    if(nativeTop.test(node.name))return 'top';
    if(nativeBottom.test(node.name))return 'bottom';
  }
  for(let part=node;part;part=part.parent){
    const name=part.name;
    if(/^shoe[LR]$/.test(name))return 'shoes';
    if(source==='native'){
      if(name==='garment')return 'top';
      if(name==='skirt')return 'bottom';
    }
    if(source==='mosuo'||source==='native'){
      if(/^Mosuo(?:MagentaEdgedInsole|InsoleBinding)/.test(name))return 'shoes';
      if(/^Mosuo(?:PleatedSkirt|RaisedRedHemStripe|BroadWaistSash|SashWovenLine)/.test(name))return 'bottom';
      if(/^Mosuo(?:Blouse|Cuff|StandingCollar|Collar|OverlappingLapel)/.test(name))return 'top';
    }else{
      if(/^Ukr(?:Underskirt|Overskirt|Apron|Sash|Tassel)/.test(name))return 'bottom';
      if(/^Ukr(?:Shirt|Cuffs|NeckBow|Beads)/.test(name))return 'top';
    }
  }
  return null;
}

function tintable(source,styleMaterial,twist){
  const mat=new T.MeshBasicMaterial({
    color:source.color,map:source.map,alphaMap:source.alphaMap,
    opacity:source.opacity,transparent:source.transparent,alphaTest:source.alphaTest,
    side:source.side,vertexColors:source.vertexColors,depthWrite:source.depthWrite
  });
  styleMaterial(mat);
  const style=mat.onBeforeCompile;
  const weight={value:0},tint={value:new T.Color()};
  mat.onBeforeCompile=function(shader,renderer){
    style.call(this,shader,renderer);
    if(twist){
      shader.uniforms.skirtAngle=twist;
      shader.vertexShader='uniform float skirtAngle;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        float lag=skirtAngle*(1.-smoothstep(.28,1.42,position.y));
        transformed.xz=mat2(cos(lag),-sin(lag),sin(lag),cos(lag))*transformed.xz;
        #include <project_vertex>`);
    }
    shader.uniforms.outfitTint=tint;
    shader.uniforms.outfitTintWeight=weight;
    shader.fragmentShader='uniform vec3 outfitTint;\nuniform float outfitTintWeight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float value = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b);
      diffuseColor.rgb = mix(diffuseColor.rgb, outfitTint * (.2 + .8 * sqrt(value)), outfitTintWeight);`);
  };
  mat.customProgramCacheKey=()=>twist?'outfit-skirt':'outfit-cloth';
  return {mat,apply(color){
    weight.value=/^#[0-9a-f]{6}$/i.test(color)?1:0;
    if(weight.value)tint.value.set(color);
  }};
}
function resources(scene){
  const disposable=new Set(),bitmaps=new Set();
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    disposable.add(mesh.geometry);
    if(mesh.skeleton)disposable.add(mesh.skeleton);
    for(const mat of [].concat(mesh.material)){
      disposable.add(mat);
      for(const value of Object.values(mat))if(value?.isTexture){
        disposable.add(value);
        if(value.source?.data?.close)bitmaps.add(value.source.data);
      }
    }
  });
  return ()=>{disposable.forEach(x=>x.dispose());bitmaps.forEach(x=>x.close());};
}

export function createAvatarOutfit(model,{styleMaterial=()=>{},invalidate=()=>{},onError=()=>{}}={}){
  const wardrobe=new T.Group();
  wardrobe.name='AvatarOutfit';
  const materials=[],originals=[],loaded=new Map(),loading=new Map(),loaders=new Set();
  const native={top:[],bottom:[],shoes:[]};
  let desired={},disposed=false;
  const socks=makeSockPair(styleMaterial),legShell=[],shifted=[],skirtAngle={value:0};
  let velocity=0;
  wardrobe.add(socks.group);socks.update('none');
  function styleMesh(mesh,twist){
    const dyed=[].concat(mesh.material).map(mat=>tintable(mat,styleMaterial,twist));
    materials.push(...dyed);
    mesh.material=Array.isArray(mesh.material)?dyed.map(d=>d.mat):dyed[0].mat;
    return {mesh,visible:mesh.visible,dyed};
  }
  model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(/^(Calf|PreviewThigh|LegMannequin)\d*$/.test(mesh.name))legShell.push({mesh,visible:mesh.visible});
    const slot=garmentSlot(mesh,'native');
    if(!slot)return;
    originals.push({mesh,material:mesh.material,visible:mesh.visible});
    native[slot].push(styleMesh(mesh));
  });
  model.add(wardrobe);

  let belt,beltKey;
  function paint(){
    const style=desired.waistKnot;
    const key=style+':'+desired.bottom;
    if(key!==beltKey){
      if(belt){belt.removeFromParent();belt.geometry.dispose();belt.material.dispose();belt=null;}
      if(style==='bow'||style==='single-loop'){
        const material=new T.MeshBasicMaterial({side:T.DoubleSide});
        styleMaterial(material);
        belt=new T.Mesh(waistTieGeometry(style,desired.bottom),material);
        wardrobe.add(belt);
      }
      beltKey=key;
    }
    if(belt)belt.material.color.set(desired.waistColor||'#9c453d');
    for(const slot of slots){
      const file=fileFor(slot,desired[slot]);
      // Keep the original garment visible while the requested asset loads.
      const active=loaded.has(file)?file:null;
      for(const part of native[slot]){
        part.mesh.visible=!active&&part.visible;
        for(const dye of part.dyed)dye.apply(desired[slot+'Color']);
      }
      for(const [name,asset] of loaded)for(const part of asset.groups[slot]){
        const sock=name==='ukrainian_ensemble'&&/^(WhiteSockInstep|UkrStockings)/.test(part.mesh.name);
        part.mesh.visible=name===active&&part.visible&&!(sock&&desired.sockLength!=='default');
        if(part.mesh.visible)for(const dye of part.dyed)dye.apply(sock?desired.sockColor:desired[slot+'Color']);
      }
    }
    const trousers=desired.bottom==='basic'&&loaded.has('trousers');
    for(const p of legShell)p.mesh.visible=p.visible&&!trousers;
    socks.update(desired.sockLength,desired.sockColor,trousers,desired.skinColor);
    invalidate();
  }
  async function load(file){
    const manager=new T.LoadingManager();
    loaders.add(manager);
    try{
      const gltf=await new GLTFLoader(manager).loadAsync('/assets/models/'+file+'.glb');
      const release=resources(gltf.scene);
      if(disposed){release();return;}
      const groups={top:[],bottom:[],shoes:[]},excluded=[];
      gltf.scene.traverse(mesh=>{
        if(!mesh.isMesh)return;
        let slot=file==='ukrainian_ensemble'?garmentSlot(mesh,'ukrainian'):file==='mosuo_ensemble'?garmentSlot(mesh,'mosuo'):slots.find(s=>basic[s]===file);
        if(file==='lhasa_bola')slot=mesh.name.startsWith('LhasaShirt')?'top':'bottom';
        if(file==='ukrainian_ensemble'){
          if(mesh.name==='UkrStockings')slot='shoes';
          if(slot==='shoes'&&(underShoe(mesh)||mesh.name.startsWith('WhiteSockInstep')))mesh.geometry.translate(0,0,-.025);
        }
        if(file==='mosuo_ensemble'&&slot==='shoes'&&underShoe(mesh))mesh.geometry.translate(0,0,-.025);
        if(slot)groups[slot].push(styleMesh(mesh,file==='ukrainian_ensemble'&&/^Ukr(?:Underskirt|Overskirt|Apron)/.test(mesh.name)?skirtAngle:null));
        else excluded.push(mesh);
      });
      // Retain the donor rig in its bind pose; the game exports garments in
      // shared model coordinates. No donor mannequin is added to the preview.
      for(const mesh of excluded)mesh.removeFromParent();
      wardrobe.add(gltf.scene);
      loaded.set(file,{scene:gltf.scene,groups,release});
      paint();
    }catch(error){if(!disposed)onError(error);}
    finally{loaders.delete(manager);loading.delete(file);}
  }
  return {
    get skirtTwist(){return skirtAngle.value;},
    update(appearance={}){
      if(disposed)return;
      const state=Object.fromEntries(slots.flatMap(s=>[[s,appearance?.[s]||'default'],[s+'Color',appearance?.[s+'Color']||null]]));
      state.skinColor=appearance?.skinColor||null;state.sockLength=appearance?.sockLength||'default';state.sockColor=appearance?.sockColor||null;
      if(Object.keys(state).every(k=>state[k]===desired[k]))return;
      desired=state;
      for(const slot of slots){
        const file=fileFor(slot,state[slot]);
        if(file&&!loaded.has(file)&&!loading.has(file))loading.set(file,load(file));
      }
      paint();
    },
    advance(dt,yaw,spin){
      if(disposed||desired.bottom!=='ukrainian'||!loaded.has('ukrainian_ensemble')){
        velocity=0;skirtAngle.value=0;return false;
      }
      const turn=Math.atan2(Math.sin(spin||0),Math.cos(spin||0));
      if(!turn&&!velocity&&!skirtAngle.value)return false;
      const step=Math.min(Math.max(dt,0),.04);
      velocity=velocity*Math.exp(-8*step)-skirtAngle.value*44*step-turn*4;
      skirtAngle.value=T.MathUtils.clamp(skirtAngle.value+velocity*step,-.24,.24);
      if(Math.abs(velocity)+Math.abs(skirtAngle.value)<.0001){velocity=0;skirtAngle.value=0;}
      return true;
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      for(const manager of loaders)manager.abort?.();
      wardrobe.removeFromParent();
      socks.dispose();
      if(belt){belt.geometry.dispose();belt.material.dispose();}
      for(const p of shifted){p.mesh.geometry.dispose();p.mesh.geometry=p.original;}
      for(const p of legShell)p.mesh.visible=p.visible;
      for(const {mesh,material,visible} of originals){mesh.material=material;mesh.visible=visible;}
      for(const entry of materials)entry.mat.dispose();
      for(const asset of loaded.values())asset.release();
      loaded.clear();loading.clear();
    }
  };
}
