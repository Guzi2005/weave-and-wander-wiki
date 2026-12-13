// Run with Node from the Wiki root after importing the rigged game export.
// Retain the mannequin, bind matrices, facial animation and locomotion clips.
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
  construct(grid,tube,oval,points);
  // Compact away the armhole cut-outs and duplicate seam allowances.
  if(name==='UkrShirt'){
    const used=[...new Set(indices)].sort((a,b)=>a-b),ids=new Map(used.map((k,i)=>[k,i]));
    bodyCount=used.filter(k=>k<145*145).length;
    for(let i=0;i<indices.length;i++)indices[i]=ids.get(indices[i]);
    for(const [arr,size] of [[points,3],[uv,2],[joint,4],[weight,4],[tints,1],[loose,3]]){
      used.forEach((k,i)=>{for(let j=0;j<size;j++)arr[i*size+j]=arr[k*size+j]});
      arr.length=used.length*size;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();
  const n=g.attributes.normal,count=n.count;
  const rgb=new Float32Array(count*3);
  tints.forEach(([color,tone],i)=>{
    const facing=abs(-.38*n.getX(i)+.54*n.getY(i)+.75*n.getZ(i));
    const shade=name==='UkrShirt'&&i<bodyCount
      ? lerp(.76+.21*abs(cos(tau*uv[2*i]+.35)),.63+.42*facing,smooth(points[3*i+1],1.58,1.75))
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
}

// The two banks of three pressed tucks share the skirt surface with the
// warp stripes. Each has a rounded fold, shadowed return and a flat gap.
let bodyCount;
const loose=[];
const tucks=[.655,.678,.701,.787,.810,.833];
function hemWeights(a,v){
  const hem=smooth(v,.29,1),x=sin(a)**2,waist=1-smooth(v,.09,.29);
  return {Spine:waist,Hips:1-hem-waist,[cos(a)>0?'HemFront':'HemBack']:hem*(1-x),[sin(a)>0?'HemR':'HemL']:hem*x};
}
function skirt(a,v){
  const spread=pow(v,.736)*smooth(v,0,.097);
  const wave=sin(19*a+.38*v)+.34*sin(37*a-.3*v);
  const gather=(.008+.012*(1-v))*wave;
  let fold=0,tone=1;
  for(const line of tucks){
    const d=(v-line)/.004;
    fold+=.005*exp(-d*d)-.002*exp(-((d-1)**2));
    tone+=.22*exp(-d*d)-.29*exp(-((d-1)**2));
  }
  const r=gather*smooth(v,0,.089)+fold;
  return [(.207+.414*spread+r)*sin(a),1.5-1.109*v+.012*v*cos(a*5),(.176+.245*spread+r)*cos(a),tone];
}
make('UkrOverskirtWoven',grid=>{
  const motifs=JSON.parse(readFileSync('public/assets/motifs/manifest.json','utf8'));
  const {repeat_count:repeats,sequence,base_color}=motifs.entries.find(e=>e.id==='stripe-overskirt').parameters;
  const lines=[...sequence].sort((a,b)=>a.u0-b.u0);
  // Concentrate longitudinal samples at the six returns, keeping the
  // unpressed cloth and its UV drawing light enough for the gallery.
  const rows=Array.from({length:65},(_,i)=>i/64).filter(v=>tucks.every(t=>abs(v-t)>.009));
  for(const line of tucks)for(let i=-3;i<=3;i++)rows.push(line+i*.003);
  rows.sort((a,b)=>a-b);
  const bands=[];
  let last=0;
  for(const line of lines){
    if(line.u0>last)bands.push([last,line.u0,base_color]);
    bands.push([line.u0,line.u1,line.color]);
    last=line.u1;
  }
  bands.push([last,1/repeats,base_color]);
  for(let i=0;i<repeats;i++){
    for(const [left,right,ink] of bands){
      const color='#'+ink.slice(0,6);
      const steps=Math.ceil((right-left)*repeats*6);
      grid(steps,rows.length-1,(u,row)=>{
        const v=rows[Math.round(row*(rows.length-1))];
        const s=i/repeats+lerp(left,right,u),a=s*tau;
        const [x,y,z,tone]=skirt(a,v);
        return [x,y,z,color,tone*(ink===base_color?1.28:1.08),hemWeights(a,v),s,v];
      });
    }
  }
});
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

// Interpolate the main fullness and gather the blouse into the waist and cuffs.
function profile(rows,v){
  const i=Math.min(rows.length-2,Math.floor(v*(rows.length-1)));
  const t=v*(rows.length-1)-i;
  return rows[i].map((b,k)=>{
    const a=rows[Math.max(0,i-1)][k],c=rows[i+1][k],d=rows[Math.min(rows.length-1,i+2)][k];
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  });
}
make('UkrShirt',(grid,tube,oval,body)=>{
  // One straight grain from gathered neckline to ankle. The untied state
  // retains the same stitches and opens the compressed waist folds.
  const torso=[[1.938,.094,.092],[1.889,.17,.132],[1.81,.216,.172],[1.704,.236,.197],[1.605,.224,.187],[1.56,.187,.15],[1.49,.174,.14]];
  const upper=48,rows=144;
  grid(144,rows,(u,t)=>{
    const j=Math.round(t*rows),v=Math.min(1,j/upper),below=Math.max(0,(j-upper)/(rows-upper));
    const [top,w,d]=profile(torso,v),a=u*tau;
    const y=top-1.155*below+.006*below*cos(5*a);
    const fold=pow(.5+.5*cos(17*a+.8*sin(4*v+3*a)),3);
    const r=-.016*fold*(.35+abs(2*v-1))*sin(PI*v)**.4+.006*sin(a*32)*below;
    const gap=.021*sin(PI*Math.min(1,j/22))**.8*exp(-Math.min(u,1-u)*30);
    const x=(w+.283*below+r)*sin(a)+(u<.5?gap:-gap),z=(d+.198*below+r)*cos(a);
    const release=smooth(1.79-y,0,.2);
    const wave=.01*sin(17*a+.6*sin(y*4));
    loose.push(release*((.245+.025*below+wave)*sin(a)-x),0,release*((.196+.023*below+wave)*cos(a)-z));
    return [x,y,z,white,(j<22&&(u===0||u===1)?.68:1)-.085*fold,hemWeights(a,below),u,t];
  },(i,j)=>j>=4&&j<24&&[36,108].some(c=>i>=c-10&&i<c+10),
    k=>k%145===144&&Math.floor(k/145)>=22?k-144:k);
  for(const sign of [-1,1]){
    const side=sign<0?'L':'R';
    const sleeve=[[1.90,.13,.023,.045],[1.855,.18,.068,.091],[1.765,.211,.094,.107],[1.623,.246,.112,.111],[1.475,.282,.12,.119],[1.355,.304,.121,.12],[1.287,.31,.096,.103],[1.245,.31,.069,.073]];
    // Walk the rectangular armhole perimeter, sharing all 80 boundary
    // vertices with the sleeve head, including the underarm.
    function seam(i){
      const n=(i+10)%80,c=sign>0?36:108;
      const col=n<20?-10+n:n<40?10:n<60?50-n:-10;
      const row=n<20?4:n<40?n-16:n<60?24:84-n;
      return row*145+c+sign*col;
    }
    grid(80,56,(u,v)=>{
      const [y,x,w,d]=profile(sleeve,v),a=tau*u;
      const fold=(.5+.5*sin(11*a+2.6*v+sin(3*a)))**3;
      const gather=.026*fold*smooth(v,.39,.94);
      const shoulder=smooth(y,1.71,1.884),elbow=1-smooth(y,1.42,1.61);
      const k=seam(Math.round(80*u))*3;
      const blend=smooth(v,0,.27);
      loose.push(0,0,0);
      return [lerp(body[k],sign*(x+(w-gather)*sin(a)),blend),
        lerp(body[k+1],y,blend),lerp(body[k+2],.028*v+(d-gather)*cos(a),blend),white,1-.14*fold*v,
        {Spine:shoulder,['UpperArm'+side]:1-shoulder-elbow,['Forearm'+side]:elbow},u,v];
    },null,(k,start)=>k<81?seam(k):start+k-(k%81===80?80:0),sign<0);
  }
});
const shirt=doc.meshes[doc.nodes.find(n=>n.name==='UkrShirt').mesh];
const delta=new T.Float32BufferAttribute(loose,3);
const bounds=new T.Box3().setFromBufferAttribute(delta);
shirt.primitives[0].targets=[{POSITION:attribute(delta.array,'VEC3',5126,delta.count,{min:bounds.min.toArray(),max:bounds.max.toArray()})}];
shirt.weights=[0];
shirt.extras={targetNames:['Unbelted']};
doc.nodes.find(n=>n.name==='UkrShirt').extras={bodyCount};
make('UkrCuffs',grid=>{
  for(const side of [-1,1])grid(48,10,(u,v)=>{
    const r=.075+.005*sin(PI*v);
    return [side*(.31+r*sin(tau*u)),1.258-.076*v,.028+r*cos(tau*u),white,1,{[side<0?'ForearmL':'ForearmR']:1}];
  });
});

make('UkrNeckBow',(grid,tube,oval)=>{
  for(const s of [-1,1]){
    tube([[0,1.88,.156],[s*.058,1.897,.161],[s*.071,1.866,.165],[s*.043,1.857,.174],[0,1.88,.174]],.008,wine);
    tube([[s*.006,1.88,.168],[s*.017,1.81,.195],[s*.029,1.73,.216],[s*.034,1.637+s*.024,.217]],.009,wine);
  }
  oval(0,1.88,.177,.017,.015,.012,wine);
});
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
const tmp=mkdtempSync(join(tmpdir(),'ukr-rig-'));
const source=join(tmp,'model.glb');
try{
  doc.buffers[0].byteLength=offset;
  writeGLB(source,doc,Buffer.concat(chunks));
  const all=doc.nodes.filter(n=>n.mesh!==undefined).map(n=>n.name);
  for(const [id,pattern] of Object.entries({
    ensemble:/.*/,undershirt_001:/^Ukr(Shirt|Cuffs|NeckBow)/,
    overskirt_001:/^UkrOverskirt/,apron_001:/^UkrApron/,sash_001:/^Ukr(Sash|Tassel)/,beads_001:/^UkrBeads/
  })){
    if(id==='undershirt_001'){
      shirt.weights=[1];
      writeGLB(source,doc,Buffer.concat(chunks));
    }
    console.log(id,extractSubModel(source,file(id),new Set(all.filter(name=>pattern.test(name)))));
  }
}finally{rmSync(source,{force:true});rmdirSync(tmp);}
