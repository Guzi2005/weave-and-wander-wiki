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
  const lane=sign*.58;
  return [[1.65,.2,1],[.1,.1,2+lane],[-2,1.65,2.6],
    [-5.8*loop,2.45*loop,3.3],[-7.1*loop,.7,4.15],[-5.3*loop,-.5,4.4],
    [-1.3,-.34,4.25],[.45,.58,4.2-lane],[1.35,.12,5.3],
    [.95,-1.12,5.65],[-.75,-1.33,5.6+lane],[-2,-2.7,5]]
    .map(([x,y,z])=>new T.Vector3(x*sign,y,z).multiplyScalar(diameter));
}
