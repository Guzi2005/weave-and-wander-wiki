import * as T from '../vendor/three/build/three.module.js';
import {birzaiFields,birzaiDefaults,wornBirzaiHat,buildBirzaiHat} from './birzai-felt-model.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {wearableGLB} from './garment-patterns-model.js';

const id='birzai-felt',record='WW-4DC-LT-FIG-15';
function page(){
 const axes=birzaiFields.map(([key,label,min,max,step,unit])=>{
   const bounds='min="'+min+'" max="'+max+'" step="'+step+'" value="'+birzaiDefaults[key]+'"';
   return `<label class="bf-axis"><span>${label}</span><input type="range" name="${key}" ${bounds}>
     <input type="number" name="${key}" aria-label="${label}数值" ${bounds}><small>${unit}</small></label>`;
 }).join('');
 return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['帽子','#/asset/node-hats'],'高冠毡帽')}
 <header class="ap-detail-heading"><h1>高冠毡帽</h1><div class="ap-downloads">${nodeDownloads('data-birzai-download')}</div></header>
 <div class="mp-asset-links"><a class="ap-bookmark-tag" data-primary-tag href="#/region/world-440">立陶宛</a></div>
 <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-birzai></div>
 <div class="outfit-fields"><fieldset><legend>毡帽形制</legend>${axes}
 <label>毡色 <input name="color" type="color" value="${birzaiDefaults.color}"></label></fieldset>
 <button type="button" data-reset-hat>恢复图版比例</button><span role="status"></span></div></div>
 <section data-ai-section="node-birzai-felt:notes"><h2>参考实物</h2>
 <p>以比尔扎伊地方博物馆「Sėla」所藏 BKM GEK 4217 为原型。帽顶略凹，短檐外撇，双排缝线沿檐口排列。原图未列尺寸，默认按 57 厘米头围估算，试戴时适配角色头型。<a href="https://platform.4dculture.eu/portfolio-item/lithuania/" target="_blank" rel="noreferrer">4DCulture 图 15 ↗</a></p>
 <a class="kn-source-card" href="#/asset/${record}">查看文物复刻和原图叠合</a>
 <a class="kn-source-card" href="#/research/institutions/entries/birzai-sela">比尔扎伊地方博物馆「Sėla」</a></section></article>`;
}
function dispose(hat){
 hat?.removeFromParent();
 hat?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
}
async function mount(root,signal){
 const {mountViewer}=await import('../viewer.js');
 if(signal.aborted)return;
 const stage=root.querySelector('[data-birzai]'),fields=stage.nextElementSibling;
 const params={...birzaiDefaults};
 let head,hat,viewer,frame;
 function draw(){
   if(!head||signal.aborted)return;
   dispose(hat);hat=wornBirzaiHat(params);head.add(hat);viewer.invalidate();
 }
 function update(){
   for(const el of fields.querySelectorAll('input'))if(el!==document.activeElement||el.type!=='number')el.value=params[el.name];
   cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
 }
 fields.addEventListener('input',({target:e})=>{
   if(!e.validity.valid||!e.value)return;
   params[e.name]=e.type==='color'?e.value:e.valueAsNumber;update();
 },{signal});
 fields.addEventListener('change',({target:e})=>{e.value=params[e.name]},{signal});
 fields.querySelector('button').onclick=()=>{Object.assign(params,birzaiDefaults);update();viewer.resetView()};
 for(const link of root.querySelectorAll('[data-birzai-download]'))link.onclick=e=>{
   e.preventDefault();
   const ext=link.dataset.birzaiDownload;
   const obj=buildBirzaiHat(params);
   const data=ext==='glb'?wearableGLB(obj,id,params):JSON.stringify({schema:'ww-node-recipe-v1',id,record_id:record,parameters:params},null,2);
   dispose(obj);
   const a=document.createElement('a');a.download=id+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 };
 viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:-16,
   portraitLift:.42,portraitHeight:1.61,portraitMinWidth:1.35,target:new T.Vector3(0,2.58,0),
   prepareModel(model){
     model.traverse(m=>{if(/LowBun\d*|_MeshInstance3D_8/.test(m.name))m.visible=false});
     head=model.getObjectByName('Head');
     const key=new T.DirectionalLight(0xfff5e7,1.65);key.position.set(-3,4,2);model.add(key);
     queueMicrotask(draw);
   },
   onError(){fields.querySelector('[role=status]').textContent='试戴模特加载失败，请刷新重试。'}
 });
 signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);dispose(hat);viewer.cleanup()},{once:true});
}
export const birzaiEditor={page,mount};
