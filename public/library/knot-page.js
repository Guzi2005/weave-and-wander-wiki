import {titleTags} from './title-tags.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {ornaments,cordDiameter} from './knot-patterns.js';

const base='https://www.knotplot.com/deco/t0/';
function page(o){
  return `${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['绳结','#/asset/node-knots'],o.label)}<h1>${o.label}</h1><div class="mp-asset-links">${titleTags([['绳结','#/asset/node-knots'],'装饰结'])}</div>
    <div class="knot-desk">
      <div data-knot-stage><canvas aria-label="等径装饰结，拖动旋转，滚轮缩放"></canvas></div>
      <section class="knot-options" aria-label="编结参数">
        <label>图样<select data-pattern>${ornaments.map(p=>`<option value="${p.id}" ${p===o?'selected':''}>${p.id}</option>`).join('')}</select></label>
        <label>绳色<input type="color" value="${o.color}"></label>
        <label>绳径 <output></output><input type="range" min="${(cordDiameter.min*100).toFixed(1)}" max="${cordDiameter.max*100}" step=".1" value="${(cordDiameter.initial*100).toFixed(1)}"></label>
        <label>收紧 <output></output><input type="range" min="0" max="100" value="72"></label>
        <label>反转挑压<input type="checkbox"></label>
        <details><summary>Conway 整数扭结</summary>
          <label>扭转数<select data-twist><option value="">返回图样</option>${Array.from({length:19},(_,i)=>i-9).filter(Boolean).map(n=>'<option>'+n+'</option>').join('')}</select></label>
          <small>取分子闭合。正负号切换交叉方向。</small></details>
        <small data-count></small>
        <div><button type="button" data-home>回正</button><button type="button" data-save="glb">GLB</button><button type="button" data-save="json">JSON</button></div>
      </section>
      <aside><h2>参考图</h2><a href="${base+o.id}.html" target="_blank" rel="noopener noreferrer"><img loading="lazy" referrerpolicy="no-referrer" src="${base+o.id}.jpg" alt="${o.id}"><br>KnotPlot · ${o.id} ↗</a><p><a href="https://www.knotplot.com/deco/" target="_blank" rel="noopener noreferrer">图样总览 ↗</a></p><p>Rob Scharein · 2006</p></aside>
    </div>
    <section data-ai-section="node-knot-${o.id}:notes"><h2>绳路重建</h2><p>图样按正面轮廓与旋转对称关系重建。绳径以图样半径 100 毫米为基准。遮挡处的挑压、淡出段的闭合走向由模型推定，图号沿用 KnotPlot 原编号。</p></section>`;
}
export function knotScene(T){
  const scene=new T.Scene();
  const key=new T.DirectionalLight(0xfff3de,2.45);
  key.position.set(-3,5,6);
  const edge=new T.DirectionalLight(0xd3e5ff,1.25);
  edge.position.set(4,-2,-2);
  scene.add(key,edge,new T.HemisphereLight(0xffffff,0x998c87,1.52));
  return scene;
}
async function mount(root,signal){
  const [T,{OrbitControls},{buildOrnament}]=await Promise.all([
    import('../vendor/three/build/three.module.js'),import('../vendor/three/addons/controls/OrbitControls.js'),import('./knot-model.js')
  ]);
  if(signal.aborted)return;
  const desk=root.querySelector('.knot-desk'),canvas=desk.querySelector('canvas');
  const reference=desk.querySelector('aside img');
  const fallback=()=>{reference.hidden=true;};
  reference.addEventListener('error',fallback,{signal});
  if(reference.complete&&!reference.naturalWidth)fallback();
  const [pattern,twist]=desk.querySelectorAll('select');
  const [color,diameter,tension,mirror]=desk.querySelectorAll('input');
  const [mm,pct]=desk.querySelectorAll('output');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=knotScene(T),cam=new T.OrthographicCamera(-1,1,1,-1,.01,20);
  cam.position.z=5;
  const orbit=new OrbitControls(cam,canvas);
  orbit.enablePan=false;orbit.minZoom=.45;orbit.maxZoom=6;
  const draw=()=>renderer.render(scene,cam);
  orbit.addEventListener('change',draw);
  let extent=1.1;
  function fitView(){
    const {clientWidth:w,clientHeight:h}=canvas.parentNode;
    const s=extent/Math.max(1,Math.min(w,h));
    Object.assign(cam,{left:-s*w,right:s*w,top:s*h,bottom:-s*h});
    cam.updateProjectionMatrix();
    draw();
  }
  const observer=new ResizeObserver(()=>{
    renderer.setSize(canvas.parentNode.clientWidth,canvas.parentNode.clientHeight,false);
    fitView();
  });
  observer.observe(canvas.parentNode);
  let mesh,frame;
  function clear(){
    if(!mesh)return;
    scene.remove(mesh);mesh.children[0].material.dispose();
    mesh.children.forEach(m=>m.geometry.dispose());
  }
  const params=()=>({pattern:pattern.value,color:color.value,diameter:+diameter.value/100,tightness:+tension.value/100,mirror:mirror.checked,conway:twist.value});
  function render(){
    clear();mesh=buildOrnament(params());scene.add(mesh);
    const {strands,crossings}=mesh.userData;
    desk.querySelector('[data-count]').textContent=strands+' 条闭合绳路 · '+crossings+' 处交叉';
    desk.querySelector('aside').hidden=!!twist.value;
    mm.value=diameter.value+' mm';pct.value=tension.value+'%';
    extent=1.1;
    for(const m of mesh.children){
      const {path,radius}=m.geometry.parameters;
      for(const point of path.points)extent=Math.max(extent,point.length()+radius+.05);
    }
    fitView();
  }
  pattern.onchange=()=>{location.hash='/asset/node-knot-'+pattern.value;};
  desk.oninput=e=>{if(e.target!==pattern){cancelAnimationFrame(frame);frame=requestAnimationFrame(render);}};
  desk.querySelector('[data-home]').onclick=()=>orbit.reset();
  for(const b of desk.querySelectorAll('[data-save]'))b.onclick=async()=>{
    const glb=b.dataset.save==='glb';
    const {wearableGLB}=await import('./garment-patterns-model.js');
    if(signal.aborted)return;
    cancelAnimationFrame(frame);render();
    const p=params();
    const recipe={...p,unit:'m',scale:.1,paths:mesh.children.map(m=>m.geometry.parameters.path.points.map(v=>v.toArray()))};
    const model=mesh.clone();model.scale.setScalar(recipe.scale);
    const data=glb?wearableGLB(model,'knot',{baseColor:p.color}):JSON.stringify(recipe);
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data],{type:glb?'model/gltf-binary':'application/json'}));
    a.download=(p.conway?'conway-'+p.conway:p.pattern)+'.'+b.dataset.save;
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  render();
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);observer.disconnect();orbit.dispose();clear();renderer.dispose();},{once:true});
}
export const knotEditors=ornaments.map(o=>['knot-'+o.id,{page:()=>page(o),mount}]);
