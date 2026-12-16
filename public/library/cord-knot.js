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

// Opposite ends pass under the other bight before turning through the centre.
// Coordinates are in cord diameters, with +z pointing away from the wearer.
export function cordBight(sign,diameter,loop=1){
  const lane=sign*.52;
  return [[1.4,.2,1],[.1,.1,1.85+lane],[-2,1.65,2.6],
    [-5.8*loop,2.45*loop,3.3],[-7.1*loop,.7,4.15],[-5.3*loop,-.5,4.4],
    [-1.3,-.34,4.25],[.45,.58,3.73-lane],[1.35,.12,4.5],
    [.95,-1.12,4.7],[-.75,-1.33,4.85+lane],[-2,-2.7,4.32]]
    .map(([x,y,z])=>new T.Vector3(x*sign,y,z).multiplyScalar(diameter));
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
