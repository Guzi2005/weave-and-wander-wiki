import {costumeInk} from './avatar-flat.js';
import * as T from '../vendor/three/build/three.module.js';

const tau=2*Math.PI;
const mix=T.MathUtils.lerp;
const polar=(a,r,y)=>new T.Vector3(r*Math.sin(a),y,r*1.075*Math.cos(a));

// Grow locks along the rolled edge. Each has a soft core and finer fibres
// following the same curl up to where they separate near the tip. Bake the
// root occlusion into vertex colours so it survives export without textures.
function fleece(count){
  // One 16-segment lock core and three 12-segment fibres. Allocate the
  // finished buffers once, including while dragging the cut/turn sliders.
  const segments=16+3*12;
  const pos=new Float32Array(count*(segments+4)*6);
  const colors=new Float32Array(pos.length);
  const indices=new Uint32Array(count*segments*6);
  let v=0,idx=0;
  let seed=7469;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function tuft(pt,a,length,tilt=0){
    const phase=tau*random(),curl=(random()<.5?-1:1)*(4+random()*6);
    const drift=random()-.5,roll=.13+.105*random(),light=.8+.22*random();
    const ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(tilt),st=Math.sin(tilt);
    const baseWidth=length*(.104+.086*random());
    for(let fiber=0;fiber<4;fiber++){
      const start=v/3,steps=fiber?12:16;
      const width=fiber?.00054+.0007*random():baseWidth;
      const reach=fiber?.9+.43*random():1;
      const split=fiber?(random()-.5)*.41:0;
      const arg=phase+split,twist=curl+2*split;
      const angle=phase+random()*tau;
      const dye=light*(fiber?1.03:.96);
      for(let k=0;k<=steps;k++){
        const t=k/steps,u=arg+t*twist;
        const spread=length*t*(reach+split*t);
        const r=roll*length*Math.sin(1.88*t);
        const x=drift*spread+r*Math.sin(u)+length*split;
        const y=-.57*spread+r*Math.cos(u)+length*split*t;
        const z=spread*(.92-.39*t)+r*.52*Math.sin(u+angle);
        const w=width*(1-.96*t**(fiber?2.2:1.45));
        const shade=dye*(.62+.41*Math.sin(1.73*t)+.041*Math.cos(u));
        const yaw=angle+1.3*t+.31*Math.sin(u);
        for(const side of [-1,1]){
          const dx=x+side*w*Math.cos(yaw),dy=y+side*w*Math.sin(yaw);
          const dz=z*ct-dy*st;
          pos[v]=pt.x+ca*dx+sa*dz;
          pos[v+1]=pt.y+dy*ct+z*st;
          pos[v+2]=pt.z-sa*dx+ca*dz;
          const c=shade*(1+.035*side);
          colors[v++]=c*(.914+.086*t);
          colors[v++]=c*(.962+.038*t);
          colors[v++]=c;
        }
        if(k){
          const i=start+2*k;
          indices[idx++]=i-2;indices[idx++]=i-1;indices[idx++]=i;
          indices[idx++]=i;indices[idx++]=i-1;indices[idx++]=i+1;
        }
      }
    }
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.userData.tuftVertices=pos.length/(3*count);
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    g.setIndex(new T.BufferAttribute(indices,1));g.computeVertexNormals();
    return g;
  }
  return {random,tuft,geometry};
}

