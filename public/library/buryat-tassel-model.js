import {winterTies} from './winter-ties.js';
import {winterBrim} from './buryat-fur.js';
import * as T from '../vendor/three/build/three.module.js';
import {installSilk} from './buryat-silk.js';
import {applyHatFit} from './hat-fit.js';
import {installFold} from './buryat-fold.js';

const tau=Math.PI*2;
const oval=1.075;
const rings=160;
export const winterHat={color:'#154775',trim:'#f8fafb',cord:'#941621',metal:'#b58955',tieColor:'#152f4a',cordLength:1.48,density:1.12};
export const defaultHat={
  color:'#224572',trim:'#392c2a',cord:'#d42625',metal:'#dfb360',
  tieColor:'#392c2a',tieLength:1,topSlope:18,topWidth:1,
  height:1,width:1,brim:1,furTurn:1,earCut:'arc',earOffset:0,earDepth:1,cordLength:1,density:1,stiffness:1
};

export function winterDimensions(parameters={}){
  const p={...defaultHat,...parameters};
  const white=p.style==='white';
  // Round the junction of the cone and the lowered cloth with a matching
  // tangent on both sides. Use the same profile for tassel contact.
  function rise(y){
    const h=y-.485;
    if(h>=.068)return Math.max(0,h);
    return Math.max(0,h+.068)**2/.272;
  }
  const shift=y=>white?-.155*rise(y)/(peak-.485):0;
  const radius=.324*T.MathUtils.clamp(p.width,.96,1.22);
  const peak=.445+(white?.358:.427)*T.MathUtils.clamp(p.height,.85,1.45);
  const top=white?radius*.17*T.MathUtils.clamp(+p.topWidth||1,.7,1.5):0;
  // The cut is a plane in hat space, independent of how the hat sits
  // on the head. Intersect each straight generator with y=peak+m(z-z0).
  const slope=white?Math.tan(T.MathUtils.degToRad(T.MathUtils.clamp(+p.topSlope||18,8,32))):0;
  function cutY(c,overhang=0){
    const k=slope*oval*c;
    return peak+k*(top+overhang)*(peak-.485)/(peak-.485-slope*shift(peak)+k*(radius-top));
  }
  const brim=T.MathUtils.clamp(p.brim,.65,1.4);
  function crown(y){
    return Math.max(0,radius-(radius-top)*rise(y)/(peak-.485));
  }
  // Photo 19: the brow narrows at the temple, then the fur flares behind
  // the ear. Measure both sides from the front meridian of the same cap.
  const shaped=p.earCut==='lobe';
  const earCenter=1.99+T.MathUtils.degToRad(T.MathUtils.clamp(Number(p.earOffset)||0,-18,18));
  const earDepth=T.MathUtils.clamp(Number(p.earDepth)||1,.5,1.4);
  function lobe(cosine){
    if(!shaped)return 0;
    const delta=Math.acos(T.MathUtils.clamp(cosine,-1,1))-earCenter;
    const distance=Math.abs(delta)/(delta<0?.875:1.42);
    return 1-T.MathUtils.smoothstep(distance,.12,1);
  }
  function bottom(cosine){
    if(shaped){
      const y=.399-brim*(.094*(1-cosine)+.165*earDepth*lobe(cosine));
      return y>.104?y:.054+.05*Math.exp((y-.104)/.05);
    }
    if(white)return .402-brim*(.117*(1-cosine)+.082*(1-cosine*cosine));
    return .389-brim*(.092*(1-cosine)+.138*Math.exp(-((cosine+.10)**2)/.095));
  }
  function lip(cosine){
    if(shaped)return .45+.079*cosine-.041*(1-cosine*cosine)+.100*lobe(cosine);
    return white?.455+.077*cosine:.44+brim*(.058*cosine+.022*Math.cos(4*Math.acos(T.MathUtils.clamp(cosine,-1,1))));
  }
  const turn=T.MathUtils.clamp(Number.isFinite(+p.furTurn)?+p.furTurn:1,0,2);
  return {radius,peak,top,cutY,brim,crown,bottom,lip,shift,turn,lobe,earDepth,earCenter};
}

