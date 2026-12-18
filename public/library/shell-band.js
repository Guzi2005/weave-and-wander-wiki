import {recipeMenu,bindRecipe} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {mountPlacement,placementControls} from './braid-position-ui.js';
import {coordinatesFromHeadLocal,placementMatrix} from './braid-placement.js';

const dir='/assets/node-styles/';
const cover=dir+'shell-band.webp';
const source='https://www.xiaohongshu.com/discovery/item/6848f69d000000002102f809?source=webshare&xhsshare=pc_web&xsec_token=AB3-nZ4A9y31vRLzrDyjL9ejSa7IFscYWpgdJ3H-pXekg=&xsec_source=pc_share';

export function shellBandPage(){
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['绑带：头带，发带，腰带等','#/asset/node-headbands'],'海贝头圈')}
    <header class="ap-detail-heading"><h1>海贝头圈</h1>${recipeMenu()}</header><div class="mp-asset-links"><a class="ap-bookmark-tag ap-community-tag" href="#/ethnic/ethnic-06">苗族</a><span class="ap-bookmark-tag">平塘海葩苗（卡罗式）</span><a class="ap-bookmark-tag" href="#/region/522727106">甲茶镇</a></div>
    <div class="shell-band-editor"><div class="ap-stage" data-portrait></div><div class="headwear-frame" aria-hidden="true"></div><fieldset><legend>头圈参数</legend>
    <label>贝壳染色 <input type="color" data-shell="color" value="#f6eedf"></label>
    <label>贝壳大小 <input type="range" data-shell="size" min="0.7" max="1.4" step=".05" value="1"><output>1×</output></label>
    <label>层数 <input type="range" data-shell="layers" min="1" max="4" step="1" value="2"><output>2</output></label>
    ${placementControls('佩戴位置', '')}</fieldset></div>
    <template data-source-site><div class="rm-toc-site node-photos"><small>参考照片与出处</small><p><a href="${source}" target="_blank" rel="noreferrer">linman《贝壳的印记｜平塘海葩苗（卡罗式）》 · 小红书</a></p>
    <img src="${cover}" width="320" alt="两排浅色海贝从耳后斜绕向头顶"><img src="${dir}shell-band-qr.png" width="180" alt="小红书原帖二维码"></div></template></article>`;
}

export async function mountShellBand(root,signal){
  const stage=root.querySelector('[data-portrait]');
  try{
    const [{mountViewer},{buildShellBand},{Vector3}]=await Promise.all([import('../viewer.js'),import('./shell-band-model.js'),import('../vendor/three/build/three.module.js')]);
    if(signal.aborted)return;
    let head,band,viewer;
    const values={size:1,layers:2,color:'#f6eedf'};
    function place(){
      if(!band)return;
      placementMatrix({style:'shell',...placement.parameters()}).decompose(band.position,band.quaternion,band.scale);
      viewer?.invalidate();
    }
    const placement=mountPlacement(root,signal,place);
    placement.reset('shell');
    bindRecipe(root,signal,()=>({id:'shell-band',parameters:{...values,...placement.parameters()}}));
    function release(){
      if(!band)return;
      band.removeFromParent();
      const resources=new Set();
      band.traverse(mesh=>{if(mesh.isMesh){mesh.dispose?.();resources.add(mesh.geometry);for(const material of [].concat(mesh.material))resources.add(material);}});
      for(const resource of resources)resource.dispose();
      band=null;
    }
    function rebuild(){
      if(!head)return;
      release();band=buildShellBand(values);head.add(band);place();
    }
    root.addEventListener('input',event=>{
      const field=event.target,key=field.dataset.shell;
      if(!key)return;
      values[key]=key==='color'?field.value:field.valueAsNumber;
      if(field.nextElementSibling)field.nextElementSibling.value=field.value+(key==='size'?'×':'');
      rebuild();
    },{signal});
    viewer=mountViewer(stage,{root:stage,modelUrl:'/experience/profile-granddaughter.glb',staticPose:true,
      portraitArea:root.querySelector('.headwear-frame'),
      initialYaw:65,portraitHeight:1.02,portraitMinWidth:.98,target:new Vector3(0,2.26,0),
      prepareModel(model){const hw=model.getObjectByName('headwear');if(hw)hw.visible=false;model.traverse(n=>{if(n.isMesh&&/^(LowBun\d*|_MeshInstance3D_8)$/.test(n.name))n.visible=false;});head=model.getObjectByName('Head');rebuild();},
      pickSurface:{armed:()=>stage.dataset.pickHead==='true',targets:['Head2','HairCap'],
        accept(model,point){const detail=coordinatesFromHeadLocal(head.worldToLocal(point.clone()));
          if(detail.elevation>=-25)stage.dispatchEvent(new CustomEvent('braid-attachment-pick',{detail}));}},
      onError:error=>{stage.textContent='预览加载失败：'+error.message;}
    });
    signal.addEventListener('abort',()=>{release();viewer.cleanup();},{once:true});
  }catch(error){if(!signal.aborted)stage.textContent='预览加载失败：'+error.message;}
}
