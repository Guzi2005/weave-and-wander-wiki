import {spunStrand} from './yarn-strand.js';
import * as T from '../vendor/three/build/three.module.js';

import {yarnBundle} from './yarn-physics.js';
export function longTassel(length,color,spread=1,swing=1,options={}){
  const {strands=56,gauge=1,wraps=14,damping=7,softness=.78}=options;

  const group=new T.Group(),mat=new T.MeshStandardMaterial({color,roughness:.78});
  const add=(name,g,y)=>{
    const m=new T.Mesh(g,mat);m.name=name;m.position.y=y;group.add(m);return m;
  };
  add('束头',new T.SphereGeometry(.019,18,12),-.019);
  add('绕线',new T.CylinderGeometry(.017,.018,.04,20),-.044);
  const shades=[.78,.91,1,1.12,1.24].map(f=>{
    const m=mat.clone();m.color.multiplyScalar(f);return m;
  });
  // Vertical yarn bundles fold over the crown and disappear under the winding.
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    const path=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>{
      const t=i*Math.PI/20,r=.0188*Math.sin(t);
      return new T.Vector3(r*Math.cos(a),.0188*Math.cos(t)-.019,r*Math.sin(a));
    }));
    add('束头经丝',new T.TubeGeometry(path,14,.00125,5,false),0).material=shades[j%4];
  }
  const spiral=new T.CatmullRomCurve3(Array.from({length:wraps*18+1},(_,i)=>{
    const t=i/(wraps*18),a=i*Math.PI/9,r=.0172+.0009*t;
    return new T.Vector3(r*Math.cos(a),-.024-.039*t,r*Math.sin(a));
  }));
  add('缠丝',new T.TubeGeometry(spiral,wraps*24,.018/ wraps,6,false),0).material=shades[3];
  const fibres=[];
  for(let i=0;i<strands;i++){
    const angle=i*2.4,r=Math.sqrt((i+.5)/strands),x=Math.cos(angle)*r,z=Math.sin(angle)*r;
    const m=add('穗丝',spunStrand(length*(1+.009*Math.sin(angle*3)),gauge,i,12,true),-.061);
    m.material=shades[i%5];
    m.position.x=.015*x;m.position.z=.015*z;
    fibres.push({mesh:m,az:angle,radialWeight:r});
  }
  return yarnBundle(group,fibres,{softness,damping,spread,swing});
}
