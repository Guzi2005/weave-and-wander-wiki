import * as T from '../../vendor/three/build/three.module.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from '../../vendor/three/addons/controls/OrbitControls.js';
import {makePreset,strandLayers} from './model.js';
import {geometry} from './render.js';
import {beadWidth} from './mesh.js';
import {bustFile,canDisplayStrands} from './bust-fit.js';
import {lightSamAmber} from '../../library/sam-amber.js';

const unit=.00072,origin=398-393,turn=Math.PI*2;
const {sin,cos,max,min,abs}=Math;
// Read the first (sidewall) grid of the stand exported by sam-necklace.
// Interpolate the actual flared shoulders, including the recessed back.
export function supportSurface(stand){
  const pos=stand.getObjectByName('Display_bust').geometry.attributes.position;
  const row=(y)=>min(239.999,max(0,(y-34)*240/404));
  function point(a,y){
    const u=(a/turn+1.5)%1*208,v=row(y),i=Math.floor(u),j=Math.floor(v);
    const sample=n=>new T.Vector3().fromBufferAttribute(pos,n);
    const edge=n=>sample(n).lerp(sample(n+1),u-i);
    return edge(j*209+i).lerp(edge((j+1)*209+i),v-j);
  }
  return point;
}

// Interpolate between a high collar and a suspended loop. Locate the drop
// by arc length, including the return behind the neck, before spacing beads.
export function drape(surface,length,radius,offset=0){
  function trace(t,count,shift=0){
    const high=38+98*t+shift;
    const points=[];
    for(let i=0;i<count;i++){
      const a=turn*i/count,c=cos(a),front=max(0,c);
      const y=high+8*t*(1-c*c)+front**1.68*(14+263*t);
      const angle=Math.atan2(sin(a),c*(1+front*front*t*1.1));
      const p=surface(angle,y);
      const du=surface(angle+.004,y).sub(surface(angle-.004,y));
      const dv=surface(angle,y+1).sub(surface(angle,y-1));
      points.push(p.addScaledVector(dv.cross(du).normalize(),radius));
    }
    return points;
  }
  let lo=0,hi=1;
  for(let j=0;j<14;j++){
    const mid=(lo+hi)/2,p=trace(mid,128);
    const mm=p.reduce((s,v,i)=>s+v.distanceTo(p[(i+1)%p.length]),0)*1000;
    if(mm>length)hi=mid;else lo=mid;
  }
  const curve=new T.CatmullRomCurve3(trace((lo+hi)/2,256,offset),true);
  curve.arcLengthDivisions=1024;
  return curve;
}

function beadMesh(bead){
  const {vertices,triangles}=geometry(bead);
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
  shape.setIndex(triangles.flatMap(([a,b,c])=>[a,b,c]));
  shape.computeVertexNormals();
  return shape;
}
function material(bead){
  const surface=bead.finish?.surface;
  const transmit=surface?.transmit??bead.transmit??0;
  const amber=bead.material==='amber'&&transmit>.45;
  const polished=bead.material==='glass'||bead.material==='amber';
  const m=new T.MeshPhysicalMaterial({
    color:bead.color,side:T.DoubleSide,metalness:bead.material==='metal'?.85:0,
    roughness:surface?.roughness??(polished?.21:.38),
    transmission:polished?min(.94,transmit):0,ior:1.54,thickness:bead.size*.0008,
    clearcoat:polished?.17:0
  });
  if(amber)m.userData.preset='amber-gold';
  return m;
}
function addRow(scene,curve,layer){
  const width=layer.beads.map(b=>b.size*beadWidth(b));
  const length=layer.length*10;
  const gap=(length-width.reduce((a,b)=>a+b,0))/width.length;
  const meshes=new Map(),materials=new Map(),x=new T.Vector3(1,0,0);
  let s=-width[0]/2;
  for(const [i,b] of layer.beads.entries()){
    const t=(s+width[i]/2)/length;
    s+=width[i]+gap;
    const shape=JSON.stringify([b.shape,b.form,b.randomForm,b.seed,b.roundness,b.faceted]);
    const finish=JSON.stringify([b.material,b.color,b.finish,b.transmit,b.size]);
    if(!meshes.has(shape))meshes.set(shape,beadMesh(b));
    if(!materials.has(finish))materials.set(finish,material(b));
    const bead=new T.Mesh(meshes.get(shape),materials.get(finish));
    bead.name='Necklace_bead';
    bead.position.copy(curve.getPointAt(t));
    bead.quaternion.setFromUnitVectors(x,curve.getTangentAt(t));
    bead.rotateX(T.MathUtils.degToRad(b.angle??0));
    bead.scale.setScalar(b.size/18000);
    scene.add(bead);
  }
  if(layer.cord?.opacity!==0)scene.add(new T.Mesh(
    new T.TubeGeometry(curve,320,(layer.cord?.diameter??1)*.0005,6,true),
    new T.MeshStandardMaterial({color:layer.cord?.color??'#bfa88d',roughness:.75})));
}

