import * as T from '../vendor/three/build/three.module.js';
export const beretDefaults={body:'#678f78',band:'#445f50',lining:'#38363b',decorationColor:'#678f78',hardness:.55,decoration:'stem'};
export const beretPalette=['#678f78','#445f50','#38363b','#e3d7bb','#af6659','#526b85','#bb9a53','#25272b'];
const profile=[[.44,.302,.32],[.49,.306,.325],[.54,.36,.37],[.62,.33,.35],[.69,.18,.22],[.715,0,0]];
export function buildBeret(input={}){
 const p={...beretDefaults,...input},root=new T.Group();root.name='Beret';root.rotation.z=-.14;
 const material=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
 function mesh(name,geometry,color){const part=new T.Mesh(geometry,material(color));part.name=name;root.add(part);return part;}
 const curve=new T.CatmullRomCurve3(profile.map(v=>new T.Vector3(...v)),false,'centripetal');
 const samples=[];
 for(let i=0;i<=80;i++){
  const t=i/80,index=Math.min(4,Math.floor(t*5)),f=t*5-index;
  const linear=new T.Vector3(...profile[index]).lerp(new T.Vector3(...profile[index+1]),f);
  const smooth=curve.getPoint(t);samples.push(smooth.lerp(linear,p.hardness));
 }
 function shell(name,inset,color,start=0,end=80){
  const vertices=[],indices=[];
  samples.forEach((v,r)=>{for(let s=0;s<=96;s++){const a=s/96*Math.PI*2;vertices.push(Math.max(0,v.y-inset)*Math.cos(a),v.x-inset*Math.max(0,(r-32)/48),Math.max(0,v.z-inset)*Math.sin(a));}});
  for(let r=start;r<end;r++)for(let s=0;s<96;s++){const a=r*97+s,b=a+97;indices.push(a,b,a+1,a+1,b,b+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();mesh(name,g,color);
 }
 shell('BeretCrown',0,p.body,16);shell('BeretBand',0,p.band,0,16);shell('BeretLining',.006,p.lining);
 // An annular binding closes only the fabric edge, leaving the head opening clear.
 const vertices=[],indices=[];
 for(let r=0;r<2;r++)for(let s=0;s<=96;s++){const a=s/96*Math.PI*2;vertices.push((.302-.006*r)*Math.cos(a),.44,(.32-.006*r)*Math.sin(a));}
 for(let s=0;s<96;s++)indices.push(s,s+97,s+1,s+1,s+97,s+98);
 const edge=new T.BufferGeometry();edge.setAttribute('position',new T.Float32BufferAttribute(vertices,3));edge.setIndex(indices);edge.computeVertexNormals();mesh('BeretOpening',edge,p.band);
 if(p.decoration==='stem'){const part=mesh('BeretStem',new T.SphereGeometry(1,16,12),p.decorationColor);part.scale.set(.022,.035,.022);part.position.y=.75;}
 if(p.decoration==='pompom'){
  const ball=mesh('BeretPompom',new T.IcosahedronGeometry(.054,2),p.decorationColor);ball.position.y=.77;
  for(let i=0;i<48;i++){const y=1-2*(i+.5)/48,a=i*2.399963,r=Math.sqrt(1-y*y);const tuft=mesh('PompomTuft'+i,new T.IcosahedronGeometry(.009,0),p.decorationColor);tuft.position.set(r*Math.cos(a)*.051,.77+y*.051,r*Math.sin(a)*.051);}
 }
 if(p.decoration==='tassel'){
  const cord=new T.CatmullRomCurve3([new T.Vector3(0,.72,0),new T.Vector3(.15,.74,0),new T.Vector3(.30,.68,0),new T.Vector3(.39,.59,0)]);
  mesh('TasselCord',new T.TubeGeometry(cord,24,.006,8,false),p.decorationColor);
  const knot=mesh('TasselKnot',new T.SphereGeometry(.017,12,8),p.decorationColor);knot.position.set(.39,.59,0);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const path=new T.LineCurve3(new T.Vector3(.39+.012*Math.cos(a),.58,.012*Math.sin(a)),new T.Vector3(.40+.027*Math.cos(a),.48,.027*Math.sin(a)));mesh('TasselStrand'+i,new T.TubeGeometry(path,4,.003,5,false),p.decorationColor);}
 }
 return root;
}
export function replaceBeret(root,parameters){
 root.traverse(part=>{part.geometry?.dispose();part.material?.dispose();});root.clear();
 const next=buildBeret(parameters);root.rotation.copy(next.rotation);while(next.children.length)root.add(next.children[0]);
}
export function beretControls(){
 const colors=[['body','帽身'],['band','下缘圈'],['lining','内衬'],['decorationColor','挂件']];
 return `<section class="ap-detail-section ap-recipe-section"><h2>配方参数</h2><div class="ap-beret-controls ap-recipe-grid">${colors.map(([key,label])=>`<label>${label}<input type="color" data-beret="${key}" aria-label="${label}颜色" value="${beretDefaults[key]}" list="beret-colors"></label>`).join('')}<datalist id="beret-colors">${beretPalette.map(color=>`<option value="${color}"></option>`).join('')}</datalist><label>棱的硬度<input type="range" data-beret="hardness" min="0" max="1" step="0.01" value="0.55" aria-label="棱的硬度"><output data-hardness>55%</output></label><label>顶部挂件<select data-beret="decoration" aria-label="顶部挂件"><option value="none">无</option><option value="stem" selected>短梗</option><option value="pompom">绒球</option><option value="tassel">流苏</option></select></label></div><p class="ap-caption">硬度低时棱线柔和，高时轮廓硬挺。下载包含当前配色和参数。</p></section>`;
}
// Minimal self-contained GLB export for this texture-free procedural model.
export function beretGLB(parameters){
 const model=buildBeret(parameters);model.updateMatrixWorld(true);
 const doc={asset:{version:'2.0',generator:'W&W beret nodes'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]},chunks=[];let length=0;
 function accessor(array,type,componentType,min,max){const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);const offset=length;chunks.push(bytes);length+=bytes.length;const pad=(4-length%4)%4;if(pad){chunks.push(new Uint8Array(pad));length+=pad;}const vi=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;return doc.accessors.push({bufferView:vi,componentType,count:array.length/(type==='VEC3'?3:1),type,...(min?{min,max}:{})})-1;}
 model.traverse(part=>{if(!part.isMesh)return;const g=part.geometry.clone().applyMatrix4(part.matrixWorld);g.computeBoundingBox();const pos=accessor(g.attributes.position.array,'VEC3',5126,g.boundingBox.min.toArray(),g.boundingBox.max.toArray());const normal=accessor(g.attributes.normal.array,'VEC3',5126);const index=accessor(new Uint32Array(g.index.array),'SCALAR',5125);const color=part.material.color;const mat=doc.materials.push({name:part.name,pbrMetallicRoughness:{baseColorFactor:[color.r,color.g,color.b,1],metallicFactor:0,roughnessFactor:1},doubleSided:true})-1;const mesh=doc.meshes.push({primitives:[{attributes:{POSITION:pos,NORMAL:normal},indices:index,material:mat}]})-1;doc.scenes[0].nodes.push(doc.nodes.length);doc.nodes.push({name:part.name,mesh});g.dispose();});
 doc.buffers[0].byteLength=length;const raw=new TextEncoder().encode(JSON.stringify(doc)),jsonLength=Math.ceil(raw.length/4)*4;const output=new ArrayBuffer(12+8+jsonLength+8+length),view=new DataView(output),bytes=new Uint8Array(output);view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,output.byteLength,true);view.setUint32(12,jsonLength,true);view.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jsonLength);bytes.set(raw,20);view.setUint32(20+jsonLength,length,true);view.setUint32(24+jsonLength,0x004e4942,true);let offset=28+jsonLength;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}model.traverse(part=>{part.geometry?.dispose();part.material?.dispose();});return output;
}
