import * as T from '../vendor/three/build/three.module.js';

// Sewn topology follows the uncut pattern from one tip to the other. The
// wrap is open at the crossing; its two ends feed the opposing bights.
export function tiedStrip({wrap,right,out,down,width,span,length,style,tailRatio=.91,spread:tailSpread=1,waist=false}){
  const anchor=wrap[0],rows=[];
  // Keep enough room for both folded layers even at the widest slider value.
  span=Math.max(span,width*1.65);
  const local=(x,y,z)=>anchor.clone().addScaledVector(right,x).addScaledVector(down,y).addScaledVector(out,z);
  const at=(side,drop,depth)=>local(side*width,drop*width,width*(waist ? .15+.69*depth : depth));
  const tailCenters=[];
  function tail(sign,start){
    const fallLength=length*(sign<0?1:tailRatio);
    const segments=Math.max(18,Math.ceil(length/.035));
    const points=[start.clone()],fall=new T.Vector3(0,-1,0);
    for(let i=1;i<=segments;i++){
      const u=i/segments;
      const direction=fall.clone().addScaledVector(right,sign*tailSpread*(.65*Math.exp(-2.8*u)+.085*Math.sin(5*u+sign*.38)))
        .addScaledVector(out,.24*Math.exp(-2*u)+.065*Math.sin(6*u+sign*.3)).normalize();
      points.push(points.at(-1).clone().addScaledVector(direction,fallLength/segments));
    }
    return points;
  }
  function guide(controls){
    const curve=new T.CatmullRomCurve3([rows.at(-1),...controls]);
    rows.push(...curve.getSpacedPoints(Math.max(8,controls.length*5)).slice(1));
  }
  const left=tail(-1,waist?at(-.39,.59,1.04):at(-.45,.62,1.13));
  rows.push(...left.slice().reverse());
  tailCenters.push({row:left.length-1,direction:-1,centers:left});
  // Sweep a bight mostly in depth: the cloth is upright even at the
  // turned end. Give the return enough clearance behind the face.
  function ear(sign,lift,depth){
    const point=(x,y,z)=>local(sign*span*x,-span*y*lift,width*(waist ? .15+.69*z : z));
    guide([point(.52,.16,depth),point(.89,.21,depth-.06),
      point(1,.19,depth-.34),point(.93,.14,depth-.67),
      point(.63,.075,depth-.72),at(sign*.42,.02,depth-.62)]);
  }
  let wrapStart,wrapEnd,turnStart;
  if(waist){
    // The two legs of each bight pass on opposite sides of its fold.
    // Leave a continuous straight run through the core before joining the waist.
    guide([at(-.32,.39,1.04),at(-.42,.11,1.02)]);
    ear(-1,1.05,1.09);
    guide([at(0,.025,.46),at(.48,0,.32),wrap[1]]);
    wrapStart=rows.length-1;
    rows.push(...wrap.slice(2,-1));wrapEnd=rows.length-1;
    guide([at(-.5,-.08,.1),at(-.04,-.12,.14)]);
    if(style==='bow'){
      guide([at(.42,-.12,.25)]);
      const point=(x,y,z)=>local(span*x,-span*y,width*(waist ? .15+.69*z : z));
      guide([point(.62,.10,.32),point(.94,.15,.35),point(1,.18,.67),
        point(.93,.2,1.02),point(.57,.16,1.06),at(.34,-.04,1.02)]);
    }
    // Helical collar, one full winding. The exit is offset along its
    // axis so the returning cloth cannot cut through the entering layer.
    turnStart=rows.length;
    if(style==='bow')guide([at(.06,.04,.88),at(-.14,.28,.66)]);
    else guide([at(-.12,.1,.24),at(-.16,.33,.48)]);
    guide([at(-.15,.44,.81),at(-.12,.38,1.18),at(-.08,.17,1.31),
      at(-.04,-.24,1.3),at(0,-.42,1.08),at(.05,-.39,.59),
      at(.14,-.32,.03),at(.21,-.06,-.015),at(.3,.3,.1),
      at(.39,.52,.51),at(.39,.59,.88)]);
  }else{
    guide([at(-.25,.26,1.11),at(-.4,-.05,1.05)]);
    ear(-1,1.19,1.06);
    guide([at(.17,.08,.28),wrap[1]]);
    wrapStart=rows.length-1;
    rows.push(...wrap.slice(2,-1));
    wrapEnd=rows.length-1;
    guide([at(-.26,-.19,.32),at(.34,-.16,.96)]);
    if(style==='bow')ear(1,1.46,1.17);
    // Interlock the two ears with a vertical pass around their compressed
    // throats and tuck the end under the right-hand fold.
    turnStart=rows.length;
    guide([at(.02,.25,.38),at(-.08,.41,.82),at(-.06,.28,1.31),
      at(.03,-.18,1.36),at(.06,-.4,1.14),at(.14,-.36,.53),
      at(.22,-.12,.35),at(.35,.19,.69),at(.46,.56,1.02)]);
  }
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
    const joinDistance=Math.max(wrapStart-i,i-wrapEnd,0);
    const compression=waist&&joinDistance<10?1-.6*T.MathUtils.smoothstep(joinDistance,0,10):wrapRow?1:centerPass&&!onTail?(waist?.72:.62):onTail?.55+.45*T.MathUtils.smoothstep(Math.abs(offset.dot(down)),width*.5,width*1.8):.47+.62*pinch;
    const facing=normal.dot(out);
    const shade=(_i,_j,a)=>wrapRow?.94:
      .64+.21*Math.abs(facing)+.14*Math.cos(a*2+.6)+.14*pinch+(centerPass&&!onTail?.13:0)-.14*(offset.dot(out)<width*.68?1:0);
    return {center,x:across,y:normal,rx:width*.5*compression,ry:width*.043,shade};
  });
  return {frames,tails:tailCenters};
}

