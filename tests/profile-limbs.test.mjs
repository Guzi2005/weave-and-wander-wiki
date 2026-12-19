import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGLB} from '../tools/glb-parts.mjs';

const {json,bin}=parseGLB('public/experience/profile-granddaughter.glb');
function read(id){
  const a=json.accessors[id],v=json.bufferViews[a.bufferView];
  const Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new Type(bin.buffer,bin.byteOffset+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT);
}
function limb(name){
  const p=json.meshes[json.nodes.find(n=>n.name===name).mesh].primitives[0];
  return {pos:read(p.attributes.POSITION),normal:read(p.attributes.NORMAL),indices:read(p.indices)};
}

test('左右手和腿镜像时反转面序，保留法线和全部顶点',()=>{
  for(const name of ['Mitten','PreviewThigh']){
    const a=limb(name),b=limb(name+'2');
    assert.equal(Math.max(...a.indices)+1,a.pos.length/3);
    for(let i=0;i<a.indices.length;i+=3){
      assert.equal(a.indices[i],b.indices[i]);
      assert.equal(a.indices[i+1],b.indices[i+2]);
      assert.equal(a.indices[i+2],b.indices[i+1]);
    }
    for(let i=0;i<a.pos.length;i++){
      const sign=i%3===0?-1:1;
      assert.ok(Math.abs(a.pos[i]-sign*b.pos[i])<1e-6);
      assert.ok(Math.abs(a.normal[i]-sign*b.normal[i])<1e-5);
    }
  }
});

test('手腕、手掌和拇指共用一张闭合网格，虎口下方留空',()=>{
  const {indices,pos}=limb('Mitten');
  const edges=new Map(),neighbors=Array.from({length:pos.length/3},()=>new Set());
  for(let i=0;i<indices.length;i++){
    const a=indices[i],b=indices[i%3===2?i-2:i+1];
    const key=Math.min(a,b)+'/'+Math.max(a,b);
    edges.set(key,(edges.get(key)??0)+1);
    neighbors[a].add(b);
  }
  assert.ok([...edges.values()].every(count=>count===2));
  const reached=new Set([0]);
  for(const i of reached)for(const j of neighbors[i])reached.add(j);
  assert.equal(reached.size,neighbors.length);
  const ends=pos.filter((x,i)=>i%3===0&&pos[i+1]<1.122);
  assert.ok(ends.some(x=>x>-.27)&&ends.some(x=>x<-.29));
  assert.ok(!ends.some(x=>x<-.27&&x>-.275));
});

test('大腿向上收进腰部，左右胯沿中线相接',()=>{
  const {pos}=limb('PreviewThigh');
  const waist=pos.filter((x,i)=>i%3===0&&pos[i+1]>1.34);
  assert.ok(waist.length>0&&Math.min(...waist)>-.19);
  assert.ok(pos.some((x,i)=>i%3===0&&x===0&&pos[i+1]<1.15));
});

test('共用素体各网格的顶点属性与三角面索引保持一致',()=>{
  for(const mesh of json.meshes)for(const p of mesh.primitives){
    const count=json.accessors[p.attributes.POSITION].count;
    for(const [key,id] of Object.entries(p.attributes))assert.equal(json.accessors[id].count,count,mesh.name+' '+key);
    if(p.indices!==undefined)assert.ok(read(p.indices).every(i=>i<count),mesh.name+' index');
  }
});
