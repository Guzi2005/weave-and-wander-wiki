import * as T from '../../vendor/three/build/three.module.js';
import {cordMaterial} from './cord.js';

const tau=Math.PI*2;
export const plyCount=style=>style==='twist'?3:style==='braid'?8:1;

// Coordinates in the transported normal plane, measured in bundle radii.
// At turn k/8, carrier i meets counter-carrier (i+k)%4. Both see the
// same cosine, with opposite signs, so the order reverses at every pick.
export function carrier(style,index,turn){
  if(style==='twist')return {angle:tau*(turn+index/3),orbit:.54,height:.46,width:.46};
  if(style==='braid'){
    const hand=index<4?1:-1,cross=Math.cos(tau*4*turn);
    return {angle:tau*(hand*turn+(index%4)/4),orbit:.65+.18*hand*cross,
      height:.17,width:.224+.07*cross*cross+.026*hand*cross};
  }
  return {angle:0,orbit:0,height:1,width:1};
}

function surface(n,sides){
  const geo=new T.BufferGeometry(),total=(n+1)*(sides+1);
  const indices=new (total>65535?Uint32Array:Uint16Array)(n*sides*6);
  const uv=new Float32Array(total*2);
  for(let i=0,t=0;i<=n;i++)for(let j=0;j<=sides;j++){
    const a=i*(sides+1)+j,b=a+sides+1;
    uv[a*2]=i/n;uv[a*2+1]=j/sides;
    if(i===n||j===sides)continue;
    indices[t++]=a;indices[t++]=a+1;indices[t++]=b;
    indices[t++]=b;indices[t++]=a+1;indices[t++]=b+1;
  }
  geo.setIndex(new T.BufferAttribute(indices,1));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  for(const key of ['position','normal'])geo.setAttribute(key,new T.BufferAttribute(new Float32Array(total*3),3));
  return geo;
}

export function buildCord(path,radius,state,color,distinguish=false,budget=32000){
  const group=new T.Group(),style=state.style,count=plyCount(style),closed=path.closed;
  const length=path.getLength(),density=state.density??50;
  const pitch=(style==='twist'?10.8:12.8)*radius*2**((50-density)/100);
  // Keep complete picks even for long, multi-cord assemblies. Reduce the
  // number of turns before a strand could skip a crossover between rings.
  const perTurn=count===3?20:48;
  const turns=Math.max(1,Math.min(Math.floor(budget/(perTurn/2)),Math.round(length/pitch)));
  const sides=count===1?20:count===3?12:8;
  const n=Math.min(budget,Math.max(16,path.points.length*(state.style==='wrapped'?6:3),count===1?0:turns*perTurn));
  const ring=Array.from({length:sides+1},(_,i)=>[Math.cos(tau*i/sides),Math.sin(tau*i/sides)]);
  const colors=['#b53632','#dca44b','#28796f','#613539','#225381','#8473a4','#edce97','#517546'];
  const plies=Array.from({length:count},(_,index)=>{
    const {height,width}=carrier(style,index,0);
    const mat=cordMaterial(distinguish?colors[index]:color,state,length,radius*height);
    const mesh=new T.Mesh(surface(n,sides),mat);
    mesh.name=style+'-'+(index+1);mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    const caps=closed?[]:[0,1].map(()=>{
      const cap=new T.Mesh(new T.SphereGeometry(radius*height,24,16),mat);
      cap.scale.y=width/height;group.add(cap);return cap;
    });
    return {mesh,caps,height,width};
  });
  const frames=Array.from({length:n+1},()=>new T.Vector3());
  const centers=frames.map(()=>new T.Vector3());
  const radial=frames.map(()=>new T.Vector3());
  const tangent=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3(),basis=new T.Matrix4();
  function update(curve){
    curve.arcLengthDivisions=Math.max(200,curve.points.length*3);
    curve.updateArcLengths();
    const {normals,binormals}=curve.computeFrenetFrames(n,closed);
    for(let i=0;i<=n;i++)curve.getPointAt(i/n,frames[i]);
    for(const [index,{mesh,caps,height}] of plies.entries()){
      const {position,normal}=mesh.geometry.attributes;
      for(let i=0;i<=n;i++){
        const {angle,orbit}=carrier(style,index,turns*i/n);
        radial[i].copy(normals[i]).multiplyScalar(Math.cos(angle)).addScaledVector(binormals[i],Math.sin(angle));
        centers[i].copy(frames[i]).addScaledVector(radial[i],radius*orbit);
      }
      if(closed){
        radial[n].copy(radial[0]);
        centers[n].copy(centers[0]);
      }
      for(let i=0;i<=n;i++){
        const {width}=carrier(style,index,turns*i/n);
        const prev=centers[i?i-1:closed?n-1:0],next=centers[i<n?i+1:closed?1:n];
        tangent.subVectors(next,prev).normalize();
        b.crossVectors(tangent,radial[i]).normalize();
        a.crossVectors(b,tangent);
        for(let j=0;j<=sides;j++){
          const [x,y]=ring[j],k=i*(sides+1)+j;
          dir.copy(centers[i]).addScaledVector(a,radius*x*height).addScaledVector(b,radius*y*width);
          position.setXYZ(k,dir.x,dir.y,dir.z);
          dir.copy(a).multiplyScalar(x/height).addScaledVector(b,y/width).normalize();
          normal.setXYZ(k,dir.x,dir.y,dir.z);
        }
        if(!closed&&(i===0||i===n)){
          const cap=caps[i?1:0];cap.position.copy(centers[i]);cap.quaternion.setFromRotationMatrix(basis.makeBasis(a,b,tangent));
        }
      }
      position.needsUpdate=normal.needsUpdate=true;
      mesh.geometry.computeBoundingSphere();
    }
  }
  update(path);
  return {group,plies,frames,n,turns,update,
    range(lo,hi,full){
      for(const {mesh,caps} of plies){
        mesh.geometry.setDrawRange(lo*sides*6,(hi-lo)*sides*6);
        for(const cap of caps)cap.visible=full;
      }
    },
    identify(show,tint){
      plies.forEach(({mesh},i)=>mesh.material.userData.tune(state,show?colors[i]:tint));
    },
    tune(next,tint){for(const {mesh} of plies)mesh.material.userData.tune(next,tint);},
    dispose(){for(const {mesh,caps} of plies){
      mesh.geometry.dispose();mesh.material.dispose();for(const cap of caps)cap.geometry.dispose();
    }}
  };
}
