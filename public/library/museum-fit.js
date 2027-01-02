import {cutWaist,clearSeat,gradeSkirt,hangingSkirt} from './doll-skirt.js';
import {fitSamLayer,samWaist} from './sam-fit.js';
import {samShirt} from './sam-shirt.js';
import {wovenSurface} from '../experience/skirt-weave.js';
import {createSkirtRig} from '../experience/skirt-rig.js';
import {prepareCutDoll,poseCutArm} from '../experience/flat-cut/doll-body.js';
import {fitsBust,bustFile} from '../experience/beads/bust-fit.js';
import {fabric,movingLinen} from './linen-cloth.js';
import {contactFit} from './lem-contact.js';
import * as T from '../vendor/three/build/three.module.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {createForm} from '../experience/flat-cut/mannequin.js';
const {max,min,abs,sin,cos,hypot,sign}=Math;
const clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>clamp(t)**2*(3-2*clamp(t));

// Source waist, shoulder and vertical origin in metres. Individual garments
// share their ensemble's coordinate system, including the original belt knot.
export function block(name){
  if(!name)return;
  if(name==='mosuo_insole_001')return [0,0,0,'sole'];
  if(name.startsWith('sam_eo_23_'))return [.93,1.337,0];
  if(name.startsWith('eiv_15332_'))return [.65405,1.0274,0,'polissia'];
  if(name.startsWith('lem_ad_7241_'))return [.87,1.263,({1:.1,2:.743,3:0,4:.728})[name.at(-1)]||0];
  if(name.startsWith('lem_pad_1079_'))return [.94,1.34,name.endsWith('_2')?.268:0];
  if(/^lem_ad_(1062|1246|1045|1065|1138)$/.test(name)||name==='bm78875'){
    const waist=({lem_ad_1062:.95,lem_ad_1138:.90,bm78875:.94})[name]||.80;
    return [waist,waist+.4,0];
  }
  if(['fur_hat_nicolae','bkm_gek_4217'].includes(name))return [0,0,0,'hat'];
  if(name==='lem_ad_631')return [0,.40,0,'band'];
}
export function formChoices(name){
  if(!block(name))return '';
  return '<div class="museum-fit" role="group" aria-label="试穿体型">'+
    [['source','原尺寸'],['female','成人'],['child','10 岁儿童'],['doll','本站小人']].map(([id,label])=>
      '<button type="button" data-fit-form="'+id+'" aria-pressed="'+(id==='source')+'">'+label+'</button>').join('')+
    (name.endsWith('_necklace')?
      '<button type="button" data-sam-bust hidden aria-pressed="false">白色胸台</button>':'')+
    '<span role="status"></span></div>';
}

// Build front/back contact surfaces from the posed mannequin in world space.
// Keep the armholes open, and project whole cells together to avoid welding
// the shirt, lining and vest to the same depth at the bust.
function chestCollider(model,shape,W,S){
  const skin=model.getObjectByName('DressForm'),v=new T.Vector3(),n=52,h=48,step=2*shape.S/n;
  const bottom=.66*W;
  const grid=new Float32Array(n*h*2).fill(-Infinity);
  const visit=(x,y,z,fn)=>{
    const column=Math.floor(x/step+n/2),row=Math.floor((y-bottom)/(S-bottom)*h);
    if(column<1||column>=n-2||row<1||row>=h-2)return;
    const a=column+n*(row+(z<0?h:0));
    for(const k of [a,a+1,a+n,a+n+1])fn(k);
  };
  for(let i=0;i<skin.geometry.attributes.position.count;i++){
    skin.getVertexPosition(i,v);
    visit(v.x,v.y,v.z-.02,k=>grid[k]=max(grid[k],abs(v.z-.02)));
  }
  // Fill the gaps between samples. Relax only away from contacts.
  for(let pass=0;pass<7;pass++){
    const prev=grid.slice();
    for(let k=n;k<grid.length-n;k++){
      if(k%n===0||k%n===n-1||Math.floor(k/n)%h===0||Math.floor(k/n)%h===h-1)continue;
      grid[k]=max(grid[k],max(prev[k-1],prev[k+1],prev[k-n],prev[k+n])-step*.34);
    }
  }
  return items=>{
    const gap=new Float32Array(grid.length),all=[];
    for(const {o} of items){
      if(/Fall|Scallop|Collar|Wrist|EyeFastener|Shirt_Sleeve/.test(o.name))continue;
      const p=o.geometry.attributes.position.array;
      for(let i=0;i<p.length;i+=3){
        const x=p[i],y=p[i+1],z=p[i+2]-.02;
        if(abs(z)<.001||y<=bottom||y>S-shape.H*.016)continue;
        const e=smooth((y-bottom)/(.05*shape.H))*smooth((S-y-.016*shape.H)/(.045*shape.H));
        if(abs(z)>.035)visit(x,y,z,k=>{gap[k]=max(gap[k],e*(grid[k]+.006-abs(z)))});
        all.push([p,i,x,y,z]);
      }
    }
    for(let step=0;step<16;step++)for(let k=n;k<gap.length-n;k++){
      if(k%n&&k%n!==n-1)gap[k]=max(gap[k],.244*(gap[k-1]+gap[k+1]+gap[k-n]+gap[k+n]));
    }
    // Continuous interpolation keeps narrow piping and shell in register.
    for(let pass=0;pass<5;pass++){
      const a=gap.slice();
      for(let k=n;k<gap.length-n;k++)gap[k]=.5*a[k]+.125*(a[k-1]+a[k+1]+a[k+n]+a[k-n]);
    }
    for(const [p,i,x,y,z] of all){
      const u=x/step+n/2,v=(y-bottom)/(S-bottom)*h;
      if(u<0||u>=n-1||v<0||v>=h-1)continue;
      const k=(u|0)+n*((v|0)+(z<0?h:0)),a=u%1,b=v%1;
      const d=mix(mix(gap[k],gap[k+1],a),mix(gap[k+n],gap[k+n+1],a),b);
      p[i+2]+=sign(z)*smooth(abs(z)/.042)*d;
    }
  };
}

