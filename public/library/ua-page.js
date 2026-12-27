import * as T from '../vendor/three/build/three.module.js';
import {bindBand} from './kraika-grab.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {lineIcon} from './line-icons.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {wearableGLB} from './garment-patterns-model.js';
import {skirtId,beltId,settings,styles,fields,uaDress} from './ua-dress.js';
const steps=['留出第一端','绕腰','翻折穿压','放下第二端'];
const guide=[
 '先留左侧长尾。右端斜越腰前，折入腰圈，让散穗一长一短。',
 '将带身向中间收拢，两端在腰圈内翻折，露出折耳。束穗分列两侧。',
 '腰前铺平，保持两条黑边连续。两个折耳从上缘露出，垂带从下缘穿出，末端系毛球。',
 '先垂下一端，绕腰收紧，再把另一端从各层下方穿入，向上抽出后翻下。教材也允许两端留在同侧。',
 '从绕背的两条自由端开始，先将一端横过另一端，固定交点，再将另一端提起，从圈中穿回。解除固定后分次收紧。'
];
const select=(key,label,options)=>'<label>'+label+'<select name="'+key+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>';
function editor(id){
 const belt=id===beltId,title=belt?'织腰带 · Крайка':'横折抽褶裙 · Спідниця';
 const keys=Object.keys(fields).filter(k=>belt===['uaWidth','uaTail','uaBias','uaSpread','uaSwing'].includes(k));
 function page(){
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],belt?['腰带','#/asset/node-waist-band']:['半身裙','#/asset/node-skirts'],title)}
   <header class="ap-detail-heading"><h1>${title}</h1>${nodeDownloads('data-ua-download')}</header>
   <div class="mp-asset-links"><a class="ap-bookmark-tag" data-primary-tag href="#/region/world-804">乌克兰</a>
   ${belt?'<a href="#/asset/node-ua-tucked-skirt">横折抽褶裙</a>':'<a href="#/asset/node-kraika">织腰带</a><a data-cut href="#/experience/flat-cut?preset=ua-tucked-skirt">平裁版型</a>'}</div>
   <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-ua-stage></div><div class="outfit-fields">
    <div class="modern-acc-actions"><button type="button" data-restore class="node-reset-icon" aria-label="还原">${lineIcon('arrow-back-up')}</button></div>
    ${belt?select('uaTie','穿法',styles.map((s,i)=>[i,s]))+select('stage','步骤',steps.map((s,i)=>[i+1,(i+1)+' · '+s])):select('uaBlack','裙款',[['green','绿裙 · 单带'],['black','黑裙 · 双带']])}
    ${belt?`<div data-hand><label>松手时固定<input type="checkbox" name="hold"></label>
    <button type="button" class="ap-bookmark-tag" data-unpin disabled>解除固定</button>
    <button type="button" class="ap-bookmark-tag" data-undo disabled>撤回上一步</button>
    <button type="button" class="ap-bookmark-tag" data-open-knot>导入结形</button>
    <input type="file" data-knot-file hidden accept=".json"><output data-knot-status role="status"></output>
    <p>拖带身穿结，拖动中滚轮调前后。按住 Shift 松手固定，拖空白处转身。改穿法或尺寸会重新起结。</p></div>`:''}
    <label>搭配${belt?'裙身':'织腰带'}<input type="checkbox" name="pair"></label>
    ${keys.map(k=>{const [label,min,max,step,v]=fields[k];return '<label>'+label+'<input type="range" name="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"><output>'+v+'</output></label>'}).join('')}
   </div></div>
   <section data-ai-section="node-${id}:construction"><h2>${belt?'腰圈与留垂':'腰褶与横折'}</h2>
   ${belt?`<p data-guide>${guide[0]}</p><p>前三款依穿着照片估算，折耳后方的走带路径为推演。第四款据乌克兰九年级劳动技术教材第二种系法，示范两端分列的情形。</p>
    <a class="ap-bookmark-tag" href="https://disted.edu.vn.ua/media/doc/9_form/Trudove/9_kl_trudove_tereschuk2_2017.pdf#page=187">穿带图解 · 第 187 页</a>
    <a class="ap-bookmark-tag" href="https://www.instagram.com/p/DSZVjgNDGX6/">毛球款 · 原帖线索</a>`:
    '<p>两幅裙片在腰头收拢，细密的纵褶向下逐渐展开。横折由裙布折回后缝住，彩带另行缝上。绿裙和黑裙按穿着照片估算。</p><p>迪坎卡地方史博物馆的褐色棉裙可对照腰褶与平行横折。馆方登记为 68 × 82 厘米，未说明腰围，平裁示例另设尺寸。</p>'}
   </section></article>`;
 }
 async function mount(root,signal){
  const {mountViewer}=await import('../viewer.js');if(signal.aborted)return;
  const stage=root.querySelector('[data-ua-stage]'),holder=new T.Group(),panel=root.querySelector('.outfit-fields');
  let p=settings(),step=4,pair=false,viewer;
  const history=[];
  const release=()=>{holder.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});holder.clear()};
  function update(){
   history.length=0;
   release();holder.add(uaDress(id,p,step));
   if(pair)holder.add(uaDress(belt?skirtId:beltId,p));
   for(const el of panel.querySelectorAll('[name]')){
    if(el.name==='hold')continue;
    if(el.name==='pair')el.checked=pair;
    else if(el.name==='stage')el.value=step;
    else {el.value=p[el.name];if(el.type==='range')el.nextElementSibling.value=el.value}
   }
   if(belt){
    holder.children[0].userData.cloth.setSkirt(pair);
    root.querySelector('[data-guide]').textContent=guide[p.uaTie];
    panel.querySelector('[data-hand]').hidden=step!==4;
    panel.querySelector('[data-unpin]').disabled=true;
    panel.querySelector('[data-undo]').disabled=true;
    panel.querySelector('[name=stage]').closest('label').hidden=p.uaTie==='4';
   }
   else root.querySelector('[data-cut]').href='#/experience/flat-cut?preset=ua-tucked-skirt-'+p.uaBlack;
   viewer?.invalidate();
  }
  update();
  const current=()=>step===4&&holder.children[0]?.userData.cloth;
  if(belt)panel.querySelector('[data-undo]').onclick=e=>{
   const c=current(),prev=history.pop();
   if(c&&prev)c.restore(prev);
   panel.querySelector("[data-unpin]").disabled=!c?.pins.size;
   e.currentTarget.disabled=!history.length;viewer.invalidate();
  };
  viewer=mountViewer(stage,{root:stage,onViewport:viewport=>{
   if(belt)bindBand(viewport,panel,current,()=>viewer?.invalidate(),signal,history);
  },createModel:()=>new T.Group(),prepareModel:m=>{
   const light=new T.DirectionalLight(0xfff7ed,2.25);light.position.set(-3,3,3);
   m.add(holder,light,new T.HemisphereLight(0xffffff,0xe7dfde,1.7));
  },allowStatic:true,staticPose:true,portraitHeight:1.52,portraitMinWidth:1.65,target:new T.Vector3(0,1,0),
  onFrame:(dt,yaw,turn,motion)=>holder.children.some(o=>o.userData.advance?.(dt,turn,motion.reset))});
  if(belt){
   const file=panel.querySelector('[data-knot-file]'),status=panel.querySelector('[data-knot-status]');
   panel.querySelector('[data-open-knot]').onclick=()=>file.click();
   file.onchange=async()=>{
    const source=file.files[0];if(!source)return;
    file.value='';
    try{
     if(source.size>500000)throw Error();
     const data=JSON.parse(await source.text());
     if(data.id!==beltId||!data.cloth)throw Error();
     const next=settings(data.parameters),trial=uaDress(id,next);
     const valid=trial.userData.cloth.restore(data.cloth);
     trial.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
     if(!valid||signal.aborted)throw Error();
     p=next;step=4;update();current().restore(data.cloth);panel.querySelector("[data-unpin]").disabled=!current().pins.size;status.textContent='已导入结形';
    }catch{status.textContent='请选择包含织腰带结形的 JSON 配方'}
   };
  }
  panel.oninput=({target:t})=>{
   if(t.type==='file')return;
   if(t.name==='hold')return;
   if(t.name==='uaSwing'&&belt){
    p.uaSwing=+t.value;t.nextElementSibling.value=t.value;
    holder.children[0].userData.cloth.setSwing(p.uaSwing);return;
   }
   if(t.name==='pair'){
    pair=t.checked;
    if(belt){
     holder.children[0].userData.cloth.setSkirt(pair);
     if(pair)holder.add(uaDress(skirtId,p));
     else if(holder.children[1]){
      const skirt=holder.children[1];holder.remove(skirt);
      skirt.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
     }
     viewer.invalidate();return;
    }
   }
   else if(t.name==='stage')step=+t.value;
   else {
    p[t.name]=t.type==='range'?+t.value:t.value;
    if(t.name==='uaTie'){step=4;p.uaBias=t.value==='2'?-.09:.14;p.uaBlack=t.value==='1'?'black':'green'}
    if(t.name==='uaBlack')p.uaTie=t.value==='black'?'1':'0';
   }
   update();
  };
  panel.querySelector('[data-restore]').onclick=()=>{p=settings();step=4;pair=false;update()};
  for(const b of root.querySelectorAll('[data-ua-download]'))b.onclick=e=>{
   e.preventDefault();const ext=b.dataset.uaDownload,a=document.createElement('a');
   const data=ext==='glb'?wearableGLB(holder.children[0],id,p):JSON.stringify({schema:'ww-node-recipe-v1',id,parameters:p,...(belt&&current()?{cloth:current().checkpoint()}: {})},null,2);
   a.href=URL.createObjectURL(new Blob([data]));a.download=id+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  signal.addEventListener('abort',()=>viewer.cleanup(),{once:true});
 }
 return [id,{page,mount}];
}
export const uaEditors=[editor(skirtId),editor(beltId)];
