// node tools/build-lem-7241-apron.mjs. Dimensions in metres, +Z is the public face.
// Original procedural draft after LEM AD 7241/1, LIMIS 1313847887. No photo textures.
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {Vector3 as V,CatmullRomCurve3} from '../public/vendor/three/build/three.module.js';
import {garment} from './lem-glb.mjs';
import {flowers,rows,bands,flowerU,span} from '../public/library/lem-7241-apron.js';

const {PI,sin,cos,exp,abs,max,min,round,floor}=Math,tau=2*PI;
const bell=x=>exp(-x*x),mix=(a,b,t)=>a+(b-a)*t;
const rgb=h=>h.match(/../g).map(c=>parseInt(c,16));
let seed=7241;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const colours={blue:'293451',red:'8b3d35',green:'63774f',plum:'57264c',cream:'fff4d6',white:'fef9ef',grey:'696963'};
// Repeat across the cloth. The last guard is shortened where the hem turns.
function stripe(u,t){
  const i=bands.findIndex(y=>abs(t-y)<.058);
  if(i<0)return 'blue';
  const d=abs(t-bands[i])/(i===3?.044:.055);
  if(d<(i===3?.211:.174)){
    const x=u*10,cell=x<6?floor(x):6+floor((x-6)*2);
    const q=d/(i===3?.211:.174);
    return (cell+floor((t<bands[i]?1-q:1+q)*2))%2?'blue':'white';
  }
  if(d<.29)return 'red';
  if(d<.304||d>.753&&d<.765)return 'cream';
  if(d<.49||d>.575&&d<.765)return 'green';
  if(d<.575)return 'plum';
  if(d<(i===3?.97:.91))return 'red';
  return d>.965&&d<1?'white':'blue';
}
async function weave(tape=false){
  const w=192,h=tape?384:4096,colour=Buffer.alloc(3*w*h),normal=Buffer.alloc(3*w*h);
  const palette=Object.fromEntries(Object.entries(colours).map(([k,v])=>[k,rgb(v)]));
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,t=j/h,at=3*(j*w+i),key=tape?'grey':stripe(u,t+.00021*sin(u*tau*3));
    const a=tau*32*u,b=tau*(tape?66:594)*t;
    const lift=cos(a)*cos(b),variation=.99+.105*lift+.035*cos(2*a)+.04*cos(2*b)+.14*(random()-.5);
    const yarn=key==='green'&&lift<-.26?palette.cream:palette[key];
    for(let c=0;c<3;c++)colour[at+c]=min(255,variation*yarn[c]);
    normal[at]=128+53*sin(a)*cos(b);normal[at+1]=128-55*cos(a)*sin(b);normal[at+2]=245;
  }
  return Promise.all([colour,normal].map(bytes=>sharp(bytes,{raw:{width:w,height:h,channels:3}}).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toBuffer()));
}
const cloth=await weave(),binding=await weave(true);
const ramps={
  ivory:['fffaf0'],cream:['ffefaa'],olive:['57782d'],pink:['e4a0bc'],lime:['b5df6b'],pine:['154731'],orange:['ffad42'],wine:['94204c'],
  fire:['df4424','8c1825','a32129','ef6933','ffbd3a','ffe493'],lake:['c6d6f5','577cbd','1a448a','527ec3','96b9ff'],
  forest:['389442','0d2d25','0f271c','4d973f','abe66a','fff3ba'],ice:['123d84','355896','c2d9fa','fbf7df','acbbeb']
};
ramps.sun=[...ramps.fire].reverse();
const spray={
  leaf:['0e3025','276539','52ab54','a4e36c','fff4bb'],
  sky:['0c296b','21478c','557fd1','b2cafa','fffaf3'],
  rose:['80132a','bf1a4b','ff8f92','ffc4ac','fff8ee']
};
function shade(ramp,f){
  return rgb(ramp[min(ramp.length-1,max(0,floor(f*ramp.length)))]).map(x=>(x/255)**2.2);
}
// Horizontal picks in a 256-unit motif. Axial fork, side fan and diagonal
// leaf have separate outlines. The gaps between their dots expose the warp.
function draft([,,heart,knot,axial,diagonal],emit){
  const dot=(x,y,col,r=4.2)=>emit(x-r,x+r,y,r,col,true);
  for(const sy of [-1,1])for(const sx of [-1,1]){
    for(let j=0;j<11;j++){
      const d=3.7*j+3,y=d*sy,c=shade(ramps[heart],.5+y/85);
      const cap=j===10?31:j===9?36:40,split=d*.99;
      if(split>12)emit(sx*2.4,sx*(split-2.6),y,2.4,c);
      if(split<cap-5)emit(sx*max(j<3?11:4,split+2.6),sx*cap,y,2.4,c);
    }
    const tone=(key,f)=>shade(spray[key]||ramps[key],f);
    // Single-tone sprays and multi-colour sprays share the same picks.
    const tip=v=>tone(diagonal,.5+sy*.5*(.86-(v-44)/36));
    for(let j=0;j<19;j++){
      const v=43+3.7*j,u=43+(v-43)*.46,r=j<5?8:j<8?6:12-abs(j-13)*1.15;
      emit(sx*(u-r),sx*(u+r),sy*v,2.4,tip(v));
    }
    for(const [u,v] of [[65,64],[73,70],[80,76],[87,82],[94,89],[101,96],[108,103],[77,62],[84,56],[90,50],[92,74],[102,65],[108,57],[103,83],[111,75],[111,88],[66,113],[74,119],[81,112]]){
      dot(sx*u,sy*v,tip(v),3.6);
    }
    // Different picks cross the two side forks. In particular the left
    // pink fan runs through white while the right one starts with red.
    function side(y){
      const dy=sy*y;
      if(axial==='rose'){
        const left=['ffaeaa','ffdecd','fffaed','ffd4c3','ff968c','d32243'];
        return shade(sx<0?left:spray.rose,.5+dy/68);
      }
      if(axial==='sky'&&diagonal==='olive'){
        const pale=['6688ca','b5c9f4','fafaf2','fdfaed','e6eeff','85a4e1'];
        return shade(pale,.5+dy/64);
      }
      if(axial==='forest')return shade(spray.leaf,.5+.22*sx-dy/76);
      return tone(axial,.5+dy/76);
    }
    for(let j=0;j<8;j++){
      const d=5+j*3.8;
      emit(sx*(74+d),sx*110,sy*d,2.55,side(d));
    }
    for(const [u,v] of [[50,6],[57,11],[65,6],[74,11],[82,18],[90,25],[98,32],[106,39],[116,34],[120,13],[127,5]]){
      dot(sx*u,sy*v,side(v),3.7);
    }
    function vertical(v){
      if(axial==='rose'&&heart==='ivory')return tone(axial,sy<0?.84-(v-78)/120:.07+(v-78)/125);
      if(axial==='sky'){
        const tip=sy<0&&heart==='fire'&&diagonal==='olive'?.63:.13;
        return tone(axial,tip+max(0,99-v)/28);
      }
      if(axial==='forest')return shade(spray.leaf,sy<0?.12+(v-78)/150:.49+(v-78)/65);
      return tone(axial,.5+sy*(.65-(v-78)/32));
    }
    for(let j=0;j<10;j++){
      const v=78+3.65*j;
      emit(sx*3,sx*(35-2.8*j),sy*v,2.45,vertical(v));
    }
    for(const [u,v] of [[34,73],[38,81],[34,97],[30,104],[26,111],[12,120],[6,125]]){
      dot(sx*u,sy*v,vertical(v),3.6);
    }
  }
  for(const sy of [-1,1]){
    for(let j=0;j<10;j++){
      const v=44+j*3.5,w=j<6?9:3.2;
      emit(-w,w,sy*v,2.4,shade(spray[axial]||ramps[axial],.5+sy*(.65-j*.062)));
    }
  }
  for(const [x,y] of [[0,0],[-8,-6],[8,-6],[-8,6],[8,6]])dot(x,y,shade(ramps[knot],.5),4.1);
}

