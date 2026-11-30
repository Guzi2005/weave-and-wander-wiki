import * as T from '../vendor/three/build/three.module.js';
import rings from './skirt-leg-profile.json' with {type:'json'};

// Supporting planes of both standing legs and shoes, measured in millimetres
// in the game avatar's coordinates. Each 5 cm slice includes its neighbours.
const angles=128,step=.05,range=.512;
const radii=new Uint8Array(angles*rings.length);
for(const [row,support] of rings.entries()){
  for(let i=0;i<angles;i++){
    const angle=i*2*Math.PI/angles;
    let radius=Infinity;
    for(let j=0;j<support.length;j++){
      const dot=Math.cos(angle-j*2*Math.PI/support.length);
      if(dot>0)radius=Math.min(radius,support[j]/(1000*dot));
    }
    radii[row*angles+i]=Math.ceil(255*(radius+.004)/range);
  }
}

export function legRadius(angle,height){
  const a=T.MathUtils.euclideanModulo(angle/(2*Math.PI)*angles,angles);
  const y=T.MathUtils.clamp(height/step,0,rings.length-1);
  const i=Math.floor(a),j=Math.floor(y);
  const at=row=>T.MathUtils.lerp(radii[row*angles+i],radii[row*angles+(i+1)%angles],a-i);
  return T.MathUtils.lerp(at(j),at(Math.min(j+1,rings.length-1)),y-j)*range/255
    *(1-T.MathUtils.smoothstep(height,1.2,1.31));
}

export function legTexture(){
  const map=new T.DataTexture(radii,angles,rings.length,T.RedFormat);
  map.wrapS=T.RepeatWrapping;map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;return map;
}

// Enforce the same limit after skinning: torsion changes both azimuth and
// sampling height. The picking pass must see the same displaced silhouette.
export function applyLegContact(material,map,avatar,weights){
  const compile=material.onBeforeCompile.bind(material);
  material.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer);
    shader.uniforms.legProfile={value:map};
    shader.uniforms.legFit={value:new T.Vector3(avatar.position.y,avatar.scale.y,avatar.scale.x)};
    shader.uniforms.legPaper={value:weights};
    shader.vertexShader='uniform sampler2D legProfile; uniform vec3 legFit; uniform vec2 legPaper;\n'+
      shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
      float worn=1.-legPaper.x-legPaper.y;
      float legY=(transformed.y-legFit.x)/legFit.y;
      if(worn>.0001 && legY<1.31){
        vec2 uvLeg=vec2(atan(transformed.x,transformed.z)/6.28318530718+.5/${angles}.,
          (clamp(legY/${step},0.,${rings.length-1}.)+.5)/${rings.length}.);
        float limit=texture2D(legProfile,uvLeg).r*${range}*legFit.z*(1.-smoothstep(1.2,1.31,legY));
        float radius=length(transformed.xz);
        transformed.xz*=1.+worn*max(0.,limit-radius)/max(radius,.00001);
      }`);
  };
}
