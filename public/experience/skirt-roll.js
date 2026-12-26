import * as T from '../vendor/three/build/three.module.js';

// A half-strip has fixed material arc length. Its inner interval is still
// wrapped and the released interval follows the pattern's lower curvature.
// Integrating their unit tangents makes the unstitching front move from
// u=0/1 toward u=.5 without forcing the sides through the opposite panel.
const equations=`
uniform vec3 skirtPaper;
uniform vec2 panelRange;
uniform vec2 unfoldMix;
const float skirtTau=6.28318530718;
vec2 integratedArc(float start,float curvature,float span){
  float halfTurn=.5*curvature*span;
  float sinc=abs(halfTurn)<.001?1.-halfTurn*halfTurn/6.:sin(halfTurn)/halfTurn;
  return span*sinc*vec2(cos(start+halfTurn),sin(start+halfTurn));
}
void rollFrame(float u,float v,float t,out vec3 pos,out vec3 norm){
  float width=mix(skirtPaper.x,skirtPaper.y,v);
  float difference=skirtPaper.y-skirtPaper.x;
  float slant=length(vec2(skirtPaper.z,difference/skirtTau));
  float sweep=difference/slant;
  float s=abs(u-.5),side=sign(u-.5);
  float wrapped=min(s,.5*(1.-t));
  float released=s-wrapped;
  float innerCurve=mix(skirtTau,sweep,t*t);
  float angle=innerCurve*wrapped;
  vec2 arc=integratedArc(0.,innerCurve,wrapped)+integratedArc(angle,sweep,released);
  float plane=t*1.57079632679;
  float cp=cos(plane),sp=sin(plane),vertical=mix(skirtPaper.z,slant,t);
  vec3 section=vec3(side*arc.x,sp*arc.y,(1.-t)/skirtTau-cp*arc.y);
  pos=vec3(0.,skirtPaper.z-v*vertical,0.)+width*section;
  float edge=angle+sweep*released;
  vec3 du=vec3(cos(edge),side*sin(edge)*sp,-side*sin(edge)*cp);
  vec3 dv=vec3(0.,-vertical,0.)+difference*section;
  norm=normalize(cross(dv,du));
}
`;