// Ray-cast in sagittal slices through the posed shoulder. A depth map
// alone cannot resolve the horizontal bridge between front and back.
function shoulderContact(model,shape,S,H){
  const skin=model.getObjectByName('DressForm'),v=new T.Vector3();
  const n=44,m=64,c=S-.076*H,front=shape?.kind==='female'?.037:shape?.kind==='child'?.014:0;
  const side=shape?shape.S:.25;
  const field=new Float32Array(n*m);
  function uv(x,y,z){
    return [abs(x)/side*(n-6),(Math.atan2(z-front,y-c)/Math.PI+.5)*(m-1)];
  }
  function ingest(x,y,z){
    if(y<c||y>S+.018*H||abs(x)<side*.31||abs(x)>side*1.13)return;
    const [u,t]=uv(x,y,z),radius=hypot(y-c,z-front);
    for(let a=max(0,Math.floor(u)-2);a<min(n,u+3);a++){
      for(let b=max(0,Math.floor(t)-2);b<min(m,t+3);b++){
        const k=a*m+b;
        field[k]=max(field[k],radius-H*.0016*hypot(u-a,t-b));
      }
    }
  }
  model.traverse(o=>{
    if(shape?o!==skin:!o.isMesh||!/^Neck$|^PreviewArm[LR]$/.test(o.name))return;
    for(let i=0;i<o.geometry.attributes.position.count;i++){
      o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);
      ingest(v.x,v.y,v.z);
    }
  });
  for(let pass=0;pass<14;pass++){
    const old=field.slice();
    for(let i=m;i<old.length-m;i++){
      if(i%m===0||i%m===m-1)continue;
      field[i]=max(field[i],max(old[i-1],old[i+1],old[i-m],old[i+m])-.0028*H);
    }
  }
  for(let pass=0;pass<7;pass++){
    const old=field.slice();
    for(let k=m;k<field.length-m;k++)field[k]=.48*old[k]+.13*(old[k-1]+old[k+1]+old[k-m]+old[k+m]);
  }
  return p=>{
    for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2];
      if(y<=c||abs(x)>side*1.08)continue;
      const [u,t]=uv(x,y,z),j=(u|0)*m+(t|0);
      const r=mix(mix(field[j],field[j+1],t%1),mix(field[j+m],field[j+m+1],t%1),u%1);
      const d=hypot(y-c,z-front);
      const w=smooth((y-c)/(.029*H))*smooth((abs(x)/side-.06)/.21);
      const amount=w*.82*max(0,r+H*.008-d)/max(.0001,d);
      p[i+1]+=(y-c)*amount;p[i+2]+=(z-front)*amount;
    }
  };
}

// Cover only the gaps left by the selected garment. The cut editor's
// original neck, torso, shoulder sections and arm weights stay intact.
function dressBase(model,asset){
  const sam=asset.startsWith('sam_eo_23_');
  const skirt=asset.endsWith('_skirt')||asset.endsWith('_set')||asset==='lem_ad_7241_3'||asset==='lem_pad_1079_1'||
    /^(bm78875|lem_ad_(1062|1246|1045|1065|1138))$/.test(asset);
  const bodice=asset.endsWith('_vest')||asset.endsWith('_set')||/^lem_ad_7241_[24]$/.test(asset);
  model.traverse(o=>{if(o.isMesh&&/ClosedEye/.test(o.name))o.visible=false;});
  // A plain support garment stops at the actual waist of the item.
  const waist=sam?samWaist:cutWaist;
  function lining(name,rows,color){
    const points=rows.map(([y,r])=>new T.Vector2(r,y));
    const geo=new T.LatheGeometry(points,64);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const [,rx,rz,z=0]=rows[i%rows.length];
      p.setZ(i,p.getZ(i)*rz/rx+z);
    }
    geo.computeVertexNormals();
    const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:1,side:T.DoubleSide}));
    cloth.name=name;model.add(cloth);
  }
  if(!skirt){
    const apron=asset.endsWith('_apron')||asset==='lem_ad_7241_1'||asset==='lem_pad_1079_2';
    const hem=apron?(sam?.61:.395):.43;
    if(asset==='lem_ad_7241_4'){
      lining('TryOnSkirt',[[.23,hem,.31],[.82,.32,.24],[1.086,.297,.226,.018],[1.236,.278,.208,.018],[1.295,.253,.172,.009]],0x888477);
    }else lining('TryOnSkirt',[[.23,hem,apron&&sam?.351:.31],[.82,apron&&sam?.457:.33,apron&&sam?.285:.256],[1.19,.29,.225,.018],
      [1.31,.28,.22,.018],[1.42,.248,.183,.015],[waist,.197,.151]],0x888477);
  }
  if(!bodice){
    lining('TryOnTop',[[waist-.016,.192,.144],[1.59,.201,.148],[1.71,.205,.149],
      [1.79,.206,.148],[1.837,.19,.14],[1.883,.158,.123],[1.919,.13,.107],[1.935,.116,.099]],0xeee5d5);
  }
}

async function body(kind,signal,relax,asset,redraw){
  const doll=kind==='doll';
  const res=await fetch(doll?'/experience/profile-granddaughter.glb':'/experience/flat-cut/forms.bin?v=school10',{signal});
  if(!res.ok)throw Error('form');
  const buffer=await res.arrayBuffer();
  const heads=!doll&&await fetch('/experience/flat-cut/portrait/heads.bin',{signal})
    .then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  const model=doll?(await new GLTFLoader().parseAsync(buffer,'')).scene:createForm(buffer,kind,heads,redraw);
  if(doll){
    prepareCutDoll(model);
    dressBase(model,asset);
    for(const side of ['L','R'])poseCutArm(model,side,0,relax?0:5);
  }else{
    const form=model.userData.form;
    form.pose(relax?[0,0]:[15,15]);
  }
  model.updateMatrixWorld(true);
  const bone=id=>model.getObjectByName(id).getWorldPosition(new T.Vector3());
  const shape=model.userData.form;
  const [W,S,H,B,D]=doll?[asset.startsWith('sam_eo_23_')?samWaist:cutWaist,1.936,2.66,.208,.158]:
    [shape.waistY,shape.shoulderY+shape.H*.023,shape.H,shape.dims.waist*.00179,shape.dims.waist*.00144];
  const shoulder=bone('UpperArmR'),elbow=bone('ForearmR'),wrist=bone('HandR');
  const head=bone('Head');
  return {model,W,S,H,B,D,shoulder,elbow,wrist,head,doll,shape,contact:shape&&chestCollider(model,shape,W,S)};
}

// A hanging chain of cross-sections. Integrate in a rotating frame, constrain
// stretch, then project onto the free space between the body and each ring.
// All layers use the same displacement field, keeping seams and floats joined.
export function clothChain(length,clearance){
  const n=14,step=length/n,rows=Array.from({length:n+1},(_,i)=>({x:0,y:-step*i,vx:0,vy:0}));
  let active=0;
  function kick(speed){rows[n].vx+=speed*length;active=2.4;}
  function advance(dt,turn){
    if(abs(turn)>.0001)active=2.4;
    if(active<=0)return false;
    active-=dt;
    const count=max(1,Math.ceil(dt*110)),h=dt/count;
    for(let sub=0;sub<count;sub++){
      for(let i=1;i<=n;i++){
        const p=rows[i];
        p.a=p.x;p.b=p.y;
        p.x+=h*p.vx-max(-.15,min(.15,turn))/count*length*.26*i/n;
        p.y+=h*(p.vy-9.81*h);
      }
      for(let pass=0;pass<7;pass++)for(let i=1;i<=n;i++){
        const a=rows[i-1],p=rows[i],x=p.x-a.x,y=p.y-a.y;
        const k=(1-step/max(.000001,hypot(x,y)))*(i===1?1:.5);
        if(i>1){a.x+=x*k;a.y+=y*k;}
        p.x-=x*k;p.y-=y*k;
        const r=clearance(i/n);p.x=max(-r,min(r,p.x));
      }
      for(let i=1;i<=n;i++){
        const p=rows[i];
        p.vx=(p.x-p.a)*Math.exp(-3.8*h)/max(h,.0001);
        p.vy=(p.y-p.b)*Math.exp(-5*h)/max(h,.0001);
      }
    }
    if(active<=0)for(let i=0;i<=n;i++)Object.assign(rows[i],{x:0,y:-i*step,vx:0,vy:0});
    return true;
  }
  return {kick,advance,rows,step,n};
}

