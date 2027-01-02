// Colour only the light that reaches the bead. Keep the PBR surface
// reflection separate so it follows the scene lights and viewing angle.
const optics=`
#ifdef USE_TRANSMISSION
  vec3 resinDiffuse = totalDiffuse;
#endif
#include <transmission_fragment>
#ifdef USE_TRANSMISSION
  vec3 eye = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
  float facing = clamp(dot(normal,eye),0.,1.);
  // The isolated viewer has no opaque backdrop in parts of the frame.
  // Use scene-lit scattering there instead of sampling transparent black.
  float uncovered = clamp((1.-transmitted.a)*2.6,0.,1.);
  totalDiffuse = mix(totalDiffuse,resinDiffuse,.68*uncovered);
  // Approximate the second interface as a local sphere. Weight the
  // background sample by the exiting ray, never by a fixed highlight.
  #if NUM_DIR_LIGHTS > 0
    vec3 ray = refract(-eye,normal,1./material.ior);
    vec3 back = normal - 2.*dot(normal,ray)*ray;
    vec3 exitRay = refract(ray,-back,material.ior);
    vec3 reflected = reflect(-eye,normal);
    vec3 gathered = vec3(0.);
    for(int i=0;i<NUM_DIR_LIGHTS;i++){
      vec3 light = directionalLights[i].direction;
      vec3 radiance = directionalLights[i].color;
      float focus = max(0.,dot(exitRay,reflect(light,eye)));
      gathered += radiance*pow(focus,12.);
      totalSpecular += radiance*.19*pow(max(0.,dot(reflected,light)),70.);
    }
    totalDiffuse *= vec3(1.49,1.13,1.02)+min(gathered,vec3(1.9))*vec3(.57,.85,.62);
  #endif
  totalDiffuse *= mix(vec3(.78,.46,.32),vec3(1.),smoothstep(.04,.74,facing));
#endif
`;
export function lightSamAmber(model){
  model.traverse(node=>{
    const mat=node.material;
    if(!node.name.startsWith('Necklace_')||mat?.userData?.preset!=='amber-gold'||!mat.transmission)return;
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_fragment>',optics);
    };
  });
}