for(const flat of [true,false]){
  const {json,mesh,view,encode}=garment('7241/1');
  json.asset.extras={flat,flatMeasuresCm:[77,51,71],source:'LIMIS 1266182567',trial:true,
    estimated:['reverse','tape lengths and knot','folds','thread spacing','hidden parts of flowers']};
  const texture=b=>json.textures.push({source:json.images.push({bufferView:view(b),mimeType:'image/jpeg'})-1})-1;
  const material=(name,maps)=>json.materials.push({name,doubleSided:true,
    pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.94,...(maps&&{baseColorTexture:{index:texture(maps[0])}})},
    ...(maps&&{normalTexture:{index:texture(maps[1]),scale:.48}})})-1;
  const ground=material('Cotton and wool, checked guards',cloth),grey=material('Grey tape',binding),wool=material('Skaistgijos');
  function patch(name,mat,n,m,fn){
    const p=[],f=[],tex=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [v,x,y]=fn(i/n,j/m);
      p.push(...v.toArray());tex.push(x,y);
      const k=j*(n+1)+i;
      if(i<n&&j<m)f.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);
    }
    mesh(name,mat,p,f,tex);
  }
  json.materials[wool].doubleSided=false;
  const N=320,M=140,belt=.013/.77;
  // Integrate each cross-section and re-sample by arc length. A fold consumes
  // cloth instead of scaling the motif up the side of the fold.
  function section(t){
    const width=span(t),points=[],arc=[0],free=max(0,(t-belt)/(1-belt));
    const release=1-exp(-19*free),radius=.114+.058*(1-exp(-8*free))+.058*free;
    let length=0;
    for(let i=0;i<=N;i++){
      const s=i/N-.5,a=s*width/radius;
      const depth=release*(.006*sin(35*s-1.4*t)+.0035*sin(62*s+1.9*t)
        -.029*bell((s+.045-.036*t)/.034)-.014*bell((s-.22+.035*t)/.033)
        -.012*bell((s+.3-.04*t)/.036));
      const p=flat?new V(width*s,0,0):new V((radius+depth)*sin(a),0,(radius*.91+depth)*cos(a));
      if(i){length+=p.distanceTo(points[i-1]);arc.push(length)}
      points.push(p);
    }
    let k=1;
    return Array.from({length:N+1},(_,i)=>{
      const d=length*i/N;
      while(k<N&&arc[k]<d)k++;
      const p=points[k-1].clone().lerp(points[k],(d-arc[k-1])/(arc[k]-arc[k-1])).multiplyScalar(width/length);
      p.y=.77*(1-t);
      return p;
    });
  }
  const sections=Array.from({length:M+1},(_,j)=>section(belt+(1-belt)*j/M));
  const top=section(0);
  function interp(line,u){
    const i=min(N-1,floor(u*N));
    return line[i].clone().lerp(line[i+1],u*N-i);
  }
  function point(u,t,lift=0){
    const q=max(0,M*(t-belt)/(1-belt)),j=min(M-1,floor(q));
    const p=t<belt?interp(top,u).lerp(interp(sections[0],u),t/belt):
      interp(sections[j],u).lerp(interp(sections[j+1],u),q-j);
    if(lift){
      const i=min(N-1,max(1,round(u*N))),line=sections[j];
      const edge=line[i+1].clone().sub(line[i-1]);
      p.addScaledVector(new V(-edge.z,0,edge.x).normalize(),lift);
    }
    return p;
  }
  patch('Apron face',ground,N,M,(u,v)=>{
    const t=mix(belt,1,v);
    return [point(u,t),.5+(u-.5)*span(t)/.028,t];
  });
  patch('Hem return (inferred)',ground,N,3,(u,v)=>[point(u,1-.009*v,-.0009*v),.5+(u-.5)*span(1-.009*v)/.028,1-.009*v]);
  const waist=(u,t)=>point(u,t*belt,.00085*sin(t*PI));
  patch('Grey binding, 51 cm',grey,N,8,(u,t)=>[waist(u,t),u*21,t*.25]);
  for(const [i,flower] of flowers.entries()){
    const pos=[],faces=[],col=[],row=floor(i/3),cy=rows[row],cx=flowerU(i);
    // Low barrel-shaped floats with ends sunk into the ground.
    draft(flower,(left,right,y,r,shade,dot)=>{
      const t=cy+y*.000413/.77;
      if(t-r*.00054<=belt) return;
      const x0=min(left,right),x1=max(left,right),k=pos.length/3;
      const intensity=.92+.14*random();
      for(let j=0;j<=4;j++)for(let a=0;a<=4;a++){
        const s=j/4,x=mix(x0,x1,s),offset=(a-2)/2*(dot?.45+.55*sin(PI*s):.8+.2*sin(PI*s));
        const v=t+(offset*r+.28*sin(j*1.7+x0))*.00041/.77;
        const h=.00036+.00078*sin(PI*a/4)**.72*sin(PI*s)**.37;
        pos.push(...point(cx+x*.000404/span(v),v,h).toArray());
        for(const c of shade)col.push(c*intensity*(.73+.27*sin(PI*a/4)));
        if(j<4&&a<4){
          const z=k+5*j+a;faces.push(z,z+1,z+5,z+5,z+1,z+6);
        }
      }
    });
    mesh('Flower '+(i+1)+' / '+flower[6],wool,pos,faces,[],col);
  }
  // One continuous strip per end, sharing all waist seam vertices. The
  // paths cross above/below the knot, then turn back to hang freely.
  for(const end of [0,1]){
    const sign=end?1:-1;
    const loose=end?[[277,12,0],[303,42,0],[312,106,0],[339,159,0],[370,194,0]]:
      [[271,15,0],[280,51,0],[298,143,0],[311,205,0],[326,255,0]];
    const tied=[[78,7,-78],[53,7,-94],[24,7,-106],[12,8,-110],[0,end?14:2,-116],
      [-10,9,-122],[-13,end?3:18,-124],[-20,end?5:30,-125],
      ...(end?[[-32,17,-124],[-43,55,-131],[-60,93,-134],[-61,108,-135]]:
        [[-28,64,-128],[-47,118,-139],[-44,169,-146]])];
    const path=[waist(end,.5),...(flat?loose:tied).map(([x,y,z])=>new V(sign*x/1000,.77-y/1000,z/1000))];
    const curve=new CatmullRomCurve3(path),steps=20*(path.length-1);
    let axis=new V(0,-1,0),length=0;
    const frames=[];
    for(let j=0;j<=steps;j++){
      const t=j/steps,p=curve.getPoint(t),dir=curve.getTangent(t);
      axis=axis.clone().addScaledVector(dir,-axis.dot(dir)).normalize();
      const roll=flat?sin(9*t)*1.13:2.9*t*t+.31*sin(t*10);
      const side=axis.clone().applyAxisAngle(dir,roll),out=dir.clone().cross(side);
      if(j)length+=p.distanceTo(frames[j-1].p);
      frames.push({p,side,out,length});
    }
    patch('Continuous tie '+end,grey,8,steps,(u,t)=>{
      if(!t)return [waist(end,u),u*.5,0];
      const {p,side,out,length}=frames[round(t*steps)];
      const w=.013-(flat?0:.005*bell((t-.4)/.16));
      return [p.clone().addScaledVector(side,(u-.5)*w).addScaledVector(out,.00065*cos(u*tau+.3*sin(length*32))),u*.5,length*18];
    });
  }
  const bytes=encode();
  console.log({flat,bytes:bytes.length});
  await writeFile('public/assets/models/lem_ad_7241_1'+(flat?'_flat':'')+'.glb',bytes);
}
