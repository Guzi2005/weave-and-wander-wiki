import {backTie,drape,grainGeometry,tieKnot} from '../experience/beads/weave-drape.js';
import {StrandContacts} from './pendant-cord-motion.js';
import * as T from '../vendor/three/build/three.module.js';
import {seedGroups} from './nmp-model.js';
import {SEED_NECKLACE} from '../experience/beads/necklace-seeds.js';
import { AINU_NECKLACE } from '../experience/beads/necklace-ainu.js';
import {makeWeave,museumIndex,syliankaIndex} from '../experience/beads/weave-model.js';
import {beadLayout} from '../experience/beads/weave-layout.js';

const tau=2*Math.PI;
const clamp=T.MathUtils.clamp;
const num=(n,d,min,max)=>clamp(Number.isFinite(Number(n))?Number(n):d,min,max);
const identity=new T.Matrix4();

// In the export each garment and skin is in the same rig bind coordinates.
// Slice the visible neck/garment triangles with horizontal rays, caching
// the outside radius in a cylindrical lookup for fitting and contact.
export function collarProfile(model,spine,includeWaist=false,garments){
  model.updateWorldMatrix(true,true);
  const meshes=[];
  model.traverseVisible(o=>{
    if(!o.isMesh)return;
    if(garments&&(garments.has(o)||/^(UkrSashWrap|WaistRibbon|UkrOverskirtWoven|UkrApron)/.test(o.name))){meshes.push(o);return}
    let n=o;
    while(n && n!==model){
      if((includeWaist&&/^(WaistRibbon|LongSkirt|QipaoBody|AoqunTop|AoqunSkirt|FlowerCenter|Petal\d|FlowerPetal|Button\d)/.test(n.name))||/^(Neck$|MannequinTorso|TailoredShell|StandingCollar|MosuoBlouse|Mosuo(?:StandingCollar|Collar|OverlappingLapel)|UkrShirt|shirt)/i.test(n.name)){
        meshes.push(o);break;
      }
      n=n.parent;
    }
  });
  const slices=garments?144:includeWaist?112:64,sectors=garments?96:64,low=includeWaist||garments?-.96:-.40,high=.49;
  const bins=Array.from({length:slices+1},()=>[]);
  const vert=new T.Vector3();
  const toSpine=spine.matrixWorld.clone().invert();
  for(const mesh of meshes){
    const attr=mesh.geometry.attributes.position,index=mesh.geometry.index;
    const toLocal=toSpine.clone().multiply(mesh.matrixWorld);
    const points=Array.from({length:attr.count},(_,i)=>vert.fromBufferAttribute(attr,i).clone().applyMatrix4(toLocal));
    const count=index?.count??attr.count;
    for(let i=0;i<count;i+=3){
      const tri=[0,1,2].map(j=>points[index?index.getX(i+j):i+j]);
      const ys=tri.map(v=>v.y),min=Math.max(0,Math.ceil((Math.min(...ys)-low)/(high-low)*slices));
      const max=Math.min(slices,Math.floor((Math.max(...ys)-low)/(high-low)*slices));
      for(let row=min;row<=max;row++)bins[row].push(tri);
    }
  }
  const samples=new Float32Array((slices+1)*sectors);
  for(let m=0;m<=slices;m++){
    const y=low+(high-low)*m/slices;
    for(const tri of bins[m]){
      const segment=[];
      for(let i=0;i<3;i++){
        const a=tri[i],b=tri[(i+1)%3];
        if((a.y<=y)===(b.y<=y))continue;
        const t=(y-a.y)/(b.y-a.y);
        segment.push([a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t]);
      }
      if(segment.length!==2)continue;
      const [[x,z],[bx,bz]]=segment,dx=bx-x,dz=bz-z;
      for(let s=0;s<sectors;s++){
        const angle=tau*s/sectors,ux=Math.sin(angle),uz=Math.cos(angle),den=ux*dz-uz*dx;
        if(Math.abs(den)<1e-9)continue;
        const t=(x*uz-z*ux)/den;
        if(t<0||t>1)continue;
        const r=(x*dz-z*dx)/den,k=m*sectors+s;
        if(r>0)samples[k]=Math.max(samples[k],r);
      }
    }
  }
  // Bridge the shirt slit and leave room for the moving gathers on either side.
  if(!includeWaist&&meshes.some(mesh=>mesh.name==='UkrShirt')){
    const span=4;
    for(let m=0;m<=slices;m++){
      const base=m*sectors;
      const rim=Math.max(samples[base+sectors-span],samples[base+span]);
      for(let i=-span;i<=span;i++){
        const k=base+(i+sectors)%sectors;
        samples[k]=Math.max(samples[k],rim)+.003;
      }
    }
  }
  if(garments){
    // Guard narrow collars and fabric ridges between adjacent sampled slices.
    const raw=samples.slice();
    for(let m=0;m<=slices;m++)for(let i=0;i<sectors;i++){
      const k=m*sectors+i;
      samples[k]=Math.max(raw[k],raw[k-sectors]??0,raw[k+sectors]??0,
        raw[m*sectors+(i+1)%sectors],raw[m*sectors+(i+sectors-1)%sectors]);
    }
  }
  return (angle,y)=>{
    const fy=clamp((y-low)/(high-low)*slices,0,slices),y0=Math.floor(fy),y1=Math.min(y0+1,slices);
    const fa=((angle/tau%1)+1)%1*sectors,a0=Math.floor(fa)%sectors,a1=(a0+1)%sectors;
    const row=i=>T.MathUtils.lerp(samples[i*sectors+a0],samples[i*sectors+a1],fa-Math.floor(fa));
    return Math.max(.052,T.MathUtils.lerp(row(y0),row(y1),fy-y0));
  };
}

