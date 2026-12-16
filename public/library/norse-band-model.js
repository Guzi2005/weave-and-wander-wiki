import {fillCloth} from '../experience/sansheng/fill.js';
import * as T from '../vendor/three/build/three.module.js';
import {createVeil,ringPoint,scarfFabrics} from './norse-cloth.js';
export {scarfFabrics};

export const norseDefaults={
  scarf:true,color:'#85b5c7',fabric:'wool',edge:1.62,fullness:1,brow:.055,
  band:false,bandColor:'#202b40',bandWidth:.074,bandDepth:.008,
  metal:true,metalColor:'#d4a54e',cordColor:'#553b27',rows:4,count:12,plateWidth:.042,
  elevation:29,tilt:3,phase:0
};
export const norseLooks={
  fjord:{...norseDefaults},
  snow:{...norseDefaults,color:'#faf6ea',fabric:'linen',fullness:1.15,band:true,rows:3,brow:.045,metalColor:'#d7b367'}
};
const tau=Math.PI*2,up=new T.Vector3(0,1,0);

function textile(p){
  const geo=new T.BufferGeometry(),v=[],colors=[],indices=[],uv=[];
  const cols=144,stride=cols+1;
  const cross=[[-1,0],[-1,.67],[-.93,.96],[-.79,1],[0,1.12],[.79,1],[.93,.96],[1,.67],[1,0],[-1,0]];
  for(let j=0;j<cross.length;j++){
    const [t,r]=cross[j];
    for(let i=0;i<=cols;i++){
      const a=i*tau/cols;
      const point=ringPoint(p,a,t*p.bandWidth/2,p.base+p.bandDepth*r);
      const tone=(.82+.18*r+.08*Math.cos(a+.7))*(j===2||j===6?1.23:1);
      v.push(...point.toArray());colors.push(tone,tone,tone);
      uv.push(i/cols,(t+1)/2);
      if(!j||i===cols)continue;
      const k=j*stride+i,l=k+1;
      indices.push(k-stride,k,l,l,l-stride,k-stride);
    }
  }
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const band=new T.Mesh(geo,new T.MeshBasicMaterial({color:p.bandColor,vertexColors:true,side:T.DoubleSide}));
  band.name='NorseTextileBand';
  return band;
}

// Reserve space for the tubes even at the shortest (upper) latitude.
export function maxPlateWidth(p){
  const angle=T.MathUtils.degToRad(p.elevation+Math.abs(p.tilt))+(p.rows*.006+.003)/.33;
  const pitch=2*.307*Math.cos(angle)*Math.tan(Math.PI/p.count);
  return Math.min(.064,Math.floor((pitch-.012)/.002)*.002);
}

