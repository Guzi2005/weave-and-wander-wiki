import {lockPoint} from './hair-lock.js';
import {tiedStrip} from './tied-strip.js';
import {streamerEnds} from './braid-streamers.js';
import * as T from '../vendor/three/build/three.module.js';

import {attachmentFor,defaultAttachment,placementMatrix,pointOnScalp} from './braid-placement.js';
import {SCALP_CENTER,scalpSurfacePoint,projectOntoScalp} from './scalp-surface.js';

const tau=Math.PI*2;
const clamp=T.MathUtils.clamp;
const smooth=T.MathUtils.smoothstep;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const curve=points=>new T.CatmullRomCurve3(points,false,'centripetal');
const scalar=(value,fallback,min,max)=>clamp(Number.isFinite(Number(value))?Number(value):fallback,min,max);

export function workingStrands(mode,count){
  if(mode==='ponytail')return 1;
  if(mode==='twist')return 2;
  if(mode==='fishtail')return clamp(Math.round((Number(count)||6)/2)*2,4,12);
  return clamp(Math.round(Number(count)||3),3,8);
}

// Each row records the physical left-to-right order and the strand crossing on top.
// Fishtail transfers an outer section into the opposite bank, alternating banks.
function weaveRows(mode,n){
  let order=Array.from({length:n},(_,i)=>i);
  const start=order.join(','),rows=[];
  for(let beat=0;;beat++){
    const next=order.slice(),over=new Set();
    if(mode==='fishtail'){
      const from=beat%2===0?0:n-1,to=beat%2===0?n/2:n/2-1;
      const [moving]=next.splice(from,1);next.splice(to,0,moving);over.add(moving);
    }else{
      for(let j=beat%2;j<n-1;j+=2){
        [next[j],next[j+1]]=[order[j+1],order[j]];
        over.add(order[j+(beat%2)]);
      }
    }
    rows.push({from:order,to:next,over});
    order=next;
    if(beat%2===1 && order.join(',')===start)break;
  }
  return rows;
}

function displacement(mode,rows,n,strand,cycles,phase){
  const f=cycles+phase;
  // A continuous figure-eight passes over the centre and returns underneath.
  // The three phase offsets keep the outside locks moving between crossings.
  if(n===3){
    const angle=tau*(f+strand/3);
    return [Math.sin(angle),(mode==='reverse'?-1:1)*Math.sin(2*angle)];
  }
  if(mode==='twist'){
    const angle=tau*f+Math.PI*strand;
    return [Math.cos(angle),Math.sin(angle)];
  }
  const beat=f*(mode==='fishtail'?2:6),whole=Math.floor(beat);
  const row=rows[((whole%rows.length)+rows.length)%rows.length];
  const t=beat-whole,from=row.from.indexOf(strand),to=row.to.indexOf(strand);
  const lane=from+(to-from)*(.5-.5*Math.cos(Math.PI*t));
  let height=(row.over.has(strand)?1:-.66)*Math.sin(Math.PI*t);
  if(mode==='reverse')height=-height;
  return [(lane/(n-1)-.5)*2,from===to?0:height];
}

function scalpPoint(longitude,latitude,clearance=0){
  return scalpSurfacePoint(longitude,latitude,clearance);
}

// Turn around the head before dropping across the shoulder. Interpolating
// Cartesian endpoints directly would thread a back braid through the neck.
function plaitFall(p,base,length,index){
  const front=p.drape!=='back',side=base.x<0?-1:1;
  const startAngle=Math.atan2(Math.abs(base.x),base.z-SCALP_CENTER.z);
  const radius=Math.hypot(base.x,base.z-SCALP_CENTER.z);
  const spread=scalar(p.fall_spread,.185,0,.36);
  const wave=scalar(p.fall_wave,.25,0,1);
  const low=p.gather_nape&&p.style==='double';
  const reach=front?(low?.161:.167):-.26;
  return u=>{
    const drop=length*u,y=base.y-drop;
    const around=smooth(drop,0,Math.max(front?.32:.29,base.y+.17));
    // A centred plait passes beside the jaw first and only turns inward
    // below the collar, even when the scalp anchor was set at the nape.
    const lateral=front?T.MathUtils.lerp(Math.max(.18,spread),spread,smooth(-y,.055,.52)):spread;
    const targetAngle=Math.atan2(lateral,reach-SCALP_CENTER.z);
    const bust=smooth(-y,.12,.52),hip=smooth(-y,.49,1.09);
    const dz=reach+(front?1:-1)*(.032*hip-.016*bust)-SCALP_CENTER.z;
    const angle=T.MathUtils.lerp(startAngle,targetAngle,around);
    const r=T.MathUtils.lerp(radius+.021*Math.sin(Math.PI*around),Math.hypot(lateral,dz),around);
    if(low&&front){
      // Leave the hair mass behind the ear, then clear the jaw before folding
      // forward over the collar. The tail hangs vertically rather than curling back.
      const seat=smooth(-y,-.025,.24);
      const s=T.MathUtils.lerp(Math.max(.231,spread),spread,seat);
      const across=reach+.023*hip-.007*bust;
      const x=T.MathUtils.lerp(Math.abs(base.x),s,around)+.020*Math.sin(Math.PI*around);
      const fall=wave*seat;
      return v(side*(x+fall*(.037*Math.sin(drop*6+index*.48)+.085*smooth(-y,.18,.66))),
        y,T.MathUtils.lerp(base.z,across,smooth(drop,.025,.30))+.012*fall*Math.cos(drop*5+index));
    }
    const sway=wave*around;
    return v(side*(r*Math.sin(angle)+.056*sway*Math.sin(drop*8.2+index*.67)),y,
      SCALP_CENTER.z+r*Math.cos(angle)+.018*sway*Math.cos(drop*6+index));
  };
}