// Recover the developed length from the two matching bound edges, then wind
// it twice around the measured waist. Transport both faces and the free ends
// together. The display GLB is folded into four runs, so X is not arc length.
function unwind(items){
  const [a,b]=items.filter(m=>m.o.name.startsWith('Bound_edge')).map(m=>m.rest);
  if(!a||!b)return;
  const rows=[];
  let length=0;
  for(let i=0;i<a.length;i+=6){
    const x=(a[i]+b[i])/2,z=(a[i+2]+b[i+2])/2,y=(a[i+1]+b[i+1])/2;
    const last=rows.at(-1);
    if(last)length+=hypot(x-last.x,y-last.y,z-last.z);
    rows.push({x,y,z,length});
  }
  for(const item of items){
    const array=item.rest,coords=new Float32Array(array.length);
    const fringe=item.o.name.startsWith('Loose');
    for(let i=0;i<array.length;i+=3){
      const x=array[i],y=array[i+1],z=array[i+2];
      let best=Infinity,index=0;
      if(fringe)index=z>0?rows.length-1:0;
      else for(let j=0;j<rows.length;j++){
        const p=rows[j],d=(p.x-x)**2+(p.z-z)**2;
        if(d<best){best=d;index=j;}
      }
      const r=rows[index],l=rows[max(0,index-1)],h=rows[min(rows.length-1,index+1)];
      const dx=fringe?(index?1:-1):h.x-l.x,dz=fringe?0:h.z-l.z,m=max(1e-7,hypot(dx,dz));
      coords[i]=r.length-length/2+((x-r.x)*dx+(z-r.z)*dz)/m;
      coords[i+1]=y-r.y;
      coords[i+2]=((z-r.z)*dx-(x-r.x)*dz)/m;
    }
    item.strip=coords;
  }
}
// Measure the supporting foot on the posed mesh. The accession shows a
// single hand-held insole. Keep it singular and infer the side only here.
function soleFit({model,H,doll}){
  const v=new T.Vector3(),points=[];
  let ground=Infinity;
  model.traverse(o=>{
    if(!o.isMesh||!o.visible||(!doll&&o.name!=='DressForm'))return;
    for(let i=0;i<o.geometry.attributes.position.count;i++){
      o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);
      if(v.y>.086*H||v.x<=0)continue;
      points.push(v.clone());ground=min(ground,v.y);
    }
  });
  model.add(new T.HemisphereLight(0xfff9ee,0xd4c7b1,2.6));
  const footprint=points.filter(v=>v.y<ground+.038*H);
  if(!footprint.length)throw Error('Missing foot contact');
  const box=new T.Box3().setFromPoints(footprint);
  const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  const length=size.z*1.06,width=size.x*1.07;
  const bands=32,depth=new Float32Array(bands).fill(.006*H);
  const sides=Array.from({length:bands},()=>[Infinity,-Infinity]);
  const bin=z=>clamp((z-center.z)/length+.5)*(bands-1);
  for(const v of footprint){
    const j=Math.round(bin(v.z));
    depth[j]=min(depth[j],v.y-ground);
    sides[j][0]=min(sides[j][0],v.x);sides[j][1]=max(sides[j][1],v.x);
  }
  const centers=sides.map((pair,i)=>{
    const near=sides.slice(max(0,i-3),i+4).filter(a=>a[1]>a[0]);
    return near.length?near.reduce((n,a)=>n+(a[0]+a[1])*.5,0)/near.length:center.x;
  });
  const slope=(centers[26]-centers[5])/21;
  for(let i=0;i<bands;i++)centers[i]=center.x+slope*(i-15.5);
  // Limit the relaxed sole to the underside of the posed foot.
  for(let pass=0;pass<14;pass++){
    const d=depth.slice();
    for(let i=1;i<bands-1;i++)depth[i]=min(d[i],(d[i-1]+d[i+1])*.5+.00012*H);
  }
  return p=>{
    for(let i=0;i<p.length;i+=3){
      // Long axis of the handheld GLB, wider end forward.
      const x=p[i],y=p[i+1],z=p[i+2];
      p[i]=center.x+(-.46419*x+.88574*y-.85464)*width/.125;
      p[i+2]=center.z+(.88574*x+.46419*y-.8538)*length/.325;
      const u=bin(p[i+2]),j=min(bands-2,u|0);
      p[i]+=mix(centers[j],centers[j+1],u-j)-center.x;
      p[i+1]=ground+mix(depth[j],depth[j+1],u-j)+(z-.065)*length/.325;
    }
  };
}

function wind(p,strip,form){
  const {B,D,W,doll}=form,rx=B*1.07,rz=D*1.06,scale=B/.123;
  // Hanging length follows waist height, independent of waist girth.
  const drop=min(scale,W/.93);
  const offset=doll?0:form.shape.kind==='child'?.032:.057;
  for(let i=0;i<p.length;i+=3){
    const s=strip[i],v=strip[i+1]*scale,z=strip[i+2]*scale;
    const q=clamp(abs(s)/.74),a=2*Math.PI*q*sign(s),w=(abs(s)-.74)*drop;
    if(w<=0){
      p[i]=(rx+z)*sin(a);p[i+1]=W+v+.008*scale*s;p[i+2]=offset+(rz+z+.003*s)*cos(a);
    }else{
      const t=smooth(w/(.075*drop));
      p[i]=sign(s)*(.054*scale+v)*t;p[i+1]=W+v*(1-t)-w;
      p[i+2]=offset+rz+z+.003*sign(s)+scale*(.06*t+.052*sin(w/drop*3));
    }
  }
}

