import {parseGLB,writeGLB} from './glb-parts.mjs';
import {Box3,Vector3,BufferGeometry,BufferAttribute} from '../public/vendor/three/build/three.module.js';

const file='public/assets/models/mosuo_ensemble.glb';
const {json:g,bin}=parseGLB(process.argv[2]||file);
if(g.asset.extras?.mosuoGrip===3)process.exit(0);
if(g.asset.extras?.mosuoGrip)throw Error("请提供原始套装模型");
function edit(name,fit){
  const node=g.nodes.find(n=>n.name===name);
  const primitive=g.meshes[node.mesh].primitives[0];
  const attr=primitive.attributes;
  const buffer=key=>{
    const a=g.accessors[attr[key]],b=g.bufferViews[a.bufferView];
    const Type=a.componentType===5121?Uint8Array:Float32Array;
    return new Type(bin.buffer,bin.byteOffset+b.byteOffset+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:4));
  };
  const position=buffer('POSITION'),box=new Box3();
  const joints=g.skins[node.skin].joints.map(i=>g.nodes[i].name);
  for(let i=0;i<position.length;i+=3){
    const v=new Vector3().fromArray(position,i);
    fit(v,i/3,buffer,joints);
    v.toArray(position,i);box.expandByPoint(v);
  }
  if(name==='ArmMannequinThumb2'){
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new BufferAttribute(position,3));
    const a=g.accessors[primitive.indices],v=g.bufferViews[a.bufferView];
    const Index=a.componentType===5123?Uint16Array:Uint32Array;
    geometry.setIndex(new BufferAttribute(new Index(bin.buffer,bin.byteOffset+v.byteOffset+(a.byteOffset||0),a.count),1));
    geometry.computeVertexNormals();
    buffer('NORMAL').set(geometry.attributes.normal.array);
  }
  Object.assign(g.accessors[attr.POSITION],{min:box.min.toArray(),max:box.max.toArray()});
}
// HandR cancels the forearm roll during handwork. Blend into that frame
// below the wrist; the thumb and both insole layers already use HandR.
edit('ArmMannequin2',(p,i,get,joints)=>{
  if(p.y>=1.215)return;
  const t=Math.min(1,(1.215-p.y)/.10);
  get('JOINTS_0').set([joints.indexOf('HandR'),joints.indexOf('ForearmR'),0,0],4*i);
  get('WEIGHTS_0').set([t,1-t,0,0],4*i);
});
for(const name of ['MosuoMagentaEdgedInsole','MosuoInsoleBinding']){
  edit(name,p=>{p.x+=.011;p.z+=.018});
}
// Sweep the thumb pad round the heel edge. Its base stays in the palm.
edit('ArmMannequinThumb2',p=>{
  const t=(1.171-p.y)/.112;
  const a=Math.PI*t;
  const along=new Vector3(-.087*Math.cos(a),-.017,.048*Math.cos(a/2)).normalize();
  const side=new Vector3(0,1,0).cross(along).normalize();
  const up=along.clone().cross(side);
  const dx=p.x-.243,dz=p.z-.062;
  p.set(.303-.087*Math.sin(a),1.15-.054*t,.047+.096*Math.sin(a/2))
    .addScaledVector(side,.92*dx).addScaledVector(up,.88*dz);
});
g.asset.extras={...g.asset.extras,mosuoGrip:3};
writeGLB(file,g,bin);