function hardware(p){
  const group=new T.Group();group.name='NorseCirclet';
  const rows=Array.from({length:p.rows},(_,j)=>(j-(p.rows-1)/2)*.012);
  const count=p.count,step=tau/count,half=Math.min(p.plateWidth,maxPlateWidth(p))/2;
  const section=new T.Shape(),h=p.rows*.006+.002;
  section.moveTo(-.006,-h);section.lineTo(.006,-h);
  section.lineTo(.006,h);section.lineTo(-.006,h);section.closePath();
  for(const y of rows){
    const hole=new T.Path();hole.absarc(0,y,.00245,0,tau,true);section.holes.push(hole);
  }
  const spacer=new T.ExtrudeGeometry(section,{depth:2*half,bevelEnabled:false,curveSegments:6});
  spacer.translate(0,0,-half);
  const alloy=new T.Color(p.metalColor);
  function instances(name,geometry,color,number){
    const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({color}),number);
    mesh.name=name;group.add(mesh);return mesh;
  }
  const plates=instances('NorseSpacers',spacer,alloy,count);
  const profile=[[.0024,-.5],[.0047,-.5],[.0052,-.487],[.0052,.487],[.0047,.5],[.0024,.5],[.0024,-.5]];
  const tube=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),12);
  // Use the tube's own cross-section for a narrow woven-metal relief.
  const pigment=[],normal=tube.attributes.normal;
  for(let i=0;i<normal.count;i++){
    const tone=.63+.47*normal.getX(i)+.1*normal.getZ(i);
    pigment.push(tone,tone,tone);
  }
  tube.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
  const rods=instances('NorseRods',tube,alloy,count*p.rows);
  rods.material.vertexColors=true;
  const cords=instances('NorseThreads',new T.CylinderGeometry(.0018,.0018,1,8),p.cordColor,count*p.rows);
  const pose=new T.Object3D();
  function join(mesh,index,start,end,inset){
    const axis=end.clone().sub(start);
    pose.position.copy(start).lerp(end,.5);
    pose.scale.set(1,axis.length()-2*inset,1);
    pose.quaternion.setFromUnitVectors(up,axis.normalize());
    pose.updateMatrix();mesh.setMatrixAt(index,pose.matrix);
  }
  // A tube spans a chord. Compensate for its sagitta so the middle of
  // each straight run clears the curved binding even at low spacer counts.
  const lift=p.base+(p.band?p.bandDepth*1.12:0)+.007+
    .33*(1/Math.cos(Math.max(.01,step/2-half/.33))-1);
  const joints=Array.from({length:count},(_,i)=>{
    const a=i*step+p.phase*Math.PI/180;
    const center=ringPoint(p,a,0,lift);
    const along=ringPoint(p,a+.001,0,lift).sub(ringPoint(p,a-.001,0,lift)).normalize();
    const normal=center.clone().sub(new T.Vector3(0,.292,-.022)).normalize();
    const rise=along.clone().cross(normal).negate().normalize();
    normal.crossVectors(rise,along).normalize();
    plates.setMatrixAt(i,new T.Matrix4().makeBasis(normal,rise,along).setPosition(center));
    plates.setColorAt(i,new T.Color().setScalar(.92+.14*Math.cos(a+.6)));
    return {center,along,rise};
  });
  for(let i=0;i<count;i++){
    const a=joints[i],b=joints[(i+1)%count];
    rows.forEach((y,row)=>{
      const left=a.center.clone().addScaledVector(a.rise,y).addScaledVector(a.along,half);
      const right=b.center.clone().addScaledVector(b.rise,y).addScaledVector(b.along,-half);
      const k=i*p.rows+row;
      join(cords,k,left,right,-half);
      join(rods,k,left,right,.002);
      rods.setColorAt(k,new T.Color().setScalar(.91+.17*Math.cos(i*step+.6)+.16*row/p.rows));
    });
  }
  return group;
}

function printOn(mesh,pattern,repeat,band){
  if(!pattern||typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=band?2048:1024;
  canvas.height=band?164:1024;
  fillCloth(canvas.getContext('2d'),pattern,repeat,canvas.width,canvas.height,band);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  if(band)map.wrapS=T.RepeatWrapping;
  mesh.material.map=map;
  mesh.material.color.set('#ffffff');
}

export function buildNorseBand(options={},contact){
  const p={...norseDefaults,...options};
  if(options.edge==null&&Number.isFinite(options.size))p.edge=1.62*options.size;
  p.latitude=T.MathUtils.degToRad(90-p.elevation);
  p.base=p.scarf?.015:.002;
  p.binding=Math.max(p.band?p.bandWidth*.5:0,p.metal?p.rows*.006+.003:0);
  const group=new T.Group();
  group.name='NorseHeadwear';
  if(p.scarf){
    const veil=createVeil(p,contact);
    printOn(veil.mesh,p.scarfPattern,p.scarfRepeat??5,false);
    group.add(veil.mesh);
    group.userData.advanceCloth=veil.advance;
  }
  if(p.band){
    const band=textile(p);
    printOn(band,p.bandPattern,p.bandRepeat??12,true);
    group.add(band);
  }
  if(p.metal)group.add(hardware(p));
  return group;
}
