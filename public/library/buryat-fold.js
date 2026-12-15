import {MathUtils} from '../vendor/three/build/three.module.js';

const {smoothstep,lerp,clamp}=MathUtils;
const oval=1.075;

// Store the two cuts only while the lining is moving. For the turned
// lining, the fold line runs from the short brow to the low ear lobe.
// The free hem swings out past the ears before coming in under the chin.
function sweep(mesh,up,d){
  const {geometry:g}=mesh,pos=g.attributes.position;
  const rest=pos.array.slice(),other=new Float32Array(rest.length),bow=new Float32Array(rest.length);
  const pocket=mesh.name==='BuryatPocket';
  const seam=mesh.name==='BuryatFurFacing'||mesh.name==='BuryatLowerFur';
  const band=seam?g.parameters.radialSegments+1:0;
  const half=seam?g.parameters.tubularSegments/2:0;
  // The continuous trim on the closed chin separates into left and
  // right ends. Do not stretch a strip of lining across the face.
  const index=seam&&g.index;
  const gap=seam?half*g.parameters.radialSegments*6:0;
  const bridge=seam&&index.array.slice(gap,gap+g.parameters.radialSegments*6);
  const pile=mesh.name==='BuryatFleece';
  const roll=up&&!pocket;
  const flap=/EarFlap|FurLining/.test(mesh.name);
  // Tufts are generated in short strips. Attach a tuft as a unit to its
  // root, and let the curl compress as its side turns into the lining.
  const block=pile?g.userData.tuftVertices:1;
  for(let i=0;i<rest.length;i+=3*block){
    const x=rest[i],y=rest[i+1],z=rest[i+2];
    const angle=Math.atan2(x,z/oval),a=Math.abs(angle),c=Math.cos(a);
    const r=Math.hypot(x,z/oval),foot=d.bottom(c);
    let destY,destR,destA=angle,rise=0,swing=0,spread=0,recede=0;
    if(pocket){
      destY=.477;
      destR=d.crown(destY);
    }else if(roll){
      const height=clamp((y-foot)/(d.lip(c)-foot),0,1);
      const temple=smoothstep(a,.36,1.47);
      const hem=.078-.064*d.lobe(c)*d.earDepth;
      // Turn the free lip about the lower seam. Its fur ends up on the
      // inward side of the descending cloth, not outside the blue panel.
      destY=lerp(.477,hem+.01,temple);
      destR=lerp(.282,.273,temple);
      swing=.008+temple*(.050+.042*height);
      rise=-temple*(.026+.130*height);
    }else{
      const depth=clamp((.477-y)/.46,0,1);
      const chin=smoothstep(depth,.43,.96)*(1-smoothstep(a,0,1.6));
      const side=seam?(Math.floor(i/3/band)<=half?-1:1):flap?(mesh.name.endsWith('-1')?-1:1):Math.sign(x)||1;
      destA=side*(a+1.45*chin);
      const hinge=d.bottom(Math.cos(destA))+.02;
      // Leave the stitching at the crown fixed throughout the turn.
      destY=lerp(.477,hinge,depth);
      destR=d.crown(destY)-.014*depth-(flap?0:.011);
      const relief=Math.min(.059,depth*.10);
      swing=relief;
      rise=-.045*depth;
      // Start the two front corners on opposite sides of the cheeks.
      // Delay the inward sweep until they have cleared the mouth.
      spread=side*.11*chin;
      recede=-.052*chin;
    }
    const nx=Math.sin(destA),nz=Math.cos(destA)*oval;
    const bx=(x/(r||1)+nx)*.5*swing,bz=(z/(r||1)+nz)*.5*swing;
    const toX=destR*nx,toZ=destR*nz+d.shift(destY);
    for(let k=i;k<i+block*3;k+=3){
      other[k]=toX;other[k+1]=destY;other[k+2]=toZ;
      bow[k]=spread+bx;
      bow[k+1]=rise;
      bow[k+2]=recede+bz;
    }
  }
  mesh.frustumCulled=false;
  return t=>{
    if(seam){
      if(t<.9999)index.array.fill(0,gap,gap+bridge.length);
      else index.array.set(bridge,gap);
      index.needsUpdate=true;
    }
    const weight=roll?smoothstep(t,0,.82):up?t:1-t;
    const arc=Math.sin(Math.PI*weight);
    for(let i=0;i<rest.length;i++)pos.array[i]=rest[i]+(other[i]-rest[i])*weight+bow[i]*arc;
    pos.needsUpdate=true;
    if(!pile)g.computeVertexNormals();
  };
}

export function installFold(group,p,d,build){
  let phase=p.flaps==='down'?1:0,target=phase;
  const layers=[],tracks=[];
  layers[phase]=build(phase?'down':'up');
  function finish(){
    const hidden=1-target;
    for(const mesh of layers[hidden]||[]){
      group.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    layers[hidden]=null;
    tracks.length=0;
  }
  function set(mode,immediate){
    target=mode==='down'?1:0;
    if(!layers[target])layers[target]=build(target?'down':'up');
    if(immediate){
      phase=target;
      for(const move of tracks)move(phase);
      finish();
    }else if(!tracks.length&&phase!==target){
      for(let i=0;i<2;i++)for(const mesh of layers[i])tracks.push(sweep(mesh,i===0,d));
      for(const move of tracks)move(phase);
    }
  }
  function advance(dt){
    if(!tracks.length)return false;
    const step=clamp(dt,0,.085)/.78;
    phase=target?Math.min(1,phase+step):Math.max(0,phase-step);
    const t=smoothstep(phase,0,1);
    for(const move of tracks)move(t);
    if(phase===target)finish();
    return true;
  }
  return {set,advance,get progress(){return smoothstep(phase,0,1)}};
}
