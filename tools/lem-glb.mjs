import {BufferGeometry,Float32BufferAttribute} from '../public/vendor/three/build/three.module.js';

export function garment(number){
const json={asset:{version:'2.0',generator:'W&W Wiki · LEM AD '+number},scene:0,scenes:[{nodes:[]}],
 nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],materials:[],textures:[],images:[]};
const chunks=[];
function view(bytes){
 const byteOffset=json.buffers[0].byteLength;
 const pad=Buffer.alloc((4-bytes.length%4)%4);
 chunks.push(bytes,pad);
 json.buffers[0].byteLength+=bytes.length+pad.length;
 return json.bufferViews.push({buffer:0,byteOffset,byteLength:bytes.length})-1;
}
function attribute(array,size,bounds){
 const acc={bufferView:view(Buffer.from(array.buffer)),componentType:array instanceof Uint16Array?5123:array instanceof Uint32Array?5125:5126,
   type:['','SCALAR','VEC2','VEC3','VEC4'][size],count:array.length/size};
 json.bufferViews[acc.bufferView].target=size===1?34963:34962;
 if(bounds){
   acc.min=[Infinity,Infinity,Infinity];acc.max=acc.min.map(x=>-x);
   for(let i=0;i<array.length;i++){
     acc.min[i%3]=Math.min(acc.min[i%3],array[i]);acc.max[i%3]=Math.max(acc.max[i%3],array[i]);
   }
 }
 return json.accessors.push(acc)-1;
}
function mesh(name,material,positions,indices,uv=[],colors=[],normals=[]){
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(positions,3));
 geo.setIndex(indices);
 if(!normals.length)geo.computeVertexNormals();
 const attributes={POSITION:attribute(geo.attributes.position.array,3,true),
   NORMAL:attribute(normals.length?new Float32Array(normals):geo.attributes.normal.array,3)};
 if(uv.length && (json.materials[material].normalTexture || json.materials[material].pbrMetallicRoughness.baseColorTexture)){
   geo.setAttribute('uv',new Float32BufferAttribute(uv,2));

   attributes.TEXCOORD_0=attribute(geo.attributes.uv.array,2);
   if(json.materials[material].normalTexture){
     geo.computeTangents();
     attributes.TANGENT=attribute(geo.attributes.tangent.array,4);
   }
 }
 if(colors.length)attributes.COLOR_0=attribute(new Float32Array(colors),3);
 const primitive={attributes,indices:attribute(geo.index.array,1),material};
 const mesh=json.meshes.push({name,primitives:[primitive]})-1;
 json.scenes[0].nodes.push(json.nodes.push({mesh,name})-1);
}
function encode(){
const meta=Buffer.from(JSON.stringify(json)),padding=Buffer.alloc((4-meta.length%4)%4,32);
const sizeJSON=meta.length+padding.length,sizeBIN=json.buffers[0].byteLength;
const words=(...values)=>Buffer.from(new Uint32Array(values).buffer);
const glb=Buffer.concat([words(0x46546c67,2,28+sizeJSON+sizeBIN,sizeJSON,0x4e4f534a),meta,padding,words(sizeBIN,0x004e4942),...chunks]);
return glb;
}
return {json,mesh,view,encode};
}
