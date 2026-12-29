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
 ['seediq-shirt','赛德克族女子长袖短上衣','上衣','tops',1.625,.83,'length width sleeve','身片由两幅长方布过肩对折，背中缝合，前襟敞开。圆领与襟边滚黑布。身片的两组宽红带内夹成对黑线，线上有细小白点。袖片的红带围着手臂，和衣身的条纹转了九十度。图 5 翻开的前襟可见蓝白纵条，和正面的格纹相差很大。'],
 ['atayal-coat','北势群女子长袖长衣','上衣','tops',1.42,1.22,'length width sleeve drop swing','北势群婚礼长衣由野桐工坊于 2005 年重制。上窄下宽，肩线微弯。前幅和后幅各有十三道宽窄相间的纹带，花色次序不同。肩上为直菱，接袖后转向，袖端在黑地上挑出白色对花。领襟滚黑棉布，绿线与粉线沿白珠边并行。领前悬黑白珠串和小铃，三对红系绳末端为红黑线穗。下摆白珠串分长短两层，末端各系一枚双孔扣。'],
 ['atayal-fringe','双孔纽扣珠穗','流苏','tassels',-.04,.15,'drop swing','参照图 38–40、54–55，白珠穿成垂线，末端系双孔白纽扣。预览截取长短相间的十二串，可在材质实验室制作替换纽扣。'],
 ['bark-skirt','树皮裙','下裙','skirts',1,1.37,'length width folds','按史前馆套件图 4–7 分带取样。腰下赭色刷纹间印深色花，往下依次为连菱、交叉与竖线、锯齿波带、弧纹与梳齿纹。两道镂空链纹夹着浅色花列，最下缘为半花。图 2、8 可见浅色内面、压褶及两端系带。遮挡处用同带相邻单元续接，搭接量与褶数按照片推定。'],
 ['bark-belt','树皮腰带','腰带','waist-band',1.29,.94,'width length drop','两件腰带实测分别为 212.7 × 22.5 cm 和 276 × 23 cm。佩戴方式按绕腰搭接示意。'],
 ['nmp-seeds','种子项饰','项链','necklaces',0,1.03,'width','按馆图中大籽成对、小籽成组的规律复原。约三十组，每组两大五小，补全断裂处。未确认植物种属。']
];
function editor([id,title,section,parent,cy,height,keys,note]){
 const short=id==='seediq-shirt',coat=id.startsWith('atayal'),seed=id==='nmp-seeds';
 const garment=short||id==='atayal-coat';
 const number=short?'20060300008':'20051700036';
 const plates=short?[[1,'正面'],[2,'背面'],[5,'翻襟与内面'],[9,'宽红带与细黑线'],[13,'直袖'],[20,'蓝白格纹']]:
   [[3,'正面'],[4,'背面'],[15,'领铃与珠绣'],[18,'反面浮线'],[21,'接袖'],[38,'双孔扣'],[41,'红黑线穗'],[44,'背中缝']];
 const plateLinks=()=>`<p>图像与织纹参考 <a href="https://collections.culture.tw/nmp_collectionsweb/Collection?GID=${short?'MDMR0FMG':'MWMI0IMG'}" target="_blank" rel="noopener noreferrer">國立臺灣史前文化博物館 ${number} ↗</a>（CC BY-NC）。以正背面标尺估算，${short?'衣长约 38 厘米，平铺胸宽约 54 厘米，通袖约 135 厘米。蓝白格纹和内面的纵条按细部重绘。':'不含珠穗衣长约 76 厘米，平铺胸宽约 47 厘米，通袖约 120 厘米。织带按局部馆图取样并重排，内面浮线、铃串与垂穗数量按图推定。'} 立体视图按站内人台调整，尺寸均为读图估值。</p>
 <div class="nmp-grid nmp-grid-275">${plates.map(([n,label])=>{
   const src='/assets/research/nmp-oceania/'+number+'-'+n+'.jpg';
   return '<a href="'+src+'"><img loading="lazy" src="'+src+'" alt="'+label+'">图 '+n+'　'+label+'</a>';
 }).join('')}</div>`;
 const list=keys.split(' ');
 const defaults=()=>({...(id==='bark-skirt'?{laid:true}:{}),...Object.fromEntries(list.map(k=>[k,controls[k][4]??1])),...(id==='bark-belt'?{longBelt:Number(location.hash.includes('long=1'))}:{})});
 const buttons=()=>'<a href="#/experience/material-lab?preset=button">制作纽扣</a> <select data-buttons aria-label="抽屉纽扣"><option value="">馆图双孔扣</option></select>';
 function page(){
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],[section,'#/asset/node-'+parent],title)}
  <header class="ap-detail-heading"><h1>${title}</h1>${nodeDownloads('data-nmp-download')}</header>
  <div class="mp-asset-links">${short?'<a class="ap-bookmark-tag" data-primary-tag href="#/ethnic/ethnic-seediq">赛德克族</a><a href="#/experience/flat-cut?preset=seediq">平裁版型</a>':coat?'<a class="ap-bookmark-tag" data-primary-tag href="#/ethnic/ethnic-atayal">泰雅族</a><a href="#/experience/flat-cut?preset=atayal">平裁版型</a><a href="#/asset/node-atayal-'+(id.endsWith('coat')?'fringe">纽扣珠穗':'coat">女子长衣')+'</a>':seed?'<a href="#/experience/beads?preset=nmp-seeds">串珠编辑器</a>':'<a href="#/asset/node-bark-'+(id.endsWith('belt')?'skirt">树皮裙':'belt">树皮腰带')+'</a>'}</div>
  ${garment?'<div class="mp-asset-links"><a href="#/asset/images-WW-NMP-'+number+'">馆藏原图与著录</a></div>':''}
  <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-nmp-stage></div><div class="outfit-fields">
  <div class="modern-acc-actions"><button type="button" data-restore class="node-reset-icon" aria-label="还原">${lineIcon('arrow-back-up')}</button></div>
  ${id==='bark-skirt'?'<label>按馆图铺放<input type="checkbox" name="laid" checked></label><label>平展查看纹带<input type="checkbox" name="flat"></label><label>查看内面<input type="checkbox" name="inside"></label>':''}
  ${garment?'<div class="modern-acc-actions" style="display:flex;flex-wrap:wrap;gap:.35rem">'+['正面','背面',short?'圆领滚边':'领铃珠绣',short?'直袖条纹':'袖口挑花',short?'细格织纹':'下摆珠穗'].map((name,i)=>'<button type="button" style="white-space:nowrap;flex:0 0 auto" data-coat-view="'+i+'">'+name+'</button>').join('')+'</div><small data-cloth-state role="status"></small>':''}
  ${garment?'<label>平展对照<input type="checkbox" name="flat"></label><label>敞襟看里<input type="checkbox" name="inside"></label>':''}
  ${id==='bark-belt'?'<label>馆藏配方<select name="longBelt"><option value="0">212.7 × 22.5 cm</option><option value="1">276 × 23 cm</option></select></label><a href="#/asset/images-WW-NMP-20110800153001">另一件剪穗腰带</a>':''}
  ${list.map(k=>{const [label,min,max,step=.01,v=1]=controls[k];return '<label>'+({length:coat||short?label:id==='bark-belt'?'带尾长':'裙长比例'}[k]||label)+'<input type="range" name="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"><output>'+v+'</output></label>'}).join('')}
  ${coat?buttons():''}</div></div>
  <section data-ai-section="node-${id}:structure"><h2>构造与图版</h2><p>${note}${garment?'':' 模型的比例和数量均按图估算。'}</p>${garment?plateLinks():''}
  ${id==='atayal-coat'?'<h3>织纹单元示意</h3><div class="nmp-grid nmp-grid-coat">'+woven.map(([label,n],i)=>'<div><a href="/assets/research/nmp-oceania/20051700036-'+n+'.jpg"><img src="/assets/research/nmp-oceania/20051700036-'+n+'.jpg" alt="">图 '+n+' · '+label+'</a><a download="unit-'+n+'.svg" href="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(weaveTile(i))+'"><div class="nmp-unit">'+weaveTile(i)+'</div>单元 SVG</a></div>').join('')+'</div>':''}</section></article>`;
 }
 async function mount(root,signal){
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  const stage=root.querySelector('[data-nmp-stage]'),holder=new T.Group();
  let viewer;const make=()=>buildNmp(id,{...p,refresh:()=>viewer?.invalidate()});let p=defaults(),model=make();holder.add(model);
  viewer=mountViewer(stage,{root:stage,createModel:()=>new T.Group(),prepareModel:m=>{
    const light=new T.DirectionalLight(0xfff4e7,2.2);light.position.set(-2,3,4);
    m.add(holder,light,new T.HemisphereLight(0xffffff,0xccc8bc,1.9));
   },allowStatic:true,staticPose:true,portraitHeight:height,portraitMinWidth:id==='bark-skirt'?2.06:short?1.06:id==="atayal-coat"?1.04:height*.95,target:new T.Vector3(0,cy,0),
   onFrame:(dt,yaw,turn,motion)=>model.userData.advance?.(dt,turn,motion.reset)});
  function textureState(){
   const notice=root.querySelector('[data-cloth-state]');
   if(!notice)return;
   const current=model;
   notice.textContent='正在铺设织纹…';
   current.ready.then(ok=>{
    if(current===model&&!signal.aborted)notice.textContent=ok?'':'织纹未加载完成，请点还原重试';
   });
  }
  textureState();
  let back=false;
  function inspect(i){
    const h=(short?.51:1.004)*p.length;
    if(i<2)back=!!i;
    const center=1.95-(p.flat?h+(short?0:.065*p.drop):Math.max(h+(short?0:.065*p.drop),short?.68:.62))/2;
    const span=p.flat?2*((short?.36:.31)*p.width+(short?.528:.488))+.12:1.06;
    const full=Math.max(p.flat?0:short?.83:.8,h+.18);
    const armX=p.flat?(short?.36:.31)*p.width+(short?.283:.405):.357;
    const armY=p.flat?1.94-.136*p.sleeve:short?1.56:1.42;
    const [x,y,size]=i===2?[0,1.84,.36]:i===3?[armX,armY,.43]:
      i===4?[0,1.95-h+(short?.117:.046),short?.29:.36]:[0,center,full];
    viewer.setPortraitFrame(size,new T.Vector3(x,y,0),back?180:0,{center:true,fit:true,minWidth:i<2?span:size*1.22});
  }
  for(const button of root.querySelectorAll('[data-coat-view]'))button.onclick=()=>inspect(+button.dataset.coatView);
  const initialBelt=root.querySelector("[name=longBelt]");if(initialBelt)initialBelt.value=p.longBelt;
  const selector=root.querySelector('[data-buttons]');
  if(selector){
    const {loadButtons}=await import('../experience/beads/button.js');
    for(const b of loadButtons())selector.add(new Option(b.holes+' 孔 · '+b.diameter+' mm · '+b.color,JSON.stringify(b)));
  }
  function rebuild(){
    holder.remove(model);model.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
    model=make();holder.add(model);viewer.invalidate();textureState();
    if(id==='bark-skirt')viewer.setPortraitFrame(height,new T.Vector3(0,cy,0),0,{minWidth:p.flat?2.6*p.width+.53:p.laid?1.22*p.width+.8*p.length:1.44*p.width,center:true,fit:true});
    for(const el of root.querySelectorAll('.outfit-fields input[name]')){if(el.type==='checkbox')el.checked=!!p[el.name];else{el.value=p[el.name];el.nextElementSibling.value=p[el.name]}}
  }
  root.querySelector('.outfit-fields').oninput=({target:t})=>{
    if(t===selector)p.button=t.value?buttonParams(JSON.parse(t.value)):undefined;
    else p[t.name]=t.type==="checkbox"?t.checked:+t.value;
    if(id==='bark-skirt'&&t.checked&&['flat','laid'].includes(t.name))p[t.name==='flat'?'laid':'flat']=false;
    rebuild();
    if(garment&&t.name!=='swing')inspect(t.name==='inside'&&p.inside?0:+back);
  };
  root.querySelector('[data-restore]').onclick=()=>{p=defaults();const belt=root.querySelector('[name=longBelt]');if(belt)belt.value=p.longBelt;if(selector)selector.value='';rebuild();if(garment)inspect(0)};
  for(const link of root.querySelectorAll('[data-nmp-download]'))link.onclick=async e=>{
   e.preventDefault();const ext=link.dataset.nmpDownload,a=document.createElement('a');
   if(garment&&ext==='glb'){
    const current=model;
    if(!await current.ready||current!==model||signal.aborted)return;
   }
   const data=ext==='glb'?wearableGLB(model,id,p):JSON.stringify({schema:'ww-node-recipe-v1',id,model:id.replaceAll('-','_'),parameters:id==='bark-skirt'?{length:p.length,width:p.width,folds:p.folds}:p},null,2);
   a.href=URL.createObjectURL(new Blob([data]));a.download=id+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  signal.addEventListener('abort',()=>viewer.cleanup(),{once:true});
 }
 return {page,mount};
}
export const nmpEditors=specs.map(s=>[s[0],editor(s)]);
