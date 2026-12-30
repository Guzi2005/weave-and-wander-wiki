// node tools/build-lem-band.mjs && node tools/render-lem-proof.mjs lem_ad_631
// Millimetres throughout, converted to metres at the GLB boundary.
import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {Vector3,TubeGeometry,CatmullRomCurve3} from '../public/vendor/three/build/three.module.js';
import {garment} from './lem-glb.mjs';
import {repeat,across,bandCell} from '../public/library/lem-631-pattern.js';

const {PI,sin,cos,abs,round,min,max}=Math,tau=2*PI;
let seed=631;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const {json,mesh,view,encode}=garment('631');
const width=70,total=2820,fringe=110,length=total-2*fringe,bar=41;
const pitch=(length-2*bar)/59.5,field=50,step=85,radius=34,trim=110;
const red=[201,23,23],linen=[245,228,209],green=[102,102,43],purple=[133,53,91],gold=[242,162,22];
const addMap=async(data,w,h)=>{
  const bytes=await sharp(data,{raw:{width:w,height:h,channels:3}}).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toBuffer();
  return json.textures.push({source:json.images.push({bufferView:view(bytes),mimeType:'image/jpeg'})-1,sampler:0})-1;
};
json.samplers=[{wrapS:10497,wrapT:33071}];
const extras=json.asset.extras={museumId:110000004296060,source:'https://www.limis.lt/valuables/e/805307/110000004296060',
  dimensionsCm:{length:282,width:7},measured:1967,estimatedRepeatMm:pitch,estimatedFringeMm:fringe,estimatedBarsMm:bar,
  study:['lt-10-03','lt-10-01'],note:'Interpretive double-faced reconstruction. A and B are display conventions. Layout, colours, counts and local lengths inferred.'};
const mat=(name,props={},other={})=>json.materials.push({name,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.96,...props},...other})-1;
const yarn=mat('Plied yarn',{}, {doubleSided:true});
const edge=mat('Red selvedge',{baseColorFactor:[.51,.017,.012,1]},{doubleSided:true});
const chart=Array.from({length:across},(_,i)=>Array.from({length:repeat},(_,j)=>!!bandCell(j,i-21)));
function pick(u,v,back){
  const x=(round(u)+repeat)%repeat,y=min(across-1,max(0,round(v)));
  return chart[y][x]!==back;
}
async function weave(back,end=false){
  const w=560,h=924,data=Buffer.alloc(w*h*3),normal=Buffer.alloc(w*h*3);
  for(let i=0;i<h;i++)for(let j=0;j<w;j++){
    const t=(j+.5)/w,acrossMm=((i+.5)/h-.5)*width;
    const x=t*repeat+.065*sin(i*.26)+.08*cos(i*.072)+.08*(random()-.5),y=acrossMm*across/field+21+.077*cos(t*tau*9)+.12*(random()-.5);
    const a=abs(acrossMm)+.07*sin(t*tau*7);
    // Thick wool floats obscure a fraction of the paler ground on both sides.
    const dx=back?.15:.235,dy=back?.21:.31;
    // The first bar is a narrow transition, followed by five complete stripes.
    const wool=end?cos(t*tau*5.25+.07*sin(y*.59))>-.13:
      pick(x,y,back)||pick(x+dx,y,back)||pick(x-dx,y,back)||pick(x,y+dy,back)||pick(x,y-dy,back);
    const rgb=a>32.8?red:a>30.6?green:a>28.4?purple:a>27.2?linen:a>25.5?gold:a>25?linen:wool?red:linen;
    const count=rgb===linen?3:2;
    const warp=tau*(y*count+.105*sin(tau*t*51+round(y*count)*PI));
    const weft=tau*(t*51+.5*round(y*count)),twist=warp+tau*t*94;
    const fibre=.08*cos(weft*.5+round(y)*PI)+.07*cos(3*warp+tau*t*36);
    const light=.982+.118*cos(warp)+.068*cos(weft)+.073*cos(twist)+fibre+.345*(random()-.5);
    const q=3*(i*w+j);
    for(let k=0;k<3;k++)data[q+k]=min(255,round(rgb[k]*light));
    const nx=.25*sin(weft)+.16*sin(twist),ny=.55*sin(warp)+.21*sin(twist);
    normal[q]=128+126*nx;normal[q+1]=128+126*ny;normal[q+2]=128+126*Math.sqrt(1-nx*nx-ny*ny);
  }
  const index=await addMap(data,w,h),n=await addMap(normal,w,h);
  return mat(end?'Six terminal bars':back?'B | light on red':'A | red on light',
    {baseColorTexture:{index}},{normalTexture:{index:n,scale:.72}});
}
const mats=[await weave(false),await weave(true)],bars=await weave(false,true);

