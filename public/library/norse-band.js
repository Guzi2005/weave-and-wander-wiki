import {recipeMenu,bindRecipe} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {placementControls,mountPlacement} from './braid-position-ui.js';
import {coordinatesFromHeadLocal,placementMatrix} from './braid-placement.js';
import {buildNorseBand,scarfFabrics} from './norse-band-model.js';
import * as T from '../vendor/three/build/three.module.js';

export function norsePage(){
  const fabrics=Object.entries(scarfFabrics).map(([key,fabric])=>`<option value="${key}">${fabric.name}</option>`).join('');
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['头带与发带','#/asset/node-headbands'],'诺斯头环')}
  <header class="ap-detail-heading"><h1>诺斯头环</h1>${recipeMenu()}</header><div class="shell-band-editor"><div class="ap-stage" data-portrait></div><div class="headwear-frame" aria-hidden="true"></div>
  <fieldset><legend>头巾与头环</legend><label>头巾颜色 <input type="color" data-norse="color" value="#85b5c7"></label>
  <label>头巾材质 <select data-norse="fabric">${fabrics}</select></label>
  <label>头巾尺寸 <input type="range" data-norse="size" min=".65" max="1.4" step=".05" value="1"><output>1×</output></label>
  ${placementControls('佩戴位置', '')}</fieldset></div><template data-source-site><div class="rm-toc-site node-photos"><small>参考照片</small><div>${['蓝色头巾','白色头巾'].map((label,i)=>{
    const src='/assets/node-styles/norse-reference-'+(i+2)+'.webp';
    return `<a href="${src}" target="_blank" rel="noopener"><img src="${src}" loading="lazy" alt="${label}上的串接金属头环"></a>`;
  }).join('')}</div></div></template></article>`;
}

export async function mountNorse(root,signal){
  const stage=root.querySelector('[data-portrait]');
  const params={color:'#85b5c7',fabric:'wool',size:1};
  let head,accessory,viewer;
  function place(){
    if(!accessory)return;
    placementMatrix({style:'shell',...placement.parameters()}).decompose(accessory.position,accessory.quaternion,accessory.scale);
    viewer?.invalidate();
  }
  const placement=mountPlacement(root,signal,place);
  placement.reset('shell');
  bindRecipe(root,signal,()=>({id:'norse-band',parameters:{...params,...placement.parameters()}}));
  function release(){
    if(!accessory)return;
    const materials=new Set();
    accessory.removeFromParent();
    accessory.traverse(mesh=>{if(mesh.isMesh){mesh.dispose?.();mesh.geometry.dispose();materials.add(mesh.material);}});
    for(const material of materials)material.dispose();
    accessory=null;
  }
  function rebuild(){
    if(!head)return;
    release();accessory=buildNorseBand(params);head.add(accessory);place();
  }
  root.addEventListener('input',event=>{
    const field=event.target,key=field.dataset.norse;
    if(!key)return;
    params[key]=key==='size'?field.valueAsNumber:field.value;
    if(key==='size')field.nextElementSibling.value=field.value+'×';
    rebuild();
  },{signal});
  try{
    const {mountViewer}=await import('../viewer.js');
    if(signal.aborted)return;
    viewer=mountViewer(stage,{root:stage,modelUrl:'/experience/profile-granddaughter.glb',staticPose:true,
      portraitArea:root.querySelector('.headwear-frame'),
      initialYaw:25,portraitHeight:1.3,portraitMinWidth:1.04,target:new T.Vector3(0,2.15,0),
      prepareModel(model){
        const hw=model.getObjectByName('headwear');if(hw)hw.visible=false;
        model.traverse(n=>{if(n.isMesh&&/^(LowBun\d*|_MeshInstance3D_8)$/.test(n.name))n.visible=false;});
        head=model.getObjectByName('Head');
        const sky=new T.HemisphereLight(0xfff7df,0x847b76,1.7);
        const key=new T.DirectionalLight(0xffedcf,2.1);
        key.position.set(1.2,4,2);model.add(sky,key);rebuild();
      },
      onFrame:(dt,yaw,turn,{reset})=>accessory?.userData.advanceCloth(dt,turn,reset),
      pickSurface:{armed:()=>stage.dataset.pickHead==='true',targets:['Head2','HairCap'],
        accept(model,point){
          const detail=coordinatesFromHeadLocal(head.worldToLocal(point.clone()));
          if(detail.elevation>=-25)stage.dispatchEvent(new CustomEvent('braid-attachment-pick',{detail}));
        }},
      onError:error=>{stage.textContent='预览加载失败：'+error.message;}
    });
    signal.addEventListener('abort',()=>{release();viewer.cleanup();},{once:true});
  }catch(error){if(!signal.aborted)stage.textContent='预览加载失败：'+error.message;}
}
