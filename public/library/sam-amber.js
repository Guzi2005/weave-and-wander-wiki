// The glTF supplies pigment, volume, refraction and the actual pierced beads.
// Approximate the studio windows and returning light in the Wiki's otherwise
// empty environment. Normal and view direction change as the necklace turns.
const optics=`
  vec3 eye = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
  vec3 reflected = reflect(-eye, normal);
  vec3 lightDir = normalize(mat3(viewMatrix) * vec3(-.58,.74,.78));
  vec3 windowAxis = normalize(cross(lightDir, mat3(viewMatrix) * vec3(0.,1.,0.)));
  vec3 windowUp = cross(windowAxis,lightDir);
  vec2 windowUV = vec2(dot(reflected,windowAxis),dot(reflected,windowUp));
  float softBox = (1.-smoothstep(.45,1.1,length(windowUV*vec2(3.9,2.2))))
    * smoothstep(.72,.96,dot(lightDir,reflected));
  float facing = clamp(dot(normal,eye),0.,1.);
  // Refraction through the curved front and a second intersection on
  // a local unit sphere. Densely coloured beads transmit less of the key.
  vec3 insideRay = refract(-eye,normal,1./material.ior);
  vec3 exitNormal = normal - 2.*dot(normal,insideRay)*insideRay;
  float lightness = smoothstep(.12,.63,diffuseColor.g);
  vec3 exitRay = refract(insideRay,-exitNormal,material.ior);
  vec3 behind = normalize(reflect(lightDir,eye)-(.17+.43*lightness)*eye);
  float returning = max(0.,dot(exitRay,behind));
  float flank = smoothstep(.15,.66,facing);
  float lens = pow(returning,22.-12.*lightness) * (.34+.66*lightness);
  float shadowEdge = (1.-flank)*(.45+.21*dot(normal,lightDir));
  float edgeLight = (1.-smoothstep(.04,.36,facing))*max(0.,-dot(normal,lightDir));
  float halo = smoothstep(.45,.78,facing)*(1.-smoothstep(.78,.94,facing));
  float glint = pow(max(0.,dot(reflected,normalize(mat3(viewMatrix)*vec3(.92,-.23,.15)))),28.);
  outgoingLight *= 1.-shadowEdge-.14*halo;
  outgoingLight += vec3(1.,.62,.056)*lens*.64 + vec3(.38,.115,.002)*lightness*facing;
  outgoingLight += vec3(1.,.89,.68)*(.36*softBox+.22*edgeLight+.052*glint);
`;
export function lightSamAmber(model){
  model.traverse(node=>{
    const mat=node.material;
    if(!node.name.startsWith('Necklace_')||mat?.userData?.preset!=='amber-gold'||!mat.transmission)return;
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',optics+'\n#include <opaque_fragment>');
    };
  });
}