const faceLocks=1560,hemLocks=830;
export function winterBrim(insert,shell,p,d){
  const wool=p.style==='white',down=p.flaps==='down';
  const rollLocks=1220+(p.earCut==='lobe'?Math.round(465*d.earDepth):0);
  const curls=wool?fleece(down?faceLocks+hemLocks:rollLocks):null;
  const edge=(a,t)=>{
    const c=Math.cos(a),u=t*tau,s=Math.sin(u);
    const y=mix(d.bottom(c),d.lip(c),.5-.5*Math.cos(u));
    const grain=Math.cos(33*a+Math.sin(8*u))+.65*Math.sin(74*a+5*u);
    const cloud=Math.sin(15*a+2*u)+Math.sin(27*a-4*u+.9*Math.sin(11*a));
    const roll=.007*cloud+.003*grain;
    // Leave a real channel between the raised ear lining and the cap.
    // Only the outward nap grows when the user increases the fur reveal.
    const r=d.radius+.034+(.026+.014*(d.turn-1)+roll+.024*d.lobe(c))*Math.max(0,s)+.01*Math.min(0,s);
    return [r,y-roll*Math.cos(u),.69+.041*grain+.047*cloud];
  };
  function fur(name,geometry){
    const mesh=insert(name,geometry,p.trim);
    if(wool){
      mesh.material.dispose();
      mesh.material=new T.MeshBasicMaterial({color:p.trim,side:T.DoubleSide,vertexColors:!!geometry.attributes.color});
      mesh.material.userData.vertexShade=true;
      costumeInk(mesh.material);
    }
  }
  if(down)loweredPanels(insert,fur,p,d,curls,wool);
  else fur('BuryatEarAndNapeFur',shell(32,edge));
  if(wool&&!down){
    // Give the wider returned lining over each ear its own share of locks.
    for(let j=0;j<rollLocks;j++){
      const a=j<1220?tau*curls.random():(j%2?1:-1)*(d.earCenter+.62*(curls.random()-curls.random()));
      const t=.5*curls.random(),[r,y]=edge(a,t);
      const tilt=(t-.25)*5.6+(curls.random()-.5)*.77;
      const length=.036+.033*curls.random()+.006*Math.sin(19*a+6*t);
      curls.tuft(polar(a,r-.009*Math.cos(tilt),y-.008*Math.sin(tilt)),a,length,tilt);
    }
  }
  if(wool){
    const hair=curls.geometry();
    if(down){
      clearYarnChannel(hair,d);
      d.hemRadius=measureHem(hair,d);
    }
    else{
      const pos=hair.attributes.position;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i),r=Math.sqrt(x*x+(z/1.075)**2);
        if(r<d.radius+.021){
          const k=(d.radius+.021)/r;
          pos.setXYZ(i,x*k,pos.getY(i),z*k);
        }
      }
    }
    fur('BuryatFleece',hair);
  }
}

// A long cord must clear the projecting curls at the nape, even below
// the hem. Sample just those locks so increasing the roll at the brow
// cannot lift the yarn from the crown or from the back of the cloth.
function measureHem(hair,d){
  const p=hair.attributes.position,n=96,reach=new Float32Array(n).fill(d.radius);
  const start=faceLocks*(hair.userData.tuftVertices||0);
  for(let i=start;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)/1.075;
    const j=Math.round(n*(.5+Math.atan2(x,z)/tau))%n;
    reach[j]=Math.max(reach[j],Math.sqrt(x*x+z*z));
  }
  // Allow for a cord spanning more than one angular sample in a turn.
  const edge=reach.map((r,i)=>Math.max(r,reach[(i+n-1)%n],reach[(i+1)%n]));
  return angle=>{
    const u=(angle/tau+2.5)*n;
    const j=Math.floor(u);
    return mix(edge[j%n],edge[(j+1)%n],u-j);
  };
}

// Leave the top edge of the face lining in front of the yarn where
// both meet the cloth. The underside and the cheek curls stay soft.
function clearYarnChannel(geometry,d){
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    if(y<=.403)continue;
    const x=p.getX(i),shift=d.shift(y),z=p.getZ(i)-shift;
    const r=Math.sqrt(x*x+(z/1.075)**2);
    const clear=d.crown(y)+.021;
    if(r>=clear)continue;
    const k=mix(1,clear/r,T.MathUtils.smoothstep(y,.403,.475));
    p.setXYZ(i,x*k,y,z*k+shift);
  }
}