function shell(rows,point,shift=()=>0){
  const position=[],tint=[],index=[];
  for(let row=0;row<=rows;row++){
    for(let j=0;j<rings;j++){
      const a=tau*j/rings;
      const [radius,y,shade]=point(a,row/rows);
      position.push(radius*Math.sin(a),y,radius*Math.cos(a)*oval+shift(y));
      tint.push(shade,shade,shade);
      if(row){
        const base=(row-1)*rings;
        const i=base+j,k=base+(j+1)%rings;
        index.push(i,k,i+rings,k,k+rings,i+rings);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function hatBody(group,p,d){
  function insert(name,geometry,color,metalness=0){
    const material=new T.MeshStandardMaterial({
      color,vertexColors:!!geometry.attributes.color,side:T.DoubleSide,
      metalness,roughness:metalness?.32:.91
    });
    material.userData.vertexShade = material.vertexColors;
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    group.add(mesh);
    return mesh;
  }
  const white=p.style==='white';
  insert('BuryatCrown',shell(64,(a,t)=>{
    const y=T.MathUtils.lerp(.477,d.cutY(Math.cos(a)),t);
    return [d.crown(y),y,1];
  },d.shift),p.color);
  if(white){
    // Photo 19 shows a broad, oblique frustum with yarn spread across the
    // cut end. The top is closed; it has no additional ball or finial.
    const cap=new T.CylinderGeometry(1,1,.008,rings);
    const pos=cap.attributes.position;
    for(let i=0;i<pos.count;i++){
      const c=pos.getZ(i),y=d.cutY(c,.010),r=d.crown(y)+.010;
      pos.setXYZ(i,pos.getX(i)*r,y-d.peak+pos.getY(i),d.shift(y)-d.shift(d.peak)+c*oval*r);
    }
    cap.computeVertexNormals();
    const lid=insert('BuryatTasselBinding',cap,p.cord);
    lid.position.set(0,d.peak,d.shift(d.peak));
  }else{
    for(const [name,y,r,h,color,metal] of [
      ['BuryatTasselBinding',-.002,.039,.024,p.cord,0],
      ['BuryatFinialBase',.016,.032,.014,p.metal,.65],
      ['BuryatFinial',.043,.024,.024,p.cord,.22]
    ]){
      const mesh=insert(name,new T.SphereGeometry(1,32,16),color,metal);
      mesh.position.y=d.peak+y;
      mesh.scale.set(r,h,r);
    }
  }
  return flaps=>{
    const start=group.children.length;
    if(flaps==='up'){
      insert('BuryatPocket',shell(24,(a,t)=>{
        const y=T.MathUtils.lerp(d.bottom(Math.cos(a))+.011,.477,t);
        // Close the channel at the seam, well below the mouth.
        return [d.crown(y)+.034*Math.max(0,1-9*t)**2,y,.78+.22*t];
      },d.shift),p.color);
    }
    if(white||flaps==='down'){
      winterBrim(insert,shell,{...p,flaps},d);
    }else{
      // The folded fur has a rounded cross-section and a separate inner return.
      insert('BuryatEarAndNapeFur',shell(30,(a,t)=>{
        const c=Math.cos(a),lower=d.bottom(c),upper=d.lip(c);
        const u=t*tau;
        const y=T.MathUtils.lerp(lower,upper,.5-.5*Math.cos(u));
        const grain=Math.sin(63*a+.85*Math.sin(15*u))+Math.cos(29*a+26*u);
        const inner=Math.max(0,-Math.sin(u));
        const r=d.radius+.031+(.019+.009*(d.turn-1))*Math.max(0,Math.sin(u))+.002*grain-.008*inner;
        return [r,y,.85+.10*grain+.12*Math.sin(u)];
      }),p.trim);
      const border=[];
      for(let j=0;j<rings;j++){
        const a=tau*j/rings;
        border.push(new T.Vector3((d.radius+.031)*Math.sin(a),d.lip(Math.cos(a)),(d.radius+.031)*Math.cos(a)*oval));
      }
      insert('BuryatBrimCord',new T.TubeGeometry(new T.CatmullRomCurve3(border,true),rings,.004,6,true),p.metal,.28);
    }
    return group.children.slice(start);
  };
}

export function buildTasselHat(parameters={}){
  const p={...defaultHat,...(parameters.style==='white'?winterHat:{}),...parameters};
  p.cordLength=T.MathUtils.clamp(Number(p.cordLength)||1,.45,2.4);
  const group=new T.Group();
  group.name='BuryatTasselHat';
  applyHatFit(group,p);
  const d=winterDimensions(p);
  const fold=installFold(group,p,d,hatBody(group,p,d));
  let silk=installSilk(group,p,d,fold.progress);
  // Reweaving the tassel must not re-cut the fur or interrupt a fold.
  group.userData.setSilk=values=>{
    const prior=group.getObjectByName('BuryatRedSilk');
    for(const key of ['density','stiffness','cordLength','cord']){
      if(values[key]!=null)p[key]=values[key];
    }
    p.cordLength=T.MathUtils.clamp(Number(p.cordLength)||1,.45,2.4);
    prior.removeFromParent();
    prior.geometry.dispose();
    prior.material.dispose();
    silk=installSilk(group,p,d,fold.progress);
    if(p.style==='white')group.getObjectByName('BuryatTasselBinding').material.color.set(p.cord);
  };
  group.userData.ownsClothMotion=true;
  const ties=winterTies(group,p,fold);
  function redraw(){
    ties.pin();
    ties.update(0,0,true,true);
  }
  redraw();
  group.userData.applyHatFit=params=>{
    ties.unpin();
    applyHatFit(group,params);
    redraw();
  };
  group.userData.setFlaps=(mode,{immediate=false}={})=>{
    ties.unpin();
    fold.set(mode,immediate);
    if(immediate)silk(0,0,0,{reset:true},fold.progress);
    redraw();
  };
  group.userData.advance=(dt,yaw,turn=0,motion={})=>{
    if(fold.moving)ties.unpin();
    const moving=fold.advance(dt);
    if(moving)ties.pin();
    const tying=ties.update(dt,turn,motion.reset,moving);
    return silk(dt,yaw,turn,motion,fold.progress)||moving||tying;
  };
  return group;
}
