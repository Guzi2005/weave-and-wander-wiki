import {guardPreview} from './preview-input.js';
import {titleTags} from './title-tags.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {nodeDownloads,nodeActions,editorButton} from './asset-detail-ui.js';
import {beadReadings,notes} from './shibazi-notes.js';
import {drawMaterial} from '../experience/beads/render.js';
import {makePreset,strandLayout,startingView,exportStrandSvg} from '../experience/beads/model.js';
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
  const beads=beadReadings(current.id,current.beads);
  const jiming=current.id==='shibazi-jiming';
  return `<article class="shell-band-page" data-shibazi="${current.id}">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['民族配饰','#/asset/node-ethnic-accessories'],'十八籽')}
    <header class="ap-detail-heading"><h1>十八籽</h1>${nodeActions(editorButton('beads?preset='+current.id),nodeDownloads('data-shibazi-download','',true))}</header>
    <div class="mp-asset-links"><a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/region/world-156">中国</a></div>
    <div class="shell-band-editor shibazi-editor">
      <div class="shibazi-stage"><img alt="${current.name}" src="/assets/node-styles/${current.id}.webp">
      <canvas hidden aria-label="${current.name}，拖动旋转，点击查看单珠，双击复位"></canvas><i class="sz-ring" hidden></i></div>
      <div class="shibazi-options"><nav aria-label="十八籽款式">${SHIBAZI.map(p=>`<a href="#/asset/node-shibazi?preset=${p.id}" ${p===current?'aria-current="true"':''}><img alt="" src="/assets/node-styles/${p.id}.webp">${p.name.split(' · ')[1]}</a>`).join('')}</nav>
      <div class="sz-info" aria-live="polite"><canvas width="144" height="144" aria-hidden="true"></canvas>
        <div><strong></strong><p></p><a target="_blank" rel="noreferrer"></a></div></div>
      <div class="sz-index" aria-label="十八颗环珠">${beads.map(({name,meaning},i)=>`<button type="button" aria-label="第${i+1}颗，${name}，${meaning}" data-sz="${i}">${i+1}</button>`).join('')}</div></div>
    </div>
    <section data-ai-section="node-shibazi:${jiming?'jiming':'daci'}-beads"><h2>逐珠寓意</h2><div class="mp-asset-links">${titleTags([['十八籽','#/asset/node-shibazi'],jiming?'鸡鸣寺':'大慈寺'])}</div>
      <p>从佛塔旁的红玛瑙起，顺时针编号。${jiming?'珠名参照<a target="_blank" rel="noreferrer" href="https://kknews.cc/zh-sg/travel/bn5x6po.html">知事南京工作室的清单</a>，珠位为试排。':'珠名采用又 又的图解。'}下列祝愿取自民间记录${jiming?'和当代首饰设计说明':''}，未见寺方逐珠定说。</p>
      <ol class="sz-list">${beads.map(({name,meaning},i)=>`<li><button type="button" data-sz="${i}"><small>${String(i+1).padStart(2,'0')}</small><canvas width="84" height="84" aria-hidden="true"></canvas><span><b>${name}</b>${meaning}</span></button></li>`).join('')}</ol>
    </section>
    ${notes(current.id)}</article>`;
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
  const rows=beadReadings(id,design.beads);
  const info=article.querySelector('.sz-info'),mark=stage.querySelector('.sz-ring');
  const buttons=article.querySelectorAll('[data-sz]');
  const thumbs=article.querySelectorAll('.sz-list canvas');
  for(const [i,row] of rows.entries())drawMaterial(thumbs[i],design.beads[row.index],0,.2,'studio',84,20);
  for(const img of article.querySelectorAll('.sz-sources img[referrerpolicy]')){
    const unavailable=()=>{img.hidden=true};
    if(img.complete&&!img.naturalWidth)unavailable();
    else img.addEventListener('error',unavailable,{once:true,signal});
  }
  let selected=0,points=[];
  function select(i){
    selected=i;
    const {name,meaning,url,author,index}=rows[i];
    info.querySelector('strong').textContent=(i+1)+' · '+name;
    info.querySelector('p').textContent=meaning;
    info.querySelector('a').textContent=author;
    info.querySelector('a').href=url;
    drawMaterial(info.querySelector('canvas'),design.beads[index],0,.2,'studio',144,20);
    for(const button of buttons)button.setAttribute('aria-pressed',String(+button.dataset.sz===i));
    const point=points[i];
    if(!point)return;
    mark.hidden=false;
    mark.style.left=point.x+'%';
    mark.style.top=point.y+'%';
    mark.style.width=point.size+'%';
  }
  for(const button of buttons)button.onclick=()=>{
    select(+button.dataset.sz);
    if(button.closest('.sz-list'))stage.scrollIntoView({block:'center'});
  };
  select(0);
  let yaw=0,tilt=0,drag,busy=false,queued=false;
  function draw(){
    if(busy){queued=true;return}
    busy=true;
    const size=drag?356:Math.min(1350,Math.max(760,Math.round(stage.clientWidth*2)));
    const frame=shibaziFrame(design,size,yaw,tilt);
    const {positions}=strandLayout(design,{...frame.view,pitch:frame.pitch});
    points=rows.map(({index})=>{
      const p=positions[index];
      return {x:(frame.cx+p.x*frame.unit)*100/size,y:(frame.cy+p.y*frame.unit)*100/size,
        size:(p.scale*18+6)*frame.unit*100/size,z:p.depth};
    });
    mark.hidden=true;
    worker.postMessage({id:size,frame});
  }
  worker.onmessage=({data:{id:size,rgba}})=>{
    canvas.width=canvas.height=size;
    canvas.getContext('2d').putImageData(new ImageData(rgba,size,size),0,0);
    stage.querySelector('img').hidden=true;canvas.hidden=false;
    busy=false;
    if(queued){queued=false;draw()}else if(!drag?.moved)select(selected);
  };
  draw();
  guardPreview(stage,{signal});
  stage.onpointerdown=e=>{
    if(e.button||drag)return;
    stage.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,tilt};
  };
  stage.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;
    drag.moved=true;
    yaw=drag.yaw+(e.clientX-drag.x)*5/stage.clientWidth;
    tilt=Math.max(-1.47,Math.min(1.09,drag.tilt+(e.clientY-drag.y)*4/stage.clientWidth));
    draw();
  };
  stage.onpointerup=e=>{
    if(!drag||drag.moved||e.pointerId!==drag.id)return;
    const box=canvas.getBoundingClientRect();
    let nearest=-1,depth=-Infinity;
    points.forEach(({x,y,size,z},i)=>{
      if(z>depth&&Math.hypot((e.clientX-box.left)*100/box.width-x,(e.clientY-box.top)*100/box.height-y)<size/2){
        nearest=i;depth=z;
      }
    });
    if(nearest>=0)select(nearest);
  };
  stage.onpointercancel=stage.onlostpointercapture=()=>{const moved=drag?.moved;drag=null;if(moved)draw()};
  stage.ondblclick=()=>{yaw=tilt=0;draw()};
}
export const shibaziEditor={page,mount};
