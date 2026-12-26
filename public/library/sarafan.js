import {Vector3} from '../vendor/three/build/three.module.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {attachSmoothUnderbody} from './garment-patterns-model.js';
import {sarafanDefaults,sarafanSpecs,sarafanPresets,sarafanRecipe,sarafanDrawing,sarafanGLB,buildSarafan} from './sarafan-model.js';

export function sarafanPage(){
  return `<article class="shell-band-page toga-page sarafan-page">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['服装版型','#/asset/node-garment-patterns'],'萨拉凡')}
    <header class="ap-detail-heading"><div><h1>萨拉凡 <small lang="ru">Косоклинный сарафан</small></h1>
      <a href="#/assets?type=images&topic=stamps&dress=sarafan">服饰类别 · 萨拉凡</a></div>${nodeDownloads('data-sar-download','',true)}</header>
    <div class="shell-band-editor outfit-editor">
      <div class="ap-stage sar-stage" data-mode="both">
        <div data-sar-model></div><div data-sar-sheet></div>
      </div>
      <div class="outfit-fields">
        <div class="toga-steps">${[['both','联动'],['model','试穿'],['sheet','裁片']].map(([key,label])=>`<button data-sar-mode="${key}">${label}</button>`).join('')}</div>
        <div class="toga-looks">${sarafanPresets.map(({params:q,label},i)=>`<button data-sar-look="${i}"><i style="background:linear-gradient(115deg,${q.color} 58%,${q.trimColor} 58% 80%,${q.edge} 80%)"></i>${label}</button>`).join('')}</div>
        ${sarafanSpecs.map(([key,label,min,max,step])=>`<label>${label}<input type="range" data-sar-key="${key}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
        <div class="toga-colors">${[['color','裙身'],['trimColor','襟带'],['edge','缘边'],['shirt','内衫']].map(([key,label])=>`<label>${label}<input type="color" data-sar-key="${key}"></label>`).join('')}</div>
        <div class="toga-steps"><button data-sar-stripe>纵条</button><button data-sar-reset>重设</button></div>
      </div>
    </div>
    <section class="ap-detail-section" data-ai-section="node-sarafan:cut"><h2>斜楔与直幅</h2>
      <p>参考图标出两片前幅各 35.5 × 100 厘米，后幅 36 × 100 厘米。图上另有两条肩带、前后楔各两片。原图的馆藏编号尚未核实。</p>
      <p>复原时把楔片简化为等边长的扇形，两条直边都与裙长相等。底弧、肩带尺寸和襟宽为推定值。点击图中裁片可在裙身上对照位置，再点一次恢复布色。</p>
      <p>图纸按厘米输出净样，不含缝份。前中饰带叠在前幅上。试穿按本站人台调整比例，内衫只作搭配，不计入裁片。<a href="#/assets?type=images&topic=stamps&dress=sarafan">查阅实物、裁法与配色依据</a></p>
    </section></article>`;
}

export async function mountSarafan(root,signal){
  const panel=root.querySelector('.sarafan-page'),stage=panel.querySelector('.sar-stage');
  const sheet=stage.querySelector('[data-sar-sheet]'),host=stage.querySelector('[data-sar-model]');
  let p={...sarafanDefaults},active='',model,cloth,viewer,frame;
  function dispose(){
    cloth?.removeFromParent();
    cloth?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  }
  function rebuild(){
    if(!model)return;
    dispose();cloth=buildSarafan(p,active);model.add(cloth);viewer?.invalidate();
  }
  function sync(){
    for(const field of panel.querySelectorAll('[data-sar-key]')){
      field.value=p[field.dataset.sarKey];
      if(field.type==='range')field.nextElementSibling.textContent=field.value+' cm';
    }
    for(const btn of panel.querySelectorAll('[data-sar-mode]'))btn.setAttribute('aria-pressed',btn.dataset.sarMode===stage.dataset.mode);
    for(const btn of panel.querySelectorAll('[data-sar-look]')){
      const q=sarafanPresets[btn.dataset.sarLook].params;
      btn.setAttribute('aria-pressed',Object.keys(q).every(k=>p[k]===q[k]));
    }
    panel.querySelector('[data-sar-stripe]').setAttribute('aria-pressed',p.stripe);
    sheet.innerHTML=sarafanDrawing(p,active);
    for(const g of sheet.querySelectorAll('[data-panel]')){
      g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-pressed',g.dataset.panel===active);
    }
    cancelAnimationFrame(frame);frame=requestAnimationFrame(rebuild);
  }
  panel.addEventListener('input',e=>{
    const key=e.target.dataset.sarKey;
    if(!key)return;
    p[key]=e.target.type==='range'?e.target.valueAsNumber:e.target.value;
    if(e.target.type==='color')active='';
    sync();
  },{signal});
  sheet.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  },{signal});
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button,[data-panel],[data-sar-download]');
    if(!b)return;
    const {sarMode:mode,sarLook:look,sarDownload:format,panel:key}=b.dataset;
    if(format){
      e.preventDefault();
      const data=format==='svg'?sarafanDrawing(p):format==='glb'?sarafanGLB(p):JSON.stringify(sarafanRecipe(p),null,2);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([data],{type:{svg:'image/svg+xml',glb:'model/gltf-binary',json:'application/json'}[format]}));
      a.download='sarafan.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      b.closest('details').open=false;return;
    }
    if(mode)stage.dataset.mode=mode;
    else if(key){
      active=active===key?'':key;
      viewer?.setPortraitFrame(2.94,new Vector3(0,1.38,0),({front:0,back:180,fore:78,rear:121,strap:30})[active]??12);
    }
    else if(look!==undefined){Object.assign(p,sarafanPresets[look].params);active=''}
    else if(b.hasAttribute('data-sar-reset')){p={...sarafanDefaults};active=''}
    else if(b.hasAttribute('data-sar-stripe'))p.stripe=!p.stripe;
    else return;
    sync();
    if(key&&e.detail===0)sheet.querySelector('[data-panel="'+key+'"]').focus();
  },{signal});
  sync();
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  viewer=mountViewer(host,{root:host,staticPose:true,modelUrl:'/experience/profile-granddaughter.glb',
    initialYaw:12,portraitHeight:2.94,portraitMinWidth:1.12,target:new Vector3(0,1.38,0),
    prepareModel(avatar){model=avatar;attachSmoothUnderbody(model);rebuild()},
    onError:error=>{host.textContent=error.message}
  });
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);dispose();viewer.cleanup()},{once:true});
}
