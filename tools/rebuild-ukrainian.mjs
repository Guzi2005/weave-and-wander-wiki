// Run with Node from the Wiki root after importing the rigged game export.
// Retain the mannequin, bind matrices, facial animation and locomotion clips.
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {drapeWidths} from '../public/experience/flat-cut/gathered-cloth.js';
import {stripeRows,repeats,warp} from '../public/experience/flat-cut/ua-cut.js';
import {raisedSleeves} from './ukrainian-lift.mjs';
import {drapeLinen} from './ukrainian-linen.mjs';
import * as T from '../public/vendor/three/build/three.module.js';
import {parseGLB,writeGLB,extractSubModel} from './glb-parts.mjs';
import {mkdtempSync,rmSync,rmdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const file=id=>'public/assets/models/ukrainian_'+id+'.glb';
const {json:doc,bin}=parseGLB(file('ensemble'));
const chunks=[bin];
let offset=bin.length;
const bones=doc.skins[0].joints.map(i=>doc.nodes[i].name);
const {sin,cos,PI,pow,abs,sqrt,exp}=Math, tau=PI*2;
const {lerp,smoothstep:smooth}=T.MathUtils;
const gold='#a58a29',light='#c8a43d',plum='#903f60',white='#fffaf6',wine='#812641';
const colors=new Map();
function attribute(array,type,componentType,count,bounds={}){
  const pad=(4-offset%4)%4;
  chunks.push(Buffer.alloc(pad),Buffer.from(array.buffer,array.byteOffset,array.byteLength));
  offset+=pad;
  const bufferView=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:array.byteLength})-1;
  offset+=array.byteLength;
  return doc.accessors.push({bufferView,componentType,count,type,...bounds})-1;
}
function make(name,construct){
  const points=[],indices=[],uv=[],joint=[],weight=[],tints=[];
  function grid(columns,rows,sample,skip,stitch,flip=false){
    const start=points.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const u=i/columns,v=j/rows;
      const [x,y,z,color,tone=1,rig={Spine:1},s=u,t=v]=sample(u,v);
      points.push(x,y,z);uv.push(s,1-t);
      if(!colors.has(color))colors.set(color,new T.Color(color));
      tints.push([colors.get(color),tone]);
      const entries=Object.entries(rig);
      for(let k=0;k<4;k++){
        const [bone,w]=entries[k]||['Root',0];
        const idx=bones.indexOf(bone);
        if(idx<0)throw Error(bone);
        joint.push(idx);weight.push(w);
      }
      if(i<columns&&j<rows&&!skip?.(i,j)){
        const a=start+j*(columns+1)+i,b=a+columns+1;
        const cell=flip?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1];
        indices.push(...(stitch?cell.map(k=>stitch(k-start,start)):cell));
      }
    }
  }
  function tube(coords,r,color,tone=1){
    const curve=new T.CatmullRomCurve3(coords.map(c=>new T.Vector3(...c)));
    const n=Math.max(8,coords.length*3);
    const frames=curve.computeFrenetFrames(n,false);
    const path=curve.getSpacedPoints(n);
    grid(6,n,(u,v)=>{
      const i=Math.round(n*v),radius=typeof r==='function'?r(v):r;
      const point=path[i].clone().addScaledVector(frames.normals[i],cos(tau*u)*radius).addScaledVector(frames.binormals[i],sin(tau*u)*radius);
      return [...point.toArray(),color,tone];
    });
  }
  function oval(x,y,z,rx,ry,rz,color,tone=1){
    grid(12,8,(u,v)=>[x+rx*sin(PI*v)*sin(tau*u),y+ry*cos(PI*v),z+rz*sin(PI*v)*cos(tau*u),color,tone]);
  }
  construct(grid,tube,oval,(linen,rig)=>{
    indices.push(...linen.indices);
    bodyCount=linen.count;
    ({sleeveRows,sleeveColumns}=linen);
    for(const v of linen.vertices){
      points.push(...v.pos.toArray());
      loose.push(...(v.delta?.toArray()??[0,0,0]));
      uv.push(v.u,1-v.v);
      tints.push([new T.Color(white),v.slit?.78:1]);
      const entries=Object.entries(rig(v));
      for(let k=0;k<4;k++){
        const [name,w]=entries[k]??['Root',0];
        joint.push(bones.indexOf(name));weight.push(w);
      }
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();
  const n=g.attributes.normal,count=n.count;
  const rgb=new Float32Array(count*3);
  tints.forEach(([color,tone],i)=>{
    const facing=abs(-.38*n.getX(i)+.54*n.getY(i)+.75*n.getZ(i));
    const shade=name==='UkrShirt'
      ? lerp(.79+.18*abs(cos(tau*uv[2*i]+.35)),.71+.32*facing,i<bodyCount?smooth(points[3*i+1],1.48,1.62):1)
      : .63+.42*facing;
    const l=tone*shade;
    rgb.set([color.r*l,color.g*l,color.b*l],3*i);
  });
  const attrs={
    POSITION:attribute(g.attributes.position.array,'VEC3',5126,count,{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()}),
    NORMAL:attribute(n.array,'VEC3',5126,count),
    COLOR_0:attribute(rgb,'VEC3',5126,count),
    TEXCOORD_0:attribute(new Float32Array(uv),'VEC2',5126,count),
    JOINTS_0:attribute(new Uint16Array(joint),'VEC4',5123,count),
    WEIGHTS_0:attribute(new Float32Array(weight),'VEC4',5126,count)
  };
  const material=doc.materials.push({name,doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.91}})-1;
  let node=doc.nodes.find(n=>n.name===name);
  if(!node){
    const sibling=doc.nodes.findIndex(n=>n.name==='UkrTasselL');
    node={skin:0,name};
    doc.nodes.find(n=>n.children?.includes(sibling)).children.push(doc.nodes.push(node)-1);
  }
  node.mesh=doc.meshes.push({name,primitives:[{attributes:attrs,material,indices:attribute(new Uint32Array(indices),'SCALAR',5125,indices.length)}]})-1;
  return points;
}

// The two banks of three pressed tucks share the skirt surface with the
// warp stripes. Each has a rounded fold, shadowed return and a flat gap.
let bodyCount,sleeveRows,sleeveColumns;
const loose=[];

function hemWeights(a,v){
  const hem=smooth(v,.29,1),x=sin(a)**2,waist=1-smooth(v,.09,.29);
  return {Spine:waist,Hips:1-hem-waist,[cos(a)>0?'HemFront':'HemBack']:hem*(1-x),[sin(a)>0?'HemR':'HemL']:hem*x};
}
make('UkrOverskirtWoven',grid=>{
  const {parameters}=JSON.parse(readFileSync('public/assets/motifs/manifest.json','utf8')).entries.find(e=>e.id==='stripe-overskirt');
  const rows=stripeRows(),drape=drapeWidths();
  if(parameters.repeat_count!==repeats||parameters.sequence.length!==warp.length)throw Error('条纹罩裙配方不一致');
  for(let i=0;i<repeats;i++){
    for(const {u0,u1,color} of parameters.sequence){
      grid(Math.round((u1-u0)*repeats*10),rows.length-1,(u,row)=>{
        const [v,fold,tone]=rows[Math.round(row*(rows.length-1))];
        const s=i/repeats+lerp(u0,u1,u),a=s*tau;
        return [...drape(a,v,fold),'#'+color.slice(0,6),tone*1.08,{Hips:1},s,v];
      });
    }
  }
});
// A skirt-only export keeps the complete original rig and every other garment.
if(process.argv.includes('--overskirt')){
 const dir=mkdtempSync(join(tmpdir(),'ukr-skirt-')),src=join(dir,'model.glb');
 try{
  doc.buffers[0].byteLength=offset;
  writeGLB(src,doc,Buffer.concat(chunks));
  extractSubModel(src,file('ensemble'),new Set(doc.nodes.map(n=>n.name)));
  extractSubModel(src,file('overskirt_001'),new Set(['UkrOverskirtWoven']));
 }finally{rmSync(src,{force:true});rmdirSync(dir)}
 process.exit(0);
}
// Retire the separate white skirt from older rig exports.
const legacy=doc.nodes.find(n=>n.name==='UkrUnderskirt');
if(legacy){delete legacy.mesh;delete legacy.skin;legacy.name='LegacyHemAnchor'}
make('UkrApron',grid=>grid(92,78,(u,v)=>{
  const a=(u-.5)*lerp(1.89,1.32,v),spread=pow(v*.916,.736)*smooth(v,0,.104);
  const dart=(.014*sin(u*PI*9+v)+.006*sin(u*PI*17))*pow(1-v,1.3)*smooth(v,0,.13);
  const ease=smooth(v,0,.068);
  return [(.202+.044*ease+.414*spread+dart)*sin(a),1.5-1.026*v+.035*v*(2*u-1)**2,
    (.179+.039*ease+.245*spread+dart)*cos(a),'#904f66',u===0||u===1||v===1?.74:1,hemWeights(a,v)];
}));

const dimension=key=>{
  const arg=process.argv.find(a=>a.startsWith(key+'='));
  return arg?Number(arg.slice(key.length+1)):undefined;
};
const linenDraft=drapeLinen({sleeveWidth:dimension('--sleeve-width'),gussetLeg:dimension('--gusset-leg')});
make('UkrShirt',(_grid,_tube,_oval,linen)=>{
  linen(linenDraft,({sign,u,v,below,pull})=>{
    if(!sign&&!pull)return hemWeights(tau*u,below);
    const side=(sign||sin(tau*u))<0?'L':'R';
    const upper=pull,elbow=sign?smooth(v,.36,.69):0;
    return {Spine:1-upper,['UpperArm'+side]:upper-elbow,['Forearm'+side]:elbow};
  });
});
const shirt=doc.meshes[doc.nodes.find(n=>n.name==='UkrShirt').mesh];
function unbeltedTarget(mesh,offsets){
  const delta=new T.Float32BufferAttribute(offsets,3);
  const bounds=new T.Box3().setFromBufferAttribute(delta);
  mesh.primitives[0].targets=[{POSITION:attribute(delta.array,'VEC3',5126,delta.count,{min:bounds.min.toArray(),max:bounds.max.toArray()})}];
  mesh.weights=[0];
  mesh.extras={targetNames:['Unbelted']};
}
unbeltedTarget(shirt,loose);
doc.nodes.find(n=>n.name==='UkrShirt').extras={bodyCount,sleeveRows,sleeveColumns,cut:linenDraft.cut};
make('UkrCuffs',grid=>{
  for(const side of [-1,1])grid(48,10,(u,v)=>{
    const r=.078+.003*sin(PI*v);
    return [side*(.313+r*sin(tau*u)),1.255-.068*v,.03+r*cos(tau*u),white,1,{[side<0?'ForearmL':'ForearmR']:1}];
  });
});

// Flat satin tape: fabric width across each row, curled selvages, two
// opposing return loops tucked beneath a separate wrapping at the throat.
const ribbonParts=[];
const bowPositions=make('UkrNeckBow',grid=>{
  let start=0;
  const across=8;
  function tape(kind,side,rows,path,width,twist){
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(side*x,y,z)));
    ribbonParts.push({kind,side,rows,across,start});
    start+=(rows+1)*(across+1);
    grid(across,rows,(u,v)=>{
      const p=curve.getPointAt(v),t=curve.getTangentAt(v);
      const w=kind==='wrap'?new T.Vector3(1,0,0):new T.Vector3(-t.y,t.x,0).normalize();
      w.applyAxisAngle(t,twist(v));
      const n=t.clone().cross(w).normalize(),a=u-.5;
      p.addScaledVector(w,width(v)*a).addScaledVector(n,.0016*cos(PI*a)+.00065*sin(4*PI*u)*sin(PI*v));
      if(kind==='tail')p.y+=.006*side*a*smooth(v,.93,1);
      return [...p.toArray(),wine,(.79+.33*sin(PI*u)+.26*pow(cos(2*PI*u+.32),8))*(u===0||u===1?.78:1)];
    });
  }
  for(const s of [-1,1]){
    tape('tail',s,30,[[.004,1.877,.176],[.022,1.845,.196],[.027,1.798,.217],
      [.024,1.746,.222],[.033,1.685,.224],[.033,1.635+s*.023,.226]],
      v=>.019*(.6+.4*smooth(v,0,.18)),v=>s*(.74*cos(7*v)-.25));
    tape('loop',s,42,[[.002,1.874,.173],[.038,1.872,.180],[.069,1.881,.188],
      [.071,1.898,.199],[.052,1.907,.211],[.022,1.894,.207],[.003,1.876,.200]],
      v=>.018*(.49+.51*sin(PI*v)),v=>s*(.52+.83*sin(PI*v)-.67*v));
  }
  tape('wrap',1,25,[[0,1.867,.184],[0,1.879,.165],[0,1.895,.182],
    [0,1.894,.205],[0,1.876,.213],[0,1.865,.2],[0,1.867,.182]],
    v=>.024+.004*sin(PI*v),v=>.11*sin(2*PI*v));
});
doc.nodes.find(n=>n.name==='UkrNeckBow').extras={ribbonParts};
// Leave space between the ribbon tails and the unbelted shirt.
const bow=doc.meshes[doc.nodes.find(n=>n.name==='UkrNeckBow').mesh];
unbeltedTarget(bow,bowPositions.map((_,i)=>i%3===2?.004*(1-smooth(bowPositions[i-1],1.66,1.76)):0));
make('UkrBeads',(grid,tube,oval)=>{
  for(let row=0;row<3;row++){
    const r=.115+.014*row;
    grid(96,5,(u,v)=>[(r+(row===0?.004:0))*sin(u*tau),1.996-.034*row-.029*v-.012*row*cos(u*tau),(r+(row===0?.004:0))*cos(u*tau),row===0?'#403739':'#dfcdb2']);
    const count=24+row*5;
    for(let i=0;i<count;i++){
      const a=tau*i/count;
      oval(r*sin(a),1.982-.034*row-.012*row*cos(a),r*cos(a),.012,row===0?.009:.012,.012,'#faf0da');
    }
  }
});

