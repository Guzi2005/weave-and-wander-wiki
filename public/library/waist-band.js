import {recipeMenu,bindRecipe} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';

const key='ww:waist-band:v1';
const defaults={style:'single-loop',color:'#fffaf1',width:.065,span:.15,length:.27};
const ranges=[
  ['width','带宽',.03,.09],
  ['span','结耳跨度',.15,.25],
  ['length','垂带长度',.14,.48],
];

export function waistBandPage(){
  return `<article data-waist-editor>
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['绑带：头带，发带，腰带等','#/asset/node-headbands'],'腰带')}
    <header class="ap-detail-heading"><h1>腰带</h1>${recipeMenu()}</header>
    <div class="shell-band-editor">
      <div class="ap-stage" data-waist-view style="background:#eae5dd"></div>
      <fieldset><legend>腰带参数</legend>
        <label>结法 <select name="style"><option value="single-loop">单耳结</option><option value="bow">蝴蝶结</option></select></label>
        <label>带色 <input name="color" type="color"></label>
        ${ranges.map(([id,title,min,max])=>`<label>${title} <input type="range" name="${id}" min="${min}" max="${max}" step=".005"><output></output></label>`).join('')}
        <p>拖动旋转，滚轮或双指缩放。尺寸按模型比例显示。</p>
        <button type="button" class="btn" data-save>保存到本机</button>
        <button type="button" class="btn btn-quiet" data-reset>恢复默认</button>
        <p role="status"></p>
        <a href="#/asset/WW-MOS-001-C02">摩梭上衣与白色腰带</a>
      </fieldset>
    </div></article>`;
}

export async function mountWaistBand(root,signal){
  const form=root.querySelector('[data-waist-editor]');
  const stage=form.querySelector('[data-waist-view]'),status=form.querySelector('[role=status]');
  const inputs=[...form.querySelectorAll('input[name],select[name]')];
  function apply(values){
    for(const input of inputs){
      input.value=values?.[input.name]??defaults[input.name];
      if(!input.value)input.value=defaults[input.name];
    }
  }
  try{apply(JSON.parse(localStorage.getItem(key)))}catch{apply(defaults)}
  const read=()=>Object.fromEntries(inputs.map(i=>[i.name,i.type==='range'?i.valueAsNumber:i.value]));
  bindRecipe(form,signal,()=>({id:'waist-band',parameters:read()}));
  let refresh=()=>{};
  function update(){
    for(const i of inputs)if(i.type==='range')i.nextElementSibling.value=(100*i.valueAsNumber).toFixed(1)+' cm';
    status.textContent='';
    refresh();
  }
  form.addEventListener('input',update,{signal});
  form.querySelector('[data-reset]').addEventListener('click',()=>{apply(defaults);update();status.textContent='已恢复默认，保存后生效。'},{signal});
  form.querySelector('[data-save]').addEventListener('click',()=>{
    try{localStorage.setItem(key,JSON.stringify(read()));status.textContent='已保存到本机。'}
    catch{status.textContent='本机存储不可用，可下载配方 JSON。'}
  },{signal});
  update();
  try{
    const [T,{OrbitControls},{waistTieGeometry}]=await Promise.all([
      import('../vendor/three/build/three.module.js'),import('../vendor/three/addons/controls/OrbitControls.js'),import('./tied-strip.js')
    ]);
    if(signal.aborted)return;
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    stage.append(renderer.domElement);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,15);
    camera.position.set(.35,.58,1.6);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.enablePan=false;
    controls.minDistance=.55;
    controls.maxDistance=4;
    const material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true});
    const belt=new T.Mesh(undefined,material);
    const light=new T.DirectionalLight(0xfff8ee,1.8);
    light.position.set(-1,3,2);
    scene.add(belt,light,new T.HemisphereLight(0xffffff,0xb6b3c2,1.9));
    const render=()=>renderer.render(scene,camera);
    controls.addEventListener('change',render);
    const observer=new ResizeObserver(()=>{
      const {clientWidth:w,clientHeight:h}=stage;
      if(!w||!h)return;
      camera.aspect=w/h;
      camera.fov=2*Math.atan(.30/Math.min(1,camera.aspect))*180/Math.PI;
      camera.updateProjectionMatrix();
      renderer.setSize(w,h);
      render();
    });
    observer.observe(stage);
    signal.addEventListener('abort',()=>{
      observer.disconnect();
      controls.dispose();
      belt.geometry.dispose();
      material.dispose();
      renderer.dispose();
    },{once:true});
    refresh=()=>{
      const p=read();
      belt.geometry.dispose();
      belt.geometry=waistTieGeometry(p.style,'mosuo',p).center();
      material.color.set(p.color);
      render();
    };
    refresh();
  }catch(error){
    if(!signal.aborted)stage.textContent='三维预览加载失败。'+error.message;
  }
}