function place(p,name,source,form,uv){
  const [waist,shoulder,origin,type]=source;
  const {W,S,H,B,D,shape,doll,wrist,elbow}=form;
  const sleeve=/^Shirt_(Sleeve|Wrist|EyeFastener)/.test(name);
  const yAt=y=>y<waist?W+(y-waist)*(W-H*.052)/(polissia?.87:waist):W+(y-waist)*(S-W)/(shoulder-waist);
  const polissia=type==='polissia';
  const tailored=waist===.87||polissia;
  const vest=tailored&&(origin===.743||name.startsWith('Vest_'));
  const width=B/(polissia?.121:.118),depth=D/.094;
  const topRadius=doll?.25:shape.S;
  const line=doll?0:shape.profile[Math.round(W/H*100)].z;
  const axis=y=>{
    if(doll)return 0;
    const r=clamp((y-W)/(S-W)),i=100*max(.46,min(.81,y/H));
    const z=mix(shape.profile[i|0].z,shape.profile[(i|0)+1].z,i%1);
    return mix(line,z,y<W?smooth((W-y)/(.085*H)):smooth(r));
  };
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1]+origin,z=p[i+2],s=sign(x);
    if(type==='hat'){
      const k=doll?3.21:shape.kind==='child'?.92:1;
      p[i]=x*k;p[i+1]=H+(y-.074)*k;p[i+2]=form.head.z+z*k;continue;
    }
    if(type==='band'){
      const a=x/.105;p[i]=(B+.012+z*.075)*sin(a);p[i+1]=W+y*.12;p[i+2]=(D+.012+z*.075)*cos(a);continue;
    }
    const t=smooth((y-waist)/(shoulder-waist)),level=yAt(y);
    const sx=mix(width,doll?1.66:shape.S/.148,t);
    const sz=mix(depth,doll?2:shape.dims.bust/75,t);
    const at=clamp((level-W)/(S-W));
    const cz0=tailored?axis(level):doll?0:mix(shape.kind==='child'?.032:.057,.012,smooth(at));
    let X=x*sx,Z=cz0+z*sz,Y=level;
    // Grade the bridge across the shoulder separately from the underarm
    // circumference. The outer strap must turn *over* the shoulder joint.
    if(polissia&&!vest&&level<=W){
      // Use the same centre line below the seat. Do not follow the hollow
      // behind the knees or let the chest projector push the whole skirt.
      const flare=doll?1-.10*smooth((W-level)/(.16*H)):1;
      X=x*B/.132*flare*(doll?1.03:1);
      Z=line+z*D/.101*flare;
      p[i]=X;p[i+1]=Y;p[i+2]=Z;continue;
    }
    if(vest){
      const bridge=smooth((at-.55)/.40);
      const outer=polissia?.15875:.1875;
      const side=(doll?.206:shape.S*1.01)/outer;
      X=x*mix(mix(width*(polissia?1:.845),topRadius/(polissia?.15:.159),smooth(at*1.7)),side,bridge);
      Z=cz0+z*mix(depth*(polissia?1.05:.97),doll?1.78:shape.dims.bust/(polissia?77:84),t);
      const a=abs(X);
      const u=clamp(a/topRadius);
      const r=max(.06,a)*100;
      const cap=doll?1.947-.123*u*u:
        mix(shape.shoulderAt(Math.floor(r)*.01),shape.shoulderAt(Math.ceil(r)*.01),r%1);
      const seamSlope=polissia?.033:.0213;
      const fall=seamSlope*clamp((abs(x)-(polissia?.064:.135))/(outer-(polissia?.064:.135)));
      const seat=cap+.004*H+(origin===0&&!polissia?.005*H:0);
      if(cap>W)Y+=(seat-S+fall*(S-W)/(shoulder-waist))*bridge;
    }
    const along=name.startsWith('Shirt_Sleeve')&&uv?uv[2*(i/3)+1]:1;
    if(sleeve&&doll&&!name.startsWith('Shirt_Sleeve')){
      // Continue the last gathered ring along the forearm through the cuff.
      const t=clamp((.717-y)/.043),dx=abs(x)-.266-.003*t;
      p[i]=s*(.430+.012*t+dx*2.51);
      p[i+1]=1.275+(y-.717)*1.46+dx*.34;
      p[i+2]=.031+(z-.116-.016*t)*2.51;
      continue;
    }
    if(sleeve&&along>.001){
      // The cuff joins above the wrist bone. Map distances along the sleeve,
      // including the cloth folded back over the cuff, without clipping Y.
      const u=clamp((1.219-y)/.502),v=smooth((u-.09)/.43)*smooth(along/.25);
      const a=clamp((u-.52)/.48),b=clamp(u/.52);
      const f=mix(sx,doll?1.60:shape.armRadius/.047,smooth(u/.50));
      const cx=mix(mix(form.shoulder.x,elbow.x-(doll?.022:0),b),wrist.x,a);
      const cy=mix(mix(S-.030*f,elbow.y,b),wrist.y+.035*f,a);
      const cz=mix(mix(form.shoulder.z,elbow.z,b),wrist.z,a);
      const dx=abs(x)-.193-.073*u-.026*sin(u*Math.PI),dz=z-(doll?.124*smooth((u-.2)/.8)*u:.116*smooth((u-.37)/.63));
      // Preserve clearance over the pattern editor's wrist section.
      const bandScale=(.065+.008)/.0334;
      const aroundBand=clamp((.064-hypot(dx,dz))/.027);
      const across=doll?mix(f,bandScale,aroundBand*smooth((u-.84)/.16)):f;
      X=mix(X,s*(cx+dx*across),v);
      Y=mix(Y,cy+(min(0,y-.717)+dx*.155)*f,v);
      Z=mix(Z,cz+dz*across,v);
    }else if(shape&&level<S&&level>W*.35){
      const ix=level/H*100,i0=ix|0,lower=shape.profile[i0],upper=shape.profile[i0+1];
      const r=lower&&upper&&{rx:mix(lower.rx,upper.rx,ix-i0),rz:mix(lower.rz,upper.rz,ix-i0)};
      if(r){
        const q=hypot(X/r.rx,(Z-cz0)/r.rz);
        // A compliant contact corrects the local clearance without collapsing
        // every overlapping layer onto the same skin surface.
        const w=smooth((level/W-.35)/.35)*(1-smooth((level-W)/(S-W)));
        if(q>.09&&q<1.23){
          const fit=tailored?(vest?1.035:1.005):1.17;
          const f=1+w*max(0,(fit-q)*(tailored?.91:.74)/q);
          X*=f;Z=cz0+(Z-cz0)*f;
        }
      }
    }
    if(shape&&/^Shirt_(Front|Back|Sleeve)/.test(name)&&y>1.11&&abs(X)>.035){
      const skin=shape.shoulderAt(X);
      if(skin>0){
        const gap=max(0,skin+.006*H-(S-.044*(S-W)/.393));
        Y+=gap*smooth((y-1.11)/.102)*smooth((abs(X)-.035)/.06)*(1-smooth(abs(Z)/.16));
      }
    }
    p[i]=X;p[i+1]=Y;p[i+2]=Z;
  }
}

// Transform the posed layers to shoulder/waist coordinates. Re-solve
// sleeve contacts after fitting: changes of pitch and bust alter the opening.
// Remove overextended edges after projection onto a smaller limb. The
// correction is limited to the local yarn directions, not a surface blur.
function relaxSleeve(p,scale){
  const width=145;
  const edge=(a,b,limit)=>{
    const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2];
    const d=x*x+y*y+z*z;
    if(d<=limit*limit)return;
    const f=.5*(1-limit/Math.sqrt(d));
    p[a]-=x*f;p[a+1]-=y*f;p[a+2]-=z*f;
    p[b]+=x*f;p[b+1]+=y*f;p[b+2]+=z*f;
  };
  for(let pass=0;pass<10;pass++)for(let j=1;j<104;j++){
    for(let i=0;i<144;i++){
      const a=3*(j*width+i);
      edge(a,a+(i<143?3:-429),.005*scale);
      if(j<103)edge(a,a+width*3,.008*scale);
    }
    const start=3*j*width;
    p.copyWithin(start+432,start,start+3);
  }
}