function tail(side,t,u){
  const x=side*(.116+.073*t+.018*sin(t*PI)+(.058-.008*t)*u);
  const y=1.545-.363*t+.01*side*t;
  const z=lerp(.106-.032*u,.183+.18*pow(t,.72)+.04*sin(t*PI)-.026*u+.004*cos(PI*3*u),smooth(t,0,.208));
  return [x,y,z];
}
make('UkrSashWrap',grid=>{
  grid(144,28,(u,v)=>{
    const a=u*tau,front=Math.max(0,cos(a))**5;
    const fold=.004*sin(4*PI*v+3*sin(a))+.003*cos(2*PI*v+a);
    const r=fold+.019*front*sin(PI*v);
    return [(.227+r)*sin(a),1.588-.119*v+.021*sin(4*a)*front*sin(PI*v),(.202+r)*cos(a),gold,.95+.12*cos(4*PI*v+a)];
  });
  for(const side of [-1,1]){
    grid(30,64,(u,v)=>{
      const [x,y,z]=tail(side,v,2*u-1);
      const hem=v>.84?.18*cos(v*PI*52):0;
      return [x,y,z+.004*hem,gold,1+hem+.085*cos(26*PI*u)];
    });
  }
});
make('UkrSashKnot',(grid,tube,oval)=>{
  // Overlapping bias folds on both sides of the keeper.
  for(const side of [-1,1])grid(26,30,(u,v)=>{
    const x=.037+side*(side<0?.21:.156)*v;
    const y=1.532+.013*side*sin(PI*v)+(u-.5)*(.047+.043*sin(PI*v));
    const depth=.243-.116*(x/.22)**2+.012*sin(PI*v)+.009*sin(PI*4*u+v)-.064*smooth(v,.7,1);
    return [x,y,depth,gold,1.04];
  });
  grid(48,22,(u,v)=>{
    const a=tau*u,r=.042+.005*sin(PI*v)+.003*cos(v*PI*4);
    return [.038+r*sin(a)+.013*v,1.588-.114*v,.221+r*cos(a),gold];
  });
});
function tuft(tube,oval,x,y,z,size,color){
  oval(x,y,z,.014*size,.018*size,.014*size,color);
  for(let k=0;k<13;k++){
    const a=k*2.4,r=size*(.022+.011*sin(7*k)),len=size*(.064+.009*cos(k*13));
    tube([[x,y,z],[x+.57*r*sin(a),y-.032*size,z+.57*r*cos(a)],[x+r*sin(a),y-len,z+r*cos(a)]],
      t=>size*(.0045+.006*sin(PI*t*.82)),color,.92+.14*sin(k*4));
  }
}
for(const side of [-1,1]){
  const suffix=side<0?'L':'R';
  make('UkrTassel'+suffix,(grid,tube,oval)=>{
    for(let j=-2;j<=2;j++){
      const start=tail(side,1,j*.46);
      const x=side*(.19+j*.033),y=start[1]-.061+.012*abs(j),z=.391-.015*j-.004*j*j;
      for(let k=-1;k<=1;k++){
        const from=tail(side,1,j*.46+k*.067);
        tube([from,[lerp(from[0],x,.5)+k*.004,y+.026,lerp(from[2],z,.5)],[x,y,z]],.0034,light);
      }
      tuft(tube,oval,x,y,z,1.21-.105*abs(j),j===0||j===side*2?gold:plum);
    }
  });
  make('UkrTasselShort'+suffix,(grid,tube,oval)=>{
    const x=.035+.032*side,y=1.406-side*.03,z=.309;
    for(const twist of [-1,1]){
      const path=Array.from({length:17},(_,i)=>{
        const t=i/16;
        return [lerp(.041,x,t)+side*.014*sin(t*PI)+twist*.003*cos(t*tau*3),
          lerp(1.496,y,t),lerp(.244,z,t)+twist*.003*sin(t*tau*3)];
      });
      tube(path,.0038,twist<0?gold:light);
    }
    tuft(tube,oval,x,y,z,.83,side<0?plum:gold);
  });
}

