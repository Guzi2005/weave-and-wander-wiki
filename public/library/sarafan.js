import {Vector3} from '../vendor/three/build/three.module.js';
import {nodeDownloads,nodeActions,editorButton} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {attachSmoothUnderbody} from './garment-patterns-model.js';
import {costume,category,documentation,link,masha} from './russian-costume.js';
import {capSpecs,embroiderySpecs,motionSpecs,pleatSpec,sarafanSpecs,museumSpecs,shirtSpecs,sarafanPresets,sarafanRecipe,costumeRecipe,sarafanDrawing,sarafanGLB,buildSarafan} from './sarafan-model.js';

const cover=id=>'/assets/node-styles/'+id+'.webp';
function reference(id,look,back){
  const item=costume[id];
  const historic=id==='sarafan'&&look===1,blue=id==='sarafan'&&look===0;
  const image=id!=='sarafan'?'/assets/research/sarafan/'+id+'.webp':historic?'/assets/research/sarafan/kirillov.webp':cover(blue?'sarafan-indigo':back?'sarafan-back':id);
  const caption=historic?'基里洛夫 · 历史照片':blue?'蓝地红襟 · 推绘':item.number+' · 复原示意';
  const src=historic?'#/asset/WW-LOC-03954':blue?category(id):id==='sarafan'?item.source:id==='povoynik'?'#/asset/WW-GRM-V-2990':'#/asset/WW-FIT-RUBAKHA';
  return `<small>服饰类别</small><a href="${category(id)}">${item.label} · ${item.ru}</a>
    <a class="sar-sample" href="${src}" ${src.startsWith('https:')?'target="_blank" rel="noopener"':''}><img class="sar-ref" src="${image}" alt="${caption}"><small>${caption}</small></a>
    ${blue||historic?'':link(item.source,'馆藏原图')}
    ${id==='sarafan'?link(masha,'动画参考 · 玛莎'):id==='rubakha'?'<a href="#/asset/WW-BIB-TKZ-2018">基日图册 · 图 40</a>':''}`;
}
const group=(title,body)=>`<fieldset><legend>${title}</legend>${body}</fieldset>`;
const row=([k,label,min,max,step,unit=k==='buttons'?'颗':'cm'])=>`<label>${label}<input type="range" data-sar-key="${k}" min="${min}" max="${max}" step="${step}"><span><input type="number" aria-label="${label}数值" data-number="${k}" min="${min}" max="${max}" step="${step}">${unit}</span></label>`;
const colors=opts=>`<div class="toga-colors">${opts.map(([k,label])=>`<label>${label}<input type="color" data-sar-key="${k}"></label>`).join('')}</div>`;
const steps=html=>'<div class="toga-steps">'+html+'</div>';
const lookButtons=sarafanPresets.map(({label},i)=>`<button data-sar-look="${i}"><i></i>${label}</button>`).join('');
export function sarafanPage(id='sarafan'){
  const item=costume[id],hat=id==='povoynik';
  const meta=[['地域','俄罗斯'],['年代',item.period],['馆藏','<a href="#/research/institutions/entries/state-russian-museum">俄罗斯博物馆</a>'],['编号',item.number],['尺寸',item.size],['材质与技法',item.materials],['标签',item.tags.join(' · ')]];
  return `<article class="shell-band-page toga-page sarafan-page" data-sar-node="${id}">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],[hat?'帽子':id==='rubakha'?'上衣':'服装版型','#/asset/node-'+item.group],item.label)}
    <header class="ap-detail-heading"><h1>${item.label} <small lang="ru">${item.ru}</small></h1>
      ${nodeActions(editorButton('flat-cut?preset='+id,'data-cut-link'+(hat?' hidden':'')),nodeDownloads('data-sar-download','',true))}</header>
    <div class="shell-band-editor outfit-editor">
      <div class="ap-stage sar-stage" data-mode="model"><div data-sar-model></div><div data-sar-sheet></div></div>
      <div class="outfit-fields">
        ${steps('<button data-sar-mode="model">试穿</button><button data-sar-mode="both">联动</button><button data-sar-mode="sheet">裁片</button><button data-sar-back>背面</button>')}
        <div class="toga-looks" data-looks>${lookButtons}</div>
        <div class="sar-layers" aria-label="穿搭图层" data-layers></div>
        <div data-edit-layer></div>
        ${group('穿搭与动态',steps('<button data-option="wrap">包裹</button><button data-option="collision">碰撞</button><button data-sar-reset>重设</button>')+motionSpecs.map(row).join(''))}
      </div>
    </div>
    ${documentation(id)}
    <template data-source-site><div class="rm-toc-site node-object" data-sar-source>${reference(id,2,false)}</div></template>
    <template data-asset-metadata><dl class="kamon-metadata" aria-label="元数据">${meta.map(([name,value])=>`<dt>${name}</dt><dd>${value}</dd>`).join('')}</dl></template>
  </article>`;
}

