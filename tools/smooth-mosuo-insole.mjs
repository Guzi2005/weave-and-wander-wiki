import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const controls=[[-.042,0],[-.061,.025],[-.063,.07],[-.048,.115],[-.051,.16],[-.066,.22],[-.065,.27],[-.044,.307],[-.013,.322],[.025,.312],[.050,.281],[.057,.239],[.045,.192],[.03,.145],[.029,.10],[.04,.055],[.036,.02],[.015,0]];
const radius=.006,sides=12,samples=12;
const curve=[];
for(let i=0;i<controls.length;i++)for(let step=0;step<samples;step++){
  const [a,b,c,d]=[-1,0,1,2].map(offset=>controls[(i+offset+controls.length)%controls.length]);
  const t=step/samples;
  curve.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)));
}

for(const name of ['mosuo_insole_001','mosuo_ensemble']){
  const file=path.join(root,'public/assets/models',name+'.glb'),bytes=await fs.readFile(file);
  const size=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+size));
  const binary=bytes.subarray(28+size),body=doc.nodes.find(node=>node.name==='MosuoMagentaEdgedInsole'),binding=doc.nodes.find(node=>node.name==='MosuoInsoleBinding');
  assert.ok(body&&binding,'Insole meshes missing');
  const bodyPrimitive=doc.meshes[body.mesh].primitives[0];
  function read(id,index){
    const a=doc.accessors[id],view=doc.bufferViews[a.bufferView],n={VEC3:3,VEC4:4}[a.type];
    const width={5121:1,5123:2,5126:4}[a.componentType],start=(view.byteOffset||0)+(a.byteOffset||0)+index*(view.byteStride||n*width);
    return Array.from({length:n},(_,i)=>a.componentType===5126?binary.readFloatLE(start+i*width):a.componentType===5123?binary.readUInt16LE(start+i*width):binary.readUInt8(start+i*width));
  }
  let basis=doc.extras?.wwInsole?.basis;
  if(!basis){
    const a=read(bodyPrimitive.attributes.POSITION,2),b=read(bodyPrimitive.attributes.POSITION,3);
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(.025,-.019),co=Math.cos(angle),si=Math.sin(angle);
    const front=read(bodyPrimitive.attributes.POSITION,0),back=read(bodyPrimitive.attributes.POSITION,1);
    basis=[co,si,a[0]-co*controls[0][0]+si*controls[0][1],a[1]-si*controls[0][0]-co*controls[0][1],(front[2]+back[2])/2];
  }
  const [co,si,ox,oy,oz]=basis;
  const transform=([x,y,z])=>[ox+co*x-si*y,oy+si*x+co*y,oz+z];
  const normal=([x,y,z])=>[co*x-si*y,si*x+co*y,z];
  const joint=read(bodyPrimitive.attributes.JOINTS_0,0),weight=read(bodyPrimitive.attributes.WEIGHTS_0,0);
  let length=doc.buffers[0].byteLength;
  const chunks=[binary.subarray(0,length)];
  function accessor(values,type,componentType=5126){
    const padding=(-length)&3;if(padding){chunks.push(Buffer.alloc(padding));length+=padding;}
    const n={SCALAR:1,VEC3:3,VEC4:4}[type],array=componentType===5123?new Uint16Array(values):new Float32Array(values);
    const data=Buffer.from(array.buffer),view=doc.bufferViews.push({buffer:0,byteOffset:length,byteLength:data.length})-1;
    chunks.push(data);length+=data.length;
    const a={bufferView:view,componentType,count:values.length/n,type};
    if(type==='VEC3'){a.min=[0,1,2].map(k=>Math.min(...values.filter((_,i)=>i%3===k)));a.max=[0,1,2].map(k=>Math.max(...values.filter((_,i)=>i%3===k)));}
    return doc.accessors.push(a)-1;
  }
  function replace(node,points,normals,indices){
    const primitive=doc.meshes[node.mesh].primitives[0];
    primitive.attributes={POSITION:accessor(points.flat(),'VEC3'),NORMAL:accessor(normals.flat(),'VEC3'),JOINTS_0:accessor(points.flatMap(()=>joint),'VEC4',5123),WEIGHTS_0:accessor(points.flatMap(()=>weight),'VEC4')};
    primitive.indices=accessor(indices,'SCALAR',5123);
  }
  const count=curve.length;
  const points=[transform([0,.15,.004]),transform([0,.15,-.004]),...curve.map(([x,y])=>transform([x,y,.004])),...curve.map(([x,y])=>transform([x,y,-.004]))];
  const normals=[normal([0,0,1]),normal([0,0,-1]),...curve.map(()=>normal([0,0,1])),...curve.map(()=>normal([0,0,-1]))];
  const indices=[];
  for(let i=0;i<count;i++){const j=(i+1)%count;indices.push(0,2+j,2+i,1,2+count+i,2+count+j,2+i,2+j,2+count+j,2+i,2+count+j,2+count+i);}
  replace(body,points,normals,indices);
  const edge=[],edgeNormals=[],edgeIndices=[];
  for(let i=0;i<count;i++){
    const before=curve[(i+count-1)%count],after=curve[(i+1)%count],dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy);
    assert.ok(len>0);
    const nx=-dy/len,ny=dx/len;
    for(let j=0;j<sides;j++){
      const angle=j*Math.PI*2/sides,c=Math.cos(angle),s=Math.sin(angle);
      edge.push(transform([curve[i][0]+radius*c*nx,curve[i][1]+radius*c*ny,radius*s]));
      edgeNormals.push(normal([c*nx,c*ny,s]));
      const a=i*sides+j,b=i*sides+(j+1)%sides,cross=((i+1)%count)*sides;
      edgeIndices.push(a,b,cross+(j+1)%sides,a,cross+(j+1)%sides,cross+j);
    }
  }
  replace(binding,edge,edgeNormals,edgeIndices);
  if(name==='mosuo_insole_001')delete doc.animations;
  doc.extras={...doc.extras,wwInsole:{basis,radius,sides,outlineSamples:count}};
  doc.buffers[0].byteLength=length;
  let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)]);
  chunks.push(Buffer.alloc((-length)&3));const bin=Buffer.concat(chunks),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);
  binHeader.writeUInt32LE(bin.length);binHeader.writeUInt32LE(0x004e4942,4);
  await fs.writeFile(file,Buffer.concat([header,json,binHeader,bin]));
  console.log(name+': continuous '+count+'-ring binding, radius '+radius+(name==='mosuo_insole_001'?'; no character animations':''));
}
