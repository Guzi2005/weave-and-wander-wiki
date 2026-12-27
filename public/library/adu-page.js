import * as T from '../vendor/three/build/three.module.js';
import {aduFields,aduOptions,buildAduHat,aduRadius} from './adu-hat.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {divisionCredit} from './archive-date.js';
import {regionCardGrid} from './region-entry-cards.js';
import {wearableGLB} from './garment-patterns-model.js';

const regions=[['513400','凉山'],['513429','布拖'],['513428','普格']];
const tags=[['region/513400','凉山'],['ethnic/ethnic-07-liangshan','凉山彝族'],['region/513429','布拖'],['region/513428','普格'],
  ['ethnic/ethnic-07-liangshan-branch-adu','阿都'],['ethnic/ethnic-07-liangshan-branch-suodi','所地']];
function page(){
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['帽子','#/asset/node-hats'],'圆盘八方帽')}
    <header class="ap-detail-heading"><div class="ap-heading-copy"><h1>圆盘八方帽</h1>
    <div class="mp-asset-links">${tags.map(([path,name])=>`<a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/${path}">${name}</a>`).join('')}</div></div>${nodeDownloads('data-adu-download')}</header>
    <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-adu-stage></div>
    <div class="outfit-fields"><div class="modern-acc-actions"><button data-adu-reset>还原</button></div>
    <fieldset><legend>帽面</legend><label>包覆<select name="aduSurface"><option value="wrapped">包布</option><option value="smooth">光面</option></select></label>
    <label>布色<input name="hatColor" type="color"></label>
    ${aduFields.map(([key,label,min,max,step])=>`${key==='aduCurve'?'<canvas data-adu-profile width="640" height="240" aria-label="拖动两侧方点调整帽壁弧度，也可操作下方参数轴"></canvas>':''}${key==='aduCordLength'?'<label>红色系绳<input name="aduCord" type="checkbox"></label>':''}<label>${label}<input type="range" name="${key}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
    </fieldset>
    <small>尺寸为模特比例，后仰角以度计。调高弧缝深度可查看第二张照片中的接缝。</small><output role="status"></output></div></div>
    <section data-ai-section="node-yi-adu-hat:notes"><h2>形制与地域</h2>
    <p>细竹篾编成上宽下窄的无顶骨架，八片三角形布绷覆其上。布在帽口收拢，往顶圈展开。模型按照片表现褶皱和弧缝，竹条数与褶数为模拟值。</p>
    <p>苏小燕以“布拖、普格圆盘八方帽”为题，图 3-96 至 3-99 分列布拖的素面丝绒帽与普格有彩珠、银花的款式，图 3-100 至 3-104 展示结构与制作。本页只展示素面及包布效果。旧索引名“阿都女郎帽”容易让人误解佩戴者的年龄与分布。</p>
    <p>地方志在所地方言区记述了妇女生育后改戴竹架圆顶大盘帽的习俗。按<a href="#/region/513400">七支系分区</a>，布拖见于阿都、普格见于所地。支系标签据地名关联，不能据此推定整个支系都戴这种帽子。</p>
    <template data-source-site><div class="rm-toc-site"><small>参考图书</small><a href="#/asset/WW-BIB-LSYZFS-2008">凉山彝族服饰文化与工艺</a><span class="ref-location">第三章</span></div></template><template data-source-site><div class="rm-toc-site"><small>参考图书</small><a href="#/asset/WW-BIB-SCMZ-2000?pdfPage=76">四川省志·民族志</a><span class="ref-location">第 162 页</span><a class="rm-site-original" href="https://www.scsqw.cn/upload/main/contentmanage/article/file/201701162210080130.pdf#page=76">查看原文</a></div></template><template data-source-site><div class="rm-toc-site"><small>参考论文</small><a href="#/asset/WW-BIB-MSW-2026">彝语漫水湾话音系及词汇语法特点研究</a><span class="ref-location">第 78 页</span><a class="rm-site-original" href="https://xbsk.xcc.edu.cn/xcxyxbsk/article/pdf/20251028002#page=1">查看原文</a></div></template></section>
    <section><h2>参考影像</h2><div class="ap-card-grid">${['放射褶','弧形接缝','侧面轮廓','红色系绳','帽口与宽褶'].map((name,i)=>`<a class="ap-card" href="#/asset/images-WW-ADU-00${i+1}"><span class="ap-card-image"><img src="/assets/research/adu/adu-${i+1}.png" alt="${name}"></span>${name}</a>`).join('')}</div></section>
    <template data-source-site><div class="rm-toc-site node-regions"><small>主要分布地域</small>
      <div class="ap-source-map" data-distribution-map><figure class="sc-division-map" data-sc-group="513400" data-sc-selected="513428 513429"><div data-sc-shapes role="status">正在读取凉山州边界…</div>${divisionCredit('513400')}</figure></div>${regionCardGrid(regions.map(([id,name])=>({href:'#/region/'+id,title:name})))}</div></template></article>`;
}

async function mount(root,signal){
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  const stage=root.querySelector('[data-adu-stage]'),fields=root.querySelector('.outfit-fields');
  let params=aduOptions(),head,hat,viewer;
  const chart=fields.querySelector('[data-adu-profile]'),ctx=chart.getContext('2d');
  Object.assign(chart.style,{width:'100%',display:'block',touchAction:'none',cursor:'ew-resize'});
  const scale=347;
  function profile(){
    const h=params.aduHeight*scale,mid=120;
    ctx.clearRect(0,0,640,240);
    ctx.lineWidth=2;ctx.strokeStyle='#93b7ae';ctx.setLineDash([7,7]);
    for(const side of [-1,1]){
      ctx.beginPath();ctx.moveTo(320+side*scale*params.aduBase,mid+h/2);
      ctx.lineTo(320+side*scale*params.aduFlare,mid-h/2);ctx.stroke();
    }
    ctx.setLineDash([]);ctx.lineWidth=4;ctx.strokeStyle='#236f69';ctx.fillStyle='#217c72';
    ctx.beginPath();
    for(const side of [-1,1]){
      for(let i=0;i<=64;i++){
        const t=side===1?1-i/64:i/64;
        ctx.lineTo(320+side*scale*aduRadius(params,t),mid+(.5-t)*h);
      }
      ctx.fillRect(310+side*scale*aduRadius(params,.5),110,20,20);
    }
    ctx.closePath();ctx.stroke();
  }
  function drag(e){
    if(!chart.hasPointerCapture(e.pointerId))return;
    const box=chart.getBoundingClientRect(),x=(e.clientX-box.left)/box.width*640;
    const value=Math.abs(x-320)/scale-(params.aduBase+params.aduFlare)/2;
    params=aduOptions({...params,aduCurve:+value.toFixed(3)});
    redraw();
  }
  chart.onpointerdown=e=>{chart.setPointerCapture(e.pointerId);drag(e);};
  chart.onpointermove=drag;
  function redraw(){
    profile();
    for(const el of fields.querySelectorAll('[name]')){
      const key=el.name;
      if(el.type==='checkbox')el.checked=params[key]==='on';
      else el.value=params[key];
      if(el.type==='range'){
        el.nextElementSibling.value=el.value;
        el.parentElement.style.display=(key==='aduCordLength'?params.aduCord==='off':
          params.aduSurface==='smooth'&&aduFields.slice(4,8).some(([k])=>k===key))?'none':'';
      }
    }
    if(!head)return;
    hat?.removeFromParent();
    hat?.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});
    hat=buildAduHat(params);
    head.add(hat);
    viewer?.invalidate();
  }
  redraw();
  fields.addEventListener('input',({target:el})=>{
    if(!el.name)return;
    params=aduOptions({...params,[el.name]:el.type==='checkbox'?(el.checked?'on':'off'):el.value});
    redraw();
  },{signal});
  fields.querySelector('[data-adu-reset]').onclick=()=>{params=aduOptions();redraw();viewer.resetView();};
  for(const link of root.querySelectorAll('[data-adu-download]'))link.onclick=e=>{
    e.preventDefault();
    if(!hat)return;
    const ext=link.dataset.aduDownload,id='yi-adu-hat';
    const data=ext==='glb'?wearableGLB(buildAduHat(params),id,params):JSON.stringify({schema:'ww-node-recipe-v1',id,model:'yi_adu_hat',parameters:params},null,2);
    const a=document.createElement('a');
    a.download=id+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:-20,
    portraitHeight:1.7,portraitMinWidth:1.62,target:new T.Vector3(0,2.38,0),
    prepareModel(model){
      model.traverse(m=>{if(/LowBun\d*|_MeshInstance3D_8/.test(m.name))m.visible=false;});
      const sun=new T.DirectionalLight(0xffeddf,2);
      sun.position.set(1.2,4,2.2);
      model.add(new T.HemisphereLight(0xfff7ef,0x847b76,1.75),sun);
      head=model.getObjectByName('Head');redraw();
    },
    onFrame(dt,yaw,turn,motion){return hat?.userData.advance?.(dt,yaw,turn,motion);},
    onError(){fields.querySelector('[role=status]').textContent='模特加载失败，请刷新重试。';}
  });
  signal.addEventListener('abort',()=>viewer.cleanup(),{once:true});
}
export const aduEditor={page,mount};
