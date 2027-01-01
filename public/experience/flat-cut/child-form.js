import * as T from '../../vendor/three/build/three.module.js';

// Toddler dress form derived from the existing CC0 MakeHuman forms.bin.
// The source rig is kept (same topology, weights and 52 bones) but height,
// head-to-body ratio, limb length and waist/hip sections are remapped
// independently instead of uniformly scaling an adult.
export const TODDLER_HEIGHT=0.86;
export const toddlerZones=Object.freeze({hip:.455,waist:.555,bust:.655});
export const childPalette=Object.freeze({skin:'#f7e2d2',top:'#fbf3e4',pants:'#dbe8ec'});


const ARM_LENGTH=.76;

export function boneRegion(name){
  if(typeof name!=='string')return 'torso';
  const side=name.match(/^(Left|Right)(.*)$/);
  if(side){
    const limb=side[2];
    if(/^(Shoulder|Clavicle)/.test(limb))return 'shoulder';
    if(/^(Arm|ForeArm|Hand)/.test(limb))return 'arm';
    if(/^(UpLeg|Leg)/.test(limb))return 'leg';
    if(/^(Foot|Toe)/.test(limb))return 'foot';
    return 'torso';
  }
  if(/^Neck/.test(name))return 'neck';
  if(/^Head/.test(name))return 'head';
  return 'torso';
}

export function bonePart(name){
  if(typeof name!=='string')return 'torso';
  const side=name.match(/^(Left|Right)(.*)$/);
  if(side){
    const limb=side[2];
    if(/^(Shoulder|Clavicle)/.test(limb))return 'shoulder';
    if(/^Hand/.test(limb))return 'hand';
    if(/^(Arm|ForeArm)/.test(limb))return 'arm';
    if(/^(UpLeg|Leg)/.test(limb))return 'leg';
    if(/^(Foot|Toe)/.test(limb))return 'foot';
    return 'torso';
  }
  if(/^Neck/.test(name))return 'neck';
  if(/^Head/.test(name))return 'head';
  return 'torso';
}

const isArmChain=name=>/^(Left|Right)(Arm|ForeArm|Hand)/.test(name);

function regionScale(region,v,G){
  if(region==='head')return [1.58*G,1.55*G];
  if(region==='neck')return [1.28*G,1.25*G];
  if(region==='arm')return [1.12*G,1.12*G];
  if(region==='leg')return [1.16*G,1.14*G];
  if(region==='foot')return [1.04*G,1.00*G];
  // Torso: keep the hip reasonably narrow while filling the toddler belly
  // and flattening the upper chest, so waist/hip does not scale linearly.
  const belly=Math.exp(-(((v-toddlerZones.waist)/.09)**2));
  const chest=Math.exp(-(((v-.665)/.08)**2));
  const hip=Math.exp(-(((v-toddlerZones.hip)/.09)**2));
  return [
    G*(1.08+.32*belly+.05*chest+.04*hip),
    G*(1.10+.40*belly+.03*chest+.03*hip)
  ];
}

