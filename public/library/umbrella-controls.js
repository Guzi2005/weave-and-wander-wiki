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
    </div><dl class="ap-parameters ap-recipe-grid"><div><dt>伞面</dt><dd>黄色油布</dd></div><div><dt>伞骨</dt><dd>竹木</dd></div><div><dt>骨数</dt><dd>10</dd></div><div><dt>伞柄</dt><dd>直柄竹木</dd></div></dl></section>`;
}

export function mountUmbrellaControls(root,signal){
  let model=null, current=1, target=1, dirty=true;
  function apply(){
    dirty=true;
    if(!model)return;
    const weights=openingWeights(current);
    model.traverse(mesh=>{
      if(!mesh.morphTargetDictionary)return;
      weights.forEach((weight,i)=>{
        const index=mesh.morphTargetDictionary[`opening_${String(i).padStart(2,'0')}`];
        if(index!==undefined)mesh.morphTargetInfluences[index]=weight;
      });
    });
  }
  function sync(){
    for(const input of root.querySelectorAll('[data-umbrella-opening],[data-umbrella-number]')){
      if(input!==document.activeElement)input.value=Math.round(current*100);
    }
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-umbrella-target]');
    if(button)target=Number(button.dataset.umbrellaTarget);
  },{signal});
  root.addEventListener('input',event=>{
    if(!event.target.matches('[data-umbrella-opening],[data-umbrella-number]'))return;
    if(event.target.value===''||!event.target.validity.valid)return;
    current=target=Number(event.target.value)/100;apply();sync();
  },{signal});
  return {
    prepareModel(value){model=value;fitUmbrellaBounds(model);apply();sync();},
    onFrame(delta){
      if(current!==target){
        const direction=Math.sign(target-current);
        current+=direction*Math.min(Math.abs(target-current),delta*.65);
        apply();sync();
      }
      // Input changes also need a redraw while the static viewer is paused.
      const changed=dirty;dirty=false;return changed;
    }
  };
}