// Reconstruct the 50 knots and cubic handles of double-yak.tres as in
// tools/build_braid_styles.gd. Keep the two turns separate until the rear
// crossover. The slot transform matches mosuo_ensemble.glb in Head space.
function mosuoPath(){
  const knots=[];
  for(let i=0;i<=48;i++){
    const turn=i/24,a=-Math.PI+tau*turn,upper=smooth(turn,.87,1.10);
    knots.push(v(Math.sin(a)*(.345-.045*upper),.42+.215*upper+.045*Math.cos(a)+.025*Math.sin(a),
      Math.cos(a)*(.32-.04*upper)));
  }
  knots.push(v(-.06,.60,-.19));
  const slot=new T.Matrix4().makeRotationFromEuler(new T.Euler(-8*Math.PI/180,0,-4*Math.PI/180,'YXZ'));
  slot.setPosition(0,.055,-.025);
  const tangents=knots.map((_,i)=>knots[Math.min(49,i+1)].clone().sub(knots[Math.max(0,i-1)]).divideScalar(6));
  const path=new T.CurvePath();
  for(let i=0;i<49;i++){
    const a=knots[i],b=knots[i+1];
    path.add(new T.CubicBezierCurve3(a,a.clone().add(tangents[i]),b.clone().sub(tangents[i+1]),b));
  }
  // Match the phase of the low and high rings when blending the profiles.
  return Array.from({length:321},(_,i)=>{
    const k=49*i/320,j=Math.min(48,Math.floor(k));
    return path.curves[j].getPoint(k-j).applyMatrix4(slot);
  });
}
const mosuoKnots=mosuoPath();

// Place each turn on the measured cap, including after moving its pole.
// Close the spiral at the back, burying the loose ends under the adjacent turn.
function crownGuide(p,profile){
  const loops=Math.round(scalar(p['圈数'],2,1,4));
  const width=scalar(p['辫半宽 / m'],.12,.003,.22);
  const depth=scalar(p['径向厚度 / m'],.06,.003,.19);
  const matrix=placementMatrix(p),points=[];
  const step=Math.min(.75/Math.max(1,loops-1),width*4.6);
  const count=160*loops;
  for(let i=0;i<=count;i++){
    const u=i/count,turn=u*(loops+.09);
    const angle=Math.PI+tau*turn;
    const climb=clamp(turn-.5,0,loops-1);
    const lat=.82+.17*Math.cos(angle)+step*(climb-(loops-1)*.45);
    const seat=smooth(turn,0,.11)*smooth(loops+.09-turn,0,.11);
    const clearance=depth*(.32*seat-.92*(1-seat));
    const pt=projectOntoScalp(scalpPoint(angle,lat).applyMatrix4(matrix),clearance);
    if(profile)pt.lerp(mosuoKnots[i].clone().applyMatrix4(matrix),profile);
    points.push(pt);
  }
  const guide=curve(points);
  if(profile){
    const up=v(0,1,0).applyEuler(new T.Euler(-8*Math.PI/180,0,-4*Math.PI/180,'YXZ'));
    guide.crownUp=up.transformDirection(matrix);
    guide.crownMix=profile;
    guide.arcLengthDivisions=768;
  }
  return guide;
}

