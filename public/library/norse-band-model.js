import * as T from '../vendor/three/build/three.module.js';

export const scarfFabrics={
  wool:{name:'羊毛',folds:9,depth:.022,grain:.052,roughness:.96},
  linen:{name:'亚麻',folds:12,depth:.017,grain:.035,roughness:.83},
  silk:{name:'丝绸',folds:16,depth:.012,grain:.009,roughness:.33}
};

const tau=Math.PI*2;
function scarfGeometry({size,color,fabric}){
  const {folds,depth,grain}=scarfFabrics[fabric];
  const positions=[],colors=[],indices=[],tint=new T.Color(color);
  const segments=128,rows=64;
  const weights=[];
  for(let j=0;j<=rows;j++){
    const t=j/rows;
    for(let i=0;i<=segments;i++){
      const a=tau*i/segments,s=Math.sin(a),c=Math.cos(a);
      // The front stops at the brow. The sides and back continue over the shoulders.
      const fall=1-T.MathUtils.smoothstep(c,.28,.88);
      const edge=1.255+.095*fall+.035*Math.sin(4*a+.35)+.017*Math.cos(7*a);
      const cap=Math.min(t/.60,1);
      const skirt=Math.max(0,(t-.60)/.4);
      const phi=edge*cap;
      const pleat=Math.cos(folds*a+.6*Math.sin(3*a)+skirt*.7);
      const drape=skirt*fall;
      const radius=Math.sin(phi)*(1+.017*Math.cos(folds*a)*Math.sin(phi)**4);
      // Below the temples the cloth falls almost vertically, then rests over the shoulders.
      const shoulder=T.MathUtils.smoothstep(drape*size,.48,1.18);
      const spread=.13*shoulder*(.55+.45*s*s)+depth*pleat*Math.sin(drape*Math.PI*.78);
      weights.push(drape*drape);
      positions.push(s*(.323*radius+spread),.286+.357*Math.cos(phi)-drape*(.57*size+.038*Math.cos(3*a)+.018*pleat)-.012*skirt,
        -.012+c*(.351*radius+spread*.85));
      const shade=.81+.16*Math.cos(a+.55)*Math.sin(phi)+.11*(1-cap)+drape*(.10*pleat-.07)
        +grain*Math.sin(i*1.7+j*7.3)*Math.sin(i*2.9-j*.37);
      colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
      if(i<segments&&j<rows){
        const n=j*(segments+1)+i;
        indices.push(n,n+1,n+segments+1,n+1,n+segments+2,n+segments+1);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.userData.drapeWeights=Float32Array.from(weights);
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

function bandPoint(a,y,lift=0){
  // Follow the contour of the scarf to keep the strung pieces fitted.
  const phi=Math.acos((y-.286)/.357);
  return new T.Vector3(Math.sin(a)*(.323*Math.sin(phi)+lift),y,-.012+Math.cos(a)*(.351*Math.sin(phi)+lift));
}
// Each repeat has one pierced spacer and four straight tubes on parallel cords.
function threadedBand(group){
  const brass=new T.MeshStandardMaterial({color:'#d2a34d',roughness:.43,metalness:.53});
  const thread=new T.MeshStandardMaterial({color:'#71583c',roughness:1});
  const rows=[-.018,-.006,.006,.018],count=12,step=tau/count;
  const plateWidth=.042,depth=.0065;
  const section=new T.Shape();
  section.moveTo(-depth,-.025);section.lineTo(depth,-.025);
  section.lineTo(depth,.025);section.lineTo(-depth,.025);section.closePath();
  for(const y of rows){
    const hole=new T.Path();hole.absarc(0,y,.0025,0,tau,true);section.holes.push(hole);
  }
  const spacer=new T.ExtrudeGeometry(section,{depth:plateWidth,bevelEnabled:false,curveSegments:8});
  spacer.translate(0,0,-plateWidth/2);
  const plates=new T.InstancedMesh(spacer,brass,count);
  const profile=[[.0024,-.5],[.0048,-.5],[.0052,-.49],[.0052,.49],[.0048,.5],[.0024,.5],[.0024,-.5]];
  const tube=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),12);
  const rods=new T.InstancedMesh(tube,brass,count*rows.length);
  const cords=new T.InstancedMesh(new T.CylinderGeometry(.0018,.0018,1,8),thread,count*rows.length);
  plates.name='NorseSpacers';rods.name='NorseRods';cords.name='NorseThreads';
  const up=new T.Vector3(0,1,0),pose=new T.Object3D();
  function join(mesh,index,start,end,inset){
    const axis=end.clone().sub(start);
    pose.position.copy(start).lerp(end,.5);
    pose.scale.set(1,axis.length()-2*inset,1);
    pose.quaternion.setFromUnitVectors(up,axis.normalize());
    pose.updateMatrix();mesh.setMatrixAt(index,pose.matrix);
  }
  const center=a=>bandPoint(a,.455+.016*Math.cos(a),.022);
  const tangent=a=>new T.Vector3(Math.cos(a),0,-Math.sin(a));
  for(let i=0;i<count;i++){
    const a=i*step,b=a+step;
    pose.position.copy(center(a));pose.rotation.set(0,a-Math.PI/2,0);pose.scale.setScalar(1);
    pose.updateMatrix();plates.setMatrixAt(i,pose.matrix);
    for(const [row,y] of rows.entries()){
      const left=center(a).addScaledVector(up,y).addScaledVector(tangent(a),plateWidth/2);
      const right=center(b).addScaledVector(up,y).addScaledVector(tangent(b),-plateWidth/2);
      join(cords,i*rows.length+row,left,right,-.001);
      join(rods,i*rows.length+row,left,right,.002);
    }
  }
  group.add(plates,rods,cords);
}

export function buildNorseBand({color='#85b5c7',fabric='wool',size=1}={}){
  const group=new T.Group();
  const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:scarfFabrics[fabric].roughness,metalness:0});
  const scarf=new T.Mesh(scarfGeometry({color,fabric,size}),cloth);
  scarf.name='NorseScarf';group.add(scarf);
  group.userData.advanceCloth=scarfMotion(scarf.geometry,fabric,size);
  threadedBand(group);
  return group;
}

