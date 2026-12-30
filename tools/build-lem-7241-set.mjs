// Build the three-layer fitting study from the three individual meshes.
// Coordinates in metres, +Z front. The flat apron supplies the true arc lengths.
import {readFile,writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {garment} from './lem-glb.mjs';
const {hypot,sin,cos,abs,max,min,exp,atan2}=Math;
const {json,mesh,view,encode}=garment('7241 (fitting study)');
const folder='public/assets/models/lem_ad_7241_';
async function part(id){
  const buf=await readFile(folder+id+'.glb'),size=buf.readUInt32LE(12);
  const doc=JSON.parse(buf.subarray(20,20+size));
  const bytes=i=>{
    const v=doc.bufferViews[i],start=28+size+v.byteOffset;
    return buf.subarray(start,start+v.byteLength);
  };
  function attr(key){
    const a=doc.accessors[key];
    if(!a)return [];
    const b=bytes(a.bufferView),Type=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType];
    return new Type(b.buffer,b.byteOffset,b.byteLength/Type.BYTES_PER_ELEMENT);
  }
  return {doc,attr,bytes};
}
// Measured crest radii on the digital 7241/3 at the waist, hip and hem.
// Ease the top gathers under the tape, leave the pressed turn untouched.
const sections=[
  [0,322,249,255],[100,306,238,244],[200,289,226,233],[366,261,205,212],
  [532,231,183,190],[615,215,171,179],[699,197,158,166],[740,188,150,158],
  [765,178,143,150],[790,165,133,139],[807,155,125,130],[815,150,121,126],
  [823,145,117,121],[832,139,113,116],[840,134,109,111],[848,129,104,106],
  [857,124,100,101],[865,117,95,95],[875,117,95,95]
];
const clamp=x=>max(0,min(1,x));
const press=y=>1-.09*clamp((.865-y)/.063)*exp(-(((y-.79)/.094)**2));
function envelope(y,back){
  const h=max(0,min(875,y*1000)),i=sections.findIndex((r,i)=>i&&r[0]>=h);
  const a=sections[i-1],b=sections[i],t=(h-a[0])/(b[0]-a[0]);
  return [1,back?3:2].map(j=>(a[j]+(b[j]-a[j])*t)*press(y)/1000);
}
function wrap(x,y,z){
  y+=.1;
  const [a,b]=envelope(y,false),rx=a+.006,rz=b+.007;
  const free=clamp((.857-y)/.155);
  const ripple=t=>free*(.004*sin(13*t+y*2)+.002*sin(21*t-y));
  function speed(t){
    const s=sin(t),c=cos(t),d=ripple(t),r=free*(.052*cos(13*t+y*2)+.042*cos(21*t-y));
    return hypot((rx+d)*c+r*s,(rz+d)*s-r*c);
  }
  let t=x/rx;
  for(let k=0;k<3;k++){
    let sum=speed(0)+speed(t);
    for(let j=1;j<32;j++)sum+=(j%2?4:2)*speed(j*t/32);
    t+=(x-t*sum/96)/speed(t);
  }
  const lift=z+ripple(t)+free*.005;
  return [(rx+lift)*sin(t),y,(rz+lift+max(0,-cos(t))*.009)*cos(t)];
}
const apron=await part('1_flat'),ties=await part(1);
const binding=apron.attr(apron.doc.meshes.find(m=>m.name.startsWith('Grey')).primitives[0].attributes.POSITION);
function tie(x,y,z,i,name){
  const end=Number(name.at(-1)),j=3*((i%9)*321+end*320);
  const attachment=wrap(...binding.slice(j,j+3));
  y+=.1;
  const [a,b]=envelope(y,true);
  const angle=atan2(x/.121,z/.111),radius=hypot(x/.121,z/.111);
  // Taper the space below the knot so both loose ends fall against the skirt.
  const lift=.007+max(0,radius-1)*.107*(.08+.92*clamp((y-.789)/.056));
  const follow=[(a+lift)*sin(angle),y,(b+lift)*cos(angle)];
  const t=clamp(Math.floor(i/9)/8);
  return follow.map((v,k)=>attachment[k]*(1-t)+v*t);
}
function vest(x,y,z){
  y+=.743;
  const [a,b]=envelope(y,z<0),t=atan2(x/.151,z/.096);
  const ease=clamp((.946-y)/.072);
  const knot=exp(-((x/.078)**2)-(((y-.846)/.089)**2));
  // Shift each radial section as a whole. Never flatten the six folded returns.
  return [x+ease*max(0,a-.135)*sin(t),y,z+ease*(max(0,b-.082)+(z<0?.027*knot:0))*cos(t)];
}
const skirt=(x,y,z)=>[x*press(y),y,z*press(y)];
function selectGrid(n,m,dx,dy,reverse,patches=1){
  const take=[],indices=[];
  for(let patch=0;patch<patches;patch++){
    const offset=patch*(n+1)*(m+1),stride=Math.ceil(n/dx)+1;
    for(let j=0;j<m+dy;j+=dy)for(let i=0;i<n+dx;i+=dx){
      const k=take.length;
      take.push(offset+min(j,m)*(n+1)+min(i,n));
      if(i<n&&j<m){
        const a=k+1,b=k+stride,c=b+1;
        if(reverse)indices.push(k,b,a,a,b,c);
        else indices.push(k,a,b,a,c,b);
      }
    }
  }
  return [take,indices];
}
async function add(layer,src,transform){
  const {doc,bytes}=src,offset=json.materials.length,base=json.textures.length;
  for(const {source} of doc.textures){
    const image=doc.images[source],raw=bytes(image.bufferView);
    const data=raw.length<600000?raw:await sharp(raw).resize(2304,2304,{fit:'inside',withoutEnlargement:true})
      .jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer();
    json.textures.push({source:json.images.push({mimeType:data===raw?image.mimeType:'image/jpeg',bufferView:view(data)})-1});
  }
  for(const mat of doc.materials){
    for(const map of [mat.normalTexture,mat.pbrMetallicRoughness.baseColorTexture])if(map)map.index+=base;
    json.materials.push(mat);
  }
  for(const {name,primitives} of doc.meshes){
    const isTie=name.startsWith('Continuous tie');
    const {attributes,indices,material}=isTie?ties.doc.meshes.find(m=>m.name===name).primitives[0]:primitives[0];
    const {attr}=isTie?ties:src;
    const p=attr(attributes.POSITION),uv=attr(attributes.TEXCOORD_0),col=attr(attributes.COLOR_0),idx=attr(indices);
    const count=p.length/3;
    let grid;
    if(name.startsWith('Flower'))grid=selectGrid(4,4,2,2,false,count/25);
    else if(!isTie){
      const n=layer==='Skirt'?1008:layer==='Apron'?320:count===7755?234:/ (cloth|lining) \d$/.test(name)?88:0;
      if(n){
        if(count%(n+1)||![idx[1],idx[2]].includes(n+1))throw Error(name+' '+count);
        grid=selectGrid(n,count/(n+1)-1,n===234||n===320?1:2,count>7000&&n!==320?2:1,idx[1]===n+1);
      }
    }
    const [take,faces]=grid||[Array.from({length:count},(_,i)=>i),Array.from(idx)];
    const pos=[],tex=[],color=[];
    for(const i of take){
      pos.push(...(isTie?tie:transform)(p[3*i],p[3*i+1],p[3*i+2],i,name));
      if(uv.length)tex.push(uv[i*2],uv[i*2+1]);
      if(col.length)color.push(col[3*i],col[3*i+1],col[3*i+2]);
    }
    mesh(layer+'_'+name,offset+material,pos,faces,tex,color);
  }
}
await add('Skirt',await part(3),skirt);
await add('Apron',apron,wrap);
await add('Vest',await part(2),vest);
const result=encode();
console.log(json.meshes.length,result.length);
await writeFile(folder+'set.glb',result);