// All built-in guides are local to the animated Head bone.
function designGuides(p){
  const length=scalar(p.length,.68,.12,1.7);
  const loops=Math.round(scalar(p['圈数'],2,1,4));
  const num=p.style==='array'?Math.round(scalar(p.braid_count,16,2,80)):
    p.style==='scalp'?Math.round(scalar(p.braid_count,5,1,48)):p.style==='double'?2:1;
  const tie=scalar(p.bundle_tie,0,0,1);
  const placed=p.attachment_azimuth!=null||p.attachment_elevation!=null;
  if(p.weave_mode==='ponytail' && (p.style==='single'||p.style==='double')){
    const ap=attachmentFor(p);
    return Array.from({length:num},(_,i)=>{
      const az=p.style==='double'?Math.abs(ap.azimuth)*(i?1:-1):ap.azimuth;
      const azr=T.MathUtils.degToRad(az),root=pointOnScalp(az,ap.elevation,.002);
      const side=v(Math.sin(azr),0,Math.cos(azr)),points=[];
      const spread=.13+.05*scalar(p.puffiness,0,0,1);
      for(let j=0;j<=32;j++){
        const u=j/32;
        const stand=spread*(1-Math.exp(-u*10));
        const lift=.048*Math.sin(Math.min(1,u/.30)*Math.PI);
        const pt=root.clone().addScaledVector(side,stand+.055*Math.sin(u*Math.PI*1.6));
        pt.z+=.055*u*u;
        pt.y+=lift-length*u;points.push(pt);
      }
      const guide=curve(points);
      guide.motionRoot=root.clone();
      return guide;
    });
  }
  if(p.style==='bun'||p.style==='wreath'){
    const points=[],placement=placed?placementMatrix(p):new T.Matrix4();
    const depth=scalar(p.bun_depth,.16,.06,.24);
    const radialThickness=scalar(p['径向厚度 / m'],.042,.003,.19);
    for(let i=0;i<=160*loops;i++){
      const u=i/(160*loops);
      let point;
      if(p.style==='wreath'){
        // Hug the real HairCap contour above the forehead and behind both ears,
        // tucking both ends smoothly into the hair surface with zero floating gap.
        const angle=Math.PI+tau*(loops+.045)*u;
        const lat=.48+.44*Math.cos(angle)+(u-.5)*(loops-1)*.20;
        const inset=.004;
        const seat=Math.min(.012,radialThickness*.28)*smooth(u,0,.04)*(1-smooth(u,.96,1))-inset;
        point=scalpPoint(angle,lat,seat);
      }else{
        // A domed spiral growing flush out of the real occiput surface.
        const a=tau*(loops+.18)*u,theta=u*Math.PI*.5;
        const r=.145*scalar(p.bun_scale,1,.55,1.65)*Math.cos(theta);
        point=v(r*Math.sin(a),.38+r*.94*Math.cos(a),-.310-depth*Math.sin(theta));
      }
      points.push(point.applyMatrix4(placement));
    }
    return [curve(points)];
  }
  if(p.style==='array'){
    const depth=scalar(p['径向厚度 / m'],.022,.003,.19);
    const width=scalar(p['辫半宽 / m'],.048,.003,.22);
    const bundleRadius=Math.min(.065,.012*Math.sqrt(num));
    // Distribute evenly across the back and sides of the head in two subtly staggered layers
    // so braids form a cohesive, dense, natural hairstyle with no neck gaps or inter-braid clipping.
    return Array.from({length:num},(_,i)=>{
      const s=num===1?0:(i/(num-1)*2-1); // -1 (left temple) -> 0 (center back) -> +1 (right temple)
      const tier=i%2;
      // Back-centered azimuth fan: ±106° around the back (PI ± 1.85 rad)
      // Note: sin(PI + theta) = -sin(theta), so s>0 lies on -X and s<0 lies on +X.
      const az=Math.PI+s*1.85;
      const rootEl=1.12-.20*Math.abs(s)-tier*.15;
      // Hairline sits lower at the back nape (-0.28) and gently higher behind the ears (-0.15)
      const napeEl=-.28+.13*smooth(Math.abs(s),.55,1);
      const points=[];
      const scalpSteps=16;
      for(let j=0;j<=scalpSteps;j++){
        const f=j/scalpSteps;
        const el=T.MathUtils.lerp(rootEl,napeEl,f);
        // Push outer braids slightly toward the back (toward PI) near ear height so they clear ears
        const earPush=-Math.sign(s||0)*.08*Math.sin(Math.PI*f)*smooth(Math.abs(s),.68,1);
        const curAz=az+earPush;
        // Seat roots inside the HairCap, emerging to a 2-layer staggered surface by the nape
        const clearance=-.005+(.007+tier*.0065)*smooth(f,.06,.75);
        points.push(scalpPoint(curAz,el,clearance));
      }
      const base=points.at(-1).clone();
      // Natural U-shaped hemline (back longest, sides subtly layered shorter)
      const dropLength=length*(.88+.12*Math.cos(s*1.12)**2+.022*Math.sin(i*2.3));
      // Drape smoothly down on the SAME side as base.x, clearing collar, shoulders & back
      const xDir=base.x>=0?1:-1;
      const neckClearZ=-.225-.016*tier+.075*smooth(Math.abs(s),.55,1);
      const shoulderSpreadX=base.x*(.98+.04*smooth(Math.abs(s),.4,1));
      const curlPhase=i*1.9;
      for(let j=1;j<=28;j++){
        const u=j/28;
        const drape=smooth(u,0,.42);
        const y=base.y-dropLength*u;
        const x=T.MathUtils.lerp(base.x,shoulderSpreadX,drape)+(Math.abs(s)>.45?xDir*.014*smooth(u,.15,.65):0)+.006*Math.sin(u*5.5+curlPhase)*smooth(u,.15,1);
        const z=T.MathUtils.lerp(base.z,neckClearZ,drape)+.008*Math.cos(u*4.8+curlPhase)*smooth(u,.18,1)-.016*smooth(u,.35,1)*(1-Math.abs(s)*.5);
        const point=v(x,y,z);
        if(tie>0 && num>1){
          const gather=smooth(u,0,Math.max(.04,tie));
          const ring=(tier+.4)*bundleRadius*.65;
          const phi=i/num*tau;
          const gatheredX=Math.cos(phi)*ring;
          const gatheredZ=-.265+Math.sin(phi)*ring;
          point.x=T.MathUtils.lerp(point.x,gatheredX,gather);
          point.z=T.MathUtils.lerp(point.z,gatheredZ,gather);
          if(u>tie){
            const splay=smooth(u,tie,1)*.048;
            point.x+=Math.cos(phi)*splay;
            point.z+=Math.sin(phi)*splay;
          }
        }
        points.push(point);
      }
      if(placed){
        const matrix=placementMatrix(p,s<0?-1:1);
        const baseIndex=points.length-29,oldBase=points[baseIndex].clone();
        const from=defaultAttachment(p.style,p.weave_mode),to=attachmentFor(p);
        const turn=new T.Matrix4().makeRotationY(T.MathUtils.degToRad(to.azimuth-from.azimuth));
        points.forEach((pt,j)=>{
          if(j<=baseIndex)pt.applyMatrix4(matrix);
          else pt.sub(oldBase).applyMatrix4(turn).add(points[baseIndex]);
        });
      }
      const guide=curve(points);
      guide.motionRoot=points[scalpSteps].clone();
      return guide;
    });
  }
  return Array.from({length:num},(_,i)=>{
    const side=num===1?1:(i/(num-1)*2-1);
    const az=p.style==='double'?side*1.65:p.style==='scalp'?side*.96:1.95;
    let points=[];
    if(p.style==='scalp'){
      for(let j=0;j<=26;j++){
        const t=j/26,theta=.36+t*2.25;
        const x=side*(.235-.045*(1-Math.sin(theta*.5)));
        const dir=v(x,Math.sin(theta)*.33,Math.cos(theta)*.32);
        const curAz=Math.atan2(dir.x,dir.z);
        const curEl=Math.asin(clamp(dir.y/dir.length(),-1,1));
        points.push(scalpPoint(curAz,curEl,-.002+.004*smooth(t,0,.25)));
      }
    }else{
      for(let j=0;j<=14;j++){
        const f=j/14;
        points.push(scalpPoint(az,1.23-f*1.12,-.005+.008*smooth(f,.05,.4)));
      }
    }
    let nape;
    const plait=p.style==='double'||p.style==='single';
    if(p.gather_nape&&plait){
      // This style is gathered at the nape, not braided across the crown.
      const ap=attachmentFor(p);
      const azimuth=num===1?ap.azimuth:side*Math.abs(ap.azimuth);
      const root=pointOnScalp(azimuth,ap.elevation,-.032);
      // The mesh ends in a flat arc at y=.091. The first crossing belongs
      // below it. Keep high, hand-picked attachments available in the editor.
      const low=smooth(-ap.elevation,9,24);
      if(low>0){
        const a=T.MathUtils.degToRad(azimuth);
        root.lerp(v(.221*Math.sin(a),.052,.244*Math.cos(a)-.022),low);
        nape={a,low,side,num};
      }
      points=[root];
    }else if(placed&&plait){
      const matrix=placementMatrix(p,side<0?-1:1);
      points.forEach(pt=>pt.applyMatrix4(matrix));
    }
    const base=points.at(-1);
    const fall=plait?plaitFall(p,base,length,i):null;
    const bundleRadius=Math.min(.065,.012*Math.sqrt(num));
    for(let j=1;j<=28;j++){
      const u=j/28;
      const point=fall?fall(u):base.clone().add(v(.032*Math.sin(az)*Math.sin(u*Math.PI),-length*u,.055*Math.cos(az)*u));
      if(tie>0 && num>1){
        const gather=smooth(u,0,Math.max(.04,tie));
        const front=plait&&p.drape!=='back',targetAngle=front?0:Math.PI;
        const startAngle=Math.atan2(point.x,point.z);
        const sweep=Math.atan2(Math.sin(targetAngle-startAngle),Math.cos(targetAngle-startAngle));
        const phi=startAngle+sweep*gather,r=T.MathUtils.lerp(Math.hypot(point.x,point.z),front?.35:.34,gather);
        point.x=r*Math.sin(phi)+Math.cos(i/num*tau)*bundleRadius*gather;
        point.z=r*Math.cos(phi)+Math.sin(i/num*tau)*bundleRadius*gather;
      }
      points.push(point);
    }
    if(placed&&!plait){
      const matrix=placementMatrix(p,side<0?-1:1);
      const baseIndex=points.length-29,oldBase=points[baseIndex].clone();
      const from=defaultAttachment(p.style,p.weave_mode),to=attachmentFor(p);
      const yaw=to.azimuth-from.azimuth;
      const turn=new T.Matrix4().makeRotationY(T.MathUtils.degToRad(yaw));
      points.forEach((pt,j)=>{
        if(j<=baseIndex)pt.applyMatrix4(matrix);
        else pt.sub(oldBase).applyMatrix4(turn).add(points[baseIndex]);
      });
    }
    const guide=curve(points);
    guide.motionRoot=base.clone();
    guide.nape=nape;
    return guide;
  });
}

