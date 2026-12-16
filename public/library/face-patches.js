import {glassEye,glassMaterials,studioLight} from './glass-eye.js';
import * as T from '../vendor/three/build/three.module.js';
import {eyeRanges} from './doll-features.js';

const brow=/^(Eyebrow2?|_MeshInstance3D_7)$/;
const open=/^(BeanEye2?|_MeshInstance3D_5)$/;
const shut=/^(ClosedEye2?|_MeshInstance3D_6)$/;

// Bind-space depth of the actual front triangles. Bin by latitude so a
// slider drag does not raycast the entire head for every patch vertex.
function faceSurface(geometry){
  const p=geometry.attributes.position,index=geometry.index;
  const rows=new Map(),row=y=>Math.floor(y*100);
  for(let i=0;i<(index?.count??p.count);i+=3){
    const [a,b,c]=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i+k):i+k));
    if(Math.max(a.z,b.z,c.z)<.1)continue;
    const bottom=row(Math.min(a.y,b.y,c.y)),top=row(Math.max(a.y,b.y,c.y));
    b.sub(a);c.sub(a);
    const det=b.x*c.y-c.x*b.y;
    if(Math.abs(det)<1e-10)continue;
    for(let k=bottom;k<=top;k++){
      if(!rows.has(k))rows.set(k,[]);
      rows.get(k).push({a,b,c,det});
    }
  }
  return (x,y)=>{
    for(const {a,b,c,det} of rows.get(row(y))||[]){
      const u=((x-a.x)*c.y-(y-a.y)*c.x)/det;
      const v=((y-a.y)*b.x-(x-a.x)*b.y)/det;
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return a.z+u*b.z+v*c.z;
    }
    throw new RangeError('Facial patch outside Head2');
  };
}

function sheet(headIndex,depth,cols,rows,sample){
  const xyz=[],indices=[],bones=[],weights=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const [x,y]=sample(2*i/cols-1,2*j/rows-1);
    const k=xyz.length/3;
    xyz.push(x,y,depth(x,y)+.0012);
    bones.push(headIndex,0,0,0);weights.push(1,0,0,0);
    if(i&&j)indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

export function createFacePatches(model){
  const face=model.getObjectByName('Head2');
  if(!face?.isSkinnedMesh||!model.getObjectByName('BeanEye'))return;
  const bounds=new T.Box3().setFromBufferAttribute(face.geometry.attributes.position);
  if(Math.abs(bounds.max.y-2.61)>.01||Math.abs(bounds.max.z-.323)>.01)return;
  let studio,optics;
  const depth=faceSurface(face.geometry),pieces=[];
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||!(open.test(mesh.name)||shut.test(mesh.name)||brow.test(mesh.name)||mesh.name==='Smile'))return;
    const bone=mesh.skeleton.bones.findIndex(b=>b.name==='Head');
    if(bone<0)return;
    const geometry=mesh.geometry,material=mesh.material;
    const sign=Math.sign(geometry.attributes.position.getX(0));
    const flat=new T.MeshBasicMaterial({color:material.color});
    pieces.push({mesh,bone,sign,geometry,material,flat,visible:mesh.visible});
    mesh.material=flat;
  });
  function update(a={}){
    const [spacing,height,size]=eyeRanges.map(([key,,min,max,,fallback])=>
      Number.isFinite(a[key])?T.MathUtils.clamp(a[key],min,max):fallback);
    const dot=a.eyeShape==='dot',round=a.eyeShape==='round',scale=size/100;
    const glass=a.eyeMode==='glass'&&a.eyeShape!=='closed';
    if(glass&&!optics){
      let root=model;
      while(root.parent)root=root.parent;
      if(!root.environment)studio=studioLight();
      optics=glassMaterials(studio??null);
    }
    const pigment=new T.Color(/^#[0-9a-f]{6}$/i.test(a.eyeColor)?a.eyeColor:'#292321');
    for(const part of pieces){
      const {mesh,sign,bone,flat}=part,mouth=mesh.name==='Smile',eyebrow=brow.test(mesh.name);
      const optical=open.test(mesh.name)&&glass;
      const key=mouth?(a.expression||'smile'):
        [a.eyeShape,spacing,height,size,optical?pigment.getHexString():'flat'].join(':');
      if(!mouth&&!eyebrow){
        mesh.visible=shut.test(mesh.name)===(a.eyeShape==='closed');
        flat.color.copy(pigment);
      }
      if(part.key===key)continue;
      if(part.key)mesh.geometry.dispose();
      part.key=key;
      const x0=sign*(dot?.143:.108)*spacing/100,y0=(dot?2.268:2.312)+height/1000;
      if(eyebrow){
        const cy=y0+Math.max(.058,.03*scale+.019);
        mesh.geometry=sheet(bone,depth,24,3,(u,v)=>[
          x0+.033*u,cy+.005*(1-u*u)-sign*.002*u+.0046*v*Math.sqrt(1-u**8)
        ]);
      }else if(open.test(mesh.name)){
        const w=scale*(dot?.018:round?.022:.016),h=scale*(dot?.020:round?.024:.03);
        mesh.material=glass?optics:flat;
        mesh.geometry=glass?glassEye(bone,depth,x0,y0,w,h,pigment):sheet(bone,depth,24,24,(u,v)=>{
          const x=u*Math.sqrt(1-v*v/2),y=v*Math.sqrt(1-u*u/2);
          return [x0+w*x,y0+h*y];
        });
      }else{
        const short=mouth&&a.expression==='short',neutral=a.expression==='neutral';
        mesh.material.color.set(mouth?(short?'#ba4053':'#756055'):pigment);
        const cx=mouth?0:x0,cy=mouth?(short?2.132:2.141):y0-.004*scale;
        const width=mouth?(short?.04:.058):.019*scale;
        const rise=mouth?(short?.014:neutral?.002:.011):.007*scale;
        const half=mouth?.005:.0038*scale;
        mesh.geometry=sheet(bone,depth,32,4,(u,v)=>
          [cx+width*u,cy+rise*u*u+half*v*Math.sqrt(1-u**12)]);
      }
      mesh.boundingSphere=null;mesh.boundingBox=null;
    }
  }
  function dispose(){
    studio?.dispose();
    optics?.forEach(m=>m.dispose());
    for(const {mesh,geometry,material,flat,visible} of pieces){
      if(mesh.geometry!==geometry)mesh.geometry.dispose();
      flat.dispose();
      Object.assign(mesh,{geometry,material,visible,boundingBox:null,boundingSphere:null});
    }
  }
  return {update,dispose};
}
