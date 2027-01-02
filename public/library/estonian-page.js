import {syncChip} from './color-chip.js';
import {estonianTags,estonianLocator} from './estonian-locality.js';
import {fabricEditor,fabricFields} from './estonian-fabric.js';
import {beltFields,bindBeltFields,waistBandPage,mountWaistBand} from './waist-band.js';
import {matchBraidHair} from './avatar-flat.js';
import {nodeDownloads,nodeActions,editorButton} from './asset-detail-ui.js';
import {moveShoulder,poseBlouseArm} from './shoulder-motion.js';
import {readKaisedBake} from './kaised-bake.js';
import * as T from '../vendor/three/build/three.module.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {wearableGLB,attachSmoothUnderbody} from './garment-patterns-model.js';
import {skinStaticArmMeshesToHost} from './umbrella-hold.js';
import {ties} from './pastlad.js';
import {buildEstonianBlouse,buildShift,buildKiutkuub,kaisedDefaults,shiftDefaults,islandDefaults,fitPastlad,fabrics,leathers,skirtDefaults,pastladDefaults,pastladSpecs,estonianOutfit,buildPastlad,buildEstonianSkirt} from './estonian-model.js';
const north='https://rahvaroivad.ee/regioonid/pohja-eesti/';
import {displayNecklace,canDisplayStrands} from '../experience/beads/bust-fit.js';
import {SIMUNA_STRANDS} from '../experience/beads/necklace-simuna.js';
import {minimumLength} from '../experience/beads/model.js';
import {simunaSpecs,simunaControls,simunaOutfit} from './simuna-style.js';
import {mountHatFit} from './hat-fit.js';
const specs={...simunaSpecs,
 kaised:['刺绣短上衣 · Käised','blouse',kaisedDefaults,buildEstonianBlouse,'上衣','tops',.98,1.61,'前后衣片、袖片与方形腋片沿缝线连接。拖动抬臂滑块可观察衣摆受力。下载的 GLB 为静态试衣样，参数文件附平面裁片坐标与缝合点编号。Juuru 与 Simuna 的记载提供了平裁、腋下插片和袖口的依据。花枝为示意，另可查看西穆纳女装的红蓝刺绣款。',north+'simuna/simuna-naine'],
 alussark:['无袖内衫 · Alussärk','shift',shiftDefaults,buildShift,'上衣','tops',1.72,1.23,'白麻内衫穿在短上衣之下。单件预览展示被外裙遮住的下半段，长度按模特比例估算。',north+'juuru/juuru-naine'],

 kiutkuub:['Kihelkonna 压褶裙 · Kiutkuub / Küütkuub','island',islandDefaults,buildKiutkuub,'半身裙','skirts',1.55,1,'萨雷马岛 Kihelkonna 地方款。彩条在褶峰上，围裙下方留平，底边有红带与内衬。下摆可模拟衬边夹入松根或金属丝后的支撑。配穿上衣仅供搭配。','https://rahvaroivad.ee/regioonid/saared/kihelkonna/kihelkonna-naine#seelik'],
 pastlad:['爱沙尼亚系带皮鞋 · Pastlad','shoes',pastladDefaults,buildPastlad,'鞋履','footwear',.66,.155,'低帮皮面沿鞋头收拢，系带在脚背和踝后交叉。','https://rahvaroivad.ee/regioonid/louna-eesti/helme/helme-naine'],
 'estonian-skirt':['爱沙尼亚织纹裙 · Pikitriibuline seelik（纵纹款）','skirt',skirtDefaults,buildEstonianSkirt,'半身裙','skirts',1.64,.89,'四款纵纹和一款湖蓝细格横带共用自然下垂的裙身。配色和条宽由舞蹈照片估算。',north+'keila/keila-naine']
};
const colors={color:'底色',flower:'绣花',leaf:'枝叶',thread:'纹线',red:'褶峰彩条',dark:'深底',stripe:'间色'};
const ranges={
 blouse:[['bending','布料抗弯',.2,2,.05],['length','衣长',.83,1.16],['width','身筒放量',.86,1.24],['hemEase','下摆宽度',.88,1.24],['sleeve','袖长',.86,1.045,.01],['fullness','袖肥',.78,1.25],['cuff','袖口宽度',.9,1.35],['collar','翻领宽度',.7,1.25],['embroidery','绣带高度',.6,1.55],['lace','花边宽度',.4,1.65]],
 shift:[['length','内衫长度',.76,1.18],['width','胸围',1,1.12]],

 island:[['length','裙长',.83,1.16],['flare','下摆宽度',.75,1.2],['folds','褶纹周期',32,96,2],['depth','褶深',.4,1.45],['flat','前腹留平比例',0,.32,.01],['stiffness','底边支撑',0,1.5],['swing','摆动幅度',0,2]],
 shoes:pastladSpecs,
 skirt:[['length','裙长',.78,1.11],['flare','下摆宽度',.68,1.22],['gather','腰间收量',0,1.6],['swing','摆动幅度',0,2]]
};
const range=([key,label,min,max,step=.05],value)=>`<label>${label}<input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value}</output></label>`;
function page(id){
 const [title,key,defaults,,label,family,,,notes,source]=specs[id];
 const parent=[label,'#/asset/node-'+family];
 const shoe=id==='pastlad',special=!!simunaSpecs[id];
 const solver='<label>布料模式<select data-solver><option value="live">实时解算</option><option value="baked">NeDO 烘焙 · 实验</option></select></label><small data-bake-note>烘焙支持默认收口长袖，调整版型将切回实时解算。</small>';
 const recipe=`<label>织纹配方<select data-fabric>${fabrics.map(f=>`<option value="${f.id}" ${f.id==='marine'?'selected':''}>${f.label}</option>`).join('')}</select></label>`;
 return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],parent,title)}
 <header class="ap-detail-heading"><div class="ap-heading-copy"><h1>${title}</h1><div class="mp-asset-links">${estonianTags(special)}</div></div>${nodeActions(key==='simuna'||key==='beads'?editorButton('beads','',[
   ['simuna-multicolor-1','彩珠一'],['simuna-multicolor-2','彩珠二'],['simuna-red-1','红珠一'],['simuna-red-2','红珠二']
 ]):'',nodeDownloads('data-save'))}</header>${estonianLocator(special)}
    <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-est-stage></div>
    <div class="outfit-fields"><div class="modern-acc-actions"><button data-zoom>${key==='skirt'||key==='simuna'?'局部特写':'全身'}</button><button data-spin>转身</button>${key==='beads'?'<button type="button" data-beads-display aria-haspopup="dialog">白色胸台</button>':''}</div>
 ${!special&&!['island','shift','skirt'].includes(key)?recipe:''}
 ${shoe?`<label>系法<select data-tie>${ties.map(([id,title])=>`<option value="${id}" ${defaults.tie===id?'selected':''}>${title}</option>`).join('')}</select></label><small>按舞蹈照片左起两人的鞋带走向推演，背面和结芯在原图中不可见。</small>`:''}
 <label ${special||key==='island'||key==='skirt'?'hidden':''}>皮革<select data-leather>${leathers.map(([c,t])=>`<option value="${c}">${t}</option>`).join('')}</select></label>
 ${key==='blouse'?'<label>袖口<select data-sleeve-end><option value="gathered">收口长袖</option><option value="open">敞口半袖 · 试配</option></select></label><label>抬臂试穿<input type="range" data-lift min="0" max="58" value="0"><output>0°</output></label>':''}
 ${key==='simuna'?'<label>抬臂试穿<input type="range" data-lift min="0" max="58" value="0"><output>0°</output></label>':''}
 ${key==='blouse'?solver:''}
 ${special?simunaControls(key,defaults,solver):`<fieldset><legend>尺寸与配色</legend>${ranges[key].map(r=>range(r,defaults[r[0]])).join('')}
 ${Object.keys(defaults).filter(k=>colors[k]&&!shoe&&typeof defaults[k]==='string').map(k=>`<label>${colors[k]}<input type="color" data-dye="${k}" value="${defaults[k]}"></label>`).join('')}</fieldset>`}
 ${key==='skirt'?fabricFields(recipe):''}
 ${key==='skirt'||key==='island'?beltFields('kirivoo',true):''}
 <output role="status"></output></div></div>
 <details data-ai-section="node-${id}:notes"><summary>形制与出处</summary>
 <p>${notes}${id==='simuna'||id==='simuna-hat'?'蓝缎暗纹由 AI 据照片推演。':''}</p><a target="_blank" rel="noreferrer" href="${source}">Eesti Rahvarõivad · 形制资料</a>
 ${key==='blouse'?'<p>前端分开的翻领参考 <a href="https://rahvaroivad.ee/regioonid/pohja-eesti/iisaku/iisaku-naine">Iisaku 的 Käised</a>。收口长袖见西穆纳短上衣。敞口半袖借鉴同页 Särk 衬衫的无袖带做法，供比较试穿，尚无该地 Käised 同款实物依据。</p>':''}
 ${special?'<p>服饰制作 Maris Kõrgemäe · 摄影 Sandra Urvak</p>':key==='island'?'':`<p><a href="#/asset/WW-EST-001">舞蹈影像与出处</a></p>`}
 </details>
 <details><summary>相关节点</summary>${['kirivoo',...Object.keys(specs)].filter(k=>k!==id).map(k=>`<a href="#/asset/node-${k}">${k==='kirivoo'?'Kirivöö':specs[k][0].split(' · ')[simunaSpecs[k]?0:1]}</a>`).join(' · ')}</details></article>`;
}
function dispose(root){
 root?.removeFromParent();
 root?.traverse(m=>{m.geometry?.dispose();for(const mat of [].concat(m.material||[])){mat.map?.dispose();mat.roughnessMap?.dispose();mat.bumpMap?.dispose();mat.dispose()}if(m.isInstancedMesh)m.dispose()});
}
async function mount(root,signal,id){
 const [,kind,defaults,build,,,closeHeight,closeY]=specs[id],shoe=id==='pastlad';
 const $=s=>root.querySelector(s),stage=$('[data-est-stage]');
 let lift=0,headdress;
 const special=!!simunaSpecs[id];
 const mode=$('[data-solver]'),note=$('[data-bake-note]');
 if(mode)mode.disabled=true;
 let baked,loading=false;
 function updateBake(){
   if(!mode||!group)return;
   const compatible=kind==='simuna'?['shirtWidth','sleeveEase','hemEase'].every(k=>part[k]===1):Object.keys(defaults).every(k=>part[k]===defaults[k]||['color','flower','leaf'].includes(k));
   mode.disabled=!compatible;
   if(!compatible)mode.value='live';
   const cloth=group.userData.bakedPose;
   cloth.active=!!baked&&mode.value==='baked';
   if(cloth.active)cloth.apply(baked($('[data-lift]').valueAsNumber));
   note.textContent=cloth.active?'16 帧插值 · 拖动抬臂可往返查看。转身时上衣不模拟惯性。'+(kind==='simuna'?'垂带和发辫仍实时解算。':''):
     !compatible?'恢复默认收口长袖版型后可启用烘焙。':
     loading?'正在读取抬臂缓存…':'烘焙支持默认收口长袖，调整版型将切回实时解算。';
 }
 async function loadBake(){
   if(!baked&&!loading&&mode.value==='baked'){
     const count=group.userData.bakedPose.count;
     loading=true;
     updateBake();
     try{
       const response=await fetch('/assets/node-styles/kaised-lift.bin',{signal});
       if(!response.ok)throw Error('缓存不可用');
       const buffer=await response.arrayBuffer();
       if(signal.aborted)return;
       baked=readKaisedBake(buffer,count);
     }catch{
       if(signal.aborted)return;
       mode.value='live';
       note.textContent='缓存加载失败，继续实时解算。';
       return;
     }finally{loading=false}
   }
   redraw();
 }
 function pose(){
   for(const side of ['L','R']){
     if(kind==='blouse'||kind==='simuna'){poseBlouseArm(avatar,side,$('[data-lift]').valueAsNumber);continue}
     const arm=avatar.getObjectByName('UpperArm'+side);
     arm.rotation.z=(side==='L'?-1:1)*((kind==='island'?.30:.21)+lift);
     moveShoulder(arm,avatar.getObjectByName('Forearm'+side));
   }
 }
 const params={skirt:structuredClone(skirtDefaults),shoes:{...pastladDefaults}},part=params[kind]=structuredClone(defaults);
 let avatar,group,viewer,full=kind==='skirt'||kind==='simuna',spin=0;
 const skirtPage=kind==='skirt'||kind==='island';
 let dragging=false,coast=0;
 if(skirtPage){
   stage.addEventListener('pointerdown',()=>{dragging=true;coast=spin=0},{signal});
   for(const type of ['pointerup','pointercancel','lostpointercapture']){
     stage.addEventListener(type,()=>{dragging=false},{signal});
   }
 }
 const fit=$('[data-hat-fit]')&&mountHatFit(root,signal,values=>{
   Object.assign(part,values);
   group?.userData.applyHatFit?.(part);
   viewer?.invalidate?.();
 },part,()=>viewer);
 if(kind==='skirt'||kind==='island'){
   const readBelt=bindBeltFields(root,signal,values=>{
     Object.assign(part,values);
     if(!values.withBelt)delete part.beltOptions;
     redraw();
   });
   Object.assign(part,readBelt());
 }
 const simunaParams=()=>kind==='braid'?{...part,hat:false}:part;
 const stand=$('[data-beads-display]');
 function strands(){
   const layers=SIMUNA_STRANDS.filter(row=>part[row.role]).map(row=>{
     const beads=row.beads.map(b=>({...b,size:b.size*part.beadSize,...(row.role==='red'?{color:part.redColor}:{})}));
     return {beads,length:Math.max(row.length*part.drop,minimumLength(beads))};
   });
   return {mode:'necklace',layers};
 }
 if(stand){
   stand.hidden=!canDisplayStrands(strands());
   stand.addEventListener('click',()=>displayNecklace(strands(),signal),{signal});
 }
 function updateNode(section){
   if(stand)stand.hidden=!canDisplayStrands(strands());
   const options=[...section.querySelectorAll('[data-piece]')];
   section.querySelector('[data-part-fields]').hidden=options.length>0&&!options.some(input=>input.checked);
   const key=section.dataset.simunaPart;
   if(key==='beads')section.querySelector('[data-dye=redColor]').closest('label').hidden=!part.red;
   if(!group)return;
   if(key==='beads'){
     dispose(group.userData.setBeads(part));
     viewer?.invalidate?.();
   }else if(key==='hat'||key==='braid'){
     if(key==='braid')matchBraidHair(avatar,part.hairColor);
     dispose(group.userData.setHead(simunaParams()));
     viewer?.invalidate?.();
   }else redraw();
 }
 const textile=kind==='skirt'?fabricEditor($('.weave-repeat'),signal,()=>part.fabric,
   ()=>{part.fabric=structuredClone(fabrics.find(f=>f.id===part.fabric.id))},
   canvas=>{
     const map=group?.getObjectByName('EstonianSkirt')?.material.map;
     if(map){map.image=canvas;map.needsUpdate=true;viewer?.invalidate?.()}
   }):null;
 function redraw(){
   if(!avatar)return;
   dispose(group);
   if(special){
     if(part.hairColor)matchBraidHair(avatar,part.hairColor);
     dispose(headdress);
     headdress=new T.Group();
     avatar.getObjectByName('Head').add(headdress);
     group=simunaOutfit(simunaParams(),headdress);
   }else if(shoe&&!full)group=estonianOutfit({shoes:'pastlad',sockLength:'knee'},params);
   else group=estonianOutfit({top:kind==='shift'?'alussark':'estonian',bottom:kind==='island'?'kiutkuub':kind==='shift'&&!full?'none':'estonian',shoes:'pastlad'},params);
   group.getObjectByName('EstonianBelt')?.ready?.then(()=>viewer?.invalidate?.());
   skinStaticArmMeshesToHost(group,avatar);
   fitPastlad(group,avatar);
   avatar.add(group);
   pose();
   group.userData.bindCloth?.(avatar);
   updateBake();
   textile?.draw(group.getObjectByName('EstonianSkirt').material.map.image);
   viewer?.invalidate?.();
 }
 $('.outfit-fields').addEventListener('click',({target:e})=>{
   if(e.closest('[data-belt-fields]'))return;
   if(e.dataset.resetNode){
     const section=e.closest('[data-simuna-part]');
     for(const el of section.querySelectorAll('[data-key],[data-piece],[data-dye]')){
       const k=el.dataset.key||el.dataset.piece||el.dataset.dye;
       part[k]=defaults[k];
       if(el.type==='checkbox')el.checked=part[k];
       else el.value=part[k];
       if(el.dataset.dye)syncChip(el);
       if(el.type==='range')el.nextElementSibling.value=el.value+el.dataset.unit;
     }
     if(e.dataset.resetNode==='hat'){
       fit.set(defaults);
       Object.assign(part,fit.read());
     }
     updateNode(section);
   }
 },{signal});
 $('.outfit-fields').addEventListener('input',({target:e})=>{
   if(!e.matches('[data-fabric]')&&e.closest('[data-hat-fit],[data-belt-fields],.weave-repeat'))return;
   const key=e.dataset.key;
   if(e.dataset.piece)part[e.dataset.piece]=e.checked;
   if(e.matches('[data-solver]')){loadBake();return}
   if(e.matches('[data-lift]')){
     lift=e.valueAsNumber*Math.PI/180;
     if(avatar)pose();
     updateBake();
     e.nextElementSibling.value=e.value+'°';
     frame();
     viewer?.invalidate?.();return;
   }
   if(e.matches('[data-sleeve-end]'))part.sleeveEnd=e.value;
   if(e.dataset.dye){part[e.dataset.dye]=e.value;syncChip(e);}
   if(e.matches('[data-fabric]')){params.skirt.fabric=structuredClone(fabrics.find(f=>f.id===e.value));if(textile){textile.start();return}}
   if(e.matches('[data-tie]')){
     Object.assign(part,{tie:e.value},ties.find(([id])=>id===e.value)[2]);
     $('[data-leather]').value=part.color;
     for(const slider of root.querySelectorAll('[data-key]')){
       slider.value=part[slider.dataset.key];slider.nextElementSibling.value=slider.value;
     }
   }
   if(e.matches('[data-leather]'))params.shoes.color=e.value;
   if(key)part[key]=e.valueAsNumber;
   if(e.type==='range')e.nextElementSibling.value=e.value+(e.dataset.unit||'');
   const section=e.closest('[data-simuna-part]');
   if(section)updateNode(section);
   else redraw();
 },{signal});
 const height=()=>full?3.02:closeHeight,target=()=>new T.Vector3(0,full?1.49:closeY,shoe?.09:0);
 const frame=()=>viewer?.setPortraitFrame(height(),target(),undefined,{
   minWidth:skirtPage?2.05:kind==='blouse'||kind==='simuna'?Math.max(full?1.52:1.32,1.39+.83*Math.sin(lift)):full?1.52:closeHeight<.7?.72:1.53,center:true,fit:true
 });
 $('[data-zoom]').addEventListener('click',e=>{
   full=!full;if(shoe||kind==='shift')redraw();e.target.textContent=full?'局部特写':'全身';
   frame();
 },{signal});
 $('[data-spin]').addEventListener('click',()=>{coast=0;spin=1.8;viewer?.invalidate?.();},{signal});
 for(const b of root.querySelectorAll('[data-save]'))b.addEventListener('click',event=>{
   event.preventDefault();
   const fmt=b.dataset.save,a=document.createElement('a');
   a.download=id+'.'+fmt;
   const mesh=fmt==='glb'?build({...part,withBelt:part.withBelt??false}):null;
   const bakedDegrees=mode&&group?.userData.bakedPose?.active?$('[data-lift]').valueAsNumber:undefined;
   if(mesh&&bakedDegrees!==undefined)mesh.userData.bakedPose.apply(baked(bakedDegrees));
   const data=mesh?wearableGLB(mesh,id,part):JSON.stringify({id,params:part,bakedDegrees,panels:kind==='blouse'||kind==='simuna'?group.userData.pattern?.():undefined},null,2);
   dispose(mesh);a.href=URL.createObjectURL(new Blob([data],{type:mesh?'model/gltf-binary':'application/json'}));
   setTimeout(()=>URL.revokeObjectURL(a.href),1500);
   a.click();
 },{signal});
 const {mountViewer}=await import('../viewer.js');
 if(signal.aborted)return;
 viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:kind==='braid'?162:kind==='hat'?118:shoe?26:8,portraitLift:shoe?.58:.15,portraitHeight:height(),portraitMinWidth:skirtPage?2.05:closeHeight<.7?.72:kind==='blouse'?1.39:1.52,target:target(),
   prepareModel(model){
     avatar=model;
     if(special)model.traverse(n=>{if(/^(LowBun\d*|_MeshInstance3D_8)$/.test(n.name))n.visible=false});
     attachSmoothUnderbody(model);
     const underbody=model.getObjectByName('SmoothUnderbody');
     underbody.visible=kind==='shift'||kind==='blouse';
     skinStaticArmMeshesToHost(underbody,model);
     for(const s of ['L','R']){
       model.getObjectByName('shoe'+s).visible=false;

     }
     const sun=new T.DirectionalLight(0xfff3e8,1.6);sun.position.set(1,4,2);
     model.add(new T.HemisphereLight(0xfffaf0,0xa39894,1.7),sun);
     redraw();stage.dataset.ready='true';
   },
   onFrame(dt,yaw,turn,{reset=false}={}){
     pose();
     const before=spin;spin=Math.max(0,spin-dt);
     let delta=Math.PI*(Math.cos(Math.PI*spin/1.8)-Math.cos(Math.PI*before/1.8));
     if(skirtPage){
       if(reset)coast=0;
       else if(dragging||turn)coast+=(12*Math.tanh(turn/Math.max(dt,.001)/12)-coast)*(1-Math.exp(-26*dt));
       else if(Math.abs(coast)>.015){
         const decay=Math.exp(-5.6*dt);
         delta+=coast*(1-decay)/5.6;
         coast*=decay;
       }
     }
     avatar.rotation.y+=delta;
     return group.userData.advance?.(dt,turn+delta,reset)||!!delta;
   },onError(){$('[role=status]').textContent='模特加载失败，请刷新重试。';}
 });
 signal.addEventListener('abort',()=>{dispose(group);dispose(headdress);viewer.cleanup();},{once:true});
}
export const estonianEditors=[
 ...Object.keys(specs).map(id=>[id,{page:()=>page(id),mount:(root,signal)=>mount(root,signal,id)}]),
 ['kirivoo',{page:()=>waistBandPage(new URLSearchParams({preset:'kirivoo'})),mount:mountWaistBand}]
];