// Trace the front in the chest plane. An angular sweep at decreasing heights
// would pick up the sleeves as soon as the necklace drops below the shoulder.
export function neckPath(profile,phase,back,drop,clearance){
  const c=Math.cos(phase),s=Math.sin(phase);
  const shoulder=back-Math.min(.028,drop*.23);
  if(c<=0)return {a:phase,y:shoulder+(back-shoulder)*c*c,weight:0};
  const weight=c**1.65;
  const y=shoulder-(shoulder-back+drop)*weight;
  const width=profile(Math.sign(s)*Math.PI/2,shoulder)+clearance;
  const x=Math.abs(s)*(width+Math.min(.035,drop*.08)*c+Math.min(.07,drop*.09)*c**8);
  // Solve x = r(angle, height) sin(angle) on the front half only.
  let lo=0,hi=Math.PI/2;
  for(let i=0;i<14;i++){
    const mid=(lo+hi)/2;
    if((profile(Math.sign(s)*mid,y)+clearance)*Math.sin(mid)<x)lo=mid;
    else hi=mid;
  }
  const a=(s<0?tau-(lo+hi)/2:(lo+hi)/2);
  return {a:s===0?0:a,y,weight};
}

export function lobe(mesh,head,sign){
  const pos=mesh.geometry.attributes.position;
  const transform=head.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const p=new T.Vector3(),winner=new T.Vector3();
  let minY=Infinity,best=-Infinity;
  for(let i=0;i<pos.count;i++)minY=Math.min(minY,p.fromBufferAttribute(pos,i).applyMatrix4(transform).y);
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(transform);
    if(p.y<minY+.008||p.y>minY+.024)continue;
    const score=p.z+.36*sign*p.x;
    if(score>best){best=score;winner.copy(p);}
  }
  return winner;
}