// Three rounded returns, with the vertical displacement eased over their shoulders.
// Solve for the straight length using the actual centreline, including the bends.
const arc=PI*radius;
function path(a){
  const rows=[];
  let s=0;
  const at=(x,z,angle,run,progress)=>{
    const y=step*(1.5-run-progress);
    if(rows.length){const p=rows.at(-1);s+=Math.hypot(x-p.x,y-p.y,z-p.z)}
    rows.push({x,y,z,nx:-sin(angle),nz:cos(angle),s});
  };
  const slope=u=>.5-.5*cos(PI*min(1,max(0,.5+u/(arc+184))));
  for(let r=0;r<4;r++){
    const sign=r%2?1:-1,start=r?0:trim,stop=2*a-(r===3?trim:0);
    const z=(2*r-3)*radius;
    for(let j=r?1:0;j<=280;j++){
      const u=start+(stop-start)*j/280;
      at(sign*(u-a),z,sign>0?0:PI,r,(r<3?slope(u-2*a-arc/2):0)-(r?slope(-u-arc/2):0));
    }
    if(r<3)for(let j=1;j<=72;j++){
      const theta=PI*j/72;
      at(sign*(a+radius*sin(theta)),z+radius*(1-cos(theta)),sign>0?theta:PI-theta,r,slope((theta-PI/2)*radius));
    }
  }
  return rows;
}
let span=308,rows;
for(let j=0;j<6;j++){rows=path(span);span+=(length-rows.at(-1).s)/8}
const sample=s=>{
  const i=rows.findIndex(p=>p.s>=s);
  if(i<0)return rows.at(-1);
  if(!i)return rows[0];
  const l=rows[i-1],r=rows[i],t=(s-l.s)/(r.s-l.s);
  return Object.fromEntries(Object.keys(l).map(k=>[k,l[k]*(1-t)+r[k]*t]));
};
const point=(p,v,d)=>{
  const height=d*(.85+.08*cos(v*tau*5))+.19*sin(17*v+.05*p.s)+.48*cos(p.s*.064+v*3);
  return new Vector3(p.x+height*p.nx,p.y+(v-.5)*(width+.24*sin(p.s*.61)),p.z+height*p.nz);
};
const centre=rows.find(p=>p.y===-step/2&&p.x<0);
const anchor=sample(length/2+pitch*round((centre.s-length/2)/pitch));
extras.proof=[anchor.x/1000,anchor.y/1000,(span-trim-bar)/1000];
console.log(extras.proof,pitch,rows.at(-1).s);
function strip(name,material,start,end,cols,coord,flip){
  const pos=[],uv=[],index=[];
  const pathRows=[sample(start),...rows.filter(p=>p.s>start&&p.s<end),sample(end)];
  for(const [i,p] of pathRows.entries())for(let j=0;j<=cols;j++){
    const [v,d,u]=coord(p.s,j/cols);
    pos.push(...point(p,v,d).multiplyScalar(.001).toArray());uv.push(u,1-v);
    if(i&&j){
      const a=i*(cols+1)+j,b=a-cols-1;
      if(flip)index.push(b-1,b,a,a,a-1,b-1);
      else index.push(b-1,a-1,a,a,b,b-1);
    }
  }
  mesh(name,material,pos,index,uv);
}
for(const back of [false,true]){
  const side=back?1:-1,label=back?'B':'A';
  strip(label+' | staggered rosettes',mats[+back],bar,length-bar,14,(s,v)=>[v,side,(s-length/2)/pitch],!back);
  for(const end of [false,true])strip(label+' | end '+Number(end),bars,end?length-bar:0,end?length:bar,14,
    (s,v)=>[v,side,(end?s-length+bar:bar-s)/bar],!back);
}
for(const v of [0,1])strip('Bound edge '+v,edge,0,length,1,(s,t)=>[v,t*2-1,0],!!v);

// Group all threads per end to avoid a draw call for every strand.
for(const end of [0,1]){
  const p=rows.at(end?-1:0),positions=[],indices=[],colors=[];
  function cord(rgb,r,at){
    const points=Array.from({length:23},(_,j)=>at(j/22).multiplyScalar(.001));
    const tube=new TubeGeometry(new CatmullRomCurve3(points),22,r*.001,4);
    const offset=positions.length/3;
    for(const i of tube.index.array)indices.push(i+offset);
    positions.push(...tube.attributes.position.array);
    const tint=.8+.36*random();
    for(let j=0;j<=22;j++){
      const light=tint*(.9+.14*random());
      for(let k=0;k<=4;k++)for(const channel of rgb)colors.push((channel/255)**2.2*light);
    }
    tube.dispose();
  }
  for(let i=0;i<172;i++){
    const v=(i+.5)/172,phase=random()*tau,dy=(random()-.5)*13,dz=(random()-.5)*12;
    const a=point(p,v,random()*1.9-.95),span=i?fringe-17*random():fringe;
    const wool=i%3===0||sin(v*22)>.35;
    cord(wool?red:linen,wool?.57:.36,t=>new Vector3(a.x+span*t,a.y+t*(dy+(v-.5)*9+2.7*sin(t*10+phase)+1.7*sin(32*t+phase))+3.5*sin(27*v)*sin(t*5),
      a.z+t*(dz+2*cos(15*t+phase)+sin(t*30+phase))));
  }
  const palette=[red,[34,65,143],[101,31,108],[22,129,80],gold,[158,33,76],purple,red];
  for(const side of [-1,1])for(let j=0;j<8;j++){
    const root=sample(end?length-bar+4.8*j:bar-4.8*j);
    const a=point(root,side>0?1:0,0),drift=5+25*random(),wave=random()*tau;
    const stop=p.x+fringe-16*random();
    for(let k=0;k<6;k++){
      const angle=k*tau/6,slack=8*random();
      cord(palette[j],.79,t=>new Vector3(a.x+(stop-a.x-slack)*t,
        a.y+side*(drift*t+6*sin(t*7)+5*sin(wave+9*t)*t+sin(angle+19*t)*(1+3*t**4)),
        a.z+(j-3.5)*2.6*min(1,6*t)+4*t*cos(wave+7*t)+cos(angle+19*t)*(1+2*t**3)));
    }
  }
  mesh('Loose warp and inserted bundles '+end,yarn,positions,indices,[],colors);
}
await writeFile('public/assets/models/lem_ad_631.glb',encode());