export function rolledSkirtMaterial(material,design,range,weights,layer){
  material.onBeforeCompile=shader=>{
    shader.uniforms.skirtPaper={value:new T.Vector3(design.waist,design.hem,design.length).multiplyScalar(.01)};
    shader.uniforms.panelRange={value:new T.Vector2(...range)};
    shader.uniforms.unfoldMix={value:weights};
    shader.uniforms.flatPleats={value:layer.depth>0?layer.pleats:0};
    shader.uniforms.pleatRelease={value:(layer.release||0)/100};
    shader.fragmentShader='uniform vec2 panelRange;\nuniform float pleatRelease;\nuniform vec2 unfoldMix;\nuniform float flatPleats;\n'+shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      // A narrow ink line follows each return fold on the flat drawing.
      float phase=vMapUv.x*flatPleats-.72;
      float footprint=max(fwidth(phase),.0001);
      float distanceToFold=abs(fract(phase+.5)-.5);
      float ink=1.-smoothstep(0.,max(.014,footprint*.8),distanceToFold);
      float visibility=(1.-smoothstep(.4,1.,footprint))*step(.5,flatPleats);
      float lineLength=.40+.54*fract(sin(floor(phase+.5)*7.29)*401.41);
      float fade=1.-pleatRelease*smoothstep(lineLength-.25,lineLength,1.-vMapUv.y);
      vec3 paperColor=diffuseColor.rgb*(1.-.63*ink*visibility*fade);
      if(panelRange.x>0.)paperColor*=.72+.28*smoothstep(0.,fwidth(vMapUv.y)*1.35,1.-vMapUv.y);
    `).replace('#include <colorspace_fragment>',`
      // Keep colour close to the swatch while retaining the lit pleat relief.
      vec3 clothColor=mix(gl_FragColor.rgb,diffuseColor.rgb,.54);
      gl_FragColor.rgb=mix(clothColor,paperColor,smoothstep(.12,.96,unfoldMix.y));
      #include <colorspace_fragment>
    `);
    shader.vertexShader=equations+shader.vertexShader.replace('#include <morphnormal_vertex>',`
      #include <morphnormal_vertex>
      vec3 rollOffset=vec3(0.);
      float fanPart=unfoldMix.x,flatPart=unfoldMix.y,solid=max(0.,1.-fanPart-flatPart);
      float v=mix(panelRange.x,panelRange.y,1.-uv.y);
      if(fanPart>.00001 && solid>.00001){
        float weight=fanPart+solid,t=fanPart/weight;
        vec3 p,n,p0,n0,p1,n1;
        rollFrame(uv.x,v,t,p,n);rollFrame(uv.x,v,0.,p0,n0);rollFrame(uv.x,v,1.,p1,n1);
        rollOffset+=weight*(p-mix(p0,p1,t));
        objectNormal+=weight*(n-mix(n0,n1,t));
      }
      if(flatPart>.00001 && fanPart>.00001){
        float weight=flatPart+fanPart,t=fanPart/weight;
        float q=uv.x-.5,a=abs(q),side=sign(q);
        float width=mix(skirtPaper.x,skirtPaper.y,v);
        float diff=skirtPaper.y-skirtPaper.x;
        float slant=length(vec2(skirtPaper.z,diff/skirtTau));
        float sweep=diff/slant;
        if(abs(sweep)<.02)sweep=0.;
        // Each meridian opens about one virtual fan apex. Round the two
        // doubled-back edges continuously as they advance; no hinged wings.
        float wave=sin(3.14159265*t),radius=.16*wave;
        float delta=a-.25,rounded=sqrt(delta*delta+radius*radius);
        float flatQ=side*(.25-abs(delta));
        float softQ=side*(sqrt(.0625+radius*radius)-rounded);
        float spread=mix(softQ,q,t);
        // Open the visible angular span at a steady rate. Without this
        // normalization, rounding the folded edge first narrows the skirt.
        float peak=t<.5?min(.25,t*radius/sqrt(max(.000001,1.-2.*t))):.25;
        float maxSoft=sqrt(.0625+radius*radius)-sqrt(peak*peak+radius*radius);
        float maxSpread=mix(maxSoft,.25+peak,t);
        spread*=mix(.25,.5,t)/max(maxSpread,.001);
        vec2 fan=integratedArc(0.,sweep,q);
        vec2 paper=integratedArc(0.,sweep*t,spread);
        float planeHeight=mix(skirtPaper.z,slant,t);
        vec3 unfolding=vec3(width*paper.x,skirtPaper.z-v*planeHeight+width*paper.y,0.);
        vec3 folded=vec3(width*flatQ,skirtPaper.z*(1.-v),0.);
        vec3 opened=vec3(width*fan.x,skirtPaper.z-v*slant+width*fan.y,0.);
        // Give overlapping rear meridians a continuous, shallow clearance.
        // The depth and its derivative vanish on the centre meridian.
        float depth=sin(3.14159265*q);
        unfolding.z=-.042*width*wave*depth*depth;
        rollOffset+=weight*(unfolding-mix(folded,opened,t));
        // At the turning silhouette a folded-back UV face reverses winding.
        // Keep the two sides equally paper-lit as the meridians spread out.
        float slope=mix(-delta/max(rounded,.000001),1.,t);
        float paperSide=slope<0.?-1.:1.;
        float soften=weight*smoothstep(0.,.13,t)*(1.-smoothstep(.85,1.,t));
        objectNormal=mix(objectNormal,vec3(.10*objectNormal.xy,paperSide),soften);
      }
    `).replace('#include <morphtarget_vertex>',`
      #include <morphtarget_vertex>
      transformed+=rollOffset;
    `);
  };
  return material;
}
