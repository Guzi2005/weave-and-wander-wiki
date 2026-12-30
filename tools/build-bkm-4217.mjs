// BKM GEK 4217, 4DCulture fig. 15 / Kumpikaitė et al. fig. 8.60.
// Independent section reconstruction. No photographic texture or 3D scan.
// From the project root run this file, then node tools/render-bkm-4217.mjs.
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {CatmullRomCurve3,Vector3} from '../public/vendor/three/build/three.module.js';
import {garment} from './lem-glb.mjs';

const {cos,sin,PI,hypot,exp,floor,min,max}=Math,turn=2*PI;
let seed=4217;
const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {json,view,mesh,encode}=garment('4217');
json.asset.generator='W&W Wiki / Biržai BKM GEK 4217';
const aspect=1.128,unit=.57/(turn*300*Math.sqrt((1+aspect**2)/2));
json.asset.extras={inventory:'BKM GEK 4217',reference:'https://platform.4dculture.eu/portfolio-item/lithuania/',
  plate:'Figure 15',book:'https://epubl.ktu.edu/object/elaba%3A224458419/224458419.pdf#page=76',
  estimatedHeadCm:57,assumptions:'Size reference only. Back, thickness, interior, depth and edge dots inferred from one view.'};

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
// Radii and centre heights on an 860-wide calibration image. Projecting
// the circular sections at 26 degrees accounts for foreshortening at the top.
const pitch=26*PI/180;
const profile=[[0,90],[38,84],[68,77],[99,79],[124,88],[152,104],[181,126],[204,149],
 [221,179],[239,223],[256,280],[275,347],[294,413],[316,480],[333,522],[351,552],[378,573],[406,588]];
const curve=new CatmullRomCurve3(profile.map(([r,y])=>new Vector3(r,(590-y)/cos(pitch),0)));
const c=t=>curve.getPointAt(t),dir=t=>curve.getTangentAt(t);
const len=curve.getLength(),sWidth=6;
function section(t,angle=0){
 const q=c(t),v=dir(t);
 // A rolled cross-section joins both skins at the free cut edge.
 return [t===0?0:q.x+sWidth*(v.x*sin(angle)-v.y*cos(angle)),q.y+sWidth*(v.y*sin(angle)+v.x*cos(angle))];
}
const gauss=x=>exp(-x*x);
function point(a,[r,y]){
 const rim=gauss((r-403)/63),top=gauss((y-555)/72),tx=sin(a)*r,tz=cos(a)*r;
 const tilt=(r/400)*(3.2*cos(3*a+.1)+1.5*sin(5*a+.4)+.66*sin(9*a));
 const radius=r+tilt+rim*(2.5*sin(6*a+.8)+6*cos(a*2-.2)-6)+r/400*.32*sin(31*a);
 const dent=top*(17*gauss((tx-24)/77)*gauss((tz+7)/37)-5*gauss((tx-13)/69)*gauss((tz-29)/18));
 const x=radius*sin(a)+12*gauss((y-385)/206)-rim*(4*cos(a)+2);
 const height=y-dent+rim*(7*sin(a)+3*cos(5*a)+1.5*sin(10*a-.9))+top*tx*.038;
 return new Vector3(x,height,aspect*radius*cos(a)).multiplyScalar(unit);
}
const radial=320,rings=120,curveSteps=12;
const vertices=[],uv=[],indices=[],color=[];
// Planar UV islands at the two poles avoid radial streaks in the nap.
const end=rings*2+curveSteps;
for(const [start,last,cap] of [[0,24,true],[24,end-24,false],[end-24,end,true]]){
for(let j=start;j<=last;j++){
 const t=min(1,j/rings,(rings*2+curveSteps-j)/rings);
 const b=PI*max(0,min(1,(j-rings)/curveSteps)),span=section(t,b);
 const pole=j===0||j===end;
 const row=vertices.length/3;
 for(let i=0;i<=(pole?0:radial);i++){
   const a=(i/radial-.5)*turn,p=point(a,span),inside=b/PI;
   const light=(1-.37*inside)*(1-.26*gauss(span[0]/72))*(1+.034*sin(3*a+.8)*t);
   vertices.push(...p.toArray());
   if(cap)uv.push(p.x/.099,p.z/.099);
   else uv.push(i/radial*6,(t*len+b*sWidth)/304);
   color.push(light,light,light);
   if(j===end){
     for(let m=row-radial-1;m<row-1;m++)indices.push(m,row,m+1);
   }else if(j===1&&i){
     indices.push(0,row+i-1,row+i);
   }else if(j>start&&i){
     const k=vertices.length/3-1;
     indices.push(k-radial-2,k-1,k,k-radial-2,k,k-radial-1);
   }
 }
}
}
mesh('FeltShell',0,vertices,indices,uv,color);

// Subtle double row of light marks on the visible edge. The photograph
// does not establish a stitch type. A continuation at the back is inferred.
const P=[],I=[],C=[];
json.materials.push({name:'Flecked edge',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}});
for(const [t,count] of [[.985,167],[.964,162]]){
 const span=section(t);
 for(let i=0;i<count;i++){
   const a=turn*(i+.025*noise())/count;
   const w=1.1+noise()*.82,q=.055+noise()*.06;
   const centre=point(a,span),tangent=point(a+.005,span).sub(centre).normalize();
   const across=point(a,section(t+.001)).sub(centre).normalize();
   const normal=across.clone().cross(tangent).normalize();
   const offset=P.length/3;
   centre.addScaledVector(normal,.86*unit);
   for(let m=0;m<6;m++){
     const theta=m*turn/6;
     const p=centre.clone().addScaledVector(tangent,cos(theta)*w*unit).addScaledVector(across,sin(theta)*1.13*unit);
     P.push(...p.toArray());C.push(q,q*.92,q*.78);
     if(m>1)I.push(offset,offset+m-1,offset+m);
   }
 }
}
mesh('Two rows of small edge marks',1,P,I,[],C);
// Short fibres lifting off the felt, concentrated at the silhouette.
const hair=[],faces=[],shades=[];
for(let n=0;n<10500;n++){
 const t=.035+.964*Math.sqrt(noise()),a=turn*noise(),surface=point(a,section(t));
 const side=point(a+.002,section(t)).sub(surface).normalize();
 const down=point(a,section(t+.0001)).sub(surface).normalize();
 const normal=down.clone().cross(side).normalize();
 const angle=noise()*turn;
 const strand=side.clone().multiplyScalar(cos(angle)).addScaledVector(down,sin(angle));
 const right=strand.clone().cross(normal).normalize();
 const base=hair.length/3,reach=unit*(1.2+noise()*5),tint=.007+.027*noise()**3;
 for(const [f,lift,width] of [[0,-.27,.38],[.56,1.1,.27],[1,1.45,.04]]){
   for(const sign of [-1,1]){
     const p=surface.clone().addScaledVector(normal,lift*unit).addScaledVector(strand,reach*f).addScaledVector(right,width*unit*sign);
     hair.push(...p.toArray());shades.push(tint,tint*.94,tint*.84);
   }
 }
 for(const k of [base,base+2])faces.push(k,k+1,k+2,k+2,k+1,k+3);
}
mesh('Short felt fibres',1,hair,faces,[],shades);
const bytes=encode();
await writeFile('public/assets/models/bkm_gek_4217.glb',bytes);
console.log(bytes.length,'bytes',unit,'m/unit');