async function dress(scene,stand,design){
  const surface=supportSurface(stand);
  // Keep every approved facet, inclusion and contact shadow for the
  // unmodified original. Editing either strand switches to the live recipe.
  if(!design.weave&&design.layers.length===2&&
     JSON.stringify(design.layers)===JSON.stringify(strandLayers(makePreset('sam-eo-23')))){
    const {scene:original}=await new GLTFLoader().loadAsync('/assets/models/sam_eo_23_necklace.glb');
    lightSamAmber(original);scene.add(original);
    return;
  }
  // The original baked shadow follows only the two museum rows.
  const shell=stand.getObjectByName('Display_bust');
  shell.material.vertexColors=false;
  shell.material.color.set('#fffaf2');
  shell.receiveShadow=true;
  if(design.weave){
    const {wearable}=await import('./weave-wear.js');
    const base=103;
    const profile=(a,y)=>{
      const point=surface(a,base+(.435-y)/unit);
      return Math.hypot(point.x-origin*unit,point.z);
    };
    const collar=wearable(design.weave,{radius:.06,profile});
    collar.position.set(origin*unit,(2028-base)*unit-.435,0);
    scene.add(collar);
  }else{
    const layers=design.layers.filter(row=>row.beads.length).sort((a,b)=>a.length-b.length);
    let previous=-Infinity,offset=0;
    for(const layer of layers){
      const diameter=max(...layer.beads.map(b=>b.size));
      offset=layer.length-previous<diameter/3?offset+diameter/unit/1000+4:0;
      const curve=drape(surface,layer.length*10,diameter*.00051,offset);
      addRow(scene,curve,layer);
      previous=layer.length;
    }
    lightSamAmber(scene);
  }
  scene.traverse(m=>{if(m.isMesh&&m!==shell)m.castShadow=true;});
}
function dispose(scene){
  const resources=new Set();
  scene.traverse(o=>{if(o.isMesh){resources.add(o.material);resources.add(o.geometry);}});
  for(const r of resources)r.dispose();
}

export async function mountBust(dialog,design,signal){
  if(!design.weave&&!canDisplayStrands(design))throw Error('项链尺寸不适配胸台');
  const scene=new T.Scene(),area=dialog.querySelector('div');
  const {scene:stand}=await new GLTFLoader().loadAsync(bustFile);
  scene.add(stand);
  if(signal.aborted){dispose(scene);return;}
  try{await dress(scene,stand,design);}catch(error){dispose(scene);throw error;}
  if(signal.aborted){dispose(scene);return;}
  const target=new T.Box3().setFromObject(stand).getCenter(new T.Vector3());
  const camera=new T.PerspectiveCamera(28,1,.01,4);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(min(2,devicePixelRatio));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const key=new T.DirectionalLight(0xfff9ef,2);
  key.position.copy(target).add(new T.Vector3(-.34,.42,.67));
  key.target.position.copy(target);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-.24,right:.24,top:.24,bottom:-.24,near:.1,far:2});
  key.shadow.normalBias=.00035;
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key,key.target,new T.HemisphereLight(0xffffff,0xcdbfad,1.6));
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','拖动旋转，滚轮或双指缩放');
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.target.copy(target);
  controls.minDistance=.24;controls.maxDistance=2;
  const draw=()=>renderer.render(scene,camera);
  function home(){
    const distance=max(.32,.39/camera.aspect)/(2*Math.tan(14*Math.PI/180))+.09;
    camera.position.copy(target).add(new T.Vector3(0,.012,distance));
    controls.update();draw();
  }
  const resize=new ResizeObserver(()=>{
    if(!area.clientWidth||!area.clientHeight||signal.aborted)return;
    camera.aspect=area.clientWidth/area.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(area.clientWidth,area.clientHeight,false);
    home();
  });
  area.replaceChildren(canvas);resize.observe(area);
  dialog.querySelector('[data-home]').onclick=home;
  controls.addEventListener('change',draw);
  signal.addEventListener('abort',()=>{
    resize.disconnect();controls.dispose();dispose(scene);key.shadow.dispose();renderer.dispose();
  },{once:true});
}
