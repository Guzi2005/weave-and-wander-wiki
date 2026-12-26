import {breadcrumbHTML} from './breadcrumb.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {patternTool} from './pattern-heading.js';
import {makePreset,startingView,exportStrandSvg} from '../experience/beads/model.js';
import {SHIBAZI} from '../experience/beads/shibazi.js';

export function shibaziFrame(strand,width,rotation=0,tilt=0){
  const start=startingView(strand),head=strand.beads.find(b=>b.knot);
  const outside=!head.knot.inward;
  const pitch=Math.max(-1.28,Math.min(1.28,start.pitch+tilt));
  const view={yaw:start.yaw+rotation};
  const unit=width/((outside?508:405)+Math.abs(Math.sin(pitch))*34);
  // Centre the whole silhouette, including the projecting pair of cords.
  const shift=outside?57*unit:0;
  return {width,height:width,unit,cx:width/2-shift*Math.sin(view.yaw),
    cy:width/2+shift*Math.cos(view.yaw)*Math.cos(pitch),
    layers:[{strand,dx:0,dy:0,scale:1}],stock:[],mode:'bracelet',view,pitch,environment:'studio'};
}

function page(params){
  const current=SHIBAZI.find(p=>p.id===params?.get('preset'))??SHIBAZI[0];
  return `<article class="shell-band-page" data-shibazi="${current.id}">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['民族配饰','#/asset/node-ethnic-accessories'],'十八籽')}
    <header class="ap-detail-heading"><h1>十八籽</h1>${nodeDownloads('data-shibazi-download','',true)}</header>
    <div class="mp-asset-links"><a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/region/world-156">中国</a></div>
    <div class="shell-band-editor shibazi-editor">
      <div class="shibazi-stage"><img alt="${current.name}" src="/assets/node-styles/${current.id}.webp">
      <canvas hidden aria-label="${current.name}，拖动旋转，双击复位"></canvas></div>
      <div class="shibazi-options"><nav aria-label="十八籽款式">${SHIBAZI.map(p=>`<a href="#/asset/node-shibazi?preset=${p.id}" ${p===current?'aria-current="true"':''}><img alt="" src="/assets/node-styles/${p.id}.webp">${p.name.split(' · ')[1]}</a>`).join('')}</nav>
      <div>${patternTool('beads',current.id,'在珠串编辑器打开')}<a href="#/experience/beads?preset=${current.id}">珠串编辑器 ↗</a></div></div>
    </div>
    <section data-ai-section="node-shibazi:notes"><h2>穿缀</h2>
      <p>沿手串数一圈，木质佛头两侧共有十八颗珠。两股绳从佛头上的小塔穿出，各系一颗带深色斑点的浅色尾珠。大慈寺款的尾珠贴近绳梢，鸡鸣寺款的两颗尾珠则靠拢在塔顶，绳结留在末端。</p>
      <p>两款分别参照又 又的《大慈寺 十八籽疑难问题解答》和无常无果（旅行ing）的《鸡鸣寺——十八籽》。珠径按画面比例估算，配色、纹理与珠序仅对应图中样品。</p>
    </section>
    <section data-ai-section="node-shibazi:sources"><h2>参考资料</h2>
      <p>故宫博物院的两件清代藏品说明了“十八子”的计数方式。十八颗主体珠之外，还可以另穿结珠、佛塔和坠饰。</p>
      <ul><li>故宫博物院，<a href="https://www.dpm.org.cn/collection/jewelry/231466.html" target="_blank" rel="noopener">碧玺珠翠手串</a></li>
      <li>故宫博物院，<a href="https://www.dpm.org.cn/collection/jewelry/232169.html" target="_blank" rel="noopener">翠十八子手串</a></li></ul>
    </section></article>`;
}
async function model(design,id){
  const [{wornStrand,modelPerMetre},{wearableGLB}]=await Promise.all([import('./workshop-look.js'),import('./garment-patterns-model.js')]);
  const group=wornStrand(design,false,null,false,undefined,{sticker:true,physical:true});
  group.scale.setScalar(1/modelPerMetre);
  return wearableGLB(group,id);
}
function mount(root,signal){
  const article=root.querySelector('[data-shibazi]'),id=article.dataset.shibazi;
  const design=makePreset(id);
  for(const link of article.querySelectorAll('[data-shibazi-download]'))link.onclick=async e=>{
    e.preventDefault();
    const ext=link.dataset.shibaziDownload;
    const data=ext==='glb'?await model(design,id):ext==='svg'?exportStrandSvg(design):JSON.stringify(design,null,2);
    const a=document.createElement('a');
    a.download=id+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  const stage=article.querySelector('.shibazi-stage'),canvas=stage.querySelector('canvas');
  const worker=new Worker(new URL('../experience/beads/scene-worker.js',import.meta.url),{type:'module'});
  signal.addEventListener('abort',()=>worker.terminate(),{once:true});
  let yaw=0,tilt=0,drag,busy=false,queued=false;
  function draw(){
    if(busy){queued=true;return}
    busy=true;
    const size=drag?356:Math.min(1350,Math.max(760,Math.round(stage.clientWidth*2)));
    worker.postMessage({id:size,frame:shibaziFrame(design,size,yaw,tilt)});
  }
  worker.onmessage=({data:{id:size,rgba}})=>{
    canvas.width=canvas.height=size;
    canvas.getContext('2d').putImageData(new ImageData(rgba,size,size),0,0);
    stage.querySelector('img').hidden=true;canvas.hidden=false;
    busy=false;
    if(queued){queued=false;draw()}
  };
  stage.onpointerdown=e=>{
    if(e.button||drag)return;
    stage.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,tilt};
  };
  stage.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    yaw=drag.yaw+(e.clientX-drag.x)*5/stage.clientWidth;
    tilt=Math.max(-1.47,Math.min(1.09,drag.tilt+(e.clientY-drag.y)*4/stage.clientWidth));
    draw();
  };
  stage.onlostpointercapture=()=>{drag=null;draw()};
  stage.ondblclick=()=>{yaw=tilt=0;draw()};
}
export const shibaziEditor={page,mount};