// Restore coincident seam points after the two charts are projected in
// different directions (sleeve around the limb, shirt against the chest).
function sewArmholes(items){
  const pieces=new Map(items.map(({o})=>[o.name,o.geometry.attributes.position.array]));
  for(const side of ['L','R']){
    const p=pieces.get('Shirt_Sleeve_'+side);
    if(!p)continue;
    for(let i=0;i<=144;i++){
      const body=pieces.get('Shirt_'+(i<=72?'Front_':'Back_')+side);
      const j=(1+cos(i*Math.PI/72))*.5*(.223/.53)*52;
      const a=((j|0)*37+36)*3;
      for(let c=0;c<3;c++){
        const target=mix(body[a+c],body[a+111+c],j%1);
        const change=target-p[i*3+c];
        for(let row=0;row<21;row++)p[(row*145+i)*3+c]+=change*smooth(1-row/21);
      }
    }
  }
}

// Sweep the actual posed skin in horizontal slices. Include the elbow,
// where a cylinder between two joint origins misses the inside of the arm.
// LEM 7241 has 104 rings between the sewn armscye and the gathers.
// Grade their centres to the sloping cut doll arm, retaining the sewn cap.
function drapeCutSleeve(p,side){
  const stations=[[0,.183,1.765,.006],[20,.225,1.70,.006],[40,.281,1.58,.009],
    [56,.325,1.50,.016],[74,.385,1.394,.022],[90,.416,1.32,.029],[104,.430,1.275,.031]];
  let k=1;
  for(let j=1;j<=104;j++){
    if(j>stations[k][0])k++;
    const a=stations[k-1],b=stations[k],t=(j-a[0])/(b[0]-a[0]);
    const at=i=>mix(a[i],b[i],t);
    const blend=smooth(j/25),gather=smooth((j-93)/11);
    for(let i=0;i<=144;i++){
      const u=i*Math.PI/72,o=3*(145*j+i);
      const radius=mix(.109+.013*sin(j*.036)+.006*sin(14*u+.039*j),.0334*2.51,gather);
      const dx=-radius*cos(u);
      p[o]=mix(p[o],side*(at(1)+dx),blend);
      p[o+1]=mix(p[o+1],at(2)+dx*mix(.36,.31,gather),blend);
      p[o+2]=mix(p[o+2],at(3)+radius*sin(u),blend);
    }
  }
}

function armContact({model,shape,H,S,elbow,wrist}){
  const skin=model.getObjectByName('DressForm');
  if(!shape)return null;
  const rows=72,step=(S-wrist.y)/rows;
  const bins=Array.from({length:rows},()=>[Infinity,-Infinity,Infinity,-Infinity]);
  const point=new T.Vector3();
  for(let i=0;i<skin.geometry.attributes.position.count;i++){
    skin.getVertexPosition(i,point);
    const {x,y,z}=point;
    if(y<wrist.y||y>S)continue;
    const t=clamp((S-y)/(S-elbow.y));
    if(x<shape.S*(.76+.31*t))continue;
    const j=Math.round((S-y)/step);
    for(let a=max(0,j-3);a<=min(rows-1,j+3);a++){
      const b=bins[a];
      b[0]=min(b[0],x);b[1]=max(b[1],x);
      b[2]=min(b[2],z);b[3]=max(b[3],z);
    }
  }
  const bands=bins.map(([l,r,b,f])=>[(l+r)/2,(f+b)/2,(r-l)*.54+.005*H,(f-b)*.55+.005*H]);
  for(let pass=0;pass<6;pass++){
    const before=bands.map(row=>row.slice());
    for(let i=1;i<rows-1;i++){
      if(![i-1,i,i+1].every(j=>before[j][2]>0))continue;
      for(let c=0;c<4;c++)bands[i][c]=.4*before[i][c]+.3*(before[i-1][c]+before[i+1][c]);
    }
  }
  return (p,name)=>{
    if(!/^Shirt_(Front|Back|Sleeve|Wrist|EyeFastener)/.test(name))return;
    for(let k=0;k<p.length;k+=3){
      const x=abs(p[k]),y=p[k+1],z=p[k+2],j=clamp((S-y)/(S-wrist.y))*(rows-1);
      if(x<.56*shape.S||y<wrist.y||y>S)continue;
      const a=bands[j|0],b=bands[min(rows-1,(j|0)+1)],t=j%1;
      if(a[2]<=0||b[2]<=0)continue;
      const cx=mix(a[0],b[0],t),cz=mix(a[1],b[1],t);
      const rx=mix(a[2],b[2],t),rz=mix(a[3],b[3],t);
      const dx=x-cx,dz=z-cz,d=hypot(dx/rx,dz/rz);
      if(d>=1||d<.001)continue;
      const f=(1/d-1)*smooth(j/7)*smooth((x/shape.S-.56)/.24);
      p[k]+=sign(p[k])*dx*f;
      p[k+2]+=dz*f;
    }
  };
}

function settleUpper(items,{B,D,S,W,doll,shape}){
  const cage=[];
  const offset=y=>doll?0:mix(shape.kind==='child'?.032:.057,.012,smooth((y-W)/(S-W)));
  for(const {o} of items){
    if(!/^(Shirt|Vest)_/.test(o.name))continue;
    const raw=o.geometry.attributes.position.array,p=raw.slice();
    for(let i=0;i<p.length;i+=3){
      p[i]*=.118/B;
      p[i+2]=(p[i+2]-offset(p[i+1]))*.094/D;
      p[i+1]=.87+.393*(p[i+1]-W)/(S-W);
    }
    cage.push({name:o.name,p,raw});
  }
  contactFit(cage,1,true);
  for(const {name,p,raw} of cage){
    if(!name.startsWith('Vest_'))continue;
    for(let i=0;i<p.length;i+=3){
      raw[i]=p[i]*B/.118;
      raw[i+2]=p[i+2]*D/.094+offset(raw[i+1]);
    }
  }
}

