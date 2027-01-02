// Millimetres, +Y up, front at +Z. Merge only surfaces fixed to the same part.
// Emit ordinary glTF TRS tracks so the downloads work outside the web viewer.
import * as T from '../../public/vendor/three/build/three.module.js';
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';

export const pi=Math.PI,tau=pi*2,{sin,cos}=Math;
export const V=a=>new T.Vector3(...a);
export const axis=(a,b)=>new T.Quaternion().setFromUnitVectors(V(a).normalize(),V(b).normalize()).toArray();
export const rot=(i,t)=>new T.Quaternion().setFromAxisAngle(V(i),t).toArray();
export const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0];
export const iron='#433939',cord='#c5a37a',bone='#f0dbab',gold='#bf8747';
const finishes=[['Timber',.62,0],['Iron',.46,.54],['Fibre',.86,0],['Glaze',.28,.08],['Dye',.16,.21],['Clay',.94,0]];
function grain(){
  let seed=4561;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  const n=512,raw=Buffer.alloc(n*n*3);
  const noise=Array.from({length:n},rand);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const a=tau*i/n,b=tau*j/n,u=i+4*sin(b+2*sin(a))+2.7*sin(3*b+3*a)+1.8*sin(2*b+a*7);
    const h=5*sin(u*tau/32)+8*sin(u*tau/16)+6*sin(u*tau/8)+11*noise[(Math.floor(u)+n)%n]+13*rand();
    const k=(j*n+i)*3;
    raw[k]=raw[k+1]=raw[k+2]=Math.min(255,228+h);
  }
  return sharp(raw,{raw:{width:n,height:n,channels:3}}).jpeg({quality:89}).toBuffer();
}
export class Asset {
  constructor(name,extras){
    this.name=name;
    this.nodes=[];this.tracks=new Map();
    this.root=this.part(name,O,null);
    this.root.extras=extras;
  }
  part(name,p=O,parent=this.root){
    const part={name,p,ch:[],bins:new Map(),id:this.nodes.length};
    if(parent)parent.ch.push(part.id);
    this.nodes.push(part);
    return part;
  }
  track(clip,node,path,seconds,steps,fn){
    if(!this.tracks.has(clip))this.tracks.set(clip,[]);
    const values=[],time=[];
    for(let i=0;i<=steps;i++){
      time.push(seconds*i/steps);
      const v=fn(i/steps);
      values.push(...(path==='translation'?v.map(x=>x/1000):v));
    }
    this.tracks.get(clip).push({node:node.id,path,time,values});
  }
  async save(){
    const doc={asset:{version:'2.0',generator:'W&W / craft'},scene:0,scenes:[{nodes:[0]}],
      nodes:[],meshes:[],accessors:[],bufferViews:[],animations:[],images:[],textures:[{source:0}],
      materials:finishes.map(([name,roughnessFactor,metallicFactor],i)=>({name,
        pbrMetallicRoughness:{roughnessFactor,metallicFactor,...(i===0?{baseColorTexture:{index:0}}:{})}}))};
    const blocks=[];
    let len=0;
    function add(bytes){
      const id=doc.bufferViews.push({buffer:0,byteOffset:len,byteLength:bytes.length})-1;
      blocks.push(bytes);len+=bytes.length;
      const pad=(4-len%4)%4;
      if(pad){blocks.push(Buffer.alloc(pad));len+=pad;}
      return id;
    }
    function acc(vals,n,ints=false,range=false){
      const arr=ints?new Uint32Array(vals):new Float32Array(vals);
      const a={bufferView:add(Buffer.from(arr.buffer)),componentType:ints?5125:5126,count:arr.length/n,
        type:['','SCALAR','VEC2','VEC3','VEC4'][n]};
      if(range){
        a.min=Array(n).fill(Infinity);a.max=Array(n).fill(-Infinity);
        arr.forEach((v,i)=>{if(!Number.isFinite(v))throw Error('Non-finite '+i);
          a.min[i%n]=Math.min(a.min[i%n],v);a.max[i%n]=Math.max(a.max[i%n],v);});
      }
      return doc.accessors.push(a)-1;
    }
    doc.images.push({bufferView:add(await grain()),mimeType:'image/jpeg'});
    if(this.clayMap){
      doc.images.push({bufferView:add(this.clayMap),mimeType:'image/jpeg'});
      doc.textures.push({source:1});
      doc.materials[5].pbrMetallicRoughness.baseColorTexture={index:1};
    }
    for(const {name,p,ch,bins,scale,extras,rotation} of this.nodes){
      const node={name,translation:p.map(x=>x/1000),scale,rotation,extras};
      if(ch.length)node.children=ch;
      if(bins.size){
        const primitives=[];
        for(const [material,b] of bins){
          const attributes={POSITION:acc(b.p,3,false,true),NORMAL:acc(b.n,3),COLOR_0:acc(b.c,3),TEXCOORD_0:acc(b.uv,2)};
          primitives.push({attributes,material,indices:acc(b.i,1,true)});
        }
        node.mesh=doc.meshes.push({name,primitives})-1;
      }
      doc.nodes.push(node);
    }
    for(const [name,tracks] of this.tracks){
      const samplers=[],channels=[];
      for(const {node,path,time,values} of tracks){
        channels.push({sampler:samplers.length,target:{node,path}});
        samplers.push({input:acc(time,1,false,true),output:acc(values,path==='rotation'?4:3)});
      }
      doc.animations.push({name,samplers,channels});
    }
    doc.buffers=[{byteLength:len}];
    let json=Buffer.from(JSON.stringify(doc));
    json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
    const out=Buffer.concat([Buffer.from(new Uint32Array([0x46546c67,2,28+len+json.length,json.length,0x4e4f534a]).buffer),
      json,Buffer.from(new Uint32Array([len,0x004e4942]).buffer),...blocks]);
    await writeFile(new URL('../../public/assets/guide/props/'+this.name+'.glb',import.meta.url),out);
    console.log(this.name,doc.nodes.length,'nodes',out.length,'bytes');
  }
}
export function mesh(part,g,center,color,material=0,quaternion=null,long=1){
  if(!part.bins.has(material))part.bins.set(material,{p:[],n:[],c:[],uv:[],i:[]});
  const b=part.bins.get(material),base=b.p.length/3;
  const tint=new T.Color(color),p=g.attributes.position,n=g.attributes.normal;
  const seed=(base*.618)%1;
  for(let i=0;i<p.count;i++){
    const u=[p.getX(i),p.getY(i),p.getZ(i)],v=[n.getX(i),n.getY(i),n.getZ(i)];
    const t=material===0?1.13*(.96+.065*seed):1;
    const rgb=g.attributes.color;
    if(rgb)b.c.push(rgb.getX(i),rgb.getY(i),rgb.getZ(i));
    else b.c.push(...tint.toArray().map(a=>Math.min(1,a*t)));
    if(g.attributes.uv&&long===-1){
      b.uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));
      continue;
    }
    if(long===3){
      const uv=g.attributes.uv;b.uv.push(uv.getX(i)+seed,u[1]/530);
    }else{
      let [a,c]=[0,1,2].filter(j=>j!==long);
      if(Math.abs(v[a])>Math.abs(v[c]))[a,c]=[c,a];
      b.uv.push(u[a]/320+seed,(Math.abs(v[long])>.9?u[c]:u[long])/810+seed);
    }
  }
  if(quaternion)g.applyQuaternion(new T.Quaternion(...quaternion));
  for(let i=0;i<p.count;i++){
    b.p.push((p.getX(i)+center[0])/1000,(p.getY(i)+center[1])/1000,(p.getZ(i)+center[2])/1000);
    b.n.push(n.getX(i),n.getY(i),n.getZ(i));
  }
  const at=i=>g.index?g.index.getX(i):i;
  // Discard the zero-area triangles at the poles of turned profiles.
  for(let i=0;i<(g.index?.count??p.count);i+=3){
    const a=at(i),c=at(i+1),d=at(i+2);
    if((p.getX(a)===p.getX(c)&&p.getY(a)===p.getY(c)&&p.getZ(a)===p.getZ(c))||
       (p.getX(d)===p.getX(c)&&p.getY(d)===p.getY(c)&&p.getZ(d)===p.getZ(c)))continue;
    b.i.push(base+a,base+c,base+d);
  }
  g.dispose();
}
export function box(part,center,size,color,m=0,q=null,bevel=0){
  let g=new T.BoxGeometry(...size,bevel?3:1,bevel?3:1,bevel?3:1);
  if(bevel){
    const attr=g.attributes.position,r=Math.min(bevel,Math.min(...size)*.28);
    for(let i=0;i<attr.count;i++){
      const pos=V([attr.getX(i),attr.getY(i),attr.getZ(i)]);
      const half=V(size).multiplyScalar(.5).addScalar(-r);
      const c=V(pos.toArray().map((v,k)=>Math.sign(v)*half.getComponent(k)));
      const delta=V(pos.toArray().map((v,k)=>Math.abs(v)>size[k]*.48?Math.sign(v):0)).normalize();
      const pp=c.addScaledVector(delta,r);
      attr.setXYZ(i,...pp.toArray());g.attributes.normal.setXYZ(i,...delta.toArray());
    }
  }
  mesh(part,g,center,color,m,q,size.indexOf(Math.max(...size)));
}
export function turn(part,center,dir,profile,color,m=0,n=24,closed=false){
  const data=closed?[...profile,profile[0]]:[[profile[0][0],0],...profile,[profile.at(-1)[0],0]];
  const g=new T.LatheGeometry(data.map(([h,r])=>new T.Vector2(r,h)),n);
  mesh(part,g,center,color,m,axis(Y,dir),3);
}
export function beam(part,a,b,w,d,color,m=0,bevel=0){
  const diff=V(b).sub(V(a));
  box(part,V(a).lerp(V(b),.5).toArray(),[w,diff.length(),d],color,m,axis(Y,diff.toArray()),bevel);
}
export function rod(part,a,b,r,color,m=0,n=12){
  const diff=V(b).sub(V(a));
  mesh(part,new T.CylinderGeometry(r,r,diff.length(),n),V(a).lerp(V(b),.5).toArray(),color,m,axis(Y,diff.toArray()),3);
}
export function pipe(part,path,r,color,m=2,n=7,steps=path.length*3,closed=false){
  mesh(part,new T.TubeGeometry(new T.CatmullRomCurve3(path.map(V),closed),steps,r,n,closed),O,color,m);
}
export function ring(part,center,dir,r,t,color,m=0,n=32){
  mesh(part,new T.TorusGeometry(r,t,8,n),center,color,m,axis(Z,dir));
}
export function slab(part,center,poly,d,color,q=null,m=0,bevel=0){
  const g=new T.ExtrudeGeometry(new T.Shape(poly.map(p=>new T.Vector2(...p))),{
    depth:d,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
  g.translate(0,0,-d/2);mesh(part,g,center,color,m,q);
}
export function piercedFloor(part,outer,holes,y,thickness,color){
  const shape=new T.Shape(outer.map(([x,z])=>new T.Vector2(x,-z)));
  for(const [x,z,r] of holes){
    const path=new T.Path();
    path.absarc(x,-z,r,0,tau,true);shape.holes.push(path);
  }
  const g=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:40});
  mesh(part,g,[0,y-thickness,0],color,5,rot(X,-pi/2));
}
export function linen(part,color){
  // A doubled length of cloth folded over a round hanging rod.
  const path=[];
  for(let i=0;i<24;i++)path.push([-19,-546+i*23]);
  for(let i=0;i<=14;i++)path.push([-19*cos(i*pi/14),19*sin(i*pi/14)]);
  for(let i=0;i<23;i++)path.push([19,-17-i*23]);
  const positions=[],indices=[],w=36;
  for(const [j,[z,y]] of path.entries()){
    for(let i=0;i<=w;i++){
      const x=(i-w/2)*10,d=Math.max(0,-y/550);
      positions.push(x*(1-.12*d),y+d*6*cos(.043*x),z+d*(14*sin(.053*x+y*.002)+4*cos(.12*x)));
      const k=j*(w+1)+i;
      if(i&&j)indices.push(k-w-2,k,k-w-1,k-w-2,k-1,k);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();mesh(part,g,O,color,2);
}
