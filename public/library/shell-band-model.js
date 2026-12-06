import * as T from '../vendor/three/build/three.module.js';
import {cowriePoint,COWRIE_COLOR,COWRIE_GROOVE} from './cowrie.js';
import {SCALP_CENTER,scalpSurfacePoint,scalpSurfaceNormal} from './scalp-surface.js';

// Tilt the rows along the real HairCap surface from the high forehead to the nape.
export function buildShellBand({size=1,layers=2,color=COWRIE_COLOR}={}){
  const group=new T.Group(), count=Math.round(33/size);
  const shell=new T.SphereGeometry(1,32,22);
  const pos=shell.attributes.position, shades=[];
  const tint=new T.Color(color), groove=new T.Color(COWRIE_GROOVE);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const [sx,sy,sz,dark]=cowriePoint(x,y,z);
    const shade=tint.clone().multiplyScalar(.72+.28*Math.max(0,z)).lerp(groove,dark);
    shades.push(shade.r,shade.g,shade.b);
    pos.setXYZ(i,sx*size,sy*size,sz*size);
  }
  shell.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  shell.computeVertexNormals();
  const beads=new T.InstancedMesh(shell,new T.MeshBasicMaterial({vertexColors:true}),layers*count);
  const cord=new T.MeshBasicMaterial({color:'#453b36'});
  const tilt=T.MathUtils.degToRad(38),up=new T.Vector3(0,Math.cos(tilt),-Math.sin(tilt));
  for(let row=0;row<layers;row++){
    const offset=.18+(row-(layers-1)/2)*.126*size;
    const points=[];
    for(let i=0;i<count;i++){
      const a=(i+(row%2)*.5)*Math.PI*2/count;
      const direction=new T.Vector3(Math.sin(a),Math.cos(a)*Math.sin(tilt),Math.cos(a)*Math.cos(tilt)).addScaledVector(up,offset).normalize();
      const az=Math.atan2(direction.x,direction.z);
      const el=Math.asin(T.MathUtils.clamp(direction.y,-1,1));
      const spot=scalpSurfacePoint(az,el,.003*size);
      const normal=scalpSurfaceNormal(az,el);
      const tangent=new T.Vector3(Math.cos(a),-Math.sin(a)*Math.sin(tilt),-Math.sin(a)*Math.cos(tilt)).addScaledVector(normal,-normal.dot(new T.Vector3(Math.cos(a),-Math.sin(a)*Math.sin(tilt),-Math.sin(a)*Math.cos(tilt)))).normalize();
      const side=normal.clone().cross(tangent).normalize();
      points.push(spot.clone());
      beads.setMatrixAt(row*count+i,new T.Matrix4().makeBasis(tangent,side,normal).setPosition(spot.addScaledVector(normal,.009*size)));
    }
    const loop=new T.CatmullRomCurve3(points,true);
    group.add(new T.Mesh(new T.TubeGeometry(loop,count*3,.006*size,6,true),cord));
  }
  group.add(beads);
  return group;
}
