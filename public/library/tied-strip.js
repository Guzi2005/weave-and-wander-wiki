import * as T from '../vendor/three/build/three.module.js';

// Sewn topology follows the uncut pattern from one tip to the other. The
// wrap is open at the crossing; its two ends feed the opposing bights.
export function tiedStrip({wrap,right,out,down,width,span,length,style}){
  const anchor=wrap[0],rows=[];
  // Keep enough room for both folded layers even at the widest slider value.
  span=Math.max(span,width*1.65);
  const local=(x,y,z)=>anchor.clone().addScaledVector(right,x).addScaledVector(down,y).addScaledVector(out,z);
  const at=(side,drop,depth)=>local(side*width,drop*width,depth*width);
  const tailCenters=[];
  function tail(sign,start){
    const fallLength=length*(sign<0?1:.91);
    const segments=Math.max(18,Math.ceil(length/.035));
    const points=[start.clone()],fall=new T.Vector3(0,-1,0);
    for(let i=1;i<=segments;i++){
      const u=i/segments;
      const direction=fall.clone().addScaledVector(right,sign*(.65*Math.exp(-2.8*u)+.085*Math.sin(5*u+sign*.38)))
        .addScaledVector(out,.24*Math.exp(-2*u)+.065*Math.sin(6*u+sign*.3)).normalize();
      points.push(points.at(-1).clone().addScaledVector(direction,fallLength/segments));
    }
    return points;
  }
  function guide(controls){
    const curve=new T.CatmullRomCurve3([rows.at(-1),...controls]);
    rows.push(...curve.getSpacedPoints(Math.max(8,controls.length*5)).slice(1));
  }
  const left=tail(-1,at(-.45,.62,1.13));
  rows.push(...left.slice().reverse());
  tailCenters.push({row:left.length-1,direction:-1,centers:left});
  // Sweep a bight mostly in depth: the cloth is upright even at the
  // turned end. Give the return enough clearance behind the face.
  function ear(sign,lift,depth){
    const point=(x,y,z)=>local(sign*span*x,-span*y*lift,width*z);
    guide([point(.52,.16,depth),point(.89,.21,depth-.06),
      point(1,.19,depth-.34),point(.93,.14,depth-.67),
      point(.63,.075,depth-.72),at(sign*.42,.02,depth-.62)]);
  }
  guide([at(-.25,.26,1.11),at(-.4,-.05,1.05)]);
  ear(-1,1.19,1.06);
  guide([at(.17,.08,.28),wrap[1]]);
  const wrapStart=rows.length-1;
  rows.push(...wrap.slice(2,-1));
  const wrapEnd=rows.length-1;
  guide([at(-.26,-.19,.32),at(.34,-.16,.96)]);
  if(style==='bow')ear(1,1.46,1.17);
  // Interlock the two ears with a vertical pass around their compressed
  // throats and tuck the end under the right-hand fold.
  const turnStart=rows.length;
  guide([at(.02,.25,.38),at(-.08,.41,.82),at(-.06,.28,1.31),
    at(.03,-.18,1.36),at(.06,-.4,1.14),at(.14,-.36,.53),
    at(.22,-.12,.35),at(.35,.19,.69),at(.46,.56,1.02)]);
  const rightTail=tail(1,rows.at(-1));
  tailCenters.push({row:rows.length-1,direction:1,centers:rightTail});
  rows.push(...rightTail.slice(1));
  let previous,previousTangent;
  const transport=new T.Quaternion();
  const frames=rows.map((center,i)=>{
    const tangent=rows[Math.min(i+1,rows.length-1)].clone().sub(rows[Math.max(0,i-1)]).normalize();
    const wrapRow=i>=wrapStart&&i<=wrapEnd;
    const offset=center.clone().sub(anchor);
    const spread=Math.abs(offset.dot(right));
    const onTail=i<=tailCenters[0].row||i>=tailCenters[1].row;
    const pinch=T.MathUtils.smoothstep(spread,width*.3,span*.85);
    const twist=onTail?.42*Math.sin(offset.dot(down)*13+.35)
      :wrapRow?0:.16*pinch*Math.sin(i*.16);
    // Transport the width axis around the hairpin. A simple cross with
    // the surface normal flips when the tangent points out of the cloth.
    const centerPass=i>=turnStart;
    const across=(onTail||centerPass?right:down).clone();
    if(!wrapRow)across.addScaledVector(out,twist);
    across.addScaledVector(tangent,-across.dot(tangent));
    if(previous&&!wrapRow){
      // Rotate the preceding material frame through the bend. Projecting
      // the old axis can collapse it to zero at a sharp turn.
      transport.setFromUnitVectors(previousTangent,tangent);
      const carried=previous.clone().applyQuaternion(transport);
      if(across.dot(carried)<0)across.negate();
      // Limit twist per sample at the throat, including transitions
      // between the upright loop and the free hanging tail.
      const angle=carried.angleTo(across);
      const blend=Math.min(centerPass?.73:.35,.32/Math.max(angle,1e-6));
      across.lerp(carried,1-blend);
    }
    if(across.lengthSq()<1e-8)across.crossVectors(tangent,out);
    across.normalize();
    if(previous&&previous.dot(across)<0)across.negate();
    previous=across;previousTangent=tangent;
    const normal=tangent.clone().cross(across).normalize();
    const compression=wrapRow?1:centerPass&&!onTail?.62:onTail?.55+.45*T.MathUtils.smoothstep(Math.abs(offset.dot(down)),width*.5,width*1.8):.47+.62*pinch;
    const facing=normal.dot(out);
    const shade=(_i,_j,a)=>wrapRow?.94:
      .64+.21*Math.abs(facing)+.14*Math.cos(a*2+.6)+.14*pinch+(centerPass&&!onTail?.13:0)-.14*(offset.dot(out)<width*.68?1:0);
    return {center,x:across,y:normal,rx:width*.5*compression,ry:width*.043,shade};
  });
  return {frames,tails:tailCenters};
}

export function waistTieGeometry(style,outfit='mosuo',{width=.065,span=.15,length=.27}={}){
  const [radiusX,radiusZ]=({mosuo:[.322,.238],ukrainian:[.323,.284],lhasa:[.293,.225],basic:[.285,.221]})[outfit]||[.322,.238];
  const wrap=Array.from({length:65},(_,i)=>{
    const a=i*Math.PI/32;
    return new T.Vector3(radiusX*Math.sin(a),1.36,radiusZ*Math.cos(a));
  });
  const {frames,tails}=tiedStrip({wrap,right:new T.Vector3(1,0,0),out:new T.Vector3(0,0,1),down:new T.Vector3(0,-1,0),width,span,length,style});
  const positions=[],colors=[],index=[],sides=8;
  for(const [row,f] of frames.entries())for(let j=0;j<sides;j++){
    const angle=j*Math.PI/4;
    const tone=f.shade(row,j,angle);
    colors.push(tone,tone,tone);
    positions.push(...f.center.clone().addScaledVector(f.x,f.rx*Math.cos(angle)).addScaledVector(f.y,f.ry*Math.sin(angle)).toArray());
    if(row){
      const a=(row-1)*sides+j,b=(row-1)*sides+(j+1)%sides;
      index.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.userData.ribbonMotion=tails.map(({row,direction,centers})=>({
    start:row*sides,direction,sides,centers:centers.map(c=>c.toArray())
  }));
  geometry.setIndex(index);geometry.computeVertexNormals();return geometry;
}
