import {nodeV1,nodeSnapshot} from './node-contract.js';
import {estonianTags,estonianLocator} from './estonian-locality.js';
import {recipeMenu,bindRecipe} from './asset-detail-ui.js';
import {mountStreamerEditor} from './braid-streamers.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {bunAccessory} from './braid-catalog.js';
import {HEAD_HEIGHT,headRatio} from './head-scale.js';
import {braidMotionProfile} from './braid-motion-profile.js';
import {placementControls,mountPlacement} from './braid-position-ui.js';
import {modelToolbar,mountModelToolbar} from './model-toolbar.js';
const fallback={
  ornament_yaw:180,ornament_height:0,ornament_scale:1,ornament_depth:.16,bun_depth:.16,tie_position:.82,tie_width:.022,tie_wraps:1,tie_span:.10,tie_length:.15,tie_spread:28,
  braid_count:4,length:.55,taper:.5,puffiness:1,feed_mask:.5,ribbon_tail:0,bundle_tie:0,
  fall_spread:.185,fall_wave:.25,pitch_bias:0,
  '圈数':2,crown_profile:0,
  '编织股数':3,
  '辫半宽 / m':.12,
  '交叉节距 / m':.35,
  '径向厚度 / m':.06,
  '单股粗细倍率':1,
  '交叉相位 / °':0,
  '纤维纹理强度':.5
};
// The file id is the chosen variant, not the editor's registration id.
export const braidRecipe=Object.freeze({...nodeV1,write:nodeSnapshot});

