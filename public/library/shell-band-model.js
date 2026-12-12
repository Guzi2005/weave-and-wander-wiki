import * as T from '../vendor/three/build/three.module.js';
import {cowriePoint,COWRIE_COLOR,COWRIE_GROOVE} from './cowrie.js';
import {SCALP_CENTER} from './scalp-surface.js';

// Keep each taut row in one inclined plane across the forehead and nape.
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
    const center=SCALP_CENTER.clone().addScaledVector(up,.32*offset);
    const scale=1/Math.hypot(1,offset);
    const across=new T.Vector3(.31*scale,0,0);
    const forward=new T.Vector3(0,Math.sin(tilt),Math.cos(tilt)).multiplyScalar(.332*scale);
    const points=[];
    for(let i=0;i<count;i++){
      const a=(i+(row%2)*.5)*Math.PI*2/count;
      const spot=center.clone().addScaledVector(across,Math.sin(a)).addScaledVector(forward,Math.cos(a));
      const tangent=across.clone().multiplyScalar(Math.cos(a)).addScaledVector(forward,-Math.sin(a)).normalize();
      const normal=tangent.clone().cross(up);
      points.push(spot);
      beads.setMatrixAt(row*count+i,new T.Matrix4().makeBasis(tangent,up,normal).setPosition(spot));
    }
    const loop=new T.CatmullRomCurve3(points,true);
    group.add(new T.Mesh(new T.TubeGeometry(loop,count*3,.006*size,6,true),cord));
  }
  group.add(beads);
  return group;
}
