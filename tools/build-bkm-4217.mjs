// BKM GEK 4217, 4DCulture fig. 15 / Kumpikaitė et al. fig. 8.60.
// Independent section reconstruction. No photographic texture or 3D scan.
// From the project root run this file, then node tools/render-bkm-4217.mjs.
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {feltGeometry} from '../public/library/birzai-felt-model.js';
import {garment} from './lem-glb.mjs';

const {cos,sin,PI,hypot,exp,floor,min,max}=Math,turn=2*PI;
let seed=4217;
const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {json,view,mesh,encode}=garment('4217');
json.asset.generator='W&W Wiki / Biržai BKM GEK 4217';

json.asset.extras={inventory:'BKM GEK 4217',reference:'https://platform.4dculture.eu/portfolio-item/lithuania/',
  plate:'Figure 15',book:'https://epubl.ktu.edu/object/elaba%3A224458419/224458419.pdf#page=76',
  estimatedHeadCm:57,assumptions:'Size reference only. Back, thickness, interior, depth and stitch spacing inferred from one view.'};

// Mat, short randomly crossed fibres and fine lint. Wrap every strand across
// the tile boundary so the fabric has no warp, weft or vertical seam.
async function felt(){
 const w=1024,n=w*w,z=new Float32Array(n),tone=new Float32Array(n);
 const rgb=Buffer.alloc(3*n),nm=Buffer.alloc(3*n);
 const ix=(x,y)=>((x+w)%w)+((y+w)%w)*w;
 for(const k of [8,32,96,256]){
   const tile=Float32Array.from({length:k*k},()=>noise()-.5);
   const at=(x,y)=>tile[(x%k)+(y%k)*k];
   for(let y=0;y<w;y++)for(let x=0;x<w;x++){
     const u=x*k/w,v=y*k/w,i=floor(u),j=floor(v),a=u-i,b=v-j;
     const q=(1-b)*((1-a)*at(i,j)+a*at(i+1,j))+b*((1-a)*at(i,j+1)+a*at(i+1,j+1));
     tone[x+w*y]+=q*14;z[x+w*y]+=q*.28;
   }
 }
 for(let i=0;i<185000;i++){
   const x=noise()*w,y=noise()*w,a=turn*noise(),bend=noise()-.5,len=3+noise()**2*19;
   const l=(noise()-.52)*25+(noise()<.06?noise()*67:0);
   for(let j=0;j<len;j+=.62){
     const r=a+bend*j/len;
     const p=ix(floor(x+j*cos(r)),floor(y+j*sin(r))),h=sin(PI*j/len);
     tone[p]=.56*tone[p]+h*l;
     z[p]+=.13*h;
   }
 }
 for(let i=0;i<n;i++){
   const x=i%w,y=floor(i/w),v=max(4,23+tone[i]+(noise()-.5)*15);
   const dx=z[ix(x-1,y)]-z[ix(x+1,y)],dy=z[ix(x,y+1)]-z[ix(x,y-1)];
   const s=127/hypot(dx,dy,.81);
   rgb.set([v+2,v,v-2],3*i);nm.set([128+s*dx,128+s*dy,128+s*.81],3*i);
 }
 for(const bytes of [rgb,nm]){
   const jpg=await sharp(bytes,{raw:{width:w,height:w,channels:3}}).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer();
   json.textures.push({source:json.images.push({bufferView:view(jpg),mimeType:'image/jpeg'})-1});
 }
}
await felt();
json.materials.push({name:'Warm black matted wool',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.985},
  normalTexture:{index:1,scale:.71},doubleSided:true});
json.materials.push({name:'Wool and sewing thread',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}});
feltGeometry({},mesh,true);
const bytes=encode();
await writeFile('public/assets/models/bkm_gek_4217.glb',bytes);
console.log(bytes.length,'bytes');