// A continuous fabric cage shared by the folds, trim and outer apron.
// Keep the sewn waist pinned, constrain the hip/leg volume and transfer
// residual motion in cylindrical coordinates, including across the seam.
// Sample support planes of the posed pelvis, omitting arm vertices.
// Propagate support downwards so the cloth bridges the hollow below the seat.
function skirtEnvelope({model,W,H,shape}){
  const skin=model.getObjectByName('DressForm'),v=new T.Vector3();
  const n=64,h=42,d=H*.005,origin=shape.profile[Math.round(W/H*100)].z;
  const normals=Array.from({length:n},(_,i)=>[sin(i*Math.PI*2/n),cos(i*Math.PI*2/n)]);
  const table=Array.from({length:h},()=>new Float32Array(n));
  const {skinIndex,skinWeight}=skin.geometry.attributes;
  const arm=skin.skeleton.bones.map(b=>/Arm|Hand|Finger|Thumb|Wrist/i.test(b.name));
  for(let i=0;i<skinIndex.count;i++){
    let skip=false;
    for(let j=0;j<4;j++)if(skinWeight.array[i*4+j]>.25&&arm[skinIndex.array[i*4+j]])skip=true;
    if(skip)continue;
    skin.getVertexPosition(i,v);
    const row=Math.round((W-v.y)/d);
    if(row< -1||row>h||abs(v.x)>.127*H)continue;
    for(let j=max(row-1,0);j<=min(h-1,row+1);j++){
      const line=table[j];
      for(let k=0;k<n;k++)line[k]=max(line[k],v.x*normals[k][0]+(v.z-origin)*normals[k][1]);
    }
  }
  for(let k=0;k<n;k++){
    for(let j=1;j<h;j++)table[j][k]=max(table[j][k],table[j-1][k]);
    for(let j=h-2;j>=0;j--)table[j][k]=max(table[j][k],table[j+1][k]-d*.46);
  }
  return (p,i)=>{
    const x=p[i],z=p[i+2]-origin,t=(W-p[i+1])/d;
    if(t<0||t>h+20)return;
    const a=min(h-2,t|0),b=min(1,t-a);
    let scale=Infinity;
    for(let k=0;k<n;k++){
      const dot=x*normals[k][0]+z*normals[k][1];
      if(dot>0)scale=min(scale,(mix(table[a][k],table[a+1][k],b)+H*.004)/dot);
    }
    if(scale>.82&&isFinite(scale)){
      // Compress the pleat instead of welding ribbon, seam and ground to
      // one plane when all three touch the hip at once.
      const delta=scale-1;
      const lift=(delta+Math.sqrt(delta*delta+.008))*.5;
      const ratio=1+lift*(1-smooth((t-h)/20));
      p[i]=x*ratio;p[i+2]=origin+z*ratio;
    }
  };
}

export function skirtCloth({W,B,D,H},length){
  const n=28,h=16,step=length/h,points=new Float32Array(n*(h+1)*3);
  const radius=(t,b)=>b*(1.06+.28*smooth(t/.25)+1.18*t);
  for(let j=0;j<=h;j++)for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,k=(j*n+i)*3;
    points[k]=sin(a)*radius(j/h,B);
    points[k+1]=W-j*step;
    points[k+2]=cos(a)*radius(j/h,D);
  }
  const ref=points.slice(),delta=points.slice().fill(0);
  const solve=fabric(points,n,h+1,{wrap:true,bend:.28,pin:(x,y)=>y<2,
    contact:(p,i,k)=>{
      const t=Math.floor(k/n)/h;
      const dx=p[i]-ref[i],dz=p[i+2]-ref[i+2],limit=H*.069*t*t;
      const f=min(1,limit/max(1e-8,hypot(dx,dz)));
      const x=ref[i]+dx*f,z=ref[i+2]+dz*f;
      const r=hypot(x/(1.24*B),z/(1.24*D));
      const push=t>.19?max(1,1/max(.001,r)):1;
      p[i]=x*push;p[i+2]=z*push;
      p[i+1]=ref[i+1]+max(-limit*.35,min(limit*.35,p[i+1]-ref[i+1]));
    }});
  return {
    bind(p){
      const weights=new Float32Array(p.length/3*4);
      for(let i=0,k=0;i<p.length;i+=3,k+=4){
        const a=(Math.atan2(p[i]/B,p[i+2]/D)/(2*Math.PI)+1)%1*n;
        const b=clamp((W-p[i+1])/length)*h;
        const row=min(h-1,b|0),col=a|0;
        weights[k]=(row*n+col)*3;weights[k+1]=(row*n+(col+1)%n)*3;
        weights[k+2]=a-col;weights[k+3]=b-row;
      }
      return out=>{
        for(let i=0,k=0;i<p.length;i+=3,k+=4){
          if(p[i+1]>=W)continue;
          const l=weights[k],r=weights[k+1],a=weights[k+2],b=weights[k+3];
          for(let c=0;c<3;c++){
            const u=l+c,v=r+c;
            out[i+c]=p[i+c]+mix(mix(delta[u],delta[v],a),mix(delta[u+n*3],delta[v+n*3],a),b);
          }
        }
      };
    },
    advance(dt,turn,force,weight){
      const count=max(1,min(4,Math.ceil(dt*90)));
      for(let i=0;i<count;i++)solve(min(dt/count,.012),force-turn,turn*.35,5,.954);
      for(let i=0;i<points.length;i++)delta[i]=(points[i]-ref[i])*weight;
    }
  };
}

// Resolve the stylized mitten against the skirt before display and after
// each integration step. The hand is outside the fabric: its inner face
// limits lateral travel. Use the posed mesh, not an assumed arm span.
function mittenContact(model){
  const hand=model.getObjectByName('Mitten2');
  const box=new T.Box3().setFromObject(hand,true),c=box.getCenter(new T.Vector3());
  const r=box.getSize(new T.Vector3()).multiplyScalar(.5);
  const center=abs(c.x),start=c.y-r.y-.11,end=c.y+r.y+.08;
  return p=>{
    for(let i=0;i<p.length;i+=3){
      const y=p[i+1],x=abs(p[i]);
      if(y<start||y>end||x<center-r.x-.05)continue;
      const dz=abs(p[i+2]-c.z);
      if(dz>r.z+.14)continue;
      const dy=abs(y-c.y);
      const side=center-r.x-.007+.045*(dy/r.y)**2+.035*(dz/r.z)**2;
      const f=smooth((y-start)/.10)*smooth((end-y)/.07)*smooth((r.z+.14-dz)/.12);
      if(x>side-.024){
        const d=x-side+.024;
        p[i]-=sign(p[i])*f*d*d/(d+.021);
      }
    }
  };
}