export function waistTieGeometry(style,outfit='mosuo',options={}){
  const {width=.065,span=.15,length=.27,height=1.36,fit=1,angle=0,tailRatio,spread}=options;
  const [rx,rz]=({mosuo:[.322,.238],ukrainian:[.323,.284],lhasa:[.293,.225],basic:[.285,.221]})[outfit]||[.322,.238];
  const theta=angle*Math.PI/180;
  const point=a=>new T.Vector3(rx*fit*Math.sin(a),height,rz*fit*Math.cos(a));
  const down=new T.Vector3(0,-1,0);
  const tangent=a=>new T.Vector3(rx*Math.cos(a),0,-rz*Math.sin(a)).normalize();
  const outward=a=>down.clone().cross(tangent(a));
  const closed=style==='wrap';
  const gap=Math.min(.58,width*1.46/Math.hypot(rx*Math.cos(theta),rz*Math.sin(theta)));
  const wrap=[point(theta)];
  for(let i=0;i<=96;i++)wrap.push(point(theta+gap+(2*Math.PI-2*gap)*i/96));
  wrap.push(point(theta));
  const {frames,tails}=closed?{tails:[],frames:Array.from({length:112},(_,i)=>{
    const a=i*Math.PI*2/112;
    return {center:point(a),x:down,y:outward(a),rx:width*.5,ry:.003};
  })}:tiedStrip({wrap,right:tangent(theta),out:outward(theta),down,width,span,length,style,tailRatio,spread,waist:true});
  const positions=[],colors=[],index=[],sides=closed?24:8;
  for(const [row,f] of frames.entries())for(let j=0;j<sides;j++){
    const angle=j*2*Math.PI/sides;
    const tone=closed?([2,4,8,10,14,16,20,22].includes(j)?.69:.97):f.shade(row,j,angle);
    colors.push(tone,tone,tone);
    positions.push(...f.center.clone().addScaledVector(f.x,f.rx*Math.cos(angle)).addScaledVector(f.y,f.ry*Math.sin(angle)).toArray());
    if(row||closed){
      const prev=((row+frames.length-1)%frames.length)*sides,next=(j+1)%sides;
      index.push(prev+j,prev+next,row*sides+j,prev+next,row*sides+next,row*sides+j);
    }
  }
  if(!closed){
    const end=(frames.length-1)*sides;
    for(let i=1;i<sides-1;i++)index.push(0,i+1,i,end,end+i,end+i+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.userData.ribbonMotion=tails.map(({row,direction,centers})=>({
    start:row*sides,direction,sides,centers:centers.map(c=>c.toArray())
  }));
  geometry.setIndex(index);geometry.computeVertexNormals();return geometry;
}