export async function mountSarafan(root,signal){
  const panel=root.querySelector('.sarafan-page'),id=panel.dataset.sarNode;
  const find=q=>panel.querySelector(q),stage=find('.sar-stage'),sheet=find('[data-sar-sheet]'),host=find('[data-sar-model]');
  let layer=id,look=2,p,active='',model,cloth,viewer,frame,back=id==='povoynik',drag,underbody;
  function reset(){
    const solo=id==='rubakha',hat=id==='povoynik';
    p=sarafanRecipe({...sarafanPresets[look].params,shirtOnly:solo,capOnly:hat,...(solo?{cap:false}:{})}).parameters;
    layer=id;active='';
  }
  const wearing=k=>k==='povoynik'?p.cap:!p.capOnly&&(k==='rubakha'?!p.noShirt:!p.shirtOnly);
  let closeUp=id==='povoynik',hatView;
  const rotate=(yaw,resetView=false)=>{
    back=yaw>120;
    const reframe=closeUp!==p.capOnly||resetView;
    closeUp=p.capOnly;
    if(reframe&&closeUp&&hatView){
      viewer.restorePortraitPose({...hatView,yaw:yaw*Math.PI/180});
      return;
    }
    viewer?.setPortraitFrame(closeUp?1.14:2.94,new Vector3(0,closeUp?2.33:1.38,0),yaw,
      {center:reframe,fit:true,minWidth:1.12});
  };
  function dispose(){
    cloth?.removeFromParent();
    cloth?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  }
  const hidden=new Set();
  function rebuild(){
    if(!model)return;
    dispose();
    if(!p.capOnly&&!underbody){
      const original=new Set();
      model.traverse(o=>{if(o.visible)original.add(o)});
      underbody=attachSmoothUnderbody(model);
      for(const o of original)if(!o.visible)hidden.add(o);
    }
    if(underbody)underbody.visible=!p.capOnly;
    for(const o of hidden)o.visible=p.capOnly;
    cloth=buildSarafan(p,active);model.add(cloth);viewer?.invalidate();
  }
  function layers(){
    const items=p.outerShirt?['rubakha','sarafan']:['sarafan','rubakha'];
    find('[data-layers]').innerHTML=['povoynik',...items].map((k,i)=>{
      const name=costume[k].label,on=wearing(k);
      return `<div data-layer="${k}" draggable="${i>0}" class="sar-layer">
        <button data-select="${k}" aria-pressed="${layer===k}"><img src="${k==='sarafan'?cover(k):'/assets/research/sarafan/'+k+'.webp'}" alt="">${name}</button>
        ${i?`<button data-swap title="${i===1?'移到内层':'移到外层'}" aria-label="${name}${i===1?'移到内层':'移到外层'}">${i===1?'↓':'↑'}</button>`:''}
        <button data-toggle="${k}" aria-label="${on?'取下':'穿戴'}${name}" aria-pressed="${on}"><img width="19" src="/library/icons/tabler/eye${on?'':'-closed'}.svg" alt=""></button></div>`;
    }).join('');
    const dress=layer==='sarafan',hat=layer==='povoynik';
    find('[data-looks]').hidden=!dress;
    for(const b of panel.querySelectorAll('[data-option="collision"],[data-option="wrap"],[data-sar-key="gap"]')){
      (b.tagName==='INPUT'?b.closest('label'):b).hidden=p.capOnly||(b.dataset.option!=='collision'&&(p.shirtOnly||p.noShirt));
    }
    find('[data-edit-layer]').innerHTML=dress?
      group('裙身与裁片',[...(p.museum?museumSpecs:sarafanSpecs),pleatSpec].map(row).join('')+
        colors([['color','裙身'],['trimColor','襟带'],['edge','缘边']])+(!p.museum?'<button data-option="stripe">纵条</button>':'')):
      hat?group('帽顶与系带',capSpecs.map(row).join('')+colors([['velvet','丝绒'],['braid','额带'],['ribbon','系带']]))+
        group('金线刺绣',embroiderySpecs.map(row).join('')+colors([['gold','金线']])):
      group('衫身与袖口',shirtSpecs.map(row).join('')+colors([['shirt','衫色']]));
    if(hat)stage.dataset.mode='model';
    for(const el of panel.querySelectorAll('[data-sar-mode]:not([data-sar-mode="model"]),[data-sar-download="svg"],[data-cut-link]'))el.hidden=hat;
    find('[data-cut-link]').href='#/experience/flat-cut?preset='+layer;
  }
  const drawing=()=>({...p,shirtOnly:layer==='rubakha',capOnly:false});
  function sync(){
    for(const el of panel.querySelectorAll('[data-sar-key],[data-number]'))el.value=p[el.dataset.sarKey||el.dataset.number];
    for(const b of panel.querySelectorAll('[data-option]'))b.setAttribute('aria-pressed',p[b.dataset.option]);
    for(const b of panel.querySelectorAll('[data-sar-mode]'))b.setAttribute('aria-pressed',b.dataset.sarMode===stage.dataset.mode);
    for(const b of panel.querySelectorAll('[data-sar-look]'))b.setAttribute('aria-pressed',+b.dataset.sarLook===look);
    find('[data-sar-back]').textContent=back?'正面':'背面';
    sheet.innerHTML=layer==='povoynik'?'':sarafanDrawing(drawing(),active);
    for(const g of sheet.querySelectorAll('[data-panel]')){
      g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-pressed',g.dataset.panel===active);
    }
    const source=reference(layer,look,back);
    for(const el of [find('template[data-source-site]').content.firstElementChild,...document.querySelectorAll('[data-sar-source]')]){
      if(el.dataset.key!==layer+look+back){el.innerHTML=source;el.dataset.key=layer+look+back}
    }
    cancelAnimationFrame(frame);frame=requestAnimationFrame(rebuild);
  }
  panel.addEventListener('input',e=>{
    const k=e.target.dataset.sarKey;
    if(k){p[k]=e.target.type==='color'?e.target.value:e.target.valueAsNumber;active='';sync()}
  },{signal});
  panel.addEventListener('change',e=>{
    const k=e.target.dataset.number;
    if(k){p=sarafanRecipe({...p,[k]:e.target.valueAsNumber}).parameters;sync()}
  },{signal});
  const list=find('[data-layers]');
  list.addEventListener('dragstart',e=>{
    const k=e.target.closest('[data-layer]')?.dataset.layer;
    if(!k||k==='povoynik'){e.preventDefault();return}
    drag=k;e.dataTransfer.setData('text/plain',k);
  },{signal});
  list.addEventListener('dragover',e=>{if(drag)e.preventDefault()},{signal});
  list.addEventListener('dragend',()=>{drag=null},{signal});
  list.addEventListener('drop',e=>{
    e.preventDefault();
    const k=e.target.closest('[data-layer]')?.dataset.layer;
    if(drag&&k&&k!==drag&&k!=='povoynik'){p.outerShirt=!p.outerShirt;layers();sync()}
    drag=null;
  },{signal});
  sheet.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  },{signal});
  function toggle(k){
    const visible=Object.keys(costume).filter(wearing);
    if(visible.includes(k)&&visible.length===1)return;
    if(visible.includes(k))visible.splice(visible.indexOf(k),1);else visible.push(k);
    if(p.capOnly&&k==='sarafan')visible.push('rubakha');
    p.cap=visible.includes('povoynik');
    p.capOnly=p.cap&&visible.length===1;
    p.noShirt=!visible.includes('rubakha');
    p.shirtOnly=!visible.includes('sarafan')&&!p.capOnly;
    if(!wearing(layer))layer=visible.at(-1);
    rotate(back?180:12);
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button,[data-panel],[data-sar-download],[data-cut-link]');
    if(!b)return;
    const {sarMode:mode,sarLook:index,sarDownload:format,panel:key,option,select,toggle:k}=b.dataset;
    if(b.hasAttribute('data-cut-link')){
      sessionStorage.setItem('ww-cut-'+layer,JSON.stringify(drawing()));return;
    }
    if(format){
      e.preventDefault();
      const name=format==='svg'?layer:p.capOnly?'povoynik':p.shirtOnly&&!p.cap?'rubakha':'sarafan';
      const data=format==='svg'?sarafanDrawing(drawing()):format==='glb'?sarafanGLB(p):JSON.stringify(costumeRecipe(name,p),null,2);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([data],{type:{svg:'image/svg+xml',glb:'model/gltf-binary',json:'application/json'}[format]}));
      a.download=name+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      b.closest('details').open=false;return;
    }
    if(mode)stage.dataset.mode=mode;
    else if(key){
      active=active===key?'':key;
      rotate(({front:0,back:180,fore:78,rear:121,strap:30,wedge:108,spine:180,sleeve:68,cuff:68,gusset:70})[active]??12);
    }else if(index!==undefined){
      look=+index;p=sarafanRecipe(sarafanPresets[look].params).parameters;active='';rotate(12);layers();
    }else if(b.hasAttribute('data-sar-reset')){reset();rotate(id==='povoynik'?180:12,true);layers()}
    else if(b.hasAttribute('data-sar-back'))rotate(back?0:180);
    else if(option)p[option]=!p[option];
    else if(b.hasAttribute('data-swap')){p.outerShirt=!p.outerShirt;layers()}
    else if(select||k){
      active='';
      if(select)layer=select;
      if(k||!wearing(select))toggle(k||select);
      layers();
    }else return;
    sync();
    if(key&&e.detail===0)sheet.querySelector('[data-panel="'+key+'"]').focus();
  },{signal});
  for(const b of panel.querySelectorAll('[data-sar-look]')){
    const q=sarafanPresets[b.dataset.sarLook].params;
    b.querySelector('i').style.background='linear-gradient(115deg,'+q.color+' 58%,'+q.trimColor+' 58% 80%,'+q.edge+' 80%)';
  }
  reset();layers();sync();
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  viewer=mountViewer(host,{root:host,staticPose:true,modelUrl:'/experience/profile-granddaughter.glb',
    initialYaw:back?180:12,portraitLift:p.capOnly?1.05:.15,portraitHeight:p.capOnly?1.14:2.94,portraitMinWidth:1.12,target:new Vector3(0,p.capOnly?2.33:1.38,0),
    prepareModel(avatar){model=avatar;rebuild()},
    onFrame(...args){
      if(!hatView&&id==='povoynik'&&viewer)hatView=viewer.portraitPose();
      return cloth?.userData.advance?.(...args);
    },
    onError:error=>{host.textContent=error.message}
  });
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);dispose();viewer.cleanup()},{once:true});
}
