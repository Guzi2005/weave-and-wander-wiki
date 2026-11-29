import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const names=new Set(['MosuoBlouse','MosuoStandingCollar','MosuoCollarIvoryEdge2',
  'MosuoOverlappingLapelIvory','MosuoOverlappingLapelRed','MosuoCollarReturn']);
async function read(file){
  const bytes=await readFile(file);
  assert.equal(bytes.subarray(0,4).toString(),'glTF');
  const size=bytes.readUInt32LE(12);
  return {json:JSON.parse(bytes.subarray(20,20+size)),bin:bytes.subarray(28+size)};
}

// Transfer just the rebuilt collar/bindings into the original GLB, retaining
// its fabric extensions, embedded textures, animations and other mesh bytes.
const [sourceFile,geometryFile,outputFile]=process.argv.slice(2);
assert.ok(sourceFile&&geometryFile&&outputFile,'Expected source, rebuilt geometry and output GLB');
const source=await read(sourceFile),rebuilt=await read(geometryFile);
const target=source.json,donor=rebuilt.json;
let length=target.buffers[0].byteLength;
const blocks=[source.bin.subarray(0,length)];
function append(bytes){
  const padding=(4-length%4)%4;
  if(padding){blocks.push(Buffer.alloc(padding));length+=padding;}
  const offset=length;blocks.push(bytes);length+=bytes.length;
  return offset;
}
let replaced=0;
for(const node of target.nodes){
  if(!names.has(node.name))continue;
  const other=donor.nodes.find(n=>n.name===node.name);
  assert.ok(other,node.name);
  const joints=(doc,n)=>doc.skins[n.skin].joints.map(i=>doc.nodes[i].name);
  assert.deepEqual(joints(target,node),joints(donor,other),'Skin joint order must match');
  const original=target.meshes[node.mesh].primitives[0];
  const incoming=donor.meshes[other.mesh].primitives[0];
  const views=new Map(),accessors=new Map();
  function copyAccessor(id){
    if(accessors.has(id))return accessors.get(id);
    const accessor=structuredClone(donor.accessors[id]);
    assert.ok(!accessor.sparse);
    if(!views.has(accessor.bufferView)){
      const view=structuredClone(donor.bufferViews[accessor.bufferView]);
      const bytes=rebuilt.bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);
      view.byteOffset=append(bytes);view.buffer=0;
      views.set(accessor.bufferView,target.bufferViews.push(view)-1);
    }
    accessor.bufferView=views.get(accessor.bufferView);
    const index=target.accessors.push(accessor)-1;
    accessors.set(id,index);return index;
  }
  original.attributes=Object.fromEntries(Object.entries(incoming.attributes).map(([key,id])=>[key,copyAccessor(id)]));
  original.indices=copyAccessor(incoming.indices);
  replaced++;
}
assert.equal(replaced,names.size);
target.buffers[0].byteLength=length;
let json=Buffer.from(JSON.stringify(target));
json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]);
blocks.push(Buffer.alloc((4-length%4)%4));
const bin=Buffer.concat(blocks),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);
header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);
binHeader.writeUInt32LE(bin.length);binHeader.writeUInt32LE(0x004e4942,4);
await writeFile(outputFile,Buffer.concat([header,json,binHeader,bin]));
console.log(`Patched ${replaced} neckline meshes into ${outputFile}`);