function pendulum(state,dt,drive,k,d){
  if(!Number.isFinite(drive))drive=0;
  state.v+=clamp(drive,-.3,.3)*7;
  if(Math.abs(state.v)+Math.abs(state.a)<.00015){const changed=state.a!==0;state.a=state.v=0;return changed;}
  for(let remaining=dt;remaining>1e-6;){
    const h=Math.min(remaining,1/120);
    state.v+=(-k*state.a-d*state.v)*h;
    state.a=clamp(state.a+state.v*h,-.48,.48);remaining-=h;
  }
  return true;
}
export function createAvatarJewelry(model,styleMaterial){
  model.updateMatrixWorld(true);
  const head=model.getObjectByName('Head'),spine=model.getObjectByName('Spine');
  const earRoot=new T.Group(),neck=new T.Group();
  earRoot.name='AvatarAccessories';neck.name='AvatarNecklace';head.add(earRoot);spine.add(neck);
  const material=(color,vertexColors=false)=>{
    const m=new T.MeshBasicMaterial({color,vertexColors,side:T.DoubleSide});styleMaterial(m);return m;
  };
  const earMetal=material('#bf9454'),gold=material('#bf9454'),pearl=material('#f4e8d0',true),agate=material('#9f4631',true);
  const earGeo=[],pairs={},mounts=[];
  function piece(group,g){earGeo.push(g);const m=new T.Mesh(g,earMetal);group.add(m);return m;}
  for(const type of ['stud','hoop','drop']){
    const pair=new T.Group();pairs[type]=pair;earRoot.add(pair);pair.visible=false;
    for(const sign of [-1,1]){
      const pivot=new T.Group();pair.add(pivot);
      const earMesh=model.getObjectByName(sign===1?'_MeshInstance3D_3':'Ear')||(sign===1?model.getObjectByName('Ear2'):null);
      const hit=earMesh?lobe(earMesh,head,sign):new T.Vector3(sign*.27,.23,.01);
      pivot.position.copy(hit);
      piece(pivot,new T.IcosahedronGeometry(type==='stud'?.016:.008,1)).position.z=.002;
      const swing=new T.Group();pivot.add(swing);mounts.push({swing,sign,type,state:{a:0,v:0}});
      if(type==='hoop'){
        const hoop=piece(swing,new T.TorusGeometry(.033,.005,8,28));hoop.position.y=-.031;hoop.rotation.y=sign*.32;
      }else if(type==='drop'){
        const wire=piece(swing,new T.CylinderGeometry(.002,.002,.042,6));wire.position.y=-.022;
        const bead=piece(swing,new T.OctahedronGeometry(.019));bead.scale.y=1.5;bead.position.y=-.066;
      }
    }
  }
  let profile,signature='',garmentSignature='',appearance={},layers=[];
  const neckSpring={a:0,v:0},scratch=new T.Object3D(),tangent=new T.Vector3(),across=new T.Vector3(),radial=new T.Vector3();
  let woven,tie,knot;
  function clear(){
    if(knot){neck.remove(knot);knot.geometry.dispose()}
    woven=tie=knot=null;
    for(const l of layers){
      for(const mesh of l.seedMeshes||[]){neck.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}
      neck.remove(l.instances);l.instances.geometry.dispose();if(l.ownMat)l.instances.material?.dispose?.();l.instances.dispose();}
    layers=[];
  }
  const contact=new StrandContacts();
  let pendantField=null;
  neck.userData.contact=contact;
  neck.userData.avoid=field=>{pendantField=field;redraw(false);};
  neck.userData.clearContact=()=>{if(pendantField){pendantField=null;redraw(false);}};
  function redraw(refresh=true){
    if(refresh){contact.clear();contact.changed=true;}
    if(!layers.length)return;
    for(const l of layers){
      const dir=neckSpring.a*(1+l.layer*.12);
      for(let i=0;i<l.samples.length;i++){
        const s=l.samples[i],a=s.a+dir*s.weight*.22;
        const y=s.y+(1-Math.cos(dir))*.017*s.weight;
        const r=profile(a,y)+l.clearance+(s.lift??0);
        const point=l.points[i].set(r*Math.sin(a),y,r*Math.cos(a));
        if(l.simulated)point.copy(l.simulated[i]);
        const radius=l.open?.004:l.perBeadScale?s.d*.5:l.chain?.011:Math.max(l.scale.x,l.scale.y)*.5;
        if(refresh)contact.add(point,radius);
        if(pendantField){
          const shift=pendantField.displacement(point,radius);
          point.x+=shift*Math.sin(a);point.z+=shift*Math.cos(a);
        }
      }
      for(let i=0;i<l.instances.count;i++){
        if(l.cord){
          const start=l.points[i],end=l.points[i+1];
          tangent.subVectors(end,start);
          scratch.position.lerpVectors(start,end,.5);
          scratch.scale.set(1,tangent.length()*1.04,1);
          scratch.quaternion.setFromUnitVectors(scratch.up,tangent.normalize());
          scratch.updateMatrix();l.instances.setMatrixAt(i,scratch.matrix);
          continue;
        }
        const n=l.points.length;
        tangent.subVectors(l.points[(i+1)%n],l.points[l.open?Math.max(0,i-1):(i+n-1)%n]).normalize();
        radial.set(l.points[i].x,0,l.points[i].z).normalize();
        if(l.perBeadScale&&l.samples[i].aspect)tangent.set(radial.z,0,-radial.x);
        across.crossVectors(radial,tangent).normalize();radial.crossVectors(tangent,across);
        scratch.position.copy(l.points[i]);
        scratch.quaternion.setFromRotationMatrix(identity.makeBasis(tangent,across,radial));
        if(l.chain)scratch.rotateX(i%2?1.02:.14);
        if(l.perBeadScale){
          const sample=l.samples[i];
          scratch.scale.setScalar(sample.d);
          if(l.slots){
            scratch.scale.x=sample.axis;
            scratch.rotateX(i*2.2);scratch.updateMatrix();
            const [obj,index]=l.slots[i];obj.setMatrixAt(index,scratch.matrix);
            continue;
          }
          if(sample.aspect){scratch.scale.x*=sample.aspect;scratch.rotateZ(-sample.angle)}
        }
        else scratch.scale.copy(l.scale);
        scratch.updateMatrix();l.instances.setMatrixAt(i,scratch.matrix);
      }
      for(const obj of l.seedMeshes||[])obj.instanceMatrix.needsUpdate=true;
      l.instances.instanceMatrix.needsUpdate=true;
    }
  }
  function buildSylianka(p){
    const narrow=p.necklaceWidth==='narrow';
    const d=makeWeave(narrow?museumIndex:syliankaIndex);
    if(p.necklaceFringe==='off')d.drops='off';
    const {cols}=d;
    const angle=d.arc?d.arc*Math.PI/180:3.94;
    const arc=num(p.necklaceArc,.55,0,1);
    const back=.456,drop=.055+arc*.21;
    const shoulder=back-Math.min(.028,drop*.23);
    const heightAt=phase=>{
      const c=Math.cos(phase);
      if(c<=0)return {y:shoulder+(back-shoulder)*c*c,weight:0};
      const weight=c**1.65;
      return {y:shoulder-(shoulder-back+drop)*weight,weight};
    };
    const at=a=>{
      const h=heightAt(a),r=profile(a,h.y)+.004;
      return new T.Vector3(r*Math.sin(a),h.y,r*Math.cos(a));
    };
    // Distribute columns by length along the contact line, not by angle.
    const distances=[0],phase=i=>angle*(i/128-.5);
    let last=at(phase(0));
    for(let i=1;i<=128;i++){
      const next=at(phase(i));
      distances.push(distances[i-1]+last.distanceTo(next));last=next;
    }
    const g=beadLayout(d,true);
    const pitch=distances[128]/(cols-1),beadD=narrow?pitch/g.dx:pitch/1.48;
    const clearance=beadD*.55+.0025;
    const palette=d.palette.map(c=>new T.Color(c));
    if(p.jewelryColor&&p.jewelryColor!=='#fff6df')palette[narrow?3:0].set(p.jewelryColor);
    const samples=[],colors=[];
    for(const bead of [...g.beads,...g.insets]){
      const dist=clamp(bead.displayCol??bead.col,0,cols-1)*pitch;
      const j=Math.max(1,distances.findIndex(x=>x>=dist-1e-8));
      const a=phase(j-1+(dist-distances[j-1])/(distances[j]-distances[j-1]));
      const top=heightAt(a);
      samples.push({a,angle:bead.angle,aspect:d.form==='seed'?(d.aspect??78)/100:0,y:top.y-(bead.displayRow??bead.row)*pitch*(narrow?g.dy/g.dx:.98),weight:top.weight,lift:(bead.lift??0)*beadD,d:beadD*(bead.scale??1)});
      colors.push(palette[bead.slot]);
    }
    if(!samples.length)return;
    const items=g.beads.concat(g.insets),index=new Map(items.map((p,i)=>[p,i]));
    const nodes=samples.map((s,i)=>{
      const r=profile(s.a,s.y)+clearance+s.lift,bead=items[i],loose=bead.loop!=null||bead.row>=d.fringe;
      return {x:r*Math.sin(s.a),y:s.y,z:r*Math.cos(s.a),clearance:s.d*.44,
        weight:bead.row===0?0:loose?1:.12+.48*s.weight,spring:loose?60:280};
    });
    const edges=[];
    for(const {a,b,via=[]} of g.links){
      let i=index.get(a);
      for(const bead of [...via,b]){
        const j=index.get(bead),u=nodes[i],v=nodes[j];
        edges.push({i,j,rest:Math.hypot(u.x-v.x,u.y-v.y,u.z-v.z)});
        i=j;
      }
    }
    woven=drape(nodes,edges,profile,.105);
    if(narrow){
      const row=woven.pts.filter((_,i)=>items[i].row===0);
      tie=backTie([row[0],row.at(-1)],num(p.necklaceCordLength,15,5,40)*.0175,profile,.105);
      for(const run of tie.runs){
        const strand=new T.InstancedMesh(new T.CylinderGeometry(.0018,.0018,1,8),material(d.metal),run.length-1);
        strand.frustumCulled=false;
        layers.push({layer:0,cord:true,open:true,ownMat:true,clearance,instances:strand,simulated:run,
          samples:run.map(()=>({a:Math.PI,y:back,weight:0})),points:run.map(()=>new T.Vector3())});
      }
      neck.add(layers[0].instances);
      knot=tieKnot(tie,.105,layers[0].instances.material);
    }else{
      const joins=[];
      for(let j=0;j<=80;j++){
        const a=angle/2+(tau-angle)*j/80;
        joins.push({a,...heightAt(a)});
      }
      const connector=new T.InstancedMesh(new T.TorusGeometry(.004,.001,6,12),material(d.metal),joins.length-1);
      connector.frustumCulled=false;neck.add(connector);
      layers.push({layer:0,chain:true,open:true,ownMat:true,clearance,instances:connector,samples:joins,
        points:joins.map(()=>new T.Vector3()),scale:new T.Vector3(1.4,1,1)});
    }
    const beads=grainGeometry(narrow);
    const mat=new T.MeshPhysicalMaterial({roughness:.26,clearcoat:.48});
    const instances=new T.InstancedMesh(beads,mat,samples.length);
    instances.frustumCulled=false;neck.add(instances);
    const color=new T.Color();
    for(let i=0;i<samples.length;i++){
      color.copy(colors[i]);instances.setColorAt(i,color);
    }
    if(instances.instanceColor)instances.instanceColor.needsUpdate=true;
    if(tie)neck.add(layers[1].instances,knot);
    layers.push({layer:0,chain:false,ownMat:true,clearance,instances,samples,simulated:woven.pts,
      points:samples.map(()=>new T.Vector3()),scale:new T.Vector3(1,1,1),perBeadScale:true});
    redraw();
  }
  function build(){
    clear();
    profile??=collarProfile(model,spine);
    const p=appearance,chain=p.necklacePreset==='gold',stone=p.necklacePreset==='agate',ainu=p.necklacePreset==='ainu',sylianka=p.necklacePreset==='sylianka';
    const seed=p.necklacePreset==='nmp-seeds';
    if(ainu||seed){
      const beads=(seed?SEED_NECKLACE:AINU_NECKLACE).beads;
      const number=beads.length;
      const requested=num(p.necklaceLength,1.02,.68,1.1);
      const maxD=Math.max(...beads.map(b=>b.size))*.0018;
      const back=.453;
      function ainuTraj(drop){
        let distance=0;
        const samples=[];
        for(let i=0;i<=96;i++){
          const {a,y,weight}=neckPath(profile,tau*i/96,back,drop,maxD*.52+.006);
          const r=profile(a,y)+maxD*.52+.006;
          const pt=new T.Vector3(r*Math.sin(a),y,r*Math.cos(a));
          if(i)distance+=pt.distanceTo(samples.at(-1).pt);
          samples.push({a,y,weight,pt,distance});
        }
        return samples;
      }
      let lo=.05,hi=.52;
      for(let k=0;k<10;k++){const mid=(lo+hi)*.5;if(ainuTraj(mid).at(-1).distance<requested)lo=mid;else hi=mid;}
      const path=ainuTraj((lo+hi)*.5),total=path.at(-1).distance;
      const g=new T.SphereGeometry(.5,12,9);
      const mat=material('#ffffff',false);
      const instances=new T.InstancedMesh(g,mat,number);
      instances.frustumCulled=false;neck.add(instances);
      const slots=seed?seedGroups(neck,beads):null;
      const widths=seed?beads.map(b=>b.size*(b.boundary?1:2)):[];
      const unit=seed?total/widths.reduce((a,b)=>a+b):0;
      if(seed)instances.visible=false;
      let cursor=0;
      const samples=[],points=[];
      let j=1;
      const tempCol=new T.Color();
      for(let i=0;i<number;i++){
        // Place index 0 at the nape (distance=0) and walk symmetrically so largest sky bead lands front-center.
        const distance=seed?cursor+widths[i]*unit/2:total*i/number;
        if(seed)cursor+=widths[i]*unit;
        while(j<path.length-1&&path[j].distance<distance)j++;
        const a=path[j-1],b=path[j],t=(distance-a.distance)/(b.distance-a.distance||1);
        samples.push({a:T.MathUtils.lerp(a.a,b.a,t),y:T.MathUtils.lerp(a.y,b.y,t),weight:T.MathUtils.lerp(a.weight,b.weight,t),d:beads[i].size*(seed?unit:.00175),axis:seed?widths[i]*unit:0});
        points.push(new T.Vector3());
        tempCol.set(beads[i].color);
        instances.setColorAt(i,tempCol);
      }
      if(instances.instanceColor)instances.instanceColor.needsUpdate=true;
      layers.push({layer:0,chain:false,slots,seedMeshes:slots?new Set(slots.map(s=>s[0])):null,ownMat:true,clearance:maxD*.52+.006,instances,samples,points,scale:new T.Vector3(maxD,maxD,maxD),perBeadScale:true});
      redraw();
      return;
    }
    if(sylianka){
      buildSylianka(p);
      return;
    }
    const size=num(p.beadDiameter,.032,.018,.055);
    const count=Math.round(num(p.necklaceLayers,1,1,3));
    let previousFront=Infinity;
    for(let layer=0;layer<count;layer++){
      const requested=num(p.necklaceLength,.80,.68,1.1)+layer*.076;
      const diameter=chain?.012:size,clearance=diameter*.51+.004;
      const tight=clamp((.91-requested)/.23,0,1);
      const back=.453+.034*tight-layer*(diameter*.65+.006);
      // Fit the hanging front to the requested centreline length; the back
      // rests against the nape and each side follows the neckline surface.
      function trajectory(drop){
        let distance=0;
        const samples=[];
        for(let i=0;i<=96;i++){
          const {a,y,weight}=neckPath(profile,tau*i/96,back,drop,clearance);
          const r=profile(a,y)+clearance;
          const pt=new T.Vector3(r*Math.sin(a),y,r*Math.cos(a));
          if(i)distance+=pt.distanceTo(samples.at(-1).pt);
          samples.push({a,y,weight,pt,distance});
        }
        return samples;
      }
      let lo=.006,hi=.52;
      for(let k=0;k<10;k++){const mid=(lo+hi)*.5;if(trajectory(mid).at(-1).distance<requested)lo=mid;else hi=mid;}
      const drop=Math.min(.52,Math.max((lo+hi)*.5,back-previousFront+diameter+.008));
      previousFront=back-drop;
      const path=trajectory(drop),total=path.at(-1).distance;
      const number=Math.max(12,Math.round(total/(chain?.015:diameter*1.03)));
      const beveled=p.beadShape==='faceted',oval=p.beadShape==='oval';
      const g=chain?new T.TorusGeometry(1,.17,6,14):beveled?new T.IcosahedronGeometry(.5,0):new T.SphereGeometry(.5,12,9);
      if(!chain){
        const vertices=g.attributes.position,colors=[];
        for(let j=0;j<vertices.count;j++){
          const x=vertices.getX(j),y=vertices.getY(j),z=vertices.getZ(j);
          const shade=stone?.71+.25*Math.sin(y*27+Math.sin(x*12)*1.7)**2:.73+.24*Math.max(0,(-x+y+z)*1.2);
          colors.push(shade,shade,shade);
        }
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      }
      const instances=new T.InstancedMesh(g,chain?gold:stone?agate:pearl,number);
      instances.frustumCulled=false;neck.add(instances);
      const samples=[],points=[];let j=1;
      for(let i=0;i<number;i++){
        const distance=total*i/number;
        while(path[j].distance<distance)j++;
        const a=path[j-1],b=path[j],t=(distance-a.distance)/(b.distance-a.distance||1);
        samples.push({a:T.MathUtils.lerp(a.a,b.a,t),y:T.MathUtils.lerp(a.y,b.y,t),weight:T.MathUtils.lerp(a.weight,b.weight,t)});
        points.push(new T.Vector3());
      }
      layers.push({layer,chain,clearance,instances,samples,points,scale:chain?new T.Vector3(.010,.006,.007):new T.Vector3(diameter,diameter*(oval?1.28:1),diameter)});
    }
    redraw();
  }
  function update(a){
    appearance=a;
    const color=/^#[0-9a-f]{6}$/i.test(a.jewelryColor||'')?a.jewelryColor:null;
    earMetal.color.set(/^#[0-9a-f]{6}$/i.test(a.earColor||'')?a.earColor:'#bf9454');
    gold.color.set(color||'#bf9454');pearl.color.set(color||'#f4e8d0');agate.color.set(color||'#9f4631');
    for(const [name,g] of Object.entries(pairs))g.visible=a.ears!=='off'&&name===a.earrings;
    neck.visible=a.jewelry==='necklace';
    if(!neck.visible)return;
    const next=JSON.stringify([a.necklacePreset,a.necklaceLength,a.necklaceLayers,a.beadDiameter,a.beadShape,a.top,
      a.necklacePreset==='sylianka'?[a.necklaceWidth,a.necklaceCordLength,a.necklaceArc,a.necklaceFringe,a.jewelryColor]:null]);
    if(next!==signature){signature=next;build();}
  }
  // Refit after a delayed clothing swap. Visibility changes and new garment
  // arrivals affect the collision surface; movement never rebuilds the profile.
  function refit(){
    if(!neck.visible)return;
    const current=[];
    model.traverseVisible(n=>{if(n.isMesh&&/TailoredShell|StandingCollar|Blouse|UkrShirt|shirt|Collar/i.test(n.name))current.push(n.uuid);});
    const key=current.join('/');
    if(key!==garmentSignature){garmentSignature=key;profile=null;build();}
  }
  function advance(dt,_yaw,delta=0){
    let changed=false;
    for(const m of mounts){
      if(!pairs[m.type].visible||m.type==='stud')continue;
      if(pendulum(m.state,dt,delta*m.sign,m.type==='hoop'?85:63,6)){
        m.swing.rotation.x=m.state.a;m.swing.rotation.z=m.state.a*.28*m.sign;changed=true;
      }
    }
    if(neck.visible&&woven){
      const moved=woven.advance(dt,delta,false);
      const tied=tie?.advance(dt,delta,false);
      if(tied)knot.position.copy(tie.pts[tie.knot]);
      if(moved||tied){redraw();changed=true}
    }else if(neck.visible && pendulum(neckSpring,dt,-delta,57,6.4)){redraw();changed=true;}
    return changed;
  }
  return {update,refit,advance,dispose(){
    clear();earRoot.removeFromParent();neck.removeFromParent();
    earGeo.forEach(g=>g.dispose());[earMetal,gold,pearl,agate].forEach(m=>m.dispose());
  }};
}
