import * as T from '../vendor/three/build/three.module.js';

// A continuous stopper: three crossings at different depths, with a short
// entrance and exit inside the binding. Radius is that of the finished knot.
export function stopperGeometry(radius){
  const points=[];
  for(let i=0;i<=60;i++){
    const a=(i/60-.5)*Math.PI*1.9;
    points.push(new T.Vector3(Math.sin(a)+2*Math.sin(2*a),
      Math.cos(a)-2*Math.cos(2*a),-1.22*Math.sin(3*a)).multiplyScalar(radius*.31));
  }
  return new T.TubeGeometry(new T.CatmullRomCurve3(points),72,radius*.21,7,false);
}

// Local coordinates in diameters. The two standing parts cross behind
// the ears. A doubled strand returns through the throat; its mate wraps
// over it in front. Keep different handedness for the two half turns.
export function cordBight(sign,diameter,winter=false){
  const long=sign>0;
  const reach=(winter?6.45:5.1)*(long?1:.85);
  const sag=(winter?1.85:1.18)+(long?.38:-.32);
  const roll=long?.54:-.36;
  const lane=sign*.54;
  return [
    [1.62,.35,.25],[.05,.05,.78+lane],[-1.05,-.28,.96],
    [-1.24,.58,1.85],[-.58,1,2.32],[.54,.83,2.48+lane],
    [1.45,.4,2.56],[reach*.72,1.16-sag*.48,2.65+roll],
    [reach,1.04-sag,3.2+roll],[reach+.26,-.03-sag,3.72+roll],
    [reach-.51,-1.03-sag,4.05+roll],[reach*.63,-1.03-sag*.79,3.93],
    [1.28,-.44,3.05],[.28,-.48,2.45+lane],[-.84,-.72,2.99],
    [-.88,.08,3.88],[-.46,.91,3.95],[.42,.62,4.48+lane],
    [.59,-.49,4.49+lane],[1.03,-1.32,4.16],[1.6,-2.07,3.91]
  ].map(([x,y,z])=>new T.Vector3(x*sign,y,z).multiplyScalar(diameter));
}

// Reserve samples for the tight turns regardless of the distance between
// the eyelets. Split by arc length so the long approach stays under tension.
export function bowCurve(controls,lead){
  const curve=new T.CatmullRomCurve3(controls);
  const lengths=curve.getLengths();
  const first=lengths[Math.round(curve.arcLengthDivisions/(controls.length-1))]/lengths.at(-1);
  return (t,target)=>curve.getPointAt(t<lead?first*t/lead:Math.min(1,first+(1-first)*(t-lead)/(1-lead)),target);
}

// The bend at the exit relaxes into gravity over the first few diameters.
export function tailDirection(down,side,t,feed,rotation){
  const vector=down.clone();
  const bend=new T.Vector3(side*(.78*Math.exp(-t*4)+.05),0,-.26*Math.exp(-t*3)+.07);
  if(rotation)bend.applyQuaternion(rotation);
  return vector.addScaledVector(bend,feed).normalize();
}

const {sin,cos,PI,abs}=Math;
const v=()=>new T.Vector3();
const xAxis=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0);
// A swept, indexed tube. Updating the centreline keeps the trim, cords and
// tassel ends attached to exactly the same vertices throughout a fold.
export function piping(root,name,material,count,radius,sides=6){
  const geometry=new T.BufferGeometry(),indices=[];
  const position=new T.BufferAttribute(new Float32Array(count*sides*3),3);
  for(let i=1;i<count;i++)for(let j=0;j<sides;j++){
    const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  geometry.setAttribute('position',position);geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;mesh.frustumCulled=false;root.add(mesh);
  const axis=v(),across=v(),normal=v(),point=v();
  return points=>{
    across.copy(xAxis);
    for(let i=0;i<count;i++){
      axis.subVectors(points[Math.min(count-1,i+1)],points[Math.max(0,i-1)]).normalize();
      if(abs(axis.dot(across))>.998)across.copy(abs(axis.y)<.9?up:xAxis);
      across.addScaledVector(axis,-axis.dot(across)).normalize();
      normal.crossVectors(axis,across);
      for(let j=0;j<sides;j++){
        const a=2*PI*j/sides;
        point.copy(points[i]).addScaledVector(across,radius*cos(a)).addScaledVector(normal,radius*sin(a));
        position.setXYZ(i*sides+j,point.x,point.y,point.z);
      }
    }
    position.needsUpdate=true;geometry.computeVertexNormals();
  };
}
