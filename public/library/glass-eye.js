import * as T from '../vendor/three/build/three.module.js';

// World-space studio lighting for previews without an environment map.
// The renderer convolves this HDR panorama for the cornea's roughness.
export function studioLight(){
  const w=256,h=128,data=new Uint16Array(w*h*4);
  const key=new T.Vector3(-.52,.64,1).normalize(),fill=new T.Vector3(.94,.32,.58).normalize();
  const d=new T.Vector3();
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const longitude=((i+.5)/w-.5)*2*Math.PI,latitude=((j+.5)/h-.5)*Math.PI;
    d.set(Math.cos(longitude)*Math.cos(latitude),Math.sin(latitude),Math.sin(longitude)*Math.cos(latitude));
    const a=32*T.MathUtils.smoothstep(d.dot(key),.955,.988);
    const b=9*T.MathUtils.smoothstep(d.dot(fill),.98,.995);
    const sky=.08+.19*Math.max(0,d.y);
    const k=(w*j+i)*4;
    data[k]=T.DataUtils.toHalfFloat(sky+a+.76*b);
    data[k+1]=T.DataUtils.toHalfFloat(sky+.97*a+.89*b);
    data[k+2]=T.DataUtils.toHalfFloat(sky+.9*a+b);
    data[k+3]=T.DataUtils.toHalfFloat(1);
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}

export function glassMaterials(environment){
  const iris=new T.MeshBasicMaterial({vertexColors:true});
  iris.name='Iris';
  const cornea=new T.MeshPhysicalMaterial({
    roughness:.085,ior:1.376,transmission:1,thickness:.003,
    envMap:environment,specularIntensity:1
  });
  cornea.name='Cornea';
  return [iris,cornea];
}

// Both layers share the head's bind space. Raised limbus, sunken pupil,
// concave iris and convex optical surface. Keep a narrow footprint in profile.
export function glassEye(bone,depth,x0,y0,w,h,pigment){
  const vertices=[],colors=[],bones=[],weights=[],indices=[];
  // Size changes uniformly. The opening can be slightly taller, but
  // the pupil and iris are circles in the local tangent plane.
  const segments=64,unit=Math.sqrt(w*h);
  const opening=Math.min(1.18,h/w);
  const center=new T.Vector3(x0,y0,depth(x0,y0));
  const normal=center.clone().sub(new T.Vector3(0,2.31,.035))
    .divide(new T.Vector3(.272**2,.30**2,.29**2)).normalize();
  const right=new T.Vector3(0,1,0).cross(normal).normalize();
  const up=normal.clone().cross(right);
  const point=new T.Vector3();
  const g=new T.BufferGeometry();
  let centre;
  function ring(r,z,tint,first=false){
    const start=vertices.length/3;
    // A single centre vertex avoids a pinwheel of normals at the optical axis.
    if(first)centre=start;
    const fan=start===centre+1;
    for(let i=0;i<(first?1:segments);i++){
      const a=i*2*Math.PI/segments,u=Math.cos(a)*r,v=Math.sin(a)*r;
      const rim=T.MathUtils.smoothstep(r,.68,1);
      point.copy(center).addScaledVector(right,unit*u).addScaledVector(up,unit*v*(1+rim*(opening-1)));
      // Project along the cheek normal, then raise the optical surface.
      // Reprojecting in screen Z would stretch the far eye on a turned face.
      for(let j=0;j<3;j++){
        point.addScaledVector(normal,(depth(point.x,point.y)-point.z)*normal.z);
      }
      point.addScaledVector(normal,.0012+unit*z);
      vertices.push(point.x,point.y,point.z);
      bones.push(bone,0,0,0);weights.push(1,0,0,0);
      const color=tint(v,a);
      colors.push(color.r,color.g,color.b);
      if(first)continue;
      const k=start+i,next=start+(i+1)%segments;
      if(fan)indices.push(start-1,k,next);
      else indices.push(k-segments,k,next,next,next-segments,k-segments);
    }
  }
  const pupil=pigment.clone().multiplyScalar(.09);
  const edge=pigment.clone().multiplyScalar(.17);
  // Shade the upper iris under the lid and lighten the lower fibre tips.
  // All specular highlights come from the optical surface above it.
  const fibre=(v,a)=>pigment.clone().multiplyScalar((1-.69*v)*(.98+.08*Math.cos(23*a)+.06*Math.sin(29*a)))
    .addScalar(.055*Math.max(0,-v));
  ring(0,0,()=>pupil,true);
  ring(.405,.012,()=>pupil);
  ring(.445,.091,()=>edge);
  ring(.49,.095,fibre);
  ring(.68,.12,fibre);
  ring(.84,.17,fibre);
  ring(.9,.19,()=>edge);
  ring(1,0,()=>edge);
  const split=indices.length;
  g.addGroup(0,split,0);
  const white=new T.Color(1,1,1);
  for(let i=0;i<=16;i++){
    const r=i/16;
    ring(r,.04+.48*(1-r*r),()=>white,i===0);
  }
  g.addGroup(split,indices.length-split,1);
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