export function fitting(root,asset,model,getViewer,signal){
  const ui=root.querySelector('.museum-fit');
  if(!ui)return;
  const items=[],buttons=[...ui.querySelectorAll('[data-fit-form]')],label=ui.querySelector('span');
  const stand=ui.querySelector('[data-sam-bust]');
  let lengths;
  if(stand)model.traverse(o=>{lengths??=o.userData?.strandLengthsMm;});
  const eligible=stand&&fitsBust(lengths);
  let cancelled=false;
  function freeStand(scene){
    scene?.removeFromParent();
    scene?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  }
  if(eligible){
    stand.hidden=false;
    stand.onclick=()=>change(stand.getAttribute('aria-pressed')==='true'?'source':'bust');
  }
  model.traverse(o=>{if(o.isMesh)items.push({o,rest:o.geometry.attributes.position.array.slice()});});
  const original=block(asset);
  const sam=asset==='sam_eo_23_set';
  const separate=/^(bm78875|lem_ad_(1062|1246|1045|1065|1138))$/.test(asset);
  const band=separate?items.find(item=>item.o.name==='Waistband'):null;
  const box=band&&new T.Box3().setFromArray(band.rest);
  const rig=box&&createSkirtRig({length:original[0]*100,waist:Math.PI*100*(box.max.x+box.max.z),
    hem:asset==='bm78875'?283:Math.PI*200*max(...items.map(({rest})=>new T.Box3().setFromArray(rest).max.x)),
    fabric:asset==='lem_ad_1062'?'linen':'wool'});
  if(rig)for(const item of items){
    item.follow=rig.bindSurface(item.rest,box.min.y,0);
    if(item.o.material.map)item.o.material.map.anisotropy=8;
    if(asset==='bm78875')wovenSurface(item.o.material,160,item===band?30:156);
  }
  let current,cloth,drape,hanging,request,busy=false;
  if(original[3]==='band')unwind(items);
  const loose=items.filter(({o})=>/^Shirt_Sleeve_/.test(o.name)||
    (asset==='lem_ad_7241_4'&&/^Shirt_(Front|Back)_/.test(o.name)));
  let active=0;
  function prepareLinen(){
    active=0;
    for(const item of loose)item.step=movingLinen(item.o);
  }
  prepareLinen();

  ui.dataset.body='source';
  const dispose=()=>{
    if(!current)return;
    current.shape?.appearance?.dispose();
    model.remove(current.model);
    current.model.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.skeleton?.dispose()});
    current=null;cloth=null;drape=null;hanging=null;
  };
  const cancel=()=>{
    cancelled=true;request?.abort();rig?.dispose();dispose();
    if(stand)stand.onclick=null;
    for(const b of buttons)b.onclick=null;
  };
  signal.addEventListener('abort',cancel,{once:true});
  async function change(kind){
    if(busy||ui.dataset.body===kind)return;
    busy=true;
    label.textContent=kind==='bust'?'正在加载胸台…':'正在计算试穿…';
    request=new AbortController();
    try{
      const onStand=kind==='bust'&&eligible;
      const support=onStand?(await new GLTFLoader().loadAsync(bustFile)).scene:null;
      const next=kind==='source'||onStand?null:await body(kind,request.signal,loose.length>0,asset,()=>getViewer()?.invalidate());
      if(cancelled||signal.aborted||request.signal.aborted){freeStand(support);return;}
      dispose();
      current=next;
      if(next){
        model.add(next.model);
        const {W,H}=next;
        cloth=clothChain(W-H*.052,t=>H*(.002+.065*t*t));
        if(!next.doll&&/^(lem_ad_7241_(set|3|1)|eiv_15332_(set|skirt))$/.test(asset)){
          drape=skirtCloth(next,(W-H*.052)*(asset.startsWith('eiv')?.65405/.87:1));
        }
      }
      if(support){
        model.add(support);
        current={model:support};
      }
      stand?.setAttribute('aria-pressed',String(!!support));
      rig?.reset();
      const row=next?.shape?.profile[Math.round(next.W/next.H*100)];
      const axis=next?(row?.z??.012):0;
      const bottom=next?next.H*(next.doll?.066:.055):0;
      const scale=rig&&next?(next.W-bottom)/box.max.y:1;
      const shirt=next&&sam?samShirt(next):null;
      const sole=next&&original[3]==='sole'?soleFit(next):null;
      for(const item of items){
        const {o,rest}=item,geo=o.geometry,p=geo.attributes.position;
        p.array.set(rest);
        if(shirt&&o.name.startsWith('Shirt_')){
          p.array.set(shirt.find(part=>part.name===o.name).position);
        }else if(rig&&next){
          const rx=next.doll?.208:row.rx,rz=next.doll?.158:row.rz;
          for(let i=0;i<rest.length;i+=3){
            const flare=smooth(1-rest[i+1]/box.max.y);
            const hemScale=scale;
            p.array[i]=rest[i]*mix(rx/box.max.x,hemScale,flare);
            p.array[i+1]=bottom+rest[i+1]*scale;
            p.array[i+2]=axis+rest[i+2]*mix(rz/box.max.z,hemScale,flare);
          }
        }else if(sole)sole(p.array);
        else if(next&&item.strip)wind(p.array,item.strip,next);
        else if(next){
          place(p.array,o.name,original,next,geo.attributes.uv?.array);
          if(asset.startsWith('sam_eo_23_'))fitSamLayer(p.array,rest,o.name,next);
        }
      }
      // Single aprons and bands must clear the temporary lining. Do not
      // move the coordinated layers in complete costumes or source views.
      if(next?.doll&&/^(sam_eo_23_(apron|belt)|lem_pad_1079_2|lem_ad_7241_1|lem_ad_631)$/.test(asset)){
        for(const {o} of items){
          const p=o.geometry.attributes.position.array;
          const belt=asset.endsWith('_belt'),band=asset==='lem_ad_631';
          const ease=belt?(o.name==='Belt_wrap_and_knot'?.09:.29):band?.284:sam?.194:.36;
          for(let i=0;i<p.length;i+=3){
            const t=smooth((next.W-p[i+1])/.35);
            p[i]*=1+(belt?.014:.103)*(1-t);
            p[i+2]*=1+(p[i+2]<0?min(.035,ease):ease)*(1-.92*t);
            if(asset==='lem_ad_7241_1'&&p[i+2]>0)p[i+2]+=.034*t;
          }
        }
      }
      if(!rig&&!original[3])next?.contact?.(items);
      if(original[3]==='polissia')next?.contact?.(items.filter(({o})=>o.name.startsWith('Vest_')));
      if(next&&(original[0]===.87||original[3]==='polissia')){
        const project=shoulderContact(next.model,next.shape,next.S,next.H);
        for(const {o} of items)if(original[2]===.743||/^(Vest_|Shirt_(Front|Back))/.test(o.name)){
          project(o.geometry.attributes.position.array);
        }
      }
      if(next&&loose.length){
        const project=armContact(next);
        for(const {o} of items)project?.(o.geometry.attributes.position.array,o.name);
        sewArmholes(items);
        for(const {o} of items)if(o.name.startsWith('Shirt_Sleeve_')){
          relaxSleeve(o.geometry.attributes.position.array,next.doll?1.68:next.H/1.59);
          if(next.doll)drapeCutSleeve(o.geometry.attributes.position.array,o.name.endsWith('_R')?1:-1);
        }
        if(asset==='lem_ad_7241_set')settleUpper(items,next);
      }
      if(next?.doll&&(rig||/^(lem_ad_7241_(3|set)|lem_pad_1079_1|eiv_15332_(skirt|set)|sam_eo_23_(set|skirt))$/.test(asset))){
        const hem=asset.startsWith('eiv')?.48:asset.startsWith('sam')?.32:rig?.231:.225;
        if(!asset.startsWith('sam')){
          const originalHem=asset.startsWith('eiv')?.48:rig?bottom:.138;
          for(const {o} of items){
            if(/^(Shirt|Vest)_/.test(o.name))continue;
            const p=o.geometry.attributes.position.array;
            for(let i=1;i<p.length;i+=3)p[i]+=clamp((next.W-p[i])/(next.W-originalHem))*(hem-originalHem);
          }
        }
        const width=asset.startsWith('sam')?.565:gradeSkirt(items,next.W,hem);
        if(width)hanging=hangingSkirt(next.W,next.W-hem,width,asset==='lem_ad_1062',asset.startsWith('sam'));
      }
      const envelope=next?.shape&&(rig||original[3]==='polissia')?skirtEnvelope(next):null;
      const palm=next?.doll&&(rig||drape||hanging)?mittenContact(next.model):null;
      for(const item of items){
        const geo=item.o.geometry,p=geo.attributes.position;
        if(original[3]==='sole'){
          item.o.computeBoundingBox();item.o.computeBoundingSphere();
        }
        if(envelope&&(rig||item.o.name.startsWith('Skirt_'))){
          for(let i=0;i<p.array.length;i+=3)envelope(p.array,i);
        }
        item.base=next?p.array.slice():null;
        item.hangs=hanging&&!/^(Shirt|Vest|Necklace)_/.test(item.o.name);
        item.follow=item.hangs?hanging.bind(item.base):rig?rig.bindSurface(item.base||item.rest,bottom+box.min.y*scale,bottom,axis):drape&&!/^(Shirt|Vest)_/.test(item.o.name)?drape.bind(item.base):null;
        if(item.follow&&envelope&&!rig){
          const follow=item.follow;
          item.follow=out=>{follow(out);for(let i=0;i<out.length;i+=3)envelope(out,i);};
        }
        if(item.follow&&palm){
          const follow=item.follow;
          palm(p.array);
          item.follow=out=>{follow(out);palm(out);};
        }
        if(item.hangs){
          const follow=item.follow;
          item.follow=out=>{follow(out);clearSeat(out,next.W);};
          item.follow(p.array);
        }
        p.needsUpdate=true;
        geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
      }
      for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.fitForm===kind);
      prepareLinen();

      ui.dataset.body=kind;
      label.textContent=next?(next.doll?'本站小人体型':next.shape.dims.height+' cm')+' · 试穿推定':'';
      if(sole)label.textContent+=' · 单只足底位置推定';
      getViewer()?.refit({fullBody:!!next,...(support?{height:.312,minWidth:.37}:{})});getViewer()?.resetView();
      if(sole)getViewer()?.inspect(-12,next.H*.04,4,-next.H*.8);
    }catch(e){if(!request.signal.aborted){label.textContent=kind==='bust'?'胸台加载失败，请重试':'试穿加载失败，请重试';console.warn(e);}}
    finally{busy=false;}
  }
  for(const b of buttons)b.onclick=()=>change(b.dataset.fitForm);

  return {
    change,cancel,
    inspect([,angle,y,zoom,lift,x]){
      if(!current?.H)return getViewer()?.inspect(angle,y,zoom,lift,x);
      if(!zoom||zoom<=1.2)return getViewer()?.inspect(angle);
      const [waist,top,origin,type]=original;
      const {H,S,W,B,wrist}=current;
      const h=y+origin;
      const cuff=x&&abs(x)>.23;
      const at=type==='hat'?H-.035:cuff?wrist.y+(h-.717)*(S-wrist.y)/.502:
        h<waist?W+(h-waist)*(W-.052*H)/waist:W+(h-waist)*(S-W)/(top-waist);
      return getViewer()?.inspect(angle,at,zoom,lift,cuff?sign(x)*wrist.x:x*B/.118||0);
    },
    frame(dt,turn){
      const hair=current?.shape?.appearance?.advanceHair(dt,turn,false);
      const swinging=hanging?.advance(dt,turn);
      if(swinging)for(const {o,hangs,follow} of items){
        if(!hangs)continue;
        const geo=o.geometry;
        follow(geo.attributes.position.array);
        geo.attributes.position.needsUpdate=true;
        geo.computeVertexNormals();
      }
      if(rig&&!hanging){
        if(!rig.step(dt,turn/max(.001,dt),.74))return !!hair;
        for(const {o,follow} of items){
          const geo=o.geometry;
          follow(geo.attributes.position.array);
          geo.attributes.position.needsUpdate=true;
          geo.computeVertexNormals();
        }
        return true;
      }
      if(drape&&(active>0||abs(turn)>.0001)){
        if(abs(turn)>.0001)active=1.9;
        drape.advance(dt,max(-31,min(31,turn*210)),0,smooth((active-dt)/.48));
        if(!loose.length){active=max(0,active-dt);}
      }
      const moving=loose.length&&(active>0||abs(turn)>.0001);
      if(moving){
        if(abs(turn)>.0001)active=1.6;
        active=max(0,active-dt);
        const torque=min(36,max(-36,turn*310));
        for(const item of loose)item.step?.(dt,torque,0,smooth(active/.35));

      }
      if(original[3]==='sole'||!current||!cloth||!cloth.advance(dt,turn))return !!(moving||hair||swinging);
      const {rows,n,step}=cloth;
      for(const {o,base,follow,hangs,step:linen} of items){
        if(hangs||linen||(sam&&o.name.startsWith('Shirt_'))||/^Shirt_(Wrist|EyeFastener)/.test(o.name))continue;
        const pos=o.geometry.attributes.position;
        if(follow){follow(pos.array);pos.needsUpdate=true;continue;}
        const beads=o.name.startsWith('Necklace'),hat=original[3]==='hat';
        for(let i=0;i<base.length;i+=3){
          const y=base[i+1],u=n*clamp(beads?(current.S-y)/(current.S-current.W)*2:hat?(y/current.H-.93)*9:(current.W-y)/(n*step));
          if(!u)continue;
          const k=min(n-1,u|0),f=u-k;
          const dx=mix(rows[k].x,rows[k+1].x,f),dy=mix(rows[k].y,rows[k+1].y,f)+step*u;
          const weight=beads?.14:hat?.04:1;
          pos.array[i]=base[i]+dx*weight;pos.array[i+1]=y+dy*weight;
        }
        pos.needsUpdate=true;
      }
      return true;
    }
  };
}

