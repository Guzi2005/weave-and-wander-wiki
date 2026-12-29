import {titleTags} from './title-tags.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {nodeDownloads,nodeActions,editorButton} from './asset-detail-ui.js';
import {referenceSkirt,parseSkirt,buildLayerMesh,paintLayer,exportSkirtSvg} from '../experience/skirt-model.js';
import {skirtSources} from '../experience/skirt-presets.js';

function page(){
  const s=referenceSkirt('meigu');
  return `<article class="shell-band-page yi-skirt">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['半身裙','#/asset/node-skirts'],'彝族百褶裙')}
    <header class="ap-detail-heading"><div><h1>彝族百褶裙</h1><div class="mp-asset-links">${titleTags([['四川','#/region/510000'],['凉山','#/region/513400'],['美姑','#/region/513436']])}</div></div>
      ${nodeActions(editorButton('skirt?preset=meigu','data-yi-open'),nodeDownloads('data-yi-file','',true))}</header>
    <div class="shell-band-editor outfit-editor">
      <div class="ap-stage" data-yi-stage></div>
      <div class="outfit-fields">
        <nav aria-label="展示方式">${[['fan','扇展'],['skirt','试穿'],['flat','平展']].map(([id,title])=>`<button data-yi-view="${id}" aria-pressed="${id==='fan'}">${title}</button>`).join('')}</nav>
        <div class="yi-bands">${s.layers.map((l,i)=>`<button data-yi-layer="${i}" aria-pressed="${i===1}"><canvas width="192" height="64"></canvas>${['裙腰','上段','中段','下摆'][i]}</button>`).join('')}</div>
        <label>高度占比<input type="range" data-yi="height" min="1" max="90" step=".1"><output></output></label>
        <label>褶数<input type="range" data-yi="pleats" min="0" max="160"><output></output></label>
        <label>褶尾放松<input type="range" data-yi="release" min="0" max="100"><output></output></label>
        <div class="yi-end"><button data-yi-reset>还原</button></div>
      </div>
    </div>
    <section class="ap-detail-section" data-ai-section="node-pleated-skirt:notes"><h2>彩裙（美姑）</h2>
      <p>据<a href="#/asset/${skirtSources.meigu.id}">《凉山彝族文物图谱·服装》第 21 页图版</a>复刻裙装单件。蓝色平腰接细褶，绿色中段褶距较宽，玫红裙摆缀两道黑边。裙长、腰围和褶数为试穿估算。</p>
    </section></article>`;
}

async function modelFile(design){
  const [T,{wearableGLB}]=await Promise.all([import('../vendor/three/build/three.module.js'),import('./garment-patterns-model.js')]);
  const group=new T.Group();
  design.layers.forEach((layer,i)=>{
    const {positions,uvs,indices}=buildLayerMesh(design,i),g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);
    const image=document.createElement('canvas');image.width=256;image.height=512;
    paintLayer(image.getContext('2d'),layer,image.width,image.height);
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map:new T.CanvasTexture(image),side:T.DoubleSide}));
    mesh.name='YiPleatedSkirt';group.add(mesh);
  });
  return wearableGLB(group,'pleated-skirt',design);
}
async function mount(root,signal){
  const {mountSkirtPreview}=await import('../experience/skirt-preview.js');
  if(signal.aborted)return;
  const panel=root.querySelector('.yi-skirt'),stage=panel.querySelector('[data-yi-stage]');
  let design=referenceSkirt('meigu'),index=1,frame;
  const view=mountSkirtPreview(stage,design);
  view.setView('fan');view.resetView();
  const open=panel.querySelector('[data-yi-open]');
  function sync(){
    const l=design.layers[index];
    for(const b of panel.querySelectorAll('[data-yi-layer]')){
      const i=Number(b.dataset.yiLayer),ctx=b.querySelector('canvas').getContext('2d');
      b.setAttribute('aria-pressed',i===index);paintLayer(ctx,design.layers[i],192,64);
    }
    for(const el of panel.querySelectorAll('[data-yi]')){
      const k=el.dataset.yi;
      el.value=l[k]??0;el.nextElementSibling.textContent=k==='pleats'?el.value:Number(el.value).toFixed(k==='height'?1:0)+'%';
      el.disabled=k==='release'&&!l.pleats;
    }
    const changes=design.layers.map(l=>[l.height,l.pleats,l.release??0]);
    open.href='#/experience/skirt?preset=meigu'+(JSON.stringify(design)===JSON.stringify(referenceSkirt('meigu'))?'':'&bands='+encodeURIComponent(JSON.stringify(changes)));
  }
  panel.addEventListener('input',e=>{
    const key=e.target.dataset.yi;if(!key)return;
    const l=design.layers[index],value=Number(e.target.value);
    if(key==='height'){
      const ratio=(97-value)/Math.max(.00001,97-l.height);
      for(const other of design.layers)if(other!==l)other.height=1+(other.height-1)*ratio;
    }
    l[key]=key==='pleats'&&value<8?(value>l.pleats?8:0):value;
    sync();cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>view.update(design));
  },{signal});
  stage.addEventListener('skirt-layer-pick',e=>{index=e.detail.index;sync()},{signal});
  panel.addEventListener('click',async e=>{
    const b=e.target.closest('button,a');if(!b)return;
    const {yiView,yiLayer,yiFile}=b.dataset;
    if(yiView){
      for(const el of panel.querySelectorAll('[data-yi-view]'))el.setAttribute('aria-pressed',b===el);
      view.setView(yiView);
    }
    if(yiLayer!==undefined){index=Number(yiLayer);sync()}
    if(b.hasAttribute('data-yi-reset')){design=referenceSkirt('meigu');view.update(design);view.resetView();sync()}
    if(yiFile){
      e.preventDefault();
      const snapshot=parseSkirt(design);
      const data=yiFile==='glb'?await modelFile(snapshot):yiFile==='svg'?exportSkirtSvg(snapshot):JSON.stringify(snapshot,null,2);
      if(signal.aborted)return;
      const a=document.createElement('a');
      a.download='美姑彩裙.'+yiFile;
      a.href=URL.createObjectURL(new Blob([data],{type:{glb:'model/gltf-binary',svg:'image/svg+xml',json:'application/json'}[yiFile]}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);b.closest('details').open=false;
    }
  },{signal});
  sync();signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);view.cleanup()},{once:true});
}
export const yiSkirtEditor={page,mount,recipe:{schema:'ww-layered-skirt',version:1,read:parseSkirt,write:parseSkirt}};
