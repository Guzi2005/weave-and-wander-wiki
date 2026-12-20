import {pouchId,pouchControls,pouchColors,updatePouch} from './tsubaki.js';
import * as T from '../vendor/three/build/three.module.js';

const cloth='five-petal-flower';
export function shapeControls(id){
  if(id===pouchId)return pouchControls;
  return [
    ...(id===cloth?[['petalCount','瓣数',3,12,1,5],['flowerCore','花心',.6,1.6,.05,1],['petalPinch','根褶',0,1,.05,.25]]:[]),
    ['petalWidth',id===cloth?'瓣宽':'横展',.65,1.35,.05,1],
    ['petalLength','纵长',.65,1.35,.05,1],
    ['petalDepth',id===cloth?'充棉':'厚度',.5,1.8,.05,1],
    ['petalCup','收拢',0,45,1,0],
    ['petalTwist','扭转',-40,40,1,0],
  ];
}
export function colorsFor(id){
  if(id===pouchId)return pouchColors;
  return id===cloth?[['petalColor','花瓣','#ede5d4'],['coreColor','花心','#9bbf9d']]:[['petalColor','花色','#e70c2c']];
}
const originals=new WeakMap();
export function shapeFlower(node,d){
  const id=d.flower;
  if(id===pouchId)return updatePouch(node,d);
  const v=Object.fromEntries([...shapeControls(id),...colorsFor(id)].map(a=>[a[0],d[a[0]]??a.at(-1)]));
  const key=JSON.stringify(v);
  if(node.userData.shapeKey===key)return;
  node.userData.shapeKey=key;
  if(id===cloth&&!node.getObjectByName('Petal5')){
    const first=node.getObjectByName('Petal0');
    for(let i=5;i<12;i++){
      const copy=first.clone();
      copy.name='Petal'+i;
      copy.geometry=first.geometry.clone();
      first.parent.add(copy);
    }
  }
  node.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const core=mesh.name==='FlowerCenter',petal=id===cloth&&!core;
    const index=petal?Number(mesh.name.slice(5)):0;
    mesh.visible=!petal||index<v.petalCount;
    if(!mesh.visible)return;
    mesh.material.color.set(core?v.coreColor:v.petalColor);
    const g=mesh.geometry,p=g.attributes.position;
    if(!originals.has(g))originals.set(g,p.clone());
    const rest=originals.get(g);
    const a=index<5?index*Math.PI*2/5:0,turn=-index*Math.PI*2/(v.petalCount||1);
    const q=new T.Vector3();
    for(let i=0;i<p.count;i++){
      q.fromBufferAttribute(rest,i);
      if(core)q.multiplyScalar(v.flowerCore);
      else {
        if(petal)q.applyAxisAngle(axis,a);
        const radius=Math.hypot(q.x,q.y),t=Math.min(1,radius/(petal ? .085 : .15));
        if(petal){
          const fold=Math.exp(-Math.pow((t-.3)/.24,2))*v.petalPinch;
          q.x*=1-.32*fold;
          q.z+=.005*fold*Math.cos(q.x*360);
        }
        const bend=T.MathUtils.degToRad(v.petalCup*t);
        q.x*=v.petalWidth*Math.cos(bend);
        q.y*=v.petalLength*Math.cos(bend);
        q.z=q.z*v.petalDepth+radius*Math.sin(bend);
        q.applyAxisAngle(axis,turn+t*T.MathUtils.degToRad(v.petalTwist));
      }
      p.setXYZ(i,q.x,q.y,q.z);
    }
    p.needsUpdate=true;
    g.computeVertexNormals();g.computeBoundingSphere();
  });
}
const axis=new T.Vector3(0,0,1);
