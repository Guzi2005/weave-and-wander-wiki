import * as T from '../vendor/three/build/three.module.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {wearableGLB,attachSmoothUnderbody} from './garment-patterns-model.js';
import {skinStaticArmMeshesToHost} from './umbrella-hold.js';
import {fitPastlad,fabrics,leathers,skirtDefaults,pastladDefaults,estonianOutfit,buildPastlad,buildEstonianSkirt,clothCanvas} from './estonian-model.js';
const ranges={
 shoes:[['toe','鞋头宽度',.7,1.4],['thickness','皮革厚度',.6,1.3],['gathers','鞋头收褶',7,20,1],['strap','系带宽度',.65,1.6],['height','绕踝高度',.6,1.65],['turns','绕踝圈数',1,4,1]],
 skirt:[['length','裙长',.78,1.13],['flare','下摆宽度',.68,1.22],['gather','腰间收量',0,1.6],['swing','摆动幅度',0,2]]
};
const range=([key,label,min,max,step=.05],value)=>`<label>${label}<input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value}</output></label>`;
function page(shoe){
 const title=shoe?'爱沙尼亚系带皮鞋 · Pastlad':'爱沙尼亚织纹裙';
 const parent=shoe?['鞋履','#/asset/node-footwear']:['半身裙','#/asset/node-skirts'];
 return `<article class="bur-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],parent,title)}
 <h1>${title}</h1><a href="#/region/world-233">爱沙尼亚</a> · <a href="#/asset/node-${shoe?'estonian-skirt':'pastlad'}">${shoe?'搭配织纹裙':'搭配系带皮鞋'}</a>
 <div class="bur-editor"><div class="bur-view"><div class="ap-stage" data-est-stage></div>
 <div class="bur-actions"><button data-zoom>${shoe?'全身':'裙身特写'}</button><button data-spin>转身</button><button data-save="glb">下载 GLB</button><button data-save="json">下载参数</button></div></div>
 <div class="bur-fields">
 <label>织纹配方<select data-fabric>${fabrics.map(f=>`<option value="${f.id}" ${f.id==='marine'?'selected':''}>${f.label}</option>`).join('')}</select></label>
 <label>皮革<select data-leather>${leathers.map(([c,t])=>`<option value="${c}">${t}</option>`).join('')}</select></label>
 <fieldset><legend>${shoe?'鞋身与绑带':'自然垂坠'}</legend>${ranges[shoe?'shoes':'skirt'].map(r=>range(r,(shoe?pastladDefaults:skirtDefaults)[r[0]])).join('')}</fieldset>
 ${shoe?'':`<fieldset><legend>布面与底边</legend><canvas data-swatch width="320" height="96"></canvas><div data-pattern></div><div class="bur-actions"><button data-edit="stripes">增加色条</button><button data-edit="border">增加底边</button><button data-edit="reset">还原配方</button></div>
 <button data-save="png">下载布料平铺图</button></fieldset>`}
 <output role="status"></output></div></div>
 <details data-ai-section="node-${shoe?'pastlad':'estonian-skirt'}:notes"><summary>形制与出处</summary>
 <p>${shoe?'低帮皮面沿鞋头收拢，系带从鞋口延伸，在脚背和踝后交叉。圈数和绕踝高度可按舞鞋外观调整。':'裙腰收进织带，柔软的布料向下散开。纵线来自织物自身的色条，转身时布纹随裙摆移动。五种布料按照片从左往右排列，色值和条宽依照片估算。'}</p>
 <a href="#/asset/WW-EST-001">参考影像与地区资料</a> · <a href="https://www.pinterest.com/pin/556476097685607895/" target="_blank" rel="noreferrer">Viiga 上传的 Estonian folk dancers!</a>
 <p><img src="/assets/research/rahvaroivas/source-qr.svg" width="145" alt="Pinterest 来源二维码"></p></details></article>`;
}
function dispose(root){
 root?.removeFromParent();
 root?.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();});
}
async function mount(root,signal,shoe){
 const $=s=>root.querySelector(s),stage=$('[data-est-stage]');
 const params={skirt:structuredClone(skirtDefaults),shoes:{...pastladDefaults}},part=shoe?params.shoes:params.skirt;
 let avatar,group,viewer,full=!shoe,spin=0;
 function pattern(){
   if(shoe)return;
   const f=params.skirt.fabric;
   const fields=(key,title)=>f[key].map((row,i)=>`<label>${title} ${i+1}<input aria-label="颜色" type="color" data-cell="${key}:${i}:0" value="${row[0]}"><input aria-label="宽度" type="range" data-cell="${key}:${i}:1" min=".2" max="20" step=".1" value="${row[1]}"><output>${row[1]}</output><button type="button" data-delete="${key}:${i}" aria-label="删除${title} ${i+1}">−</button></label>`).join('');
   $('[data-pattern]').innerHTML=range(['repeat','横向循环',4,40,1],f.repeat)+fields('stripes','色条')+fields('border','底边')+(f.grid?range(['grid','格纹行数',8,60,1],f.grid):'')+
     f.bands.map(([y,w,c],i)=>`<label>横带 ${i+1}<input type="color" aria-label="横带颜色" data-cell="bands:${i}:2" value="${c}"><input aria-label="离底边距离" data-cell="bands:${i}:0" type="range" min="1" max="90" value="${y}"><output>${y}</output></label>${range(['band'+i,'横带宽度',.2,3,.1],w)}`).join('');
 }
 function redraw(){
   if(!avatar)return;
   dispose(group);
   group=estonianOutfit({top:'estonian',bottom:'estonian',shoes:'pastlad'},params);
   skinStaticArmMeshesToHost(group,avatar);
   fitPastlad(group,avatar);
   avatar.add(group);
   if(!shoe)$('[data-swatch]').getContext('2d').drawImage(group.getObjectByName('EstonianSkirt').material.map.image,0,0,320,96);
   viewer?.invalidate?.();
 }
 pattern();
 $('.bur-fields').addEventListener('click',({target:e})=>{
   const f=params.skirt.fabric;
   if(e.dataset.edit==='reset')params.skirt.fabric=structuredClone(fabrics.find(row=>row.id===f.id));
   else if(e.dataset.edit)f[e.dataset.edit].push(['#9d3743',2]);
   else if(e.dataset.delete){
     const [key,i]=e.dataset.delete.split(':');
     if(key==='stripes'&&f.stripes.length===1)return;
     f[key].splice(Number(i),1);
   }else return;
   pattern();redraw();
 },{signal});
 $('.bur-fields').addEventListener('input',({target:e})=>{
   const f=params.skirt.fabric,key=e.dataset.key;
   if(e.matches('[data-fabric]')){params.skirt.fabric=structuredClone(fabrics.find(f=>f.id===e.value));pattern();}
   if(e.matches('[data-leather]'))params.shoes.color=e.value;
   if(key?.startsWith('band'))f.bands[Number(key.slice(4))][1]=e.valueAsNumber;
   else if(key)(e.closest('[data-pattern]')?f:part)[key]=e.valueAsNumber;
   if(e.dataset.cell){
     const [k,i,j]=e.dataset.cell.split(':');f[k][i][j]=e.type==='color'?e.value:e.valueAsNumber;
   }
   if(e.type==='range')e.nextElementSibling.value=e.value;
   redraw();
 },{signal});
 const height=()=>full?3.02:shoe?.6:1.55,target=()=>new T.Vector3(0,full?1.49:shoe?.22:.97,shoe?.09:0);
 $('[data-zoom]').addEventListener('click',e=>{
   full=!full;e.target.textContent=full?(shoe?'鞋履特写':'裙身特写'):'全身';
   viewer?.setPortraitFrame(height(),target(),undefined,{minWidth:full?1.52:shoe?.72:1.53,center:true});
 },{signal});
 $('[data-spin]').addEventListener('click',()=>{spin=1.8;},{signal});
 for(const b of root.querySelectorAll('[data-save]'))b.addEventListener('click',()=>{
   const fmt=b.dataset.save,id=shoe?'pastlad':'estonian-skirt',a=document.createElement('a');
   a.download=id+'.'+fmt;
   if(fmt==='png')a.href=clothCanvas(part.fabric).toDataURL();
   else{
     const mesh=fmt==='glb'?(shoe?buildPastlad:buildEstonianSkirt)(part):null;
     const data=mesh?wearableGLB(mesh,id,part):JSON.stringify({id,params:part},null,2);
     dispose(mesh);a.href=URL.createObjectURL(new Blob([data],{type:mesh?'model/gltf-binary':'application/json'}));
     setTimeout(()=>URL.revokeObjectURL(a.href),1500);
   }
   a.click();
 },{signal});
 const {mountViewer}=await import('../viewer.js');
 if(signal.aborted)return;
 viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:shoe?26:8,portraitHeight:height(),portraitMinWidth:shoe?.72:1.52,target:target(),
   prepareModel(model){
     avatar=model;
     attachSmoothUnderbody(model);
     model.getObjectByName('SmoothUnderbody').visible=false;
     for(const s of ['L','R']){
       model.getObjectByName('shoe'+s).visible=false;

     }
     const sun=new T.DirectionalLight(0xfff3e8,1.6);sun.position.set(1,4,2);
     model.add(new T.HemisphereLight(0xfffaf0,0xa39894,1.7),sun);
     redraw();stage.dataset.ready='true';
   },
   onFrame(dt,yaw,turn){
     avatar.getObjectByName('UpperArmL').rotation.z=-.25;
     avatar.getObjectByName('UpperArmR').rotation.z=.25;
     const before=spin;spin=Math.max(0,spin-dt);
     const delta=Math.PI*(Math.cos(Math.PI*spin/1.8)-Math.cos(Math.PI*before/1.8));
     avatar.rotation.y+=delta;
     return group.userData.advance(dt,turn+delta)||!!delta;
   },onError(){$('[role=status]').textContent='模特加载失败，请刷新重试。';}
 });
 signal.addEventListener('abort',()=>{dispose(group);viewer.cleanup();},{once:true});
}
export const estonianEditors=['pastlad','estonian-skirt'].map((id,i)=>[id,{page:()=>page(!i),mount:(root,signal)=>mount(root,signal,!i)}]);