// Stations are in the guide's attachment space. A column-major matrix maps
// strand-local (width, lift, forward) onto the scalp/guide at each sample.
export function sampleBraidGuide(guide,steps,{crown=false,style='single',drape}={}){
  const centers=guide.getSpacedPoints(steps);
  let previous;
  const frames=centers.map((point,i)=>{
    const along=centers[Math.min(steps,i+1)].clone().sub(centers[Math.max(0,i-1)]).normalize();
    let outward=crown?v(point.x,0,point.z):point.clone().sub(SCALP_CENTER);
    if(crown||style!=='bun'){
      if(!crown&&point.y<SCALP_CENTER.y-.04){
        // Below the hairline keep radial orientation horizontal relative to head/neck axis
        outward.set(point.x,Math.max(0,point.y-SCALP_CENTER.y)*.25,point.z-SCALP_CENTER.z);
        // Below the ears the flat face of the plait settles against the
        // garment. A continuously radial frame shows only the narrow edge.
        if(drape){
          const angle=Math.atan2(outward.x,outward.z),target=drape==='front'?0:Math.PI;
          const yaw=angle+Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*smooth(-point.y,.07,.36);
          outward.set(Math.sin(yaw),0,Math.cos(yaw));
        }
      }
    }else{
      outward=v(point.x/(.306*.306),(point.y-SCALP_CENTER.y)/(.328*.328),(point.z-SCALP_CENTER.z)/(.316*.316));
    }
    outward.addScaledVector(along,-along.dot(outward));
    if(outward.lengthSq()<.00001){
      const axis=Math.abs(along.z)<.9?v(0,0,1):v(1,0,0);
      outward=axis.addScaledVector(along,-along.dot(axis));
    }
    if(guide.crownUp){
      const radial=along.clone().cross(guide.crownUp).normalize();
      outward.normalize().lerp(radial,guide.crownMix);
    }
    // Parallel transport across the shoulder, then ease the braid flat.
    // A purely radial frame can flip when the tangent passes under the ear.
    if(previous&&drape){
      const carry=previous.y.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(previous.along,along));
      const twist=Math.atan2(carry.clone().cross(outward).dot(along),carry.dot(outward));
      const ds=point.distanceTo(previous.point);
      outward=carry.applyAxisAngle(along,clamp(twist*(1-Math.exp(-ds*18)),-ds*7,ds*7));
    }
    const y=outward.normalize(),x=y.clone().cross(along).normalize();
    previous={y,along,point};
    return {point,along,x,y,matrix:new T.Matrix4().makeBasis(x,y,along).setPosition(point)};
  });
  return {frames,endTransform:frames.at(-1).matrix.clone()};
}

function makeBuffer(){
  return {positions:[],colors:[],indices:[],ribbons:[]};
}
// The base hair uses the swatch directly in linear space. Mix the braid's
// local ink plate back toward that pigment before the shared costume shader
// adds its normal-based tone. Keep the crossing shadows and fibre variation.
export const hairInkTone=tone=>1+(tone-1)*.62;

function surface(buf,frames,sides,tint,hair=false,capTip=false){
  const base=buf.positions.length/3;
  frames.forEach((f,i)=>{
    for(let j=0;j<sides;j++){
      const a=tau*j/sides;
      const pt=lockPoint(f,a);
      buf.positions.push(pt.x,pt.y,pt.z);
      const plate=f.shade(i,j,a);
      const tone=hair?hairInkTone(plate):plate;
      buf.colors.push(tint.r*tone,tint.g*tone,tint.b*tone);
      if(i===frames.length-1)continue;
      const m=base+i*sides+j,k=base+i*sides+(j+1)%sides;
      buf.indices.push(m,k,m+sides,k,k+sides,m+sides);
    }
  });
  if(capTip){
    const last=base+(frames.length-1)*sides;
    for(let j=1;j<sides-1;j++)buf.indices.push(last,last+j,last+j+1);
  }
}
// A closed, combed volume. Its outer arc follows the cap, the inner arc
// stays buried. Sweep in azimuth so an off-centre knot hugs the occiput.
function addNape(buf,guide,width,depth,tint,fiber){
  const {a,low,side,num}=guide.nape,root=guide.motionRoot;
  const mid=num===1?Math.PI:side*2.37,span=num===1?1.48:.785;
  const angleToRoot=Math.atan2(Math.sin(a-mid),Math.cos(a-mid));
  const base=buf.positions.length/3,cols=num===1?128:80,rows=36;
  const tangent=guide.getTangentAt(0),out=v(Math.sin(a),0,Math.cos(a));
  const across=out.clone().cross(tangent).normalize();
  const normal=tangent.clone().cross(across).normalize();
  for(let i=0;i<=rows;i++){
    const u=i/rows,merge=smooth(u,.44,1),pull=smooth(u,.15,.98);
    for(let j=0;j<cols;j++){
      const theta=tau*j/cols,f=Math.cos(theta),face=Math.sin(theta);
      const phi=mid+angleToRoot*pull*.86+span*f*(1-.83*pull);
      const comb=Math.cos((num===1?34:19)*f+.65*Math.sin(u*4+f*2));
      const lift=.012*face+.003*fiber*comb-.022*(1-smooth(u,0,.38));
      const pt=scalpSurfacePoint(phi,-.05-.385*smooth(u,0,.56),lift);
      const fall=smooth(u,.43,.88);
      pt.y-=.087*fall;
      pt.addScaledVector(v(Math.sin(phi),0,Math.cos(phi)),-.044*fall);
      const end=root.clone().addScaledVector(across,f*width*.85)
        .addScaledVector(normal,depth*face*.83).addScaledVector(tangent,.027);
      pt.lerp(end,merge).lerp(root,1-low);
      buf.positions.push(pt.x,pt.y,pt.z);
      const ink=1+fiber*.077*comb-.055*pull;
      buf.colors.push(tint.r*ink,tint.g*ink,tint.b*ink);
      if(i){
        const k=base+i*cols+j,l=base+i*cols+(j+1)%cols;
        buf.indices.push(k-cols,l-cols,k,l-cols,l,k);
      }
    }
  }
  const last=base+rows*cols;
  for(let j=1;j<cols-1;j++)buf.indices.push(base,base+j+1,base+j,last,last+j,last+j+1);
}