// Re-sample the actual outer cloth in (angle, height). Each row of
// the cut runs from the cheek to the nape. Its height is not constant:
// an approximate cylinder leaves a visible air gap behind each ear.
function clothSurface(position,rows,cols,d){
  const rays=96,levels=200,top=.477,step=.0025;
  const profile=new Float32Array((rays+1)*(levels+1));
  for(let ray=0;ray<=rays;ray++){
    const a=Math.PI*ray/rays,base=ray*(levels+1);
    let level=0,lastY=top,lastR=d.crown(top);
    for(let row=0;row<=rows;row++){
      const start=row*(cols+1),end=start+cols;
      const z=position.getZ(start)-d.shift(position.getY(start));
      const first=Math.atan2(position.getX(start),z/1.075);
      if(first>a)break;
      const u=start+cols*(a-first)/(Math.PI-first);
      const i=Math.min(end-1,Math.floor(u)),f=u-i;
      const y=mix(position.getY(i),position.getY(i+1),f);
      const x=mix(position.getX(i),position.getX(i+1),f);
      const depth=mix(position.getZ(i),position.getZ(i+1),f)-d.shift(y);
      const r=Math.hypot(x,depth/1.075);
      while(level<=levels&&top-level*step>=y){
        const v=(lastY-top+level*step)/(lastY-y||1);
        profile[base+level++]=mix(lastR,r,v);
      }
      lastY=y;lastR=r;
    }
    // Below the hem, loose ends hang vertically.
    profile.fill(lastR,base+level,base+levels+1);
  }
  return (angle,y)=>{
    const u=Math.acos(Math.cos(angle))*rays/Math.PI,v=Math.min(levels,(top-y)/step);
    const i=Math.min(rays-1,Math.floor(u)),j=Math.min(levels-1,Math.floor(v));
    const a=i*(levels+1)+j,b=a+levels+1;
    return mix(mix(profile[a],profile[a+1],v-j),mix(profile[b],profile[b+1],v-j),u-i);
  };
}

