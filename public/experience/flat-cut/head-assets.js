import * as T from '../../vendor/three/build/three.module.js';

import {refine,flyaways} from './hair-groom.js';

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
    const detail=style&&flyaways(geo,style,xyz,kind);
    if(style)refine(geo,style);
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
      // Keep hair opaque after clipping so overlapping cards do not leak canvas alpha.
      mat.roughness=.88;
      if(style){
        // Project the comb direction on each card, in crown coordinates.
        // Tangents are continuous across UV islands and rotate with the head.
        const pos=geo.attributes.position,normal=geo.attributes.normal;
        const axis=new T.BufferAttribute(new Float32Array(pos.count*3),3);
        const v=new T.Vector3(),n=new T.Vector3();
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i)-xyz.x,y=pos.getY(i)-xyz.y,z=pos.getZ(i)-xyz.z;
          const top=T.MathUtils.smoothstep(y,-.127,-.018),side=Math.tanh(x*80);
          n.fromBufferAttribute(normal,i);
          if(style==='shoulder')v.set(side*(top+.04),-1+top*.84,-.22);
          else if(style==='bob')v.set(-top,-1+top*.82,-.25);
          else v.set(-side*.24,Math.tanh((z+.015)*24)*top-(1-top)*.75,-.96);
          v.addScaledVector(n,-n.dot(v)).normalize();
          axis.setXYZ(i,v.x,v.y,v.z);
        }
        geo.setAttribute('flow',axis);
      }
      mat.customProgramCacheKey=()=>key;
      mat.userData.monochrome={value:0};
      mat.onBeforeCompile=shader=>{
        shader.uniforms.monochrome=mat.userData.monochrome;
        shader.fragmentShader='uniform float monochrome;\n'+shader.fragmentShader;
        if(style){
          shader.vertexShader='attribute vec3 flow; varying vec3 vFlow;\n'+shader.vertexShader
            .replace('#include <begin_vertex>','#include <begin_vertex>\n vFlow=normalMatrix*flow;');
          shader.fragmentShader='varying vec3 vFlow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 lightDir=normalize(mat3(viewMatrix)*vec3(3.,5.,4.));
            vec3 halfDir=normalize(lightDir+normalize(vViewPosition));
            float exposure=.18+.82*max(dot(normal,lightDir),0.);
            float slope=dot(vFlow,halfDir);
            float offset=.12+.16*(strand-.5);
            float sheen=exp(-50.*pow(abs(slope-offset),2.));
            float scatter=exp(-16.*pow(abs(slope+.19),2.));
            vec3 halo=mix(vec3(.125,.094,.075),diffuseColor.rgb,.36);
            outgoingLight+=(1.-monochrome)*exposure*(.45+strand)*
              (halo*sheen+diffuseColor.rgb*.95*scatter);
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
            diffuseColor.rgb*=mix(.34,1.78,strand);
            ${key==='long01'?`
              float u=vMapUv.x*1536.;
              float locks=sin(u*1.73+vMapUv.y*6.)*sin(u*.63);
              float strandDetail=1.-smoothstep(.65,3.,fwidth(u));
              diffuseColor.rgb*=1.+strandDetail*.42*locks;
              diffuseColor.a*=smoothstep(-.252,-.214,vLength+.007*locks+.003*sin(u*.087)+.003*sin(u*.032)+.004*sin(u*.37+sin(2.4*u)));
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
    const key={crop:'short02',bob:'bob01',shoulder:'long01',tail:'ponytail01',crew:'short04'}[style];
    const hair=mesh(key,style==='shoulder'?'ShoulderHair':'HairStrands',style);
    if(style==='shoulder'||style==='tail'){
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
    return hair;
  }
  function tint(hair,white,color){
    const material=hair.material;
    const detail=hair.getObjectByName('FineHair');
    detail.visible=!white;
    detail.material.color.set(color).multiplyScalar(.82);
    material.userData.monochrome.value=white?1:0;
    material.color.set(white?'#ece9e3':color).multiplyScalar(white?1.25:1.33);
  }
  return {mesh,hair,map,tint,dispose(){
    alive=false;
    for(const texture of maps.values())texture.dispose();
    maps.clear();
  }};
}
