import * as T from '../vendor/three/build/three.module.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {buildNmp} from './nmp-model.js';
import {woven,weaveTile} from './nmp-textiles.js';
import {lineIcon} from './line-icons.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {wearableGLB} from './garment-patterns-model.js';
import {buttonParams} from '../experience/beads/button.js';
const controls={
 length:['衣长比例',.75,1.25],width:['宽度比例',.88,1.25],sleeve:['袖宽比例',.8,1.3],swing:['摆动',0,2],drop:['垂长比例',.6,1.6],folds:['折裥数',10,28,1,18]
};
const specs=[
 ['seediq-shirt','赛德克族女子长袖短上衣','上衣','tops',1.58,1.16,'length width sleeve','两幅长方布对折成前后身，背缝止于圆领。直袖沿长边缝合，袖口和身片的条纹朝向不同。图 5、6、9、10 可对照织物正反面。'],
 ['atayal-coat','北势群女子长袖长衣','上衣','tops',1.44,1.42,'length width sleeve drop swing','长衣分前后左右四幅，采用馆图 3、4 的正反面纹带，分开绘制里层。图 18、39 所见浅色反面与浮线用于估计内侧色调。里布覆盖范围按试穿需要推定。对照图 15、26 的领铃与图 38、39 的下摆，区分领缘小铃、白珠和双孔纽扣。图 41 另见红黑线穗。下列小样为低分辨率结构示意。模型纹带从馆图分段取样，背面图用于辨别浮线，未推定逐根经纬。'],
 ['atayal-fringe','双孔纽扣珠穗','流苏','tassels',-.04,.15,'drop swing','参照图 38–40、54–55，白珠穿成垂线，末端系双孔白纽扣。预览截取长短相间的十二串，可在材质实验室制作替换纽扣。'],
 ['bark-skirt','树皮裙','下裙','skirts',1,1.37,'length width folds','参照套件图 2、8 的背面布褶与腰头，按图 4–7 分出裙腰花带、连续菱格与裙摆花列。腰带尺寸不用于裙身。'],
 ['bark-belt','树皮腰带','腰带','waist-band',1.29,.94,'width length drop','两件腰带实测分别为 212.7 × 22.5 cm 和 276 × 23 cm。佩戴方式按绕腰搭接示意。'],
 ['nmp-seeds','种子项饰','项链','necklaces',0,1.03,'width','按馆图中大籽成对、小籽成组的规律复原。约三十组，每组两大五小，补全断裂处。未确认植物种属。']
];
function editor([id,title,section,parent,cy,height,keys,note]){
 const short=id==='seediq-shirt',coat=id.startsWith('atayal'),seed=id==='nmp-seeds';
 const list=keys.split(' ');
 const defaults=()=>({...Object.fromEntries(list.map(k=>[k,controls[k][4]??1])),...(id==='bark-belt'?{longBelt:Number(location.hash.includes('long=1'))}:{})});
 const buttons=()=>'<a href="#/experience/material-lab?preset=button">制作纽扣</a> <select data-buttons aria-label="抽屉纽扣"><option value="">馆图双孔扣</option></select>';
 function page(){
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],[section,'#/asset/node-'+parent],title)}
  <header class="ap-detail-heading"><h1>${title}</h1>${nodeDownloads('data-nmp-download')}</header>
  <div class="mp-asset-links">${short?'<a class="ap-bookmark-tag" data-primary-tag href="#/ethnic/ethnic-seediq">赛德克族</a><a href="#/experience/flat-cut?preset=seediq">平裁版型</a>':coat?'<a class="ap-bookmark-tag" data-primary-tag href="#/ethnic/ethnic-atayal">泰雅族</a><a href="#/experience/flat-cut?preset=atayal">平裁版型</a><a href="#/asset/node-atayal-'+(id.endsWith('coat')?'fringe">纽扣珠穗':'coat">女子长衣')+'</a>':seed?'<a href="#/experience/beads?preset=nmp-seeds">串珠编辑器</a>':'<a href="#/asset/node-bark-'+(id.endsWith('belt')?'skirt">树皮裙':'belt">树皮腰带')+'</a>'}</div>
  <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-nmp-stage></div><div class="outfit-fields">
  <div class="modern-acc-actions"><button type="button" data-restore class="node-reset-icon" aria-label="还原">${lineIcon('arrow-back-up')}</button></div>
  ${short||id==='atayal-coat'?'<label>平展<input type="checkbox" name="flat"></label><label>敞襟看里<input type="checkbox" name="inside"></label>':''}
  ${id==='bark-belt'?'<label>馆藏配方<select name="longBelt"><option value="0">212.7 × 22.5 cm</option><option value="1">276 × 23 cm</option></select></label><a href="#/asset/images-WW-NMP-20110800153001">另一件剪穗腰带</a>':''}
  ${list.map(k=>{const [label,min,max,step=.01,v=1]=controls[k];return '<label>'+({length:coat||short?label:id==='bark-belt'?'带尾长':'裙长比例'}[k]||label)+'<input type="range" name="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"><output>'+v+'</output></label>'}).join('')}
  ${coat?buttons():''}</div></div>
  <section data-ai-section="node-${id}:structure"><h2>构造与图版</h2><p>${note} 模型的比例和数量均按图估算。</p>
  ${id==='atayal-coat'?'<div class="nmp-grid nmp-grid-coat">'+woven.map(([label,n],i)=>'<div><a href="/assets/research/nmp-oceania/20051700036-'+n+'.jpg"><img src="/assets/research/nmp-oceania/20051700036-'+n+'.jpg" alt="">图 '+n+' · '+label+'</a><a download="unit-'+n+'.svg" href="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(weaveTile(i))+'"><div class="nmp-unit">'+weaveTile(i)+'</div>单元 SVG</a></div>').join('')+'</div>':''}</section></article>`;
 }
 async function mount(root,signal){
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  const stage=root.querySelector('[data-nmp-stage]'),holder=new T.Group();
  let viewer;const make=()=>buildNmp(id,{...p,refresh:()=>viewer?.invalidate()});let p=defaults(),model=make();holder.add(model);
  viewer=mountViewer(stage,{root:stage,createModel:()=>new T.Group(),prepareModel:m=>{
    const light=new T.DirectionalLight(0xfff4e7,2.2);light.position.set(-2,3,4);
    m.add(holder,light,new T.HemisphereLight(0xffffff,0xccc8bc,1.9));
   },allowStatic:true,staticPose:true,portraitHeight:height,portraitMinWidth:short?1.98:id==="atayal-coat"?1.78:height*.95,target:new T.Vector3(0,cy,0),
   onFrame:(dt,yaw,turn,motion)=>model.userData.advance?.(dt,turn,motion.reset)});
  const initialBelt=root.querySelector("[name=longBelt]");if(initialBelt)initialBelt.value=p.longBelt;
  const selector=root.querySelector('[data-buttons]');
  if(selector){
    const {loadButtons}=await import('../experience/beads/button.js');
    for(const b of loadButtons())selector.add(new Option(b.holes+' 孔 · '+b.diameter+' mm · '+b.color,JSON.stringify(b)));
  }
  function rebuild(){
    holder.remove(model);model.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
    model=make();holder.add(model);viewer.invalidate();
    for(const el of root.querySelectorAll('.outfit-fields input[name]')){if(el.type==='checkbox')el.checked=!!p[el.name];else{el.value=p[el.name];el.nextElementSibling.value=p[el.name]}}
  }
  root.querySelector('.outfit-fields').oninput=({target:t})=>{
    if(t===selector)p.button=t.value?buttonParams(JSON.parse(t.value)):undefined;
    else p[t.name]=t.type==="checkbox"?t.checked:+t.value;
    rebuild();
  };
  root.querySelector('[data-restore]').onclick=()=>{p=defaults();const belt=root.querySelector('[name=longBelt]');if(belt)belt.value=p.longBelt;if(selector)selector.value='';rebuild()};
  for(const link of root.querySelectorAll('[data-nmp-download]'))link.onclick=e=>{
   e.preventDefault();const ext=link.dataset.nmpDownload,a=document.createElement('a');
   const data=ext==='glb'?wearableGLB(model,id,p):JSON.stringify({schema:'ww-node-recipe-v1',id,model:id.replaceAll('-','_'),parameters:p},null,2);
   a.href=URL.createObjectURL(new Blob([data]));a.download=id+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  signal.addEventListener('abort',()=>viewer.cleanup(),{once:true});
 }
 return {page,mount};
}
export const nmpEditors=specs.map(s=>[s[0],editor(s)]);
