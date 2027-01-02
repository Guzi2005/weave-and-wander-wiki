// BM78875. Metres. No photographic textures. Run with node tools/build-bm78875.mjs.
import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
import {CatmullRomCurve3,TubeGeometry,Vector3} from '../public/vendor/three/build/three.module.js';
import {garment} from './lem-glb.mjs';

const {json,mesh,view,encode}=garment('BM78875');
json.asset.generator='W&W Wiki / BM78875';
json.asset.extras={source:'https://digitaltmuseum.se/0210211877432/kjol',height:.94,width:2.83,waist:.8,band:.025,
  facing:.173,pleatGroups:5,groupWidth:.10,estimated:['stripe pitch','drape','closure position','width interpreted as hem circumference']};
const tau=Math.PI*2,{sin,cos,abs,exp}=Math;
let seed=78875;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));

async function textile(type){
  const inner=type==='Skoning',band=type==='Linning',size=512;
  const data=Buffer.alloc(size*size*3);
  const yarn=Array.from({length:size},()=>rand()-.5);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=(y*size+x)*3,across=band?y:x;
    const phase=across/(band?size:128),d=abs(phase-Math.round(phase)+.004*sin(y*.098)+.005*yarn[y]);
    const weave=sin(x*tau/4)*cos(y*tau/4)*.16+.07*sin(x*tau/2.56);
    // Heathered wool weft and alternating cotton warp, also visible at mid distance.
    const nap=.035*sin(tau*(x*19+y*13)/size)+.03*cos(tau*(x*7-y*21)/size);
    const noise=1+weave+nap+.18*yarn[x]+.17*yarn[y]+.36*(rand()-.5);
    let color=[79,61,49];
    if(inner){
      const flame=sin(.17*x+sin(.024*y)*3)+sin(.042*y+sin(.15*x));
      color=d<.112?[201,129,54]:d<.145?[232,209,165]:d<.178?[128,106,101]:
        flame>1.32&&rand()>.35?[197,174,152]:[112,83,75];
    }else if(band){
      if(d<.08)color=[110,153,80];
      if(abs(d-.097)<.009&&(x+4)%32<20)color=[179,149,102];
    }else if(d<.099){
      color=d<.012?[232,224,179]:d>.083?[84,111,57]:[[106,154,78],[71,142,103],[110,156,83],[137,154,71]][Math.round(phase)%4];
    }
    for(let c=0;c<3;c++)data[k+c]=Math.min(255,Math.round(color[c]*noise));
  }
  const png=await sharp(data,{raw:{width:size,height:size,channels:3}}).png().toBuffer();
  const source=json.images.push({name:type,bufferView:view(png),mimeType:'image/png'})-1;
  const index=json.textures.push({source})-1;
  json.materials.push({name:type,doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index},roughnessFactor:.95,metallicFactor:0}});
}
for(const type of ['Tuskaft','Skoning','Linning'])await textile(type);