// Sample the convex outline of the actual locks at the tie, including yarn thickness.
function addHairTie(buf,p,basis,locks){
  const {point,x,y,along}=basis;
  const tint=new T.Color(p.tie_color||'#aa4149');
  const width=scalar(p.tie_width,.022,.006,.07);
  const turns=p.tie_style==='plain'?Math.round(scalar(p.tie_wraps,1,1,4)):1;
  // Clip strand polygons to the full width of each wrap, including the
  // diagonals of the triangles joining successive cross sections.
  const count=48;
  const normals=Array.from({length:count},(_,i)=>[Math.cos(tau*i/count),Math.sin(tau*i/count)]);
  let anchor;
  for(let turn=0;turn<turns;turn++){
    const offset=(turn-(turns-1)/2)*width*.8,low=offset-width/2,high=offset+width/2;
    const support=new Float64Array(count).fill(-Infinity);
    function include(pt){
      for(let i=0;i<count;i++)support[i]=Math.max(support[i],pt.x*normals[i][0]+pt.y*normals[i][1]);
    }
    function clip(a,b){
      if(a.z>=low&&a.z<=high)include(a);
      for(const z of [low,high]){
        if((a.z<z)===(b.z<z))continue;
        include(a.clone().lerp(b,(z-a.z)/(b.z-a.z)));
      }
    }
    for(const lock of locks){
      let previous;
      for(const f of lock.frames){
        const ring=Array.from({length:lock.sides},(_,i)=>{
          const a=tau*i/lock.sides;
          const q=lockPoint(f,a).sub(point);
          return v(q.dot(x),q.dot(y),q.dot(along));
        });
        for(let i=0;i<ring.length;i++){
          const j=(i+1)%ring.length;
          clip(ring[i],ring[j]);
          if(previous){clip(previous[i],ring[i]);clip(previous[j],ring[i]);}
        }
        previous=ring;
      }
    }
    if(!Number.isFinite(support[0])){
      // At a free endpoint a wrap can extend past the last triangulated row.
      for(const lock of locks){
        const f=lock.atTie;
        for(let i=0;i<count;i++){
          const radial=x.clone().multiplyScalar(normals[i][0]).addScaledVector(y,normals[i][1]);
          support[i]=Math.max(support[i],radial.dot(f.center.clone().sub(point))+Math.hypot(f.rx*radial.dot(f.x),f.ry*radial.dot(f.y)));
        }
      }
    }
    const band=normals.map(([nx,ny],i)=>{
      const j=(i+1)%count,[mx,my]=normals[j],det=nx*my-ny*mx;
      const a=support[i]+.0025,b=support[j]+.0025;
      const center=point.clone().addScaledVector(x,(a*my-ny*b)/det)
        .addScaledVector(y,(nx*b-a*mx)/det).addScaledVector(along,offset);
      const radial=x.clone().multiplyScalar(nx+mx).addScaledVector(y,ny+my).normalize();
      return {center,x:radial,y:along,rx:.0026,ry:width/2,shade:()=>.96};
    });
    if(['bow','single-loop'].includes(p.tie_style)){
      const wrap=Array.from({length:count+1},(_,i)=>band[(count/4+i)%count].center);
      const base=buf.positions.length/3;
      const {frames,tails}=tiedStrip({wrap,right:x,out:y,down:along,width,style:p.tie_style,
        span:scalar(p.tie_span,.1,.035,.22),length:scalar(p.tie_length,.15,.03,2.8)});
      surface(buf,frames,8,tint);
      for(const tail of tails)buf.ribbons.push({start:base+tail.row*8,direction:tail.direction,
        sides:8,centers:tail.centers.map(point=>point.toArray())});
      return;
    }
    band.push(band[0]);
    surface(buf,band,8,tint);
    anchor=band[count/4].center;
  }
  if(p.tie_style==='plain')return;
  function strip(path,halfWidth,length=0,color=tint,depth=0){
    const free=length>0;
    const segments=free?Math.max(24,Math.ceil(length/.045)):24;
    const frames=Array.from({length:segments+1},(_,i)=>{
      const u=i/segments,[side,down,out]=path(u);
      return {center:anchor.clone().addScaledVector(x,side).addScaledVector(along,down).addScaledVector(y,out),u};
    });
    if(free){
      // Keep a fixed arc length. Let the strip hang down even when the
      // guide at its attachment happens to point sideways.
      const center=frames[0].center.clone();
      const side=x.clone().setY(0);
      if(side.lengthSq()<.001)side.set(1,0,0);
      side.normalize();
      const outward=v(-side.z,0,side.x);
      const direction=v(0,0,0);
      for(let i=1;i<frames.length;i++){
        const u=(i-.5)/(frames.length-1),slope=path(u)[0]/(length*u);
        direction.copy(side).multiplyScalar(slope*Math.exp(-3*u)+.075*Math.sin(8*u))
          .addScaledVector(outward,depth*Math.exp(-2*u)+.09*Math.cos(7*u));
        direction.y=-1;
        frames[i].center.copy(center.addScaledVector(direction.normalize(),length/(frames.length-1)));
      }
      buf.ribbons.push({start:buf.positions.length/3,sides:8,centers:frames.map(f=>f.center.toArray())});
    }
    frames.forEach((f,i)=>{
      const tangent=frames[Math.min(i+1,segments)].center.clone().sub(frames[Math.max(0,i-1)].center).normalize();
      f.x=tangent.clone().cross(y).normalize();f.y=tangent.clone().cross(f.x).normalize();
      f.rx=halfWidth;f.ry=.002;f.shade=()=>.88+.12*Math.cos(f.u*Math.PI);
    });
    surface(buf,frames,8,color);
  }
  const ends=streamerEnds(p);
  ends.forEach(({length,width:bandWidth,angle,color},i)=>{
    const radians=angle*Math.PI/180;
    const depth=ends.length>2?.32*Math.sin(tau*(i+.25)/ends.length):0;
    const side=u=>length*(Math.sin(radians)*u+Math.sign(angle)*.05*Math.sin(tau*u));
    strip(u=>[side(u),length*Math.cos(radians)*u,.008+.016*Math.sin(Math.PI*u)],bandWidth*.5,length,color?new T.Color(color):tint,depth);
  });
  // A short wrap binds the two wings or tails together at their common origin.
  strip(u=>[0,(u-.5)*width*1.4,.014+.005*Math.sin(Math.PI*u)],width*.50);
}
function geometry(buf){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(buf.positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(buf.colors,3));
  g.setIndex(buf.indices);g.computeVertexNormals();return g;
}