// Average the two adult CC0 forms for a sex-neutral base, then reshape it
// into an 86 cm toddler with a larger head, shorter limbs and round belly.
export function createChildForm({links,joints,weights,female,male}){
  const count=weights.length/4;
  const positions=female.positions.map((p,i)=>p.clone().add(male.positions[i]).multiplyScalar(.5));
  const eye=female.eye.clone().add(male.eye).multiplyScalar(.5);
  const points=new Float32Array(count*3);
  let minY=Infinity,maxY=-Infinity;
  for(let i=0;i<count*3;i++){
    const value=(female.points[i]+male.points[i])*.5;
    points[i]=value;
    if(i%3===1){const stored=points[i];if(stored<minY)minY=stored;if(stored>maxY)maxY=stored;}
  }
  const sourceHeight=maxY-minY;
  if(!(sourceHeight>0))throw Error('无法解析人台高度');
  const names=links.map(([name])=>name);
  const byName=new Map(names.map((name,i)=>[name,i]));
  const joint=name=>byName.has(name)?positions[byName.get(name)]:null;
  const avg=(...list)=>{
    const found=list.map(joint).filter(Boolean);
    if(!found.length)return null;
    const sum=new T.Vector3();
    for(const p of found)sum.add(p);
    return sum.divideScalar(found.length);
  };
  const heightAt=p=>p?(p.y-minY)/sourceHeight:null;
  const srcAnkle=heightAt(avg('LeftFoot','RightFoot'))??.04;
  const srcKnee=heightAt(avg('LeftLeg','RightLeg'))??.28;
  const srcHip=heightAt(avg('LeftUpLeg','RightUpLeg'))??.53;
  const srcShoulder=heightAt(avg('LeftArm','RightArm'))??.80;
  const srcNeck=heightAt(joint('Neck'))??.85;
  const srcHead=heightAt(joint('Head'))??.88;

  // Map the adult spine landmarks onto toddler proportions. The head grows
  // from roughly 1/8 to 1/5 of stature, the legs shorten and the shoulders
  // sit lower relative to the crown.
  const rawAnchors=[
    [0,0],
    [srcAnkle,.055],
    [srcKnee,.25],
    [srcHip,.455],
    [.611,toddlerZones.waist],
    [srcShoulder,.75],
    [srcNeck,.785],
    [srcHead,.805],
    [1,1]
  ].sort((a,b)=>a[0]-b[0]);
  const anchors=[];
  for(const pair of rawAnchors){
    if(!Number.isFinite(pair[0])||!Number.isFinite(pair[1]))continue;
    const last=anchors.at(-1);
    if(last&&pair[0]<=last[0]+1e-4)continue;
    if(last&&pair[1]<=last[1]+1e-4)continue;
    anchors.push(pair);
  }
  if(!anchors.length||anchors[0][0]>0)anchors.unshift([0,0]);
  if(anchors.at(-1)[0]<1)anchors.push([1,1]);
  else anchors[anchors.length-1]=[Math.max(anchors.at(-1)[0],1),1];
  const mapY=y=>{
    const u=(y-minY)/sourceHeight;
    if(u<=0)return 0;
    if(u>=1)return TODDLER_HEIGHT;
    for(let i=1;i<anchors.length;i++){
      const [s0,t0]=anchors[i-1],[s1,t1]=anchors[i];
      if(u<=s1)return (t0+(t1-t0)*(u-s0)/(s1-s0))*TODDLER_HEIGHT;
    }
    return TODDLER_HEIGHT;
  };

  const G=TODDLER_HEIGHT/sourceHeight;
  const basePositions=positions.map((p,i)=>{
    const region=boneRegion(names[i]);
    const q=mapY(p.y)/TODDLER_HEIGHT;
    const [fx,fz]=regionScale(region,q,G);
    return new T.Vector3(p.x*fx,mapY(p.y),p.z*fz);
  });
  const armInfo={};
  for(const [side,rootName,handName] of [['Left','LeftArm','LeftHand'],['Right','RightArm','RightHand']]){
    const rootIndex=byName.get(rootName),handIndex=byName.get(handName);
    if(rootIndex===undefined)continue;
    const pivot=basePositions[rootIndex];
    const dir=handIndex===undefined?new T.Vector3(0,-1,0):basePositions[handIndex].clone().sub(pivot);
    if(dir.lengthSq()<1e-8)dir.set(0,-1,0);
    dir.normalize();
    armInfo[side]={pivot,dir};
  }
  function deformArm(q,info){
    if(!info)return q;
    const along=q.clone().sub(info.pivot).dot(info.dir);
    return q.clone().addScaledVector(info.dir,along*(ARM_LENGTH-1));
  }
  const childPositions=basePositions.map((p,i)=>{
    const [name]=links[i];
    if(isArmChain(name)){
      const side=name.startsWith('Left')?'Left':'Right';
      return deformArm(p,armInfo[side]);
    }
    return p.clone();
  });
  const palette={
    skin:new T.Color(childPalette.skin),
    top:new T.Color(childPalette.top),
    pants:new T.Color(childPalette.pants),
    eye:new T.Color('#3b3533')
  };
  const colors=new Float32Array(count*3);
  const armMask=new Uint8Array(count);
  const eyeV=mapY(eye.y)/TODDLER_HEIGHT;
  const [eyeX,eyeZ]=regionScale('head',eyeV,G);
  const childEye=new T.Vector3(eye.x*eyeX*1.06,mapY(eye.y)-.004*TODDLER_HEIGHT,eye.z*eyeZ+.002*TODDLER_HEIGHT);

  for(let i=0;i<count;i++){
    const sx=points[i*3],sy=points[i*3+1],sz=points[i*3+2];
    const v=mapY(sy)/TODDLER_HEIGHT;
    let fx=0,fz=0,total=0,armWeight=0,torsoWeight=0;
    for(let k=0;k<4;k++){
      const w=weights[i*4+k];
      if(!w)continue;
      const name=names[joints[i*4+k]];
      const region=boneRegion(name);
      const [ax,az]=regionScale(region,v,G);
      fx+=w*ax;fz+=w*az;total+=w;
      if(isArmChain(name))armWeight+=w;
      const part=bonePart(name);
      if(part==='torso'||part==='shoulder')torsoWeight+=w;
    }
    fx/=total||1;fz/=total||1;
    const q=new T.Vector3(sx*fx,mapY(sy),sz*fz);
    if(q.z>0&&torsoWeight>0){
      const chest=Math.exp(-(((v-.66)/.055)**2));
      q.z*=1-.08*chest*torsoWeight;
    }
    if(armWeight>0){
      const info=armInfo[sx>=0?'Left':'Right']??armInfo.Left;
      if(info){
        const shrunk=deformArm(q,info);
        q.lerp(shrunk,Math.min(1,armWeight));
      }
    }
    points[i*3]=q.x;points[i*3+1]=q.y;points[i*3+2]=q.z;
    armMask[i]=armWeight>.5?1:0;

    let skin=0,top=0,pants=0;
    for(let k=0;k<4;k++){
      const w=weights[i*4+k];
      if(!w)continue;
      const part=bonePart(names[joints[i*4+k]]);
      if(part==='head'||part==='neck'||part==='hand'||part==='foot')skin+=w;
      else if(part==='arm'||part==='shoulder')top+=w;
      else if(part==='leg')pants+=w;
      else if(q.y>=toddlerZones.waist*TODDLER_HEIGHT)top+=w;
      else pants+=w;
    }
    const color=skin>=top&&skin>=pants?palette.skin:top>=pants?palette.top:palette.pants;
    colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;
  }

  return {
    positions:childPositions,
    eye:childEye,
    points,
    colors,
    armMask,
    zones:toddlerZones,
    height:TODDLER_HEIGHT,
    sourceHeight,
    eyeRadius:.0105*TODDLER_HEIGHT,
    eyeColor:palette.eye,
    palette:childPalette
  };
}
// School form is stored separately from the two adult rest meshes. The
// historical 86 cm toddler above is used only by the rear-apron exhibit.
export const CHILD_HEIGHT=1.40;
export const childZones=Object.freeze({hip:.515,waist:.60,bust:.705});
export function schoolForm(links,joints,weights,block){
  const {points}=block,colors=new Float32Array(points.length);
  const armMask=new Uint8Array(points.length/3);
  const parts=links.map(([name])=>bonePart(name));
  const palette=['#ddc4a9','#eee8de','#a4b2bb'].map(hex=>new T.Color(hex));
  for(let i=0;i<armMask.length;i++){
    const y=points[3*i+1],part=parts[joints[4*i]];
    let arm=0;
    for(let j=i*4;j<i*4+4;j++)if(['arm','hand'].includes(parts[joints[j]]))arm+=weights[j];
    armMask[i]=arm>.48?1:0;
    const exposed=['head','neck','hand','foot'].includes(part);
    palette[exposed?0:armMask[i]||y>=childZones.waist*CHILD_HEIGHT?1:2].toArray(colors,3*i);
  }
  return {...block,colors,armMask,eyeRadius:.0115,eyeColor:new T.Color('#af9278')};
}