// With the facing unfolded the outer cloth continues all the way to
// the jaw. Its lining is visible at the opening and hem (photo 20).
function loweredPanels(insert,fur,p,d,curls,wool){
  const opening=new T.CatmullRomCurve3([
    [0,.477,.347],[.135,.451,.320],[.251,.366,.234],[.292,.235,.175],
    [.246,.157,.190],[.204,.11,.187],[.152,.077,.178],[.094,.045,.161]
  ].map(v=>new T.Vector3(...v)));
  const rows=60,cols=48,rims=[],hems=[];
  for(const side of [-1,1]){
    const pts=[],tints=[],indices=[],edge=[],hem=[];
    for(let i=0;i<=rows;i++){
      const v=i/rows,front=opening.getPointAt(v);
      const x=front.x*d.radius/.324,z=front.z*d.radius/.324;
      const angle=Math.atan2(x,z/1.075);
      for(let j=0;j<=cols;j++){
        const u=j/cols,a=side*mix(angle,Math.PI,u);
        const throat=T.MathUtils.smoothstep(v,.59,1);
        const rear=mix(T.MathUtils.smoothstep(u,0,.63),Math.sin(u*Math.PI*.5),throat);
        const ear=d.lobe(Math.cos(a));
        const y=mix(front.y,mix(.477,.078,v),rear)-.036*throat*(1-rear)
          -.064*ear*d.earDepth*T.MathUtils.smoothstep(v,.52,1);
        const sideRadius=d.radius+(.012+.025*ear)*Math.sin(Math.PI*v)-(.06-.042*rear)*throat;
        const neck=mix(Math.hypot(x,z/1.075),sideRadius,mix(T.MathUtils.smoothstep(u,0,.58),u,throat));
        // Keep the return outside the low edge of HairCap behind the ears.
        const ease=T.MathUtils.smoothstep(Math.abs(a),.8,1.53)*T.MathUtils.smoothstep(v,.52,.88);
        const eased=mix(neck,Math.max(neck,.282),ease);
        const radius=mix(d.crown(y),eased,T.MathUtils.smoothstep(v,0,.39));
        const pt=polar(a,radius,y);
        pt.z+=d.shift(y);
        if(i===rows)hem.push(pt.clone());
        if(j===0)edge.push(pt.clone());
        pts.push(...pt.toArray());
        const shade=1-.19*throat-.11*Math.sin(Math.PI*u)*T.MathUtils.smoothstep(v,0,.32);
        tints.push(shade,shade,shade);
        if(i&&j){
          const k=pts.length/3-1;
          indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    if(side===1)d.panelRadius=clothSurface(geo.attributes.position,rows,cols,d);
    // The last front vertex is a cord eyelet. Only the brow and nape
    // seams meet. The two cheek corners remain physically separate.
    geo.userData.eyelet=rows*(cols+1);
    insert('BuryatEarFlap'+side,geo,p.color);
    const inner=geo.clone(),lining=inner.attributes.position;
    for(let i=0;i<lining.count;i++)lining.setXYZ(i,lining.getX(i)*.975,lining.getY(i),lining.getZ(i)*.975);
    inner.computeVertexNormals();
    fur('BuryatFurLining'+side,inner);
    rims.push(edge);hems.push(hem);
  }
  // The lining turns out along the face opening and the lower edge of
  // the same two panels. Show more at the brow and less behind the jaw.
  function reveal(name,path,width,steps,locks){
    const seam=new T.CatmullRomCurve3(path);
    const facing=new T.TubeGeometry(seam,steps,1,14,false);
    const pos=facing.attributes.position,colors=[];
    for(let i=0;i<pos.count;i++){
      const t=Math.floor(i/15)/steps;
      const pt=new T.Vector3().fromBufferAttribute(facing.attributes.normal,i)
        .multiplyScalar(width(t)).add(seam.getPointAt(t));
      pos.setXYZ(i,pt.x,pt.y,pt.z);
      const nap=Math.sin(t*427+Math.sin(i%15))*.053+Math.sin(t*194)*.034;
      const light=(wool?.68:.91)+nap;
      colors.push(light,light,light);
    }
    facing.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    clearYarnChannel(facing,d);
    facing.computeVertexNormals();
    fur(name,facing);
    if(!wool&&name==='BuryatLowerFur')d.hemRadius=measureHem(facing,d);
    if(!wool)return;
    for(let j=0;j<locks;j++){
      const t=(j+curls.random())/locks,pt=seam.getPointAt(t);
      const n=Math.round(t*steps)*15+Math.floor(curls.random()*14);
      const normal=new T.Vector3().fromBufferAttribute(facing.attributes.normal,n);
      const r=width(t);
      pt.addScaledVector(normal,r*.8);
      curls.tuft(pt,Math.atan2(normal.x,normal.z),r*(.91+.72*curls.random()),
        Math.asin(T.MathUtils.clamp(normal.y,-1,1)));
    }
  }
  const turn=.36+.64*d.turn;
  const edgeScale=t=>T.MathUtils.smoothstep(Math.abs(t*2-1),.25,.91);
  const faceWidth=t=>(wool?.046:.032)*d.brim*mix(.74+.26*d.turn,.31*turn,edgeScale(t));
  const lowerWidth=t=>(wool?.021:.0145)*d.brim*turn*(1-.58*edgeScale(t));
  // Both paths start at one cord and end at the other. Face rows
  // begin at the brow, whereas hem columns END at the nape.
  reveal('BuryatFurFacing',[...rims[0].reverse(),...rims[1].slice(1)],faceWidth,192,faceLocks);
  reveal('BuryatLowerFur',[...hems[0],...hems[1].reverse().slice(1)],lowerWidth,128,hemLocks);
}