// The pinned crown stays in head space. The upper and lower folds respond at
// different rates so a reversal travels down the hanging cloth.
function scarfMotion(geometry,fabric,size){
  const position=geometry.attributes.position,rest=position.array.slice();
  const weights=geometry.userData.drapeWeights;
  const stiffness=({wool:50,linen:66,silk:37})[fabric]/size;
  let upper=0,lower=0,upperSpeed=0,lowerSpeed=0,atRest=true;
  return (dt,turn,reset=false)=>{
    if(reset){upper=lower=upperSpeed=lowerSpeed=0;turn=0;}
    if(atRest && !turn)return false;
    upper=T.MathUtils.clamp(upper-turn,-.55,.55);
    lower=T.MathUtils.clamp(lower-turn,-.8,.8);
    for(let remaining=Math.min(dt,.08);remaining>1e-6;){
      const h=Math.min(remaining,1/120);
      upperSpeed+=(-stiffness*upper-1.5*Math.sqrt(stiffness)*upperSpeed)*h;
      lowerSpeed+=(stiffness*.55*(upper-lower)-Math.sqrt(stiffness)*lowerSpeed)*h;
      upper+=upperSpeed*h;lower+=lowerSpeed*h;remaining-=h;
    }
    atRest=Math.max(Math.abs(upper),Math.abs(lower),Math.abs(upperSpeed),Math.abs(lowerSpeed))<.0002;
    if(atRest)upper=lower=upperSpeed=lowerSpeed=0;
    for(let i=0;i<weights.length;i++){
      const w=weights[i];if(!w)continue;
      const angle=w*((1-w)*upper+w*lower);
      const x=rest[i*3],z=rest[i*3+2]+.012,c=Math.cos(angle),s=Math.sin(angle);
      position.setXYZ(i,x*c+z*s,rest[i*3+1]+.085*w*(1-c),z*c-x*s-.012);
    }
    position.needsUpdate=true;geometry.computeVertexNormals();return true;
  };
}
