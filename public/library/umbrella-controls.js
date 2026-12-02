import {buildUmbrella,updateUmbrella,normaliseUmbrella,umbrellaDefaults,umbrellaSpecs,ribStops} from './umbrella-model.js';
import {umbrellaGLB} from './umbrella-export.js';
import {Box3,Sphere,Vector3} from '../vendor/three/build/three.module.js';

// Morph poses are alternatives, not additive displacements. Their union keeps
// camera fitting stable without summing every closed-pose displacement.
export function fitUmbrellaBounds(model){
  model.traverse(mesh=>{
    const geometry=mesh.geometry;
    if(!geometry?.morphAttributes.position?.length)return;
    const base=geometry.attributes.position, point=new Vector3(), origin=new Vector3(), box=new Box3();
    for(let i=0;i<base.count;i++){
      origin.fromBufferAttribute(base,i);box.expandByPoint(origin);
      for(const pose of geometry.morphAttributes.position){
        point.fromBufferAttribute(pose,i);
        if(geometry.morphTargetsRelative)point.add(origin);
        box.expandByPoint(point);
      }
    }
    geometry.boundingBox=box;geometry.boundingSphere=box.getBoundingSphere(new Sphere());
  });
}

export function openingWeights(value, steps=20){
  const p=Number(value);
  const scaled=Math.max(0,Math.min(1,Number.isFinite(p)?p:1))*steps;
  return Array.from({length:steps+1},(_,i)=>Math.max(0,1-Math.abs(scaled-i)));
}

export function umbrellaControls(){
  return `<section class="ap-detail-section ap-recipe-section"><h2>开合与材质</h2>
    <div class="ap-beret-controls ap-recipe-grid">
      <label class="hat-numeric"><span>展开程度</span><span class="hat-range"><input data-umbrella-opening type="range" min="0" max="100" step="1" value="100" aria-label="展开程度"><input data-umbrella-number type="number" min="0" max="100" step="1" value="100" aria-label="展开百分比"></span></label>
      <div class="umbrella-actions"><button type="button" data-umbrella-target="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 0 1 18 0H3m9-8v17m-4-9 4-8 4 8"/></svg>打开</button><button type="button" data-umbrella-target="0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3-3 12h6L12 3m0 12v6"/></svg>收起</button></div>
    ${umbrellaSpecs.map(([key,label,min,max,step])=>`<label class="hat-numeric"><span>${label}</span><span class="hat-range"><input data-umbrella-param="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${umbrellaDefaults[key]}" aria-label="${label}"><input data-umbrella-param="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${umbrellaDefaults[key]}" aria-label="${label} 数值"></span></label>`).join('')}
    <fieldset class="hat-choice"><legend>伞骨数量</legend><div>${ribStops.map(n=>`<label><input type="radio" name="umbrella-ribs" data-umbrella-param="ribs" value="${n}"${n===10?' checked':''}><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M5 5l14 14M5 19 19 5"/></svg>${n} 骨</span></label>`).join('')}</div></fieldset>
    ${[['cloth','油布'],['bamboo','竹骨'],['wood','木撑骨']].map(([key,label])=>`<label>${label}<input type="color" data-umbrella-param="${key}" value="${umbrellaDefaults[key]}" aria-label="${label}颜色"></label>`).join('')}
    </div><dl class="ap-parameters ap-recipe-grid"><div><dt>伞面</dt><dd>黄色油布</dd></div><div><dt>伞骨</dt><dd>竹木</dd></div><div><dt>伞柄</dt><dd>直柄竹木</dd></div></dl></section>`;
}

export function mountUmbrellaControls(root,signal){
  let model=null, current=1, target=1, dirty=true, pending=false, parameters={...umbrellaDefaults};
  function sync(){
    for(const input of root.querySelectorAll('[data-umbrella-opening],[data-umbrella-number]')){
      if(input!==document.activeElement)input.value=Math.round(current*100);
    }
    for(const input of root.querySelectorAll('[data-umbrella-param]')){
      const value=parameters[input.dataset.umbrellaParam];
      if(input.type==='radio')input.checked=Number(input.value)===value;
      else if(input!==document.activeElement)input.value=value;
    }
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-umbrella-target]');
    if(button)target=Number(button.dataset.umbrellaTarget);
    const link=event.target.closest('.ap-download-options a');
    if(!link)return;
    event.preventDefault();
    const isModel=link.getAttribute('aria-label')==='下载模型';
    const content=isModel?umbrellaGLB(parameters,current):JSON.stringify({schema:'ww-node-recipe-v1',id:'yi-yellow-umbrella',label:'彝族黄伞',parameters:{...parameters,opening:current}},null,2);
    const url=URL.createObjectURL(new Blob([content],{type:isModel?'model/gltf-binary':'application/json'}));
    const anchor=document.createElement('a');anchor.href=url;anchor.download='yi-yellow-umbrella'+(isModel?'.glb':'.json');anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);link.closest('details').open=false;
  },{signal});
  function input(event,commit=false){
    const field=event.target;
    if(field.matches('[data-umbrella-param]')){
      if(field.value===''||(!commit&&!field.validity.valid))return;
      parameters=normaliseUmbrella({...parameters,[field.dataset.umbrellaParam]:field.value});
      if(commit&&field.type!=='radio')field.value=parameters[field.dataset.umbrellaParam];
      pending=true;sync();
    }else if(field.matches('[data-umbrella-opening],[data-umbrella-number]')){
      if(field.value===''||!Number.isFinite(Number(field.value))||(!commit&&!field.validity.valid))return;
      current=target=Math.max(0,Math.min(100,Number(field.value)))/100;
      if(commit)field.value=Math.round(current*100);
      pending=true;sync();
    }
  }
  root.addEventListener('input',event=>input(event),{signal});
  root.addEventListener('change',event=>input(event,true),{signal});
  return {
    createModel(){model=buildUmbrella(parameters,current);dirty=true;sync();return model;},
    onFrame(delta){
      if(current!==target){
        const direction=Math.sign(target-current);
        current+=direction*Math.min(Math.abs(target-current),delta*.65);pending=true;
      }
      if(pending&&model){updateUmbrella(model,parameters,current);sync();pending=false;dirty=true;}
      const changed=dirty;dirty=false;return changed;
    }
  };
}