// Arc-length waist parameter keeps the flat front at 30 cm and each group at 10 cm.
const N=640,waist=[0];
for(let i=1;i<=N;i++){
  const a=tau*(i-.5)/N;
  waist.push(waist[i-1]+Math.hypot(1.12*cos(a),.88*sin(a)));
}
const angles=waist.map((_,i)=>{
  const goal=i/N*waist[N];
  let j=1;while(j<N&&waist[j]<goal)j++;
  return tau*(j-1+(goal-waist[j-1])/(waist[j]-waist[j-1]))/N;
});
function ring(t){
  const release=smooth(t/.078),end=smooth(t);
  const pts=angles.map((angle,i)=>{
    const u=i/N,g=(u-.1875)*8,x=g%1-.5;
    const groups=g>0&&g<5?smooth(Math.min(g,5-g)*7):0;
    const a=angle+(tau*u-angle)*end+release*(.016*sin(5*angle+.8*t)+.012*sin(7*angle+3*t));
    const flat=smooth((.23-abs(x))/.075);
    const ridge=exp(-(((abs(x)-.342)/.048)**2));
    const pleat=groups*(.015*flat+.010*ridge-.006)*(1-t)**2;
    const depth=release*(pleat+(.008+.029*t)*(.40+.60*groups)*(sin(10*a+.52*sin(3*a)+t)+.6*sin(15*a-.6*t)+.25*sin(23*a+t)+.13*sin(37*a+3*t)));
    const r=.127+.305*t+.021*sin(Math.PI*t)+depth+.0007*release*sin(14*t+3*a)*sin(a*7);
    return [r*(1.12-.1*end)*sin(a),r*(.88+.1*end)*cos(a)];
  });
  const length=pts.reduce((sum,[x,z],i)=>i?sum+Math.hypot(x-pts[i-1][0],z-pts[i-1][1]):0,0);
  // Allow the folded fabric stored just under the band to add length
  // without forcing the hip silhouette to shrink as each small pleat opens.
  const closed=(.8+2.03*t+.24*sin(Math.PI*t))/length;
  const scale=closed+(1-closed)*release*(1-smooth(t/.68));
  return pts.map(([x,z])=>[x*scale,z*scale]);
}
const steps=96,lower=20;
const levels=Array.from({length:steps+1},(_,j)=>j<=steps-lower?.915-.742*j/(steps-lower):.173*(steps-j)/lower);
const rows=levels.map(y=>ring(1-y/.915));
function sheet(name,material,lines,repeat,inner=false){
  const pos=[],idx=[],uv=[];
  for(const [j,[points,y,offset,v]] of lines.entries()){
    for(let i=0;i<=N;i++){
      const [x,z]=points[i],m=1+offset/Math.hypot(x,z),k=pos.length/3;
      pos.push(x*m,y,z*m);uv.push(i/N*repeat,v);
      if(i&&j){const a=k-N-2;idx.push(a,k-1,k,a,k,a+1)}
    }
  }
  if(inner)idx.reverse();
  mesh(name,material,pos,idx,uv);
}
sheet('Skirt',0,rows.map((row,i)=>[row,levels[i],0,(.915-levels[i])/.132]),21);
sheet('InnerFacing173mm',1,rows.slice(-lower-1).map((row,i)=>[row,levels[steps-lower+i],-.0022,i*.12]),37,true);
sheet('TurnedHem',1,[[rows[steps],0,0,0],[rows[steps],0,-.0022,.03]],37);
sheet('FacingFold',1,[[rows[steps-lower],.173,-.0022,0],[rows[steps-lower],.173,0,.03]],37);
sheet('Waistband',2,[[rows[0],.94,-.001,0],[rows[0],.94,.001,0],[rows[0],.915,.001,1],[rows[0],.915,-.001,1],[rows[0],.94,-.001,0]],30);
// Short visible running stitches secure the upper edge and the turned hem.
json.materials.push({name:'Handsytt',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[.38,.235,.124,1],roughnessFactor:1,metallicFactor:0}});
for(const [name,row,y,inset] of [['FacingStitches',steps-lower,.171,-.0026],['HemStitches',steps,.002,.00038]]){
  const pos=[],idx=[];
  for(let i=0;i<N;i++){
    const k=pos.length/3;
    for(const u of [.06,.68]){
      const [x,z]=rows[row][i].map((v,k)=>v*(1-u)+rows[row][i+1][k]*u);
      const m=1+inset/Math.hypot(x,z)-0;
      for(const h of [0,.00062])pos.push(x*m,y+h+.00022*sin(i*4),z*m);
    }
    idx.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  mesh(name,3,pos,idx);
}
json.materials.push({name:'Hyska och hake',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[.25,.19,.14,1],roughnessFactor:.41,metallicFactor:.68}});
const z=rows[0][0][1]+.002;
for(const [name,points] of [
  ['Eye',[[-10,-4,0],[-1,-4,1],[0,0,1],[-1,4,1],[-10,4,0]]],
  ['Hook',[[10,2,0],[4,1,0],[-2,0,0],[-3,0,3],[2,0,3],[10,-2,0]]]
]){
  const curve=new CatmullRomCurve3(points.map(([x,y,d])=>new Vector3(.001*x,.9275+.001*y,z+.001*d)));
  const tube=new TubeGeometry(curve,32,.00065,8);
  mesh(name,4,[...tube.attributes.position.array],[...tube.index.array]);
}
writeFileSync(new URL('../public/assets/models/bm78875.glb',import.meta.url),encode());