// One parted cap, extending down over the ears in broad, slightly uneven locks.
// Its rim curves forward at the temples and clears the neck and shoulder seams.
export function schoolHair(pivot){
  const vertices=[],index=[],n=144,rows=40;
  const {sin,cos,PI}=Math,{smoothstep,lerp}=T.MathUtils;
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
    const a=2*PI*i/n,c=cos(a),s=sin(a),t=j/rows;
    const fringe=smoothstep(c,.29,.69);
    const edge=lerp(1.52,1.03,fringe)+.23*Math.abs(s)*fringe+.032*sin(5*a);
    const u=Math.min(1,t/.54),v=Math.max(0,(t-.54)/.46);
    const angle=edge*u;
    const curl=sin(15*a+2*t+sin(4*a))+.42*cos(28*a-3*t);
    const wave=(.003*curl+.004*sin(7*a+5*t))*t;
    const r=sin(angle)*(1+(1-fringe)*(.075*v+.045*sin(v*PI*2))+wave*(12-8*fringe));
    const x=.092*r*s+.008*(1-u)**2;
    const z=.043+.119*r*c-.008*v*(1-fringe)-.009*v*v-.006*v*fringe;
    const hem=1.15+.022*s*s+.004*sin(7*a)+.004*curl;
    const y=1.285+.129*cos(angle)-v*lerp(1.285+.129*cos(edge)-hem,.014,fringe)
      -.002*Math.exp(-((x-.008)**2)/.00006)*smoothstep(c,-.82,.1);
    vertices.push(x-pivot.x,y-pivot.y,z-pivot.z);
    if(j){
      const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
      index.push(a,a+n,b,b,a+n,b+n);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(index);g.computeVertexNormals();
  const hair=new T.Mesh(g,new T.MeshStandardMaterial({color:0x644737,roughness:.93,side:T.DoubleSide}));
  hair.name='ShoulderHair';
  return hair;
}
