import {shapeFlower} from './flower-shape.js';
import * as T from '../vendor/three/build/three.module.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';

export const flowers=[
  {id:'tsubaki-bag',label:'椿袋',source:'WW-BIB-JP-TSURUSHI-2011'},
  {id:'mosuo-flower',label:'花',source:'WW-MOS-001-C01'},
  {id:'five-petal-flower',label:'森系充棉布艺',source:'WW-BASIC-009'}
];
export const flowerControls=[
  ['flowerX','左右',0,100,1,72],['flowerY','上下',0,100,1,42],
  ['flowerZ','离面',-10,30,1,0],['flowerScale','大小',.5,1.6,.05,1],['flowerTurn','旋转',-180,180,1,0]
];
export function flatColors(model){
  model.traverse(n=>{
    if(!n.isMesh)return;
    const old=n.material;
    n.material=new T.MeshBasicMaterial({color:old.color,vertexColors:!!n.geometry.attributes.color,side:T.DoubleSide});
    old.dispose();
  });
  return model;
}
export async function loadFlower(id){
  if(!flowers.some(f=>f.id===id))throw Error('未知装饰花');
  if(id==='tsubaki-bag'||id==='five-petal-flower'){
    const pouch=new T.Group();
    shapeFlower(pouch,{flower:id});
    return pouch;
  }
  const node=flatColors((await new GLTFLoader().loadAsync('/assets/node-styles/'+id+'.glb')).scene);
  // Separate overlapping petals even on the unlit avatar. Preserve the source hue.
  node.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const g=mesh.geometry,{position,normal}=g.attributes;
    const rgb=new T.Float32BufferAttribute(new Float32Array(position.count*3),3);
    for(let i=0;i<position.count;i++){
      const shade=.48+.43*Math.abs(normal.getZ(i))+.09*normal.getY(i);
      const color=new T.Color();
      rgb.setXYZ(i,color.r*shade,color.g*shade,color.b*shade);
    }
    g.setAttribute('color',rgb);
    mesh.material.vertexColors=true;
  });
  shapeFlower(node,{flower:id});
  return node;
}
// Coordinates in the head and spine frames, independent of avatar pose.
export function flowerPoint(hair,x,y){
  if(!hair)return new T.Vector3((x-50)*.0038,.30-y*.0034,.21);
  const a=(x-50)*.029,b=1.38-y*.009;
  return new T.Vector3(Math.sin(a)*.305*Math.cos(b),.30+.32*Math.sin(b),-.03+Math.cos(a)*.32*Math.cos(b));
}
export function flowerPosition(hair,p){
  const v=p.clone().sub(new T.Vector3(0,.30,-.03)).divide(new T.Vector3(.305,.32,.32)).normalize();
  const percent=n=>Math.round(T.MathUtils.clamp(n,0,100));
  return {flowerX:percent(50+(hair?Math.atan2(v.x,v.z)/.029:p.x/.0038)),
    flowerY:percent(hair?(1.38-Math.asin(v.y))/.009:(.30-p.y)/.0034)};
}
export function placeFlower(node,d,head,spine){
  const hair=d.flowerUse==='hair',bone=hair?head:spine;
  const p=flowerPoint(hair,d.flowerX??72,d.flowerY??42);
  const normal=hair?p.clone().sub(new T.Vector3(0,.30,-.03)).normalize():new T.Vector3(p.x*2,0,1).normalize();
  if(!hair)p.z=.202-.95*p.x*p.x;
  if(node.parent!==bone)bone.add(node);
  const large=d.flower==='mosuo-flower',scale=(d.flowerScale??1)*(large ? .61 : 1);
  node.scale.setScalar(scale);
  node.position.copy(p).addScaledVector(normal,(d.flower==='tsubaki-bag' ? .065 : large ? .053 : (node.userData.backDepth??.012))*scale+(d.flowerZ??0)*.001);
  node.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
  node.rotateZ(T.MathUtils.degToRad(d.flowerTurn??0));
}