// Only used when the live renderer or its model could not be recovered.
export function turnFallback(stage,name){
  if(!['sam_eo_23_set','sam_eo_23_necklace','lem_ad_7241_set','lem_ad_7241_4'].includes(name))return;
  const img=new Image();
  img.draggable=false;
  img.onload=()=>{
    if(!stage.isConnected||stage.dataset.modelReady==='true'||!stage.querySelector('[data-start-viewer]'))return;
    const box=document.createElement('div');
    box.className='museum-turn';
    box.tabIndex=0;
    box.setAttribute('aria-label','模型多角度图，拖动或用左右键旋转');
    img.alt='';
    box.append(img);
    stage.querySelector('img')?.replaceWith(box);
    let down,angle=0;
    const show=value=>{
      angle=(Math.round(value)%24+24)%24;
      img.style.transform='translate('+(-100*(angle%6)/6)+'%,'+(-25*Math.floor(angle/6))+'%)';
    };
    box.oncontextmenu=e=>e.preventDefault();
    box.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();box.setPointerCapture(e.pointerId);
      down=[angle,e.clientX];
    };
    box.onpointermove=e=>{if(down&&box.hasPointerCapture(e.pointerId))show(down[0]+(e.clientX-down[1])/12);};
    box.onlostpointercapture=()=>{down=null};
    box.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(angle+(e.key==='ArrowLeft'?-1:1));}
    };
  };
  img.src='/assets/research/limis/'+name.replaceAll('_','-')+'-turn.webp';
}
