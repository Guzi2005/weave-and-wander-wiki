import {contactFit} from './lem-contact.js';
import * as T from '../vendor/three/build/three.module.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {createForm,bindDollPelvis} from '../experience/flat-cut/mannequin.js';
const {max,min,abs,sin,cos,hypot,sign}=Math;
const clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>clamp(t)**2*(3-2*clamp(t));

// Source waist, shoulder and vertical origin in metres. Individual garments
// share their ensemble's coordinate system, including the original belt knot.
export function block(name){
  if(!name)return;
  if(name==='mosuo_insole_001')return [0,0,0,'sole'];
  if(name.startsWith('sam_eo_23_'))return [.93,1.337,0];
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
    [['source','原尺寸'],['female','成人'],['child','儿童'],['doll','本站小人']].map(([id,label])=>
      '<button type="button" data-fit-form="'+id+'" aria-pressed="'+(id==='source')+'">'+label+'</button>').join('')+
    '<button type="button" data-fit-swing hidden>轻摆</button><span role="status"></span></div>';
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
      if(/Fall|Scallop|Collar|Wrist|EyeFastener/.test(o.name))continue;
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

async function body(kind,signal){
  const doll=kind==='doll';
  const res=await fetch(doll?'/experience/profile-granddaughter.glb':'/experience/flat-cut/forms.bin',{signal});
  if(!res.ok)throw Error('form');
  const buffer=await res.arrayBuffer();
  const model=doll?(await new GLTFLoader().parseAsync(buffer,'')).scene:createForm(buffer,kind);
  if(doll){
    bindDollPelvis(model);
    model.traverse(o=>{
      if(!o.isMesh)return;
      o.visible=!/TailoredShell|LongSkirt|Ribbon|StandingCollar|Petal|FlowerCenter|Button|Cuff|SleeveLining|ClosedEye/.test(o.name);
    });
    const jersey=new T.MeshStandardMaterial({color:0xe5d9c7,roughness:1});
    const core=new T.Mesh(new T.CapsuleGeometry(.205,.39,10,32),jersey);
    core.position.y=1.55;core.scale.set(1.23,1,.84);model.add(core);
    for(const s of [-1,1]){
      const arm=new T.Mesh(new T.CapsuleGeometry(.079,.55,8,18),jersey);
      arm.position.set(s*.32,1.51,.01);arm.rotation.z=s*.17;model.add(arm);
      const hand=model.getObjectByName(s===1?'UpperArmR':'UpperArmL');
      hand.rotation.z+=s*.17;
    }
  }else{
    const form=model.userData.form;
    form.pose([27,27]);
    if(kind==='female'){
      const mesh=model.getObjectByName('DressForm'),geo=mesh.geometry;
      const positions=geo.attributes.position,colors=[];
      const cloth=new T.Color(0x848e92),skin=new T.Color(0xd7c9b8);
      for(let i=0;i<positions.count;i++){
        const t=positions.getY(i)/form.H;
        const torso=t>.285&&t<.816&&abs(positions.getX(i))<.22;
        colors.push(...(torso?cloth:skin).toArray());
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      mesh.material.vertexColors=true;mesh.material.color.set(0xffffff);
    }
  }
  model.updateMatrixWorld(true);
  const bone=id=>model.getObjectByName(id).getWorldPosition(new T.Vector3());
  const shape=model.userData.form;
  const [W,S,H,B,D]=doll?[1.31,1.936,2.66,.25,.18]:
    [shape.waistY,shape.shoulderY+shape.H*.023,shape.H,shape.dims.waist*.00179,shape.dims.waist*.00144];
  const elbow=bone('ForearmR'),wrist=bone('HandR');
  const head=bone('Head');
  return {model,W,S,H,B,D,elbow,wrist,head,doll,shape,contact:shape&&chestCollider(model,shape,W,S)};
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
  const yAt=y=>y<waist?W+(y-waist)*(W-H*.052)/waist:W+(y-waist)*(S-W)/(shoulder-waist);
  const width=B/.118,depth=D/.094;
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
    const cz0=doll?0:mix(shape.kind==='child'?.032:.057,.012,smooth(at));
    let X=x*sx,Z=cz0+z*sz,Y=level;
    const along=name.startsWith('Shirt_Sleeve')&&uv?uv[2*(i/3)+1]:1;
    if(sleeve&&along>.001){
      // Transport successive sleeve sections along the two arm bones.
      const u=clamp((1.232-y)/.575),v=smooth((u-.075)/.46)*smooth(along/.23);
      const a=clamp((u-.54)/.46),b=clamp(u/.54);
      const cx=mix(mix(.19*sx,elbow.x,b),wrist.x,a)+.035*sx*sin(Math.PI*u);
      const cy=mix(mix(S,elbow.y,b),wrist.y,a);
      const cz=mix(mix(0,elbow.z,b),wrist.z,a);
      const f=mix(sx,doll?1.78:shape.armRadius/.048,smooth(u/.50));
      X=mix(X,s*(cx+(abs(x)-.186-.151*u-.019*sin(u*Math.PI))*f),v);
      Y=mix(Y,cy+min(0,y-.657)*f,v);Z=mix(Z,cz+(z-.046*u*u)*f,v);
    }else if(shape&&level<S&&level>W*.35){
      const r=shape.profile[Math.round(level/H*100)];
      if(r){
        const q=hypot(X/r.rx,(Z-cz0)/r.rz);
        // A compliant contact corrects the local clearance without collapsing
        // every overlapping layer onto the same skin surface.
        const w=smooth((level/W-.35)/.35)*(1-smooth((level-W)/(S-W)));
        if(q>.09&&q<1.23){
          const f=1+w*max(0,(1.17-q)*.74/q);
          X*=f;Z=cz0+(Z-cz0)*f;
        }
      }
    }
    p[i]=X;p[i+1]=Y;p[i+2]=Z;
  }
}

// Transform the posed layers to shoulder/waist coordinates. Re-solve
// sleeve contacts after fitting: changes of pitch and bust alter the opening.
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

export function fitting(root,asset,model,getViewer,signal){
  const ui=root.querySelector('.museum-fit');
  if(!ui)return;
  const items=[],buttons=[...ui.querySelectorAll('[data-fit-form]')],label=ui.querySelector('span'),swing=ui.querySelector('[data-fit-swing]');
  model.traverse(o=>{if(o.isMesh)items.push({o,rest:o.geometry.attributes.position.array.slice()});});
  let current,cloth,request,original=block(asset),busy=false;
  if(original[3]==='band')unwind(items);
  ui.dataset.body='source';
  const dispose=()=>{
    if(!current)return;
    model.remove(current.model);
    current.model.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.skeleton?.dispose()});
    current=null;cloth=null;
  };
  const cancel=()=>{request?.abort();dispose();for(const b of buttons)b.onclick=null;swing.onclick=null;};
  signal.addEventListener('abort',cancel,{once:true});
  async function change(kind){
    if(busy||ui.dataset.body===kind)return;
    busy=true;
    label.textContent='正在计算试穿…';
    request=new AbortController();
    try{
      const next=kind==='source'?null:await body(kind,request.signal);
      if(signal.aborted||request.signal.aborted)return;
      dispose();
      current=next;
      if(next){
        model.add(next.model);
        const {W,H}=next;
        cloth=clothChain(W-H*.052,t=>H*(.002+.065*t*t));
      }
      const sole=next&&original[3]==='sole'?soleFit(next):null;
      for(const item of items){
        const {o,rest}=item,geo=o.geometry,p=geo.attributes.position;
        p.array.set(rest);
        if(sole)sole(p.array);
        else if(next&&item.strip)wind(p.array,item.strip,next);
        else if(next)place(p.array,o.name,original,next,geo.attributes.uv?.array);
      }
      if(!original[3])next?.contact?.(items);
      if(next&&asset==='lem_ad_7241_set')settleUpper(items,next);
      for(const item of items){
        const geo=item.o.geometry,p=geo.attributes.position;
        if(original[3]==='sole'){
          item.o.computeBoundingBox();item.o.computeBoundingSphere();
        }
        item.base=next?p.array.slice():null;
        p.needsUpdate=true;
        geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
      }
      for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.fitForm===kind);
      swing.hidden=!next||!!sole;
      ui.dataset.body=kind;
      label.textContent=next?(next.doll?'本站小人体型':next.shape.dims.height+' cm')+' · 试穿推定':'';
      if(sole)label.textContent+=' · 单只足底位置推定';
      getViewer()?.refit({fullBody:!!next});getViewer()?.resetView();
      if(sole)getViewer()?.inspect(-12,next.H*.04,4,-next.H*.8);
    }catch(e){if(!request.signal.aborted){label.textContent='试穿加载失败，请重试';console.warn(e);}}
    finally{busy=false;}
  }
  for(const b of buttons)b.onclick=()=>change(b.dataset.fitForm);
  swing.onclick=()=>cloth?.kick(2.6);
  return {
    change,cancel,
    inspect([,angle,y,zoom,lift,x]){
      if(!current)return getViewer()?.inspect(angle,y,zoom,lift,x);
      if(!zoom||zoom<=1.2)return getViewer()?.inspect(angle);
      const [waist,top,origin,type]=original;
      const {H,S,W,B,wrist}=current;
      const h=y+origin;
      const cuff=x&&abs(x)>.27;
      const at=type==='hat'?H-.035:cuff?wrist.y+(h-.657)*(S-wrist.y)/.575:
        h<waist?W+(h-waist)*(W-.052*H)/waist:W+(h-waist)*(S-W)/(top-waist);
      return getViewer()?.inspect(angle,at,zoom,lift,cuff?sign(x)*wrist.x:x*B/.118||0);
    },
    frame(dt,turn){
      if(original[3]==='sole'||!current||!cloth||!cloth.advance(dt,turn))return false;
      const {rows,n,step}=cloth;
      for(const {o,base} of items){
        const pos=o.geometry.attributes.position;
        const arm=/^Shirt_(Sleeve|Wrist|EyeFastener)/.test(o.name);
        const beads=o.name.startsWith('Necklace'),hat=original[3]==='hat';
        for(let i=0;i<base.length;i+=3){
          const y=base[i+1],u=n*clamp(arm?(current.S-y)/(current.S-current.wrist.y):
            beads?(current.S-y)/(current.S-current.W)*2:hat?(y/current.H-.93)*9:(current.W-y)/(n*step));
          if(!u)continue;
          const k=min(n-1,u|0),f=u-k;
          const dx=mix(rows[k].x,rows[k+1].x,f),dy=mix(rows[k].y,rows[k+1].y,f)+step*u;
          const weight=arm?.18*sin(Math.PI*u):beads?.14:hat?.04:1;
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
  if(!['sam_eo_23_set','lem_ad_7241_set','lem_ad_7241_4'].includes(name))return;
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
