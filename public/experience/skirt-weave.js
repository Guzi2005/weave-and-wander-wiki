import * as T from '../vendor/three/build/three.module.js';

const woven=new WeakSet();

// Thread relief is filtered in screen space so the weave vanishes before
// it can alias into broad bands in the full-length fitting view.
export function wovenSurface(material,across,down){
  if(!material.map||woven.has(material))return;
  woven.add(material);
  const compile=material.onBeforeCompile.bind(material);
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-woven';
  material.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer);
    shader.uniforms.weavePitch={value:new T.Vector2(across,down)};
    shader.fragmentShader='uniform vec2 weavePitch;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 thread=vMapUv*weavePitch;
      vec2 weaveFootprint=fwidth(thread);
      vec2 yarn=cos(6.2831853*thread)*(1.-smoothstep(vec2(.15),vec2(.52),weaveFootprint));
      diffuseColor.rgb*=1.+.065*(yarn.x+yarn.y)+.09*yarn.x*yarn.y;
    `).replace('#include <opaque_fragment>',`
      float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=.085*grazing*grazing*(diffuseColor.rgb+vec3(.14));
      #include <opaque_fragment>
    `);
  };
  material.needsUpdate=true;
}
