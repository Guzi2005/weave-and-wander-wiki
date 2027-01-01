import * as T from '../vendor/three/build/three.module.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {wearableGLB} from './garment-patterns-model.js';
import {plainApron,apronSettings} from './plain-apron.js';
import {rearPresets} from './rear-apron.js';

function editor(id,ref){
  const defaults=()=>apronSettings({apronStyle:id});
  const src='/assets/research/rear-aprons/'+ref.image+'.png';
  function page(){
    const trail=breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['围裙','#/asset/node-aprons'],['屁股帘','#/asset/node-rear-aprons'],ref.title);
    return `<article class="shell-band-page">${trail}
      <header class="ap-detail-heading"><h1>${ref.title}</h1>${nodeDownloads('data-apron-download')}</header>
      <div class="mp-asset-links"><a class="ap-bookmark-tag" href="#/asset/node-aprons">围裙</a>
      <a class="ap-bookmark-tag" href="#/asset/node-rear-aprons">屁股帘</a>
      ${ref.image==='anhui'?'<a class="ap-bookmark-tag" href="#/region/340000">安徽</a>':''}</div>
      <div class="shell-band-editor outfit-editor">
        <div class="ap-stage" data-apron-stage role="region" aria-label="屁股帘三维试穿"><span role="status">正在准备幼儿人台…</span></div>
        <div class="outfit-fields">
          <label>展示<select name="view"><option value="child">幼儿人台（86 cm）</option><option value="flat">平铺</option></select></label>
          <label>裙身色<input name="apronColor" type="color" value="${ref.color}"></label>
          <label>总长<input type="range" name="apronLength" min=".55" max="1.17" step=".01" value="1"><output></output></label>
          <label>展宽<input type="range" name="apronWidth" min=".55" max="1.45" step=".01" value="1"><output></output></label>
          <button type="button" data-reset>还原尺寸与颜色</button>
        </div>
      </div>
      <section data-ai-section="node-${id}:cut"><h2>形制与尺寸</h2><p>${ref.note}</p>
      <p>裙头贴腰压平，裙身垂在身后。平铺可看系带与裁片比例，试穿可转到侧面查看垂坠。</p></section>
      <section data-ai-section="node-${id}:reference"><h2>参考图</h2><p>${ref.source}</p>
      <a href="${src}" target="_blank" rel="noopener"><img loading="lazy" src="${src}" alt="${ref.title}参考图" style="max-width:100%;max-height:38rem"></a></section></article>`;
  }
  async function mount(root,signal){
    const stage=root.querySelector('[data-apron-stage]'),fields=root.querySelector('.outfit-fields');
    let bytes,createForm,mountViewer;
    try{
      [{mountViewer},{createForm},bytes]=await Promise.all([import('../viewer.js'),import('../experience/flat-cut/mannequin.js'),
        fetch(new URL('../experience/flat-cut/forms.bin?v=mixamo',import.meta.url),{signal}).then(r=>{if(!r.ok)throw Error('人台读取失败');return r.arrayBuffer()})]);
    }catch(e){if(!signal.aborted)stage.textContent='幼儿人台加载失败，请刷新重试';return}
    if(signal.aborted)return;
    let params=defaults(),viewer,model,piece,form;
    function update(){
      if(piece){
        model.remove(piece);
        piece.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
      }
      piece=plainApron(params,form);model.add(piece);viewer?.invalidate();
      for(const el of fields.querySelectorAll('input')){
        el.value=params[el.name];
        if(el.type==='range')el.nextElementSibling.value=(100*el.valueAsNumber*(el.name==='apronLength'?ref.length:ref.width)).toFixed(1)+' cm';
      }
    }
    function show(){
      viewer?.cleanup();stage.replaceChildren();
      const child=createForm(bytes,'toddler');form=child.userData.form;
      model=new T.Group();piece=null;
      if(!params.flat)model.add(child);
      update();
      viewer=mountViewer(stage,{root:stage,staticPose:true,physicalMaterials:true,allowStatic:true,initialYaw:180,
        portraitHeight:params.flat?.52:1.02,portraitMinWidth:params.flat?.52:.65,target:new T.Vector3(0,params.flat?.34:.43,0),
        createModel:()=>model,onFrame(dt,yaw,turn,motion){return !params.flat&&piece.userData.advance(dt,turn,motion.reset)}});
    }
    show();
    fields.oninput=({target:el})=>{
      if(el.name==='view'){params.flat=el.value==='flat';show();return}
      params[el.name]=el.type==='range'?el.valueAsNumber:el.value;update();
    };
    fields.querySelector('[data-reset]').onclick=()=>{params={...defaults(),flat:params.flat};update()};
    for(const link of root.querySelectorAll('[data-apron-download]'))link.onclick=e=>{
      e.preventDefault();
      const ext=link.dataset.apronDownload;
      const data=ext==='glb'?wearableGLB(piece,id,params):JSON.stringify({schema:'ww-node-recipe-v1',id,parameters:params},null,2);
      const a=document.createElement('a');a.download=id+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    };
    signal.addEventListener('abort',()=>viewer?.cleanup(),{once:true});
  }
  return {page,mount,ownSources:true};
}
export const rearEditors=Object.entries(rearPresets).map(([id,ref])=>[id,editor(id,ref)]);
