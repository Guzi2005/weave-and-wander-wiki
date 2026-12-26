import {Vector3} from '../vendor/three/build/three.module.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {attachSmoothUnderbody} from './garment-patterns-model.js';
import {sarafanSpecs,museumSpecs,shirtSpecs,sarafanPresets,sarafanRecipe,sarafanDrawing,sarafanGLB,buildSarafan} from './sarafan-model.js';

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
        <div class="toga-looks">${sarafanPresets.map(({label},i)=>`<button data-sar-look="${i}"><i></i>${label}</button>`).join('')}</div>
        <div class="toga-steps"><button data-sar-shirt>单看鲁巴哈</button><button data-sar-cap>波沃伊尼克</button><button data-sar-back>背面</button></div>
        ${[...new Map([...sarafanSpecs,...museumSpecs,...shirtSpecs].map(s=>[s[0],s])).values()].map(([key,label,min,max,step])=>`<label>${label}<input type="range" data-sar-key="${key}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
        <div class="toga-colors">${[['color','裙身'],['trimColor','襟带'],['edge','缘边'],['shirt','内衫']].map(([key,label])=>`<label>${label}<input type="color" data-sar-key="${key}"></label>`).join('')}</div>
        <div class="toga-steps"><button data-sar-stripe>纵条</button><button data-sar-reset>重设</button></div>
      </div>
    </div>
    <section class="ap-detail-section" data-ai-section="node-sarafan:ensemble"><h2>红地金缘 · 18 世纪末至 19 世纪初</h2>
      <p><a href="https://rusmuseumvrm.ru/data/collections/folk_art/gr.b-1611/index.php?lang=ru" target="_blank" rel="noopener">俄罗斯博物馆正背面照片</a>中，萨拉凡（Гр.Б-1611，110 × 270 厘米）的三幅直布在肩胛处相接，两侧各插六楔。金色丝带沿袖窿、门襟和裙摆缝缀。模型保留窄背与前中扣列，省略织带上的细花纹。</p>
      <p>白衫名为鲁巴哈（рубаха，В-740，87 × 110 厘米）。袖口抽褶，上身和腋片参照<a href="#/asset/WW-BIB-TKZ-2018">基日博物馆裁制图册</a>图 40 推绘。图册记录的是扎奥涅日耶地区的裁法。馆方未逐片公布尺寸，图中幅宽、楔量、肩宽及扣数均为估算。</p>
      <p>背照所见圆顶帽与<a href="https://rusmuseumvrm.ru/data/collections/folk_art/v-2990/index.php" target="_blank" rel="noopener">波沃伊尼克（повойник，В-2990）</a>的金线花束、三处色玻璃与红绒拼接吻合。头饰据此搭配，馆方未将其与裙衫合并著录。</p>
      <p><a href="#/research/item/virtual-russian-museum">虚拟俄罗斯博物馆</a>　<a href="#/research/item/kizhi-library">基日博物馆电子图书馆</a></p>
    </section>
    <section class="ap-detail-section" data-ai-section="node-sarafan:cut"><h2>蓝地红襟 · 斜楔与直幅</h2>
      <p>参考图标出两片前幅各 35.5 × 100 厘米，后幅 36 × 100 厘米。原图的馆藏编号尚未核实。两条肩带与两对楔片的尺寸为推定值。试穿按本站人台调整比例。</p>
      <p>裁片以厘米表示，不含缝份。<a href="#/assets?type=images&topic=stamps&dress=sarafan">查阅实物、裁法与配色依据</a></p>
    </section></article>`;
}

export async function mountSarafan(root,signal){
  const panel=root.querySelector('.sarafan-page'),stage=panel.querySelector('.sar-stage');
  const sheet=stage.querySelector('[data-sar-sheet]'),host=stage.querySelector('[data-sar-model]');
  let lookIndex=2,p=sarafanRecipe(sarafanPresets[lookIndex].params).parameters,active='',model,cloth,viewer,frame,back=false;
  const rotate=yaw=>{
    back=yaw>120;
    viewer?.setPortraitFrame(2.94,new Vector3(0,1.38,0),yaw);
  };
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
      const key=field.dataset.sarKey;
      const spec=(p.museum?museumSpecs:sarafanSpecs).find(s=>s[0]===key)??shirtSpecs.find(s=>s[0]===key);
      const show=field.type==='range'?!!spec:true;
      field.parentElement.hidden=!show||(p.shirtOnly&&!['sleeve','shirt'].includes(key));
      if(!show)continue;
      if(spec){
        field.min=spec[2];field.max=spec[3];field.step=spec[4];
        field.parentElement.firstChild.textContent=spec[1];
        field.nextElementSibling.textContent=p[key]+(key==='buttons'?' 颗':' cm');
      }
      field.value=p[key];
    }
    for(const btn of panel.querySelectorAll('[data-sar-mode]'))btn.setAttribute('aria-pressed',btn.dataset.sarMode===stage.dataset.mode);
    for(const btn of panel.querySelectorAll('[data-sar-look]')){
      const q=sarafanPresets[btn.dataset.sarLook].params;
      btn.querySelector('i').style.background='linear-gradient(115deg,'+q.color+' 58%,'+q.trimColor+' 58% 80%,'+q.edge+' 80%)';
      btn.setAttribute('aria-pressed',Number(btn.dataset.sarLook)===lookIndex);
    }
    panel.querySelector('[data-sar-stripe]').setAttribute('aria-pressed',p.stripe);
    panel.querySelector('[data-sar-stripe]').hidden=p.museum||p.shirtOnly;
    panel.querySelector('[data-sar-cap]').hidden=!p.museum||p.shirtOnly;
    panel.querySelector('[data-sar-cap]').setAttribute('aria-pressed',!!p.cap);
    panel.querySelector('[data-sar-shirt]').setAttribute('aria-pressed',p.shirtOnly);
    panel.querySelector('[data-sar-back]').textContent=back?'正面':'背面';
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
      a.download=(p.shirtOnly?'rubakha.':'sarafan.')+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      b.closest('details').open=false;return;
    }
    if(mode)stage.dataset.mode=mode;
    else if(key){
      active=active===key?'':key;
      rotate(({front:0,back:180,fore:78,rear:121,strap:30,wedge:108,spine:180,sleeve:68,cuff:68,gusset:70})[active]??12);
    }
    else if(look!==undefined||b.hasAttribute('data-sar-reset')){
      if(look!==undefined)lookIndex=Number(look);
      p=sarafanRecipe(sarafanPresets[lookIndex].params).parameters;active='';rotate(12);
    }
    else if(b.hasAttribute('data-sar-back'))rotate(back?0:180);
    else if(b.hasAttribute('data-sar-shirt')){p.shirtOnly=!p.shirtOnly;active=''}
    else if(b.hasAttribute('data-sar-cap'))p.cap=!p.cap;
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