const settings=[
  {key:'braid_count',label:'辫子数量',styles:['array','scalp'],min:2,max:80,step:1},
  {key:'ornament_yaw',label:'绕头位置 / °',min:90,max:270,step:1},
  {key:'ornament_height',label:'后脑仰角 / °',min:-35,max:65,step:1},
  {key:'ornament_scale',label:'髻身大小 / 倍',min:.55,max:1.65,step:.01},
  {key:'ornament_depth',label:'髻心隆起 / x',min:.06,max:.24,step:.003},
  {key:'bun_depth',label:'髻心隆起 / x',styles:['bun'],min:.06,max:.24,step:.003},
  {key:'length',label:'下垂段长度 / x',styles:['single','double','array','scalp'],min:.12,max:1.7,step:.01},
  {key:'fall_spread',label:'离中线距离 / x',styles:['single','double'],min:0,max:.36,step:.005},
  {key:'fall_wave',label:'垂辫弯曲度',styles:['single','double'],min:0,max:1,step:.01},
  {key:'pitch_bias',label:'疏密渐变',styles:['single','double'],min:-.6,max:.6,step:.01,ticks:['根密','均匀','尾密']},
  {key:'taper',label:'辫尾粗细',min:-1,max:1,step:.01,ticks:['−1 增粗','0','1 收细']},
  {key:'puffiness',label:'蓬松度',min:0,max:1,step:.01},
  {key:'feed_mask',label:'贴头加股比例',styles:['scalp'],min:0,max:1,step:.01},
  {key:'ribbon_tail',label:'丝带留尾 / x',min:0,max:.5,step:.01},
  {key:'bundle_tie',label:'末端扎拢位置',styles:['single','double','array','scalp'],min:0,max:1,step:.01},
  {key:'tie_position',label:'系绳位置（从发根到辫尾）',min:0,max:1,step:.01},
  {key:'tie_width',label:'绳带宽度 / x',min:.006,max:.07,step:.001},
  {key:'tie_wraps',label:'缠绕圈数',min:1,max:4,step:1},
  {key:'tie_span',label:'单侧结翼宽 / x',min:.035,max:.22,step:.005},
  {key:'tie_length',label:'垂带弧长 / x',min:.03,max:2.8,step:.005},
  {key:'tie_spread',label:'垂带张角 / °',min:5,max:65,step:1},
  {key:'圈数',styles:['crown','bun','wreath'],min:1,max:3,step:1,ticks:[1,2,3]},
  {key:'crown_profile',label:'双盘辫轮廓',styles:['crown'],min:0,max:1,step:.01,ticks:['贴头','摩梭原式']},
  {key:'编织股数',min:2,max:6,step:1,ticks:[2,3,4,5,6]},
  {key:'辫半宽 / m',label:'辫束半宽 / x',min:.003,max:.22,step:.001},
  {key:'交叉节距 / m',label:'编织间距 / x',min:.04,max:.8,step:.01},
  {key:'径向厚度 / m',label:'盘绕厚度 / x',min:.003,max:.19,step:.001},
  {key:'单股粗细倍率',label:'单股粗细',min:.5,max:1.6,step:.05},
  {key:'交叉相位 / °',min:-180,max:180,step:5,ticks:[-180,-90,0,90,180]},
  {key:'纤维纹理强度',min:0,max:1,step:.01}
];
const styleNames={crown:'盘辫',single:'单麻花',double:'双麻花',bun:'盘发发髻',wreath:'环头冠辫',array:'阵列细辫',scalp:'贴头编辫'};
const weaveNames={classic:'正向交织',reverse:'反向交织',twist:'双股绳辫',fishtail:'鱼骨辫',ponytail:'马尾'};
const styleTitle=(style,mode)=>mode==='ponytail'?(style==='double'?'双马尾':'单马尾'):styleNames[style]||style;
for(const setting of settings){
  if(!setting.label?.endsWith(' / x'))continue;
  setting.label=setting.label.replace(' / x',' / 头高');
  setting.headScale=true;
  setting.min=headRatio(setting.min);setting.max=headRatio(setting.max);setting.step=.001;
}
const settingByKey=new Map(settings.map(setting=>[setting.key,setting]));
const safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const decimals=step=>(String(step).split('.')[1]||'').length;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
function format(value,step=0){
  const number=Number(value);
  if(!Number.isFinite(number))return '';
  const digits=decimals(step);
  return digits?number.toFixed(digits):String(Math.round(number));
}
function snap(value,min,step){
  const number=Number(value);
  if(!Number.isFinite(number))return min;
  const precision=Math.max(decimals(min),decimals(step));
  return Number((min+Math.round((number-min)/step)*step).toFixed(precision));
}
function variantValue(variant,key){
  if(key==='tie_position'&&variant.parameters.tie_position==null&&variant.parameters.weave_mode==='ponytail')return .045;
  const value=Number(variant?.parameters?.[key]);
  const raw=Number.isFinite(value)?value:fallback[key];
  return settingByKey.get(key)?.headScale?headRatio(raw):raw;
}
function colorOf(variant,key){
  const value=variant?.parameters?.[key];
  return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:null;
}
function parameterRow(setting,index,value){
  const id='braid-range-'+index;
  const shown=format(value,setting.step);
  const ticks=setting.ticks?`<div class="braid-ticks" aria-hidden="true">${setting.ticks.map(tick=>`<span>${tick}</span>`).join('')}</div>`:'';
  return `<div class="braid-param">
    <label for="${id}">${safe(setting.label||setting.key)}</label>
    <div class="braid-slider"><input id="${id}" data-key="${safe(setting.key)}" type="range" min="${setting.min}" max="${setting.max}" step="${setting.step}" value="${value}">${ticks}</div>
    <input class="braid-number" id="braid-number-${index}" data-number-for="${id}" aria-label="${safe(setting.label||setting.key)} 数值" type="number" inputmode="decimal" min="${setting.min}" max="${setting.max}" step="${setting.step}" value="${shown}">
  </div>`;
}
function segmented(name,label,options,value,attribute){
  return `<div class="braid-segments" role="radiogroup" aria-label="${label}">${Object.entries(options).map(([key,text])=>
    `<label><input type="radio" name="${name}" value="${key}" ${attribute} ${key===value?'checked':''}><span>${text}</span></label>`
  ).join('')}</div>`;
}
const motionSettings=[['flexibility','弯曲柔度'],['damping','回摆阻尼'],['lag','辫尾滞后']];
const nodeSections=[
  ['presets','造型预设','tabler/diamond','预设'],['shape','辫型与尺寸','tabler/ruler','辫型'],['weave','编织结构','tabler/adjustments','编法'],
  ['ribbon','发股材质','tabler/curly-loop','材质'],['bun','附加发髻','wardrobe/bun','发髻'],['tie','发绳','wardrobe/tie','发绳'],
  ['motion','发辫物理','tabler/adjustments','回摆'],['color','发色与纹理','wardrobe/hair-color','发色']
];
function nodeRail(style){
  return `<div class="braid-node-rail" role="group" aria-label="发辫节点参数">${nodeSections.filter(([k])=>(k!=='motion'||!['crown','bun','wreath'].includes(style))&&(k!=='bun'||style!=='bun')).map(([key,label,icon,short])=>
    `<button type="button" data-node-section="${key}" aria-label="${label}" title="${label}" aria-controls="braid-section-${key}" aria-expanded="false"><img src="/library/icons/${icon}.svg" alt="">${short}</button>`
  ).join('')}</div>`;
}
function mountNodeRail(root,signal,draw){
  const stage=root.querySelector('.braid-stage'),rail=stage.querySelector('.braid-node-rail');
  const tools=stage.querySelector('.av-tools'),panel=stage.querySelector('.braid-node-panel');
  const modes=root.querySelectorAll('[data-braid-mode]');
  tools.hidden=true;
  for(const mode of modes)mode.addEventListener('click',()=>{
    if(mode.getAttribute('aria-pressed')==='true')return;
    const avatar=mode.dataset.braidMode==='avatar';
    if(avatar)show('');
    else stage.dispatchEvent(new CustomEvent('node-panel-opening',{bubbles:true}));
    for(const b of modes)b.setAttribute('aria-pressed',String(b===mode));
    tools.hidden=!avatar;
    rail.hidden=avatar;
  },{signal});
  function show(key){
    if((stage.dataset.nodeSection||'')===key)return;
    if(stage.dataset.nodeSection==='shape'&&key!=='shape'&&stage.querySelector('[data-portrait]').dataset.pickHead==='true')stage.querySelector('[data-pick-root]').click();
    if(key)stage.dataset.nodeSection=key;else delete stage.dataset.nodeSection;
    panel.hidden=!key;
    panel.scrollTop=0;
    for(const b of rail.children){
      const active=b.dataset.nodeSection===key;
      b.setAttribute('aria-expanded',String(active));
      root.querySelector('#'+b.getAttribute('aria-controls')).hidden=!active;
    }
    if(key==='presets')panel.querySelector('[data-variant][aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    draw();
  }
  rail.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    const key=b.getAttribute('aria-expanded')==='true'?'':b.dataset.nodeSection;
    if(key)stage.dispatchEvent(new CustomEvent('node-panel-opening',{bubbles:true}));
    show(key);
  },{signal});
  stage.addEventListener('keydown',event=>{
    const key=stage.dataset.nodeSection;
    if(event.key==='Escape'&&key){show('');rail.querySelector('[data-node-section="'+key+'"]').focus();}
  },{signal});
  stage.addEventListener('avatar-panel-opening',()=>show(''),{signal});
}
export function braidPage(variants,initial){
  const index=Math.max(0,variants.findIndex(variant=>variant.id===initial));
  const variant=variants[index];
  const hair=colorOf(variant,'发色')||'#29252b';
  const braid=colorOf(variant,'发辫色')||hair;
  const style=variant.style||'crown',title=styleTitle(style,variant.parameters.weave_mode);
  const drape=['single','double'].includes(style)
    ?segmented('braid-drape','垂辫位置',{front:'身前',back:'身后'},variant.parameters.drape||'front','data-drape'):'';
  const options=variants.map((v,i)=>`<button type="button" data-variant="${i}" aria-label="${safe(v.label)}" title="${safe(v.label)}" aria-pressed="${i===index}"><img alt="" src="/assets/node-styles/previews/${encodeURIComponent(v.id)}.webp"><span>${safe(v.label)}</span></button>`).join('');
  const groupOf=key=>{
    if(key.startsWith('ornament_'))return 'bun';
    if(key.startsWith('tie_'))return 'tie';
    if(['编织股数','交叉节距 / m','单股粗细倍率','交叉相位 / °','feed_mask','pitch_bias'].includes(key))return 'weave';
    if(['ribbon_tail','bundle_tie'].includes(key))return 'ribbon';
    return key==='纤维纹理强度'?'color':'shape';
  };
  const rows=group=>settings.map((s,i)=>{
    if(s.key==='ribbon_tail'||groupOf(s.key)!==group || (s.styles&&!s.styles.includes(style)))return '';
    return parameterRow(s.key==='braid_count'&&style==='scalp'?{...s,min:1,max:48}:s,i,variantValue(variant,s.key));
  }).join('');
  return `<article data-braid class="braid-page">
  ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['发型','#/asset/node-hair'],['发辫','#/asset/node-braids'],title)}
  ${recipeMenu()}
  <div class="braid-heading">
    <div role="group" aria-label="编辑对象"><button type="button" data-braid-mode="braid" aria-pressed="true">发辫</button>
      <button type="button" data-braid-mode="avatar" aria-pressed="false">模特</button></div>
    <h1 data-current-braid>${safe(variant.label)}</h1>
    <button type="button" class="braid-restore" data-restore disabled title="恢复所选样式的参数与颜色"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4v6h6"/><path d="M4.6 10a8 8 0 1 1 2.1 8"/></svg><span>恢复预设</span></button>
    <span class="braid-status" data-status role="status"></span>
  </div>
  ${variant.id==='single-simuna'?'<div class="mp-asset-links">'+estonianTags(true)+'</div>'+estonianLocator(true):''}
  <div class="braid-layout">
    <div class="braid-stage">
      ${modelToolbar()}
      ${nodeRail(style)}
      <div class="braid-node-panel" hidden>
      <fieldset id="braid-section-presets" hidden><legend>造型预设</legend><div data-presets>${options}</div>
      ${style==='single'?'<details data-simuna-snapshot hidden><summary>Simuna · 迁移前快照</summary><p>原图中后发被宽带遮盖，单辫为试配发型。</p><img src="/assets/node-styles/snapshots/simuna-braid-v1.webp" loading="lazy" alt="原版单辫背面"><a href="/assets/node-styles/snapshots/simuna-braid-v1.glb" download>原版模型</a> · <a href="/assets/node-styles/snapshots/simuna-braid-v1.json" download>参数与路径</a></details>':''}</fieldset>
      <fieldset id="braid-section-shape" hidden><legend>辫型与尺寸</legend><div class="braid-dimensions">${drape}${rows('shape')}</div>
        <details data-braid-placement><summary>发根位置</summary>${placementControls()}</details></fieldset>
      <fieldset id="braid-section-weave" hidden><legend>编织结构</legend><label>编法 <select data-weave>${Object.entries(weaveNames).filter(([key])=>key!=='ponytail'||['single','double'].includes(style)).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label>${rows('weave')}</fieldset>
      <fieldset id="braid-section-ribbon" hidden><legend>发股材质</legend><div data-materials></div>${rows('ribbon')}</fieldset>
      <fieldset id="braid-section-bun" hidden><legend>附加发髻</legend><label>后脑发髻 <select data-bun><option value="">无</option>${bunAccessory.variants.map(v=>`<option value="${v.id}">${v.label}</option>`).join('')}</select></label>${rows('bun')}</fieldset>
      <fieldset id="braid-section-motion" hidden><legend>发辫物理</legend><label><input type="checkbox" data-motion-auto checked> 随辫型与粗细调整</label>
      ${motionSettings.map(([key,label])=>parameterRow({key,label,min:0,max:100,step:1},key,braidMotionProfile({...variant.parameters,style})[key]).replace('data-key=', 'data-motion-key=')).join('')}
      <small>拖动模特转身可观察回摆。阻尼越大，摆动停得越快。</small></fieldset>
      <fieldset id="braid-section-tie" hidden><legend>发绳</legend>${segmented('braid-tie-style','发绳样式',{off:'不佩戴',plain:'无结','single-loop':'单耳结',bow:'蝴蝶结',streamers:'飘带'},'off','data-tie-style')}<label data-tie-swatch>发绳颜色 <input type="color" data-tie-color></label><label data-loose-row><input type="checkbox" data-tie-loose> 绳下散开</label>${rows('tie')}<div data-streamers hidden><div data-streamer-list></div><button type="button" data-add-streamer>添加飘带</button></div></fieldset>
      <fieldset id="braid-section-color" hidden><legend>发色与纹理</legend>${rows('color')}<div class="braid-colors"><label>发辫色 <input type="color" data-key="发辫色" value="${safe(braid)}"></label><button type="button" data-link-colors aria-label="联动发辫色与发色" title="联动发辫色与发色" aria-pressed="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M9 8H6a4 4 0 0 0 0 8h3m6-8h3a4 4 0 0 1 0 8h-3"/><path class="braid-link-bridge" d="M8 12h8"/></svg></button><label>发色 <input type="color" data-key="发色" value="${safe(hair)}"></label></div></fieldset>
      </div>
      <div class="braid-viewport" data-portrait aria-label="${safe(title)}佩戴三维半身像，可拖动旋转和缩放"><span class="braid-loading" role="status">正在准备三维预览…</span></div>
    </div>

  </div>
</article>`;
}
export async function mountBraid(root,variants,signal){
  mountNodeRail(root,signal,draw);
  const controls=[...root.querySelectorAll('[data-key]')];
  const toggle=root.querySelector('[data-link-colors]'),restore=root.querySelector('[data-restore]');
  const status=root.querySelector('[data-status]');
  const braid=root.querySelector('[data-key="发辫色"]'),hair=root.querySelector('[data-key="发色"]');
  let update,linked=true,lastEdited=braid;
  const appearance=mountModelToolbar(root,signal,draw,hair,toggle);
  const strip=root.querySelector('[data-presets]'), buttons=[...strip.children];
  const weave=root.querySelector('[data-weave]'),editor=root.querySelector('[data-materials]');
  let materials=[];
  function defaults(){
    const p=selected().parameters;
    return Array.from({length:6},(_,i)=>i===Number(p.ribbon_slot??-1)
      ?{material:'ribbon',color:p.ribbon_color||'#ad4655',thickness:1}
      :{material:'hair',color:null,thickness:1});
  }
  function renderMaterials(){
    const count=weave.value==='ponytail'?1:Number(strands.value);
    editor.innerHTML=materials.slice(0,count).map((m,i)=>`<div data-strand="${i}"><span>第 ${i+1} 股</span>
      ${segmented('braid-material-'+i,'第 '+(i+1)+' 股材质',{hair:'头发',yarn:'毛线',ribbon:'丝带'},m.material,'data-part="material"')}
      <input type="color" aria-label="第 ${i+1} 股颜色" data-part="color" value="${safe(m.color||braid.value)}">
      <label data-yarn-width ${m.material==='yarn'?'':'hidden'}>毛线粗细 <input type="range" aria-label="第 ${i+1} 股毛线粗细" data-part="thickness" min=".5" max="2" step=".05" value="${m.thickness}"></label></div>`).join('');
  }
  editor.addEventListener('input',({target})=>{
    const row=target.closest('[data-strand]'),key=target.dataset.part;
    if(!row||!key)return;
    materials[row.dataset.strand][key]=key==='thickness'?Number(target.value):target.value;
    if(key==='material')row.querySelector('[data-yarn-width]').hidden=target.value!=='yarn';
    draw();
  },{signal});
  const strands=root.querySelector('[data-key="编织股数"]');
  const drapeOptions=[...root.querySelectorAll('[data-drape]')];
  const drape=()=>drapeOptions.find(input=>input.checked)?.value;
  for(const option of drapeOptions)option.addEventListener('change',draw,{signal});
  let index=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true');
  const selected=()=>variants[index];
  const placement=mountPlacement(root,signal,draw);
  for(const details of root.querySelectorAll('[data-braid-placement],[data-simuna-snapshot]')){
    details.addEventListener('toggle',()=>{
      if(details.open)details.scrollIntoView({block:'nearest',inline:'nearest'});
      else details.querySelector('[data-pick-root][aria-pressed=true]')?.click();
    },{signal});
  }
  function syncMode(requested=strands.value){
    const mode=weave.value,pony=mode==='ponytail',twist=mode==='twist',fish=mode==='fishtail';
    if(drapeOptions.length){
      drapeOptions[0].closest('.braid-segments').hidden=pony;
      for(const key of ['fall_spread','fall_wave','pitch_bias']){
        root.querySelector('[data-key="'+key+'"]').closest('.braid-param').hidden=pony;
      }
    }
    const min=twist?2:fish?4:3,max=twist?2:6,step=fish?2:1;
    const num=strands.closest('.braid-param').querySelector('input[type=number]');
    const value=clamp(snap(requested,min,step),min,max);
    for(const input of [strands,num]){input.min=min;input.max=max;input.step=step;input.value=value;input.disabled=twist||pony;}
    strands.closest('.braid-param').querySelector('label').textContent=fish?'两束内的总股数':'编织股数';
    const ticks=strands.closest('.braid-param').querySelector('.braid-ticks');
    ticks.replaceChildren();
    for(let i=min;i<=max;i+=step){
      const tick=document.createElement('span');
      tick.textContent=String(i);
      ticks.append(tick);
    }
    ticks.hidden=twist||pony;
    for(const key of ['交叉节距 / m','单股粗细倍率','交叉相位 / °']){
      const row=root.querySelector('[data-key="'+key+'"]')?.closest('.braid-param');
      if(row)for(const field of row.querySelectorAll('input'))field.disabled=pony;
    }
    const style=selected().style||'crown',title=styleTitle(style,mode);
    root.querySelector('.rm-breadcrumb [aria-current="page"]').textContent=title;
    root.querySelector('[data-current-braid]').textContent=selected().label;
    renderMaterials();
  }
  function normalizedExtras(){
    const p=selected().parameters;
    return {weave_mode:p.weave_mode||'classic',ribbon_slot:String(p.ribbon_slot??-1),ribbon_color:p.ribbon_color||'#ad4655'};
  }
  const colorFor=(variant,control)=>control===hair
    ?(colorOf(variant,'发色')||'#29252b')
    :(colorOf(variant,'发辫色')||colorOf(variant,'发色')||'#29252b');
  const tieStyles=[...root.querySelectorAll('[data-tie-style]')],tieStyle=()=>tieStyles.find(input=>input.checked).value,tieColor=root.querySelector('[data-tie-color]');
  const looseTail=root.querySelector('[data-tie-loose]');
  looseTail.addEventListener('change',draw,{signal});
  const bun=root.querySelector('[data-bun]');
  bun.addEventListener('change',()=>{
    const preset=bunAccessory.variants.find(v=>v.id===bun.value);
    if(preset)root.querySelector('[data-key=ornament_depth]').value=headRatio(preset.parameters.bun_depth);
    draw();
  },{signal});
  const streamers=mountStreamerEditor(root.querySelector('[data-streamers]'),signal,draw);
  const defaultTie=()=>selected().parameters.tie_style??(selected().parameters.weave_mode==='ponytail'?'plain':'off');
  const defaultTieColor=()=>colorOf(selected(),'tie_color')||colorOf(selected(),'ribbon_color')||'#aa4149';
  for(const input of tieStyles)input.addEventListener('change',draw,{signal});
  tieColor.addEventListener('input',draw,{signal});
  const automatic=root.querySelector('[data-motion-auto]');
  const motionFields=[...root.querySelectorAll('[data-motion-key]')];
  automatic.addEventListener('change',draw,{signal});
  for(const field of motionFields)field.addEventListener('input',draw,{signal});
  const isDirty=()=>{
    if(!automatic.checked||streamers.dirty)return true;
    if(bun.value)return true;
    if(drapeOptions.length&&drape()!==(selected().parameters.drape||'front'))return true;
    if(looseTail.checked!==(selected().parameters.tie_loose===true))return true;
    if(tieStyle()!==defaultTie()||tieColor.value!==defaultTieColor().toLowerCase())return true;
    const variant=selected(),extra=normalizedExtras();
    if(placement.dirty||weave.value!==extra.weave_mode||JSON.stringify(materials)!==JSON.stringify(defaults()))return true;
    for(const control of controls){
      if(control===braid||control===hair){
        const expected=colorFor(variant,control===braid&&linked?hair:control);
        if(String(control.value).toLowerCase()!==expected.toLowerCase())return true;
        continue;
      }
      const setting=settingByKey.get(control.dataset.key);
      const current=Number(control.value),initial=variantValue(variant,control.dataset.key);
      if(!Number.isFinite(current)||Math.abs(current-initial)>Math.max(1e-9,(setting?.step||.001)/2))return true;
    }
    return false;
  };
  bindRecipe(root,signal,()=>braidRecipe.write({id:selected().id||'braid',label:selected().label,parameters:draw()}));
  function draw(){
    const params={...selected().parameters,...placement.parameters(),node_section:root.querySelector('.braid-stage').dataset.nodeSection||'',appearance:appearance(),style:selected().style||'crown',weave_mode:weave.value,ribbon_slot:-1,ribbon_tail:0,strand_materials:materials.slice(0,weave.value==='ponytail'?1:Number(strands.value))};
    for(const field of editor.querySelectorAll('[data-part=color]')){
      const strand=materials[field.closest('[data-strand]').dataset.strand];
      if(!strand.color)field.value=braid.value;
    }
    for(const control of controls){
      const key=control.dataset.key;
      if(settingByKey.get(key)?.headScale){
        const original=Number(selected().parameters[key]??fallback[key]);
        params[key]=Number(control.value)===headRatio(original)?original:Number(control.value)*HEAD_HEIGHT;
      }else params[key]=control.value;
      const field=control.closest('.braid-param')?.querySelector('[data-number-for]');
      if(field&&document.activeElement!==field)field.value=format(control.value,settingByKey.get(control.dataset.key)?.step);
    }
    const outline=root.querySelector('[data-key="crown_profile"]');
    if(outline)outline.closest('.braid-param').hidden=Number(params['圈数'])!==2;
    if(drapeOptions.length&&weave.value!=='ponytail')params.drape=drape();
    const profile=braidMotionProfile(params);
    params.motion={};
    for(const field of motionFields){
      const key=field.dataset.motionKey,number=field.closest('.braid-param').querySelector('[type=number]');
      if(automatic.checked)field.value=profile[key];
      field.disabled=number.disabled=automatic.checked;
      if(document.activeElement!==number)number.value=field.value;
      params.motion[key]=Number(field.value);
    }
    const style=tieStyle();
    const bound=style!=='off';
    params.tie_loose=bound&&looseTail.checked;
    root.querySelector('[data-loose-row]').hidden=!bound;
    for(const row of root.querySelectorAll('#braid-section-bun .braid-param'))row.hidden=!bun.value;
    params.bun_accessory=bun.value;
    params.tie_style=style;
    params.tie_color=tieColor.value;
    streamers.sync(style,tieColor.value);
    if(style==='streamers')params.tie_streamers=streamers.ends;
    const visible={tie_wraps:['plain'],tie_span:['bow','single-loop'],tie_length:['bow','single-loop'],tie_spread:[]};
    root.querySelector('[data-tie-swatch]').hidden=style==='off';
    for(const input of root.querySelectorAll('#braid-section-tie [data-key]')){
      input.closest('.braid-param').hidden=style==='off'||(visible[input.dataset.key]&&!visible[input.dataset.key].includes(style));
    }
    appearance.syncColors?.(colorFor(selected(),hair));
    restore.disabled=!isDirty();
    update?.(params);
    return params;
  }
  function apply(resetHair=false){
    const variant=selected();
    const snapshot=root.querySelector('[data-simuna-snapshot]');
    if(snapshot)snapshot.hidden=variant.id!=='single-simuna';
    for(const control of controls){
      if(control===hair){if(linked||resetHair)control.value=colorFor(variant,hair);}
      else if(control===braid)control.value=colorFor(variant,linked?hair:braid);
      else control.value=String(variantValue(variant,control.dataset.key));
    }
    automatic.checked=true;
    bun.value='';
    for(const option of drapeOptions)option.checked=option.value===(variant.parameters.drape||'front');
    looseTail.checked=variant.parameters.tie_loose===true;
    for(const input of tieStyles)input.checked=input.value===defaultTie();tieColor.value=defaultTieColor();
    streamers.reset(variant.parameters,tieColor.value);
    const extra=normalizedExtras();weave.value=extra.weave_mode;materials=defaults();syncMode(variantValue(variant,'编织股数'));
    placement.reset(variant.style||'crown',weave.value,variant.parameters);
    lastEdited=braid;
    draw();
  }
  const announce=message=>{if(status)status.textContent=message;};
  toggle.addEventListener('click',()=>{
    linked=!linked;
    toggle.setAttribute('aria-pressed',String(linked));
    if(linked){
      const source=lastEdited||braid,target=source===braid?hair:braid;
      target.value=source.value;
    }
    draw();
    announce(linked?'发辫色与发色已联动':'颜色联动已关闭');
  },{signal});
  for(const field of root.querySelectorAll('[data-number-for]')){
    const slider=root.querySelector('#'+field.dataset.numberFor);
    const commit=()=>{
      const step=Number(slider.step),min=Number(slider.min),max=Number(slider.max);
      const raw=Number(field.value);
      if(field.value===''||!Number.isFinite(raw)){
        field.value=format(slider.value,step);
        draw();
        return;
      }
      const next=format(clamp(snap(raw,min,step),min,max),step);
      slider.value=next;if(slider===strands)syncMode();
      field.value=next;
      draw();
    };
    field.addEventListener('input',()=>{
      if(field.value!==''&&field.validity.valid){
        slider.value=field.value;if(slider===strands)syncMode();
        draw();
      }
    },{signal});
    field.addEventListener('change',commit,{signal});
    field.addEventListener('blur',commit,{signal});
  }
  const behavior=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    if(index===i)return;
    index=i;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    button.scrollIntoView({block:'nearest',inline:'nearest',behavior:behavior()});
    apply();announce(`已应用「${selected().label}」`);
  },{signal}));
  for(const field of root.querySelectorAll('input[type=number]')){
    field.addEventListener('focus',()=>field.select(),{signal});
    field.addEventListener('keydown',e=>{
      if(e.key==='Enter'){e.preventDefault();field.blur();}
    },{signal});
  }
  weave.addEventListener('change',()=>{syncMode();if(!placement.dirty)placement.reset(selected().style||'crown',weave.value);draw();},{signal});
  restore.addEventListener('click',()=>{apply(true);announce(`已恢复「${selected().label}」`);},{signal});
  for(const input of controls)input.addEventListener('input',()=>{
    if(input===strands)syncMode();
    if(input===braid||input===hair){
      lastEdited=input;
      if(linked)(input===braid?hair:braid).value=input.value;
    }
    draw();
  },{signal});
  apply();
  const container=root.querySelector('[data-portrait]');
  try {
    const {mountBraidRenderer}=await import('./braid-renderer.js');
    if(!signal.aborted)update=mountBraidRenderer(container,draw(),signal);
  } catch(error){
    if(!signal.aborted){
      container.replaceChildren();
      container.textContent='三维预览加载失败：'+error.message;
    }
  }
}
