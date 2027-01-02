import * as T from '../../vendor/three/build/three.module.js';

import {hairMotion} from './hair-motion.js';
import {refine,groomCards,flowField} from './hair-groom.js';

// MakeHuman system assets, CC0. The pack contains the same topology fitted
// separately to the three rest poses. Pivot 881 is the crown of hm08.
export function headAssets(data,points,pivot,kind,body,redraw){
  const size=new DataView(data).getUint16(0,true);
  const table=JSON.parse(new TextDecoder().decode(new Uint8Array(data,2,size)));
  const start=size+2,form=['female','male','child'].indexOf(kind);
  const xyz=new T.Vector3().fromArray(points,881*3).sub(pivot);
  const uv=new Float32Array(points.length);
  const packed=new Uint16Array(data,start,table.uv*3);
  for(let i=0;i<packed.length;i+=3){
    const j=3*packed[i];
    uv[j]=packed[i+1]/65535;uv[j+1]=packed[i+2]/65535;uv[j+2]=1;
  }
  body.geometry.setAttribute('faceUV',new T.BufferAttribute(uv,3));
  const loader=new T.TextureLoader();
  const maps=new Map();
  let alive=true;
  function map(key){
    if(typeof document==='undefined')return null;
    if(maps.has(key))return maps.get(key);
    const tex=loader.load(new URL('./portrait/'+key+'.webp',import.meta.url).href,
      ()=>{if(alive)redraw()},undefined,()=>console.warn('人台贴图未载入',key));
    tex.anisotropy=4;
    tex.name=key;
    maps.set(key,tex);
    return tex;
  }
  function mesh(key,name,style){
    const [offset,n,m]=table[key],at=start+offset*2;
    const index=new Uint16Array(data,at,m),uv=new Uint16Array(data,at+2*m,2*n);
    const pos=new Int16Array(data,at+2*m+4*n+6*n*form,n*3);
    const geo=new T.BufferGeometry();
    geo.setIndex(new T.BufferAttribute(index,1));
    geo.setAttribute('uv',new T.BufferAttribute(uv,2,true));
    geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(pos,x=>x/50000),3));
    if(style)refine(geo,style,kind);
    const field=style&&flowField(key,data);
    const detail=style&&groomCards(geo,key,xyz,field);
    if(field&&!maps.has(key+'Flow')){
      const texture=new T.DataTexture(field,128,128);
      texture.magFilter=texture.minFilter=T.LinearFilter;
      texture.needsUpdate=true;
      maps.set(key+'Flow',texture);
    }
    if(key==='long01'){
      const attr=geo.attributes.position;
      const trim=new Float32Array(attr.count);
      for(let j=0;j<attr.count;j++)trim[j]=attr.getY(j);
      geo.setAttribute('dropLength',new T.BufferAttribute(trim,1));
    }
    geo.translate(xyz.x,xyz.y,xyz.z);
    geo.computeVertexNormals();
    const eye=key.startsWith('eye');
    const mat=new T.MeshStandardMaterial({map:map(key),side:T.DoubleSide,
      alphaTest:eye?.01:.26,transparent:eye,
      depthWrite:!eye,roughness:eye?.92:.71});
    if(!eye){
      mat.roughness=1;
      mat.alphaToCoverage=!!style;
      mat.customProgramCacheKey=()=>key+(field?'Flow':'');
      mat.userData.monochrome={value:0};
      mat.onBeforeCompile=shader=>{
        shader.uniforms.monochrome=mat.userData.monochrome;
        shader.fragmentShader='uniform float monochrome;\n'+shader.fragmentShader;
        if(style){
          if(field)shader.uniforms.flowMap={value:maps.get(key+'Flow')};
          shader.vertexShader='attribute vec3 flow; varying vec3 vFlow;\n'+shader.vertexShader
            .replace('#include <begin_vertex>','#include <begin_vertex>\n vFlow=normalMatrix*flow;');
          shader.fragmentShader='uniform sampler2D flowMap; varying vec3 vFlow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 lightDir=normalize(mat3(viewMatrix)*vec3(3.,5.,4.));
            vec3 halfDir=normalize(lightDir+normalize(vViewPosition));
            vec3 axis=vFlow/max(.001,length(vFlow));
            float facing=max(0.,dot(normal,lightDir));
            float h=abs(dot(axis,halfDir));
            float incidence=dot(axis,lightDir);
            float diffuse=sqrt(max(.0,1.-incidence*incidence));
            float glint=h-.105-.08*(strand-.5);
            float primary=exp(-35.*glint*glint);
            float secondary=exp(-11.*h*h);
            float viewEdge=1.-abs(dot(normal,normalize(vViewPosition)));
            vec3 fibre=diffuseColor.rgb*(.23+.32*diffuse+.46*facing+.35*secondary);
            fibre+=sqrt(diffuseColor.rgb)*(.012+.117*primary)*(.3+.7*facing);
            fibre+=diffuseColor.rgb*.2*viewEdge*diffuse;
            outgoingLight=mix(fibre,outgoingLight,monochrome);
            #include <opaque_fragment>`);
        }
        if(key==='long01'){
          shader.vertexShader='attribute float dropLength; varying float vLength;\n'+
            shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLength=dropLength;');
          shader.fragmentShader='varying float vLength;\n'+shader.fragmentShader;
        }
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float strand=.5;
          #ifdef USE_MAP
            strand=sampledDiffuseColor.g;
            ${style?`
              // Factor out lighting baked into the atlas before applying the
              // fibre response. Retain low-frequency depth between clumps.
              float meanTone=${field?'texture2D(flowMap,vMapUv).b':'.53'};
              // Preserve the atlas's fine fibres while taking out broad specular patches.
              vec2 px=1./vec2(textureSize(map,0));
              float local=.25*(texture2D(map,vMapUv+px).g+texture2D(map,vMapUv-px).g+
                              texture2D(map,vMapUv+vec2(px.x,-px.y)).g+texture2D(map,vMapUv-vec2(px.x,-px.y)).g);
              float contrast=clamp((strand-local)*1.45+(strand-meanTone)*${key==='bob01'?'1.15':'2.7'},-.57,.72);
              float depth=clamp(.48+.65*meanTone,.53,1.04);
              diffuseColor.rgb=diffuse*depth*(1.+contrast);
            `:''}
            ${key==='long01'?`
              float u=vMapUv.x*1536.;
              float group=u*.074;
              vec2 phase=floor(group)+vec2(0.,1.);
              vec2 l=fract(sin(phase*9.18)*4327.312);
              float taper=.014*(mix(l.x,l.y,smoothstep(.0,1.,fract(group)))-.5)+.005*sin(u*.111+sin(u*.029));
              diffuseColor.a*=smoothstep(-.252,-.216,vLength+taper+.003*sin(u*.69)+(strand-.5)*.049);
            `:''}
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78+.105*strand),monochrome);
          #endif`);
      };
    }
    const obj=new T.Mesh(geo,mat);obj.name=name;
    if(detail)obj.add(detail);
    return obj;
  }
  function hair(style){
    const key={coil:'ponytail01',crop:'short02',bob:'bob01',shoulder:'long01',tail:'ponytail01',crew:'short04'}[style];
    const hair=mesh(key,style==='shoulder'?'ShoulderHair':'HairStrands',style);
    if(style==='shoulder'||style==='tail'||style==='coil'){
      // Inset the upper cards to fill gaps between the parting and temples.
      // Keep the soft tips single so they do not form a hard second fringe.
      const under=hair.geometry.clone(),pos=under.attributes.position;
      const indices=under.index.array,top=[];
      for(let j=0;j<indices.length;j+=3){
        const tri=indices.subarray(j,j+3);
        if(tri.every(i=>pos.getY(i)>xyz.y-.158))top.push(...tri);
      }
      under.setIndex(top);
      under.translate(-xyz.x,-xyz.y+.106,-xyz.z);
      under.scale(.964,.974,.965);
      under.translate(xyz.x,xyz.y-.106,xyz.z-.001);
      const layer=new T.Mesh(under,hair.material);
      layer.name='HairRoots';
      hair.add(layer);
    }
    hair.userData.motion=hairMotion(hair,style,xyz,kind,body);
    return hair;
  }
  function tint(hair,white,color){
    const material=hair.material;
    const detail=hair.getObjectByName('FineHair');
    detail.visible=!white;
    detail.material.color.set(color).multiplyScalar(1.04);
    material.userData.monochrome.value=white?1:0;
    material.color.set(white?'#ece9e3':color).multiplyScalar(white?1.25:1.06);
  }
  return {mesh,hair,map,tint,dispose(){
    alive=false;
    for(const texture of maps.values())texture.dispose();
    maps.clear();
  }};
}
