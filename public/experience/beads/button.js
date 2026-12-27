import * as T from '../../vendor/three/build/three.module.js';
import {createShelf} from '../shelf-store.js';
export const loadButtons=()=>createShelf().list().filter(r=>r.payload?.schema==='ww-button').map(r=>buttonParams(r.payload));
export const buttonSpecs=[['diameter','直径 mm',5,38,.5,10],['depth','厚度 mm',1,6,.1,1.7],['bore','孔径 mm',.5,3,.1,1.7],['spacing','孔距比例',.24,.52,.01,.36],['rim','凸缘 mm',0,1.5,.1,.45],['gloss','光泽',0,1,.01,.46]];
export function buttonParams(raw={}){
 const p={schema:'ww-button',version:1,color:/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color:'#fff9e9',holes:raw.holes===4?4:2};
 for(const [k,,min,max,,def] of buttonSpecs)p[k]=Number.isFinite(raw[k])?T.MathUtils.clamp(raw[k],min,max):def;
 const spacing=p.spacing*p.diameter;
 p.bore=Math.min(p.bore,spacing*.76,(p.diameter-spacing*(p.holes===4?Math.SQRT2:1))*.7);
 return p;
}
export function makeButton(raw,scale=.001){
 const p=buttonParams(raw),R=p.diameter/2,shape=new T.Shape();
 shape.absarc(0,0,R,0,Math.PI*2,false);
 for(const y of p.holes===4?[-1,1]:[0])for(const x of [-1,1]){
  const hole=new T.Path();
  hole.absarc(x*p.spacing*R,y*p.spacing*R,p.bore/2,0,Math.PI*2,true);
  shape.holes.push(hole);
 }
 const t=Math.min(p.depth*.08,p.bore*.12);
 const geometry=new T.ExtrudeGeometry(shape,{depth:p.depth,bevelSize:t,bevelThickness:t,bevelSegments:3,curveSegments:24});
 geometry.translate(0,0,-p.depth*.5);
 const mat=new T.MeshStandardMaterial({color:p.color,roughness:.86-.72*p.gloss});
 const mesh=new T.Mesh(geometry,mat);
 if(p.rim){
  const r=Math.min(.08*R,p.rim*.65);
  const ring=new T.Mesh(new T.TorusGeometry(R-r,r,10,56),mat);
  ring.position.z=p.depth/2;mesh.add(ring);
 }
 mesh.scale.setScalar(scale);return mesh;
}
export async function mountButton({root,frame,shelf,drawing,signal,notice}){
 let p=buttonParams(shelf.list().find(s=>s.id===drawing)?.payload);
 frame(`<div class="ml"><main class="ml-table"><header><a href="#/experience/material-lab">材质实验室</a></header><div class="ml-stage" data-button-stage></div></main>
 <aside class="ml-editor"><nav>纽扣</nav><div class="ml-scroll outfit-fields"><label>穿孔<select name="holes"><option value="2">双孔</option><option value="4">四孔</option></select></label>
 ${buttonSpecs.map(([k,t,a,b,s])=>'<label>'+t+'<input type="range" name="'+k+'" min="'+a+'" max="'+b+'" step="'+s+'"><output></output></label>').join('')}
 <label>扣色<input type="color" name="color"></label><button data-store>存入抽屉</button> <button data-model>导出 GLB</button>
 <p><a href="#/asset/node-atayal-fringe">北势群长衣 · 纽扣珠穗</a></p></div></aside></div>`);
 const [{mountViewer},{wearableGLB}]=await Promise.all([import('../../viewer.js'),import('../../library/garment-patterns-model.js')]);
 if(signal.aborted)return;
 const host=root.querySelector('[data-button-stage]'),holder=new T.Group();
 let mesh,view;
 function refresh(){
  if(mesh){holder.remove(mesh);mesh.traverse(o=>{o.geometry.dispose();o.material.dispose()})}
  mesh=makeButton(p,1/p.diameter);mesh.rotation.x=-.22;holder.add(mesh);
  for(const el of root.querySelectorAll('.ml-editor [name]')){
   el.value=p[el.name];
   if(el.nextElementSibling)el.nextElementSibling.value=Number(p[el.name].toFixed(2));
  }
  view?.invalidate();
 }
 refresh();
 view=mountViewer(host,{root:host,createModel:()=>new T.Group(),prepareModel:m=>m.add(holder,new T.HemisphereLight(0xffffff,0x888888,1.9),new T.DirectionalLight(0xffffff,2.3)),staticPose:true,allowStatic:true,target:new T.Vector3(),portraitHeight:1.55,portraitMinWidth:1.4});
 root.querySelector('.ml-editor').addEventListener('input',({target:t})=>{p=buttonParams({...p,[t.name]:t.name==='color'?t.value:+t.value});refresh()},{signal});
 root.querySelector('[data-store]').onclick=()=>{shelf.put({kind:'drawing',name:p.holes+' 孔纽扣 · '+p.diameter+' mm',payload:p});notice('纽扣已存入抽屉')};
 root.querySelector('[data-model]').onclick=()=>{const a=document.createElement('a');a.download='button.glb';a.href=URL.createObjectURL(new Blob([wearableGLB(makeButton(p),'button',p)]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
 signal.addEventListener('abort',()=>view.cleanup(),{once:true});
}