make('UkrStockings',grid=>{
  for(const sign of [-1,1])grid(80,22,(u,v)=>{
    const rib=.0013*cos(20*tau*u)+.003*smooth(v,.76,.86);
    return [sign*(.15+(.058+.01*v+rib)*sin(u*tau)),.14+.157*v,
      .045+(.066+.009*v+rib)*cos(u*tau),white,.99+.045*cos(20*tau*u),
      {[sign<0?'ShinL':'ShinR']:1}];
  });
});

// Repack only referenced views so repeated builds never accumulate old meshes.
// Use the live wardrobe body with the ensemble's existing animation channels.
import {attachSmoothUnderbody} from '../public/library/garment-patterns-model.js';
import {skinStaticArmMeshesToHost} from '../public/library/umbrella-hold.js';

async function fitProfile(){
  const {json:profile,bin:bytes}=parseGLB('public/experience/profile-granddaughter.glb');
  const find=(d,name)=>d.nodes.find(n=>n.name===name);
  const host=profile.skins[0].joints.map(i=>profile.nodes[i].name);
  if(bones.some((b,i)=>host[i]!==b))throw Error('Profile joint order changed');
  function copy(id){
    const a=profile.accessors[id],view=profile.bufferViews[a.bufferView];
    const start=view.byteOffset??0;
    const {bufferView,...meta}=a;
    return attribute(bytes.subarray(start,start+view.byteLength),a.type,a.componentType,a.count,meta);
  }
  for(const name of host.slice(bones.length)){
    const joint=doc.nodes.push({...find(profile,name)})-1;
    find(doc,'Spine').children.push(joint);
    doc.skins[0].joints.push(joint);
  }
  doc.skins[0].inverseBindMatrices=copy(profile.skins[0].inverseBindMatrices);
  const parent=doc.nodes.find(n=>n.children?.includes(doc.nodes.indexOf(find(doc,'Neck'))));
  function bodyMesh(name){
    let node=find(doc,name);
    if(!node){
      node={name,skin:0};
      parent.children.push(doc.nodes.push(node)-1);
    }
    const primitive={material:doc.meshes[find(doc,'Neck').mesh].primitives[0].material};
    node.mesh=doc.meshes.push({name,primitives:[primitive]})-1;
    return primitive;
  }
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('public/experience/profile-granddaughter.glb')).buffer,'');
  const underbody=attachSmoothUnderbody(scene);
  skinStaticArmMeshesToHost(underbody,scene);
  for(const {name,geometry:g} of underbody.children){
    const dest=bodyMesh(name);
    g.computeBoundingBox();
    const a=g.attributes,count=a.position.count;
    const joints=a.skinIndex?.array??new Uint16Array(count*4);
    const weights=a.skinWeight?.array??new Float32Array(count*4);
    if(!a.skinIndex)for(let i=0;i<count;i++){
      joints[4*i]=host.indexOf('Hips');joints[4*i+1]=host.indexOf('Spine');
      weights[4*i+1]=smooth(a.position.getY(i),1.14,1.52);
      weights[4*i]=1-weights[4*i+1];
    }
    dest.attributes={
      POSITION:attribute(a.position.array,'VEC3',5126,count,{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()}),
      NORMAL:attribute(a.normal.array,'VEC3',5126,count),
      JOINTS_0:attribute(joints,'VEC4',5123,count),
      WEIGHTS_0:attribute(weights,'VEC4',5126,count)
    };
    dest.indices=attribute(new Uint32Array(g.index.array),'SCALAR',5125,g.index.count);
  }
  for(const name of ['Neck','Mitten','Mitten2','PreviewThigh','PreviewThigh2']){
    const src=profile.meshes[find(profile,name).mesh].primitives[0];
    const dest=name.startsWith('Preview')?bodyMesh(name):doc.meshes[find(doc,name).mesh].primitives[0];
    dest.attributes=Object.fromEntries(Object.entries(src.attributes).map(([k,id])=>[k,copy(id)]));
    dest.indices=copy(src.indices);
  }
  for(const name of ['Thumb','Thumb2']){
    delete find(doc,name).mesh;
    delete find(doc,name).skin;
  }
  for(const name of ['Head','HeadRig'])find(doc,name).translation=find(profile,name).translation;
  const height=find(profile,'Head').translation[1];
  for(const clip of doc.animations)for(const {target,sampler} of clip.channels){
    if(doc.nodes[target.node].name!=='Head'||target.path!=='translation')continue;
    const a=doc.accessors[clip.samplers[sampler].output],view=doc.bufferViews[a.bufferView];
    for(let i=0;i<a.count;i++)bin.writeFloatLE(height,(view.byteOffset??0)+(a.byteOffset??0)+i*(view.byteStride??12)+4);
    a.min[1]=a.max[1]=height;
  }
}
await fitProfile();
const tmp=mkdtempSync(join(tmpdir(),'ukr-rig-'));
const source=join(tmp,'model.glb');
try{
  doc.buffers[0].byteLength=offset;
  writeGLB(source,doc,Buffer.concat(chunks));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(source)).buffer,'');
  const lifts=raisedSleeves(scene,linenDraft);
  for(const [i,values] of lifts.entries()){
    const delta=new T.Float32BufferAttribute(values,3);
    const box=new T.Box3().setFromBufferAttribute(delta);
    shirt.primitives[0].targets.push({POSITION:attribute(delta.array,'VEC3',5126,delta.count,{min:box.min.toArray(),max:box.max.toArray()})});
    shirt.weights.push(0);
    shirt.extras.targetNames.push(i?'LiftR':'LiftL');
  }
  doc.buffers[0].byteLength=offset;
  writeGLB(source,doc,Buffer.concat(chunks));
  const all=doc.nodes.filter(n=>n.mesh!==undefined).map(n=>n.name);
  for(const [id,pattern] of Object.entries({
    ensemble:/.*/,undershirt_001:/^Ukr(Shirt|Cuffs|NeckBow)/,
    overskirt_001:/^UkrOverskirt/,apron_001:/^UkrApron/,sash_001:/^Ukr(Sash|Tassel)/,beads_001:/^UkrBeads/
  })){
    if(process.argv.includes('--shirt')&&!['ensemble','undershirt_001'].includes(id))continue;
    if(id==='undershirt_001'){
      shirt.weights[0]=1;
      bow.weights=[1];
      writeGLB(source,doc,Buffer.concat(chunks));
    }
    console.log(id,extractSubModel(source,file(id),new Set(all.filter(name=>pattern.test(name)))));
  }
}finally{rmSync(source,{force:true});rmdirSync(tmp);}
