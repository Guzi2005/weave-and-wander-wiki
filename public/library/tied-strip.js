import * as T from '../vendor/three/build/three.module.js';

// Sewn topology follows the uncut pattern from one tip to the other. The
// wrap is open at the crossing; its two ends feed the opposing bights.
export function tiedStrip({wrap,right,out,down,width,span,length,style}){
  const anchor=wrap[0],rows=[];
  const local=(x,y,z)=>anchor.clone().addScaledVector(right,x).addScaledVector(down,y).addScaledVector(out,z);
  const at=(side,drop,depth)=>local(side*width,drop*width,depth*width);
  const tailCenters=[];
  function tail(sign,start){
    const segments=Math.max(18,Math.ceil(length/.035));
    const points=[start.clone()],fall=new T.Vector3(0,-1,0);
    for(let i=1;i<=segments;i++){
      const u=i/segments;
      const direction=fall.clone().addScaledVector(right,sign*(.52*Math.exp(-2*u)+.06*Math.sin(4*u)))
        .addScaledVector(out,.20*Math.exp(-2*u)).normalize();
      points.push(points.at(-1).clone().addScaledVector(direction,length/segments));
    }
    return points;
  }
  function guide(controls){
    const curve=new T.CatmullRomCurve3([rows.at(-1),...controls]);
    rows.push(...curve.getSpacedPoints(Math.max(8,controls.length*5)).slice(1));
  }
  const left=tail(-1,at(-.66,.62,1.40));
  rows.push(...left.slice().reverse());
  tailCenters.push({row:left.length-1,direction:-1,centers:left});
  // Tuck, turn back at the folded tip, then pass below the opposite end.
  guide([at(-.35,.18,1.12),at(-.65,-.09,.92),
    local(-span*.80,-span*.30,width*.86),local(-span,-span*.13,width*.72),
    local(-span*.84,span*.10,width*.42),at(.30,.10,.38)]);
  // Preserve the sampled body outline and open it by one sample at the tie.
  guide([wrap[1]]);
  const wrapStart=rows.length-1;
  rows.push(...wrap.slice(2,-1));
  const wrapEnd=rows.length-1;
  guide([at(-.27,-.24,.48),at(.35,-.32,.84)]);
  if(style==='bow'){
    guide([local(span*.82,-span*.30,width*.65),local(span,-span*.10,width*.80),
      local(span*.80,span*.12,width*.96),at(.38,.18,1.06)]);
  }
  // The finishing turn encloses the two pinched bights. Front and back
  // passes occupy different depths at the crossing.
  guide([at(-.22,.29,1.15),at(-.34,-.20,1.34),at(.12,-.38,1.67),at(.55,.06,1.72),at(.7,.62,1.47)]);
  const rightTail=tail(1,rows.at(-1));
  tailCenters.push({row:rows.length-1,direction:1,centers:rightTail});
  rows.push(...rightTail.slice(1));
  let previous;
  const frames=rows.map((center,i)=>{
    const tangent=rows[Math.min(i+1,rows.length-1)].clone().sub(rows[Math.max(0,i-1)]).normalize();
    const wrapRow=i>=wrapStart&&i<=wrapEnd;
    const across=wrapRow?down.clone().addScaledVector(tangent,-down.dot(tangent)):tangent.clone().cross(out);
    if(across.lengthSq()<1e-7)across.copy(previous||right).addScaledVector(tangent,-(previous||right).dot(tangent));
    across.normalize();
    if(previous&&previous.dot(across)<0)across.negate();
    previous=across;
    const pinch=T.MathUtils.smoothstep(center.distanceTo(anchor),width*.8,width*2);
    return {center,x:across,y:tangent.clone().cross(across).normalize(),rx:width*(wrapRow ? .5 : .24+.26*pinch),ry:width*.055,shade:()=>.96};
  });
  return {frames,tails:tailCenters};
}

export function waistTieGeometry(style,outfit='mosuo'){
  const [radiusX,radiusZ]=({mosuo:[.322,.238],ukrainian:[.323,.284],lhasa:[.293,.225],basic:[.285,.221]})[outfit]||[.322,.238];
  const width=.065, wrap=Array.from({length:65},(_,i)=>{
    const a=i*Math.PI/32;
    return new T.Vector3(radiusX*Math.sin(a),1.36,radiusZ*Math.cos(a));
  });
  const {frames}=tiedStrip({wrap,right:new T.Vector3(1,0,0),out:new T.Vector3(0,0,1),down:new T.Vector3(0,-1,0),width,span:.15,length:.27,style});
  const positions=[],index=[],sides=8;
  for(const [row,f] of frames.entries())for(let j=0;j<sides;j++){
    const angle=j*Math.PI/4;
    positions.push(...f.center.clone().addScaledVector(f.x,f.rx*Math.cos(angle)).addScaledVector(f.y,f.ry*Math.sin(angle)).toArray());
    if(row){
      const a=(row-1)*sides+j,b=(row-1)*sides+(j+1)%sides;
      index.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(index);geometry.computeVertexNormals();return geometry;
}