// Guide → moving braid frame → crossing schedule → strand/ribbon sections → assembled mesh.
// Pure with respect to its inputs; the caller owns the returned BufferGeometry.
export function buildBraidAssembly(p,crownPath=null,{onStrand}={}){
  const supplied=p.guide_curve;
  const crown=!supplied && (!p.style||p.style==='crown');
  const externalCrown=crown&&!!crownPath;
  const profile=crown&&!externalCrown&&Number(p['圈数'])===2?scalar(p.crown_profile,0,0,1):0;
  let guides=crown?[crownPath||crownGuide(p,profile)]:supplied?[]:designGuides(p);
  if(supplied){
    const guide=Array.isArray(supplied)?curve(supplied.map(pt=>pt.isVector3?pt.clone():new T.Vector3(...pt))):supplied;
    if(!guide?.getSpacedPoints || guide.getLength()<1e-7)throw Error('导引线需要两个以上相异点');
    if(Number(p.length)>0){
      const points=guide.getSpacedPoints(160),anchor=points[0].clone(),scale=Number(p.length)/guide.getLength();
      guides=[curve(points.map(pt=>pt.sub(anchor).multiplyScalar(scale).add(anchor)))];
    }else guides=[guide];
  }
  const mode=p.weave_mode||'classic',n=workingStrands(mode,p.strand_count??p['编织股数']);
  const rows=mode==='twist'||mode==='ponytail'||n===3?[]:weaveRows(mode,n);
  const buf=makeBuffer(),ends=[],motionRanges=[];
  let accessoryTransform=null;
  const tintHair=new T.Color(p.发辫色||p.发色||'#29252b'),tintRibbon=new T.Color(p.ribbon_color||'#aa4149');
  const depth=scalar(p['径向厚度 / m'],.06,.003,.19);
  const width=scalar(p['辫半宽 / m'],.12,.003,.22);
  const pitch=scalar(p.twist_pitch??p['交叉节距 / m'],.35,.04,.8);
  const bias=scalar(p.pitch_bias,0,-.6,.6);
  const plait=n===3&&['single','double'].includes(p.style);
  const gathered=plait&&p.gather_nape&&!supplied;
  const gain=scalar(p['单股粗细倍率'],1,.1,2.5), phase=scalar(p['交叉相位 / °'],0,-360,360)/360;
  const fiber=scalar(p['纤维纹理强度'],.5,0,1),puff=scalar(p.puffiness,0,0,1);
  const taper=scalar(p.taper,.55,-1,1),feed=scalar(p.feed_mask,0,0,1);
  function materialShade(spec,hairShade,angle,u){
    if(spec?.material==='ribbon')return .94+.06*Math.cos(angle-.4);
    if(spec?.material==='yarn')return .84+.10*Math.cos(angle)+.06*Math.cos(5*angle+u*85);
    return hairShade;
  }
  const ribbon=p.ribbon_slot==null?-1:Number(p.ribbon_slot);
  // Put all stationary nape fans before the contiguous motion ranges.
  for(const guide of guides)if(guide.nape)addNape(buf,guide,width,depth,new T.Color(p.发色||tintHair),fiber);
  for(let gi=0;gi<guides.length;gi++){
    const guide=guides[gi],length=guide.getLength();
    if(guide.motionRoot){
      const start=guide.points.findIndex(pt=>pt.equals(guide.motionRoot));
      const hanging=curve(guide.points.slice(Math.max(0,start)));
      const count=clamp(Math.ceil(hanging.getLength()/(mode==='ponytail'?.11:.12)),4,22);
      motionRanges.push({start:buf.positions.length/3,root:guide.motionRoot.toArray(),
        pivots:hanging.getSpacedPoints(count).map(pt=>pt.toArray())});
    }
    const samplesPerCycle=mode==='fishtail'?28:n===3?48:32;
    const sides=guides.length>10?10:guides.length>3?16:28;
    const detailBudget=Math.max(24,Math.floor(175000/(guides.length*n*sides)));
    const steps=Math.max(profile?768:24,Math.min(detailBudget,1000,Math.ceil(length/pitch*samplesPerCycle)));
    const {frames:moving,endTransform}=sampleBraidGuide(guide,steps,{crown:externalCrown,style:p.style,
      drape:plait&&!supplied?(p.drape||'front'):null});
    ends.push(endTransform);
    const tieActive=['plain','bow','single-loop','streamers'].includes(p.tie_style);
    const tieIndex=Math.round(steps*scalar(p.tie_position,.82,0,1)),tieLocks=[];
    const tieU=tieIndex/steps;
    const loose=tieActive&&p.tie_loose===true;
    const wrapWidth=scalar(p.tie_width,.022,.006,.07)*(p.tie_style==='plain'?scalar(p.tie_wraps,1,1,4):1);
    const margin=Math.ceil((wrapWidth+width*3)*steps/length)+2;
    function section(frames,sides){
      return {atTie:frames[tieIndex],frames:frames.slice(Math.max(0,tieIndex-margin),tieIndex+margin+1),sides};
    }
    function cinchScale(i){
      if(!tieActive)return 1;
      const distance=Math.abs(i-tieIndex)*length/steps;
      return .70+.30*smooth(distance,wrapWidth*.35,wrapWidth*.5+width*.65);
    }
    if(mode==='ponytail'){
      const lock=p.strand_materials?.[0];
      // One untwisted lock, cinched at the scalp; the silhouette widens below
      // the elastic and narrows to a free tip. Longitudinal facets suggest fibre.
      const weight=lock?.material==='yarn'?scalar(lock.thickness,1,.5,2):1;
      const radius=width*weight*(p.style==='double'?.83:1);
      const cinch=.045;
      const frames=moving.map(({point,x,y},i)=>{
        const u=i/steps;
        const narrow=(1-(.52+.42*Math.max(0,taper))*smooth(u,.35,.94))*(1-.95*smooth(u,.93,1));
        const flare=1+.65*smooth(u,.62,1);
        const volume=(.58+.56*smooth(u,cinch,.24))*T.MathUtils.lerp(narrow,flare,Math.max(0,-taper));
        const flow=(1+puff*.34*Math.sin(u*Math.PI))*cinchScale(i)*(loose?1+.6*smooth(u,tieU,1):1);
        return {center:point,x,y,rx:radius*volume*flow*gain,ry:Math.max(.0004,depth*weight*volume*flow*gain),
          shade:(_i,j,a)=>materialShade(lock,.82+.18*Math.cos(a-.4),a,u)*(1-fiber*.13*(.5+.5*Math.cos(j*3+.18*Math.sin(u*6))))};
      });
      surface(buf,frames,22,lock?.color?new T.Color(lock.color):tintHair,true,taper<0);
      if(onStrand)onStrand({guideIndex:gi,strandIndex:0,isRibbon:false,samples:frames.map((f,i)=>({
        position:f.center.clone(),radiusX:f.rx,radiusY:f.ry,matrix:moving[i].matrix.clone()
      }))});
      if(p.tie_style!=null){
        if(tieActive)addHairTie(buf,p,moving[tieIndex],[section(frames,22)]);
        continue;
      }
      const t=Math.max(1,Math.round(cinch*steps)),frame=frames[t],basis=moving[t];
      const band=Array.from({length:33},(_,j)=>{
        const a=tau*j/32,c=Math.cos(a),sn=Math.sin(a);
        const radial=basis.x.clone().multiplyScalar(c).addScaledVector(basis.y,sn);
        return {center:frame.center.clone().addScaledVector(basis.x,c*(frame.rx+.002)).addScaledVector(basis.y,sn*(frame.ry+.002)),
          x:radial,y:basis.along,rx:.003,ry:.007,shade:()=>.95};
      });
      surface(buf,band,8,tintRibbon);
      continue;
    }
    const density=p.style==='array'?Math.min(1,2.75/Math.sqrt(guides.length)):p.style==='scalp'?Math.min(1,1.65/Math.sqrt(guides.length)):1;
    for(let strand=0;strand<n;strand++){
      const material=p.strand_materials?.[strand];
      const isRibbon=material?material.material==='ribbon':strand===ribbon;
      const isHair=!isRibbon&&material?.material!=='yarn';
      const weight=material?.material==='yarn'?scalar(material.thickness,1,.5,2):1;
      const tint=material?.color?new T.Color(material.color):isRibbon?tintRibbon:tintHair;
      const feathered=plait&&isHair&&!tieActive&&taper>0;
      const stop=loose?tieU:feathered?.89:1;
      const frames=moving.map(({point,x,y},i)=>{
        const u=i/steps;
        const t=Math.min(u,stop);
        const cycles=length*t*(1+bias*(t-1))/pitch;
        const [lane,z]=displacement(mode,rows,n,strand,cycles,phase+(gathered?gi*.08:0));
        const feedAt=typeof p.feed_mask==='function'?scalar(p.feed_mask(u),0,0,1):feed;
        const startGain=1-feedAt*(1-smooth(u,0,.46))*.8;
        const rootBlend=gathered?1.06-.06*smooth(u,0,.14):!crown && !supplied && ['single','double','array'].includes(p.style)?.42+.58*smooth(u,0,.11):1;
        const tip=1-Math.min(.94,(plait?1.25:.60)*Math.max(0,taper))*smooth(u,plait?.93:.965,1);
        const narrowing=(1-taper*smooth(u,plait?.34:.7,1))*tip;
        const tucked=1-.58*smooth(u,.94,1);
        const scale=cinchScale(i)*density*startGain*rootBlend*(1+puff*.4)*
          T.MathUtils.lerp(narrowing,tucked-.54*(taper-.36)*smooth(u,.7,1),profile);
        const release=loose?smooth(u,tieU,1):0;
        const fan=plait?0:release*Math.min((1-tieU)*length*.32,width*2)*density;
        const feather=feathered?smooth(u,stop,1):0;
        const tail=plait&&isHair?Math.max(release,feather):0;
        const gather=isHair&&gathered?smooth(length*u,0,.085):1;
        const laneScale=plait?.62:mode==='twist'?.47:.68-.06*profile;
        const offset=width*laneScale*scale+fan, lift=depth*(.64-.02*profile)*scale+fan*.6;
        // Preserve the angular order at release instead of re-sorting by strand ID.
        const cross=lane*(1-.27*tail);
        const mirror=gathered&&p.style==='double'&&gi===0?-1:1;
        const center=point.clone().addScaledVector(x,cross*offset*mirror*(.73+.27*gather))
          .addScaledVector(y,z*lift*(1-.48*tail)*gather);
        if(tail>0){
          const q=(u-stop)/(1-stop),freeLength=Math.min(width,length*(1-stop)*.38);
          const arc=Math.sin(q*Math.PI*.82)*smooth(q,0,.42);
          center.addScaledVector(x,freeLength*(.21*arc+.082*lane*tail)*mirror)
            .addScaledVector(y,freeLength*(.09*arc+.06*z*tail))
            .addScaledVector(moving[i].along,-freeLength*(.26+.19*lane+.055*z)*tail);
        }
        const r=width*scale*gain*weight*(mode==='fishtail'?1.35/n:plait?.47:mode==='twist'?.53:.45);
        const flow=1.65*strand+.78*Math.sin(9*u+gi)+.46*lane;
        const fold=(1-tail)*gather;
        const spread=1+.2*fold*Math.abs(lane)+.07*Math.sin(flow+2*u);
        const tipScale=1-.96*tail**1.7;
        const rx=isRibbon?r*1.1:isHair?T.MathUtils.lerp(r*1.13*spread*tipScale,width*scale*gain*.46*1.12,profile):r;
        const ry=isRibbon?Math.max(.0008,r*.13):isHair?
          T.MathUtils.lerp(depth*scale*gain*(mode==='fishtail'?.51:.70)*(1-.23*Math.abs(lane)*fold)*tipScale,width*scale*gain*.46*.82,profile):r*.86;
        const hair=isHair?{flow,fiber,profile,bend:mirror*lane*fold}:null;
        const guideShade=p.style==='array'?.94+.06*Math.sin(gi*2.39996):1;
        const shade=(_i,j,a)=>{
          const face=Math.sin(a),ridge=Math.cos(6*a+flow);
          const seam=(1-smooth(Math.abs(face),.16,.52))*.23*(1-.7*tail);
          const ink=1+.09*Math.sin(flow)+.57*z*face*fold-seam+.24*fiber*ridge;
          return materialShade(material,ink,a,u)*guideShade;
        };
        return {center,x,y,rx,ry,shade,hair};
      });
      if(isRibbon && Number(p.ribbon_tail)>0){
        const last=frames.at(-1),dir=moving.at(-1).along;
        for(let j=1;j<=12;j++){
          const t=j/12,l=scalar(p.ribbon_tail,0,0,1);
          const center=last.center.clone().addScaledVector(dir,l*t*(1-.65*t))
            .addScaledVector(last.x,.16*l*Math.sin(t*4)).addScaledVector(v(0,-1,0),l*t*t*.65);
          frames.push({...last,center,rx:Math.max(last.rx,width*.35*density),ry:Math.max(.0008,last.ry)});
        }
      }
      for(let k=0;k<frames.length;k++){
        const f=frames[k],tangent=frames[Math.min(frames.length-1,k+1)].center.clone().sub(frames[Math.max(0,k-1)].center).normalize();
        const side=f.y.clone().cross(tangent);
        if(side.lengthSq()>.00001){f.x=side.normalize();f.y=tangent.clone().cross(f.x).normalize();}
      }
      if(onStrand)onStrand({guideIndex:gi,strandIndex:strand,isRibbon,samples:frames.map((f,i)=>{
        const along=frames[Math.min(frames.length-1,i+1)].center.clone().sub(frames[Math.max(0,i-1)].center).normalize();
        const side=f.x.clone().addScaledVector(along,-f.x.dot(along)).normalize();
        return {position:f.center.clone(),radiusX:f.rx,radiusY:f.ry,
          matrix:new T.Matrix4().makeBasis(side,along.clone().cross(side),along).setPosition(f.center)};
      })});
      if(tieActive)tieLocks.push(section(frames,isRibbon?4:sides));
      surface(buf,frames,isRibbon?4:sides,tint,isHair,taper<0||plait);
    }
    if(tieActive)addHairTie(buf,p,moving[tieIndex],tieLocks);
    // Scalp feed draws small oblique pickups from the surrounding cap into alternating crossovers.
    if(!crown && feed>0 && p.style==='scalp'){
      for(let pick=1;pick<=8;pick++){
        const f=moving[Math.round(steps*(.035+pick*.024))],side=pick%2?1:-1;
        const feedFrames=Array.from({length:8},(_,j)=>{
          const t=j/7;
          return {center:f.point.clone().addScaledVector(f.x,side*(1-t)*.055*feed)
            .addScaledVector(f.along,-(1-t)*.06),x:f.x,y:f.y,rx:.002+.005*t,ry:.002+.002*t,shade:()=>.83};
        });
        surface(buf,feedFrames,5,tintHair,true);
      }
    }
  }
  if(p.bundle_tie>0 && !crown && !['bun'].includes(p.style)){
    const guide=guides[0],u=scalar(p.bundle_tie,.8,.01,1);
    // The constructed tail occupies the final 28 control points.
    const t=supplied?u:(guide.points.length-29+u*28)/(guide.points.length-1);
    const anchor=guide.getPoint(t);
    for(let i=1;i<guides.length;i++)anchor.add(guides[i].getPoint(t));
    anchor.divideScalar(guides.length);
    const r=guides.length>1?Math.min(.052,.010*Math.sqrt(guides.length))+width*.32:width*.9;
    const ring=Array.from({length:33},(_,j)=>{
      const a=tau*j/32,radial=v(Math.cos(a),0,Math.sin(a));
      return {center:anchor.clone().addScaledVector(radial,r),x:radial,y:v(0,1,0),rx:.008,ry:.014,shade:()=>.95};
    });
    surface(buf,ring,8,tintRibbon);
    accessoryTransform=new T.Matrix4().makeTranslation(anchor.x,anchor.y,anchor.z);
  }
  for(let i=0;i<motionRanges.length;i++){
    motionRanges[i].count=(motionRanges[i+1]?.start??buf.positions.length/3)-motionRanges[i].start;
  }
  const result=geometry(buf);
  result.userData.attachment=supplied?'guide':externalCrown?'HeadwearSlot':'Head';
  result.userData.endTransforms=ends;
  result.userData.accessoryTransform=accessoryTransform;
  result.userData.ribbonMotion=buf.ribbons;
  result.userData.hairMotionRanges=motionRanges;
  return result;
}

// Common interchange API for assembling accessories or exporting generated strands.
// The spline coordinates and end transforms share the returned attachment frame.
export function generateBraidPipeline(parameters){
  const strand_splines=[];
  const geometry=buildBraidAssembly(parameters,null,{onStrand({guideIndex,strandIndex,isRibbon,samples}){
    strand_splines.push({guideIndex,strandIndex,isRibbon,
      spline:curve(samples.map(sample=>sample.position)),
      end_transform:samples.at(-1).matrix.clone()});
  }});
  const end_transforms=geometry.userData.endTransforms;
  const attachment=geometry.userData.attachment,accessory_transform=geometry.userData.accessoryTransform;
  geometry.dispose();
  return {strand_splines,end_transforms,accessory_transform,attachment};
}
