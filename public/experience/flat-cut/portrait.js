import {headAssets} from './head-assets.js';
import * as T from '../../vendor/three/build/three.module.js';

const {sin,cos,PI}=Math;
const {lerp,smoothstep}=T.MathUtils;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
export const styles={crop:'短发',bob:'侧分短发',shoulder:'齐肩发',coil:'低发髻',tail:'马尾',crew:'背梳',bare:'无发'};
export function lookFor(kind){
  return {mode:'skin',hair:kind==='child'?'shoulder':kind==='male'?'crop':'tail',
    skin:'#e8bb9b',iris:'#61503d',locks:'#54392d'};
}

// One indexed draw per fibre bundle. Parallel rings follow the guide
// curve, tapering to a fine tip without screen-space lines or alpha cards.
function fibres(name,paths,material){
  const x=[],rgb=[],index=[];
  for(const {path,width,tone} of paths){
    const start=x.length/3,steps=path.length-1;
    const side=vec(0,1,0),tangent=vec(),across=vec(),p=vec();
    for(let i=0;i<=steps;i++){
      tangent.subVectors(path[Math.min(i+1,steps)],path[Math.max(i-1,0)]).normalize();
      if(Math.abs(side.dot(tangent))>.99)side.set(1,0,0);
      across.crossVectors(tangent,side).normalize();
      side.crossVectors(across,tangent).normalize();
      const r=width*(1-.97*(i/steps)**2);
      for(let k=0;k<3;k++){
        const a=2*PI*k/3,j=start+i*3+k,l=start+i*3+(k+1)%3;
        p.copy(path[i]).addScaledVector(side,r*cos(a)).addScaledVector(across,r*sin(a));
        x.push(p.x,p.y,p.z);rgb.push(tone,tone,tone);
        if(i)index.push(j-3,l-3,j,l-3,l,j);
      }
    }
  }
  return surface(name,x,rgb,index,material);
}
function surface(name,positions,colors,index,material){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(index);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.name=name;
  return mesh;
}

// Part from forehead to crown. Sweep the two halves towards the ears,
// then release each lock from the skull along its local tangent.
function groom(style,eye,pivot,shoulderY,kind,mat){
  const male=kind==='male',short=style==='crop',bun=style==='coil',bob=style==='bob';
  const rx=male?.094:.086,ry=male?.131:.12,rz=male?.122:.112;
  const center=vec(0,eye.y-.003,eye.z-(male?.071:.066)).sub(pivot);
  const x=[],rgb=[],index=[],loose=[];
  const n=320,m=42;
  function guide(a,t,offset=0){
    const c=cos(a),s=sin(a),fore=smoothstep(c,.28,.72);
    const u=Math.min(1,t/.62),v=Math.max(0,(t-.62)/.38);
    const parting=short?-.52:bob?.32:.08;
    const partDist=Math.abs(s-parting);
    const frontEdge=bun?.91+.24*Math.abs(s):short?.98+.12*cos(4*a+.7)+.021*sin(19*a)
      :bob?1.13+.10*cos(5*a+1.6):.94+.35*Math.abs(s)-.10*Math.exp(-24*partDist);
    const end=lerp(short?1.85:1.68,frontEdge,fore)+.015*sin(7*a);
    const strand=sin(17*a+2*t+.6*sin(a*4))+.35*cos(35*a-3*t);
    const crown=end*u,flow=a+.042*v*sin(a*5)+sin(PI*u)*(.18+fore*(short?.53:bob?-.58:.38*Math.tanh((s-parting)*7)));
    const waves=(short?.003:.0022)*strand*t+.002*sin(8*a-5*t)*t;
    const radius=sin(crown)*(1+(1-fore)*(.05*v+.045*sin(2*PI*v)));
    const gather=1-fore;
    const tail=short?.039:bob?.081:eye.y-shoulderY-.014;
    const curl=(style==='bob'?.011:.004)*v*v;
    const width=bun?1-.49*v*v:1-curl/rx*gather;
    const part=Math.exp(-((rx*radius*sin(flow)-.008)**2)/.000034)*smoothstep(c,-.9,.15);
    const lift=(short?.006:.003)*sin(6*a+1.5*t)*u*(1-v)*fore;
    const r=waves+offset+(male?.005*smoothstep(-c,.02,.54):0)-.003*part-.009*v*v*fore+.006*sin(PI*u)*fore;
    const p=vec((rx+r)*radius*sin(flow)*width+.008*(1-u)**2,
      (ry+r)*cos(crown)-v*lerp(ry*cos(end)+(bun?.074:tail)-.014*s*s+.006*strand,.008+lift,fore),
      (rz+r)*radius*cos(flow)-v*(.007+.008*v)+.003*sin(8*a+v)*v);
    if(bun)p.z=lerp(p.z,-.086,gather*v*v*.74);
    if(short){
      p.x*=1-.20*v*gather;
      p.y+=.044*v*gather*s*s;
    }
    return p.add(center);
  }
  for(let i=0;i<=m;i++)for(let k=0;k<n;k++){
    const a=2*PI*k/n,t=i/m,p=guide(a,t);
    const value=.91+.12*cos(a*17+t*2)+.09*sin(a*93+1.2*t)+.065*cos(143*a-t);
    x.push(p.x,p.y,p.z);rgb.push(value,value,value);
    const b=i*n+k,c=i*n+(k+1)%n;
    if(i)index.push(b-n,b,c-n,c-n,b,c);
  }

  for(let k=0;k<410;k++){
    const a=(k+.27*sin(k*81))*2*PI/410;
    const path=[];
    for(let j=0;j<=30;j++){
      const t=.05+j/30*(.94+.035*sin(k*63));
      path.push(guide(a+.008*sin(t*5+k),t,.00065+.0005*sin(k*43+t*4)));
    }
    loose.push({path,width:.00025+.00007*sin(7*k),tone:1.16+.45*cos(17*k)});
  }
  if(bun){
    const base=vec(0,eye.y-.071,center.z+pivot.z-.101).sub(pivot);
    for(let i=0;i<92;i++){
      const a=i*PI*2/92,path=[];
      for(let j=0;j<=28;j++){
        const b=j*PI/28,az=a+b*1.16;
        path.push(vec(.052*cos(az)*sin(b),.044*sin(az)*sin(b),.042*cos(b)).add(base));
      }
      loose.push({path,width:.0035,tone:.89+.24*sin(i*4)});
    }
  }
  // Close the lower edge with a turned-under rim.
  for(let k=0;k<n;k++){
    const a=k*2*PI/n,p=guide(a,1);
    p.x*=.88;p.z=lerp(p.z,center.z,.15);p.y+=.016;
    x.push(p.x,p.y,p.z);rgb.push(.63,.63,.63);
    const b=m*n+k,c=m*n+(k+1)%n;
    index.push(b,b+n,c,c,b+n,c+n);
  }
  const hair=surface(style==='shoulder'?'ShoulderHair':'HairCap',x,rgb,index,mat);
  hair.add(fibres('HairStrands',loose,mat));
  return hair;
}

export function portrait(skull,pivot,eye,points,shoulderY,kind,body,data,redraw=()=>{}){
  const kit=data&&headAssets(data,points,pivot,kind,body,redraw);
  const material=(color,roughness,vertexColors=false)=>new T.MeshStandardMaterial({color,roughness,vertexColors,side:T.DoubleSide});
  const hairMat=material(0x54392d,.67,true);
  const sclera=material(0xeee4d7,.41),iris=material(0x604831,.42,true),pupil=material(0x171310,.26);
  if(kit){
    iris.map=kit.map('iris');
    // A softbox reflected by the spherical cornea. Its position changes
    // with the eye normal and viewing direction, including over the pupil.
    const cornea=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        float glint=smoothstep(.978,.998,dot(ray,normalize(vec3(-.36,.55,1.))));
        float fill=smoothstep(.994,.999,dot(ray,normalize(vec3(.55,.46,1.))));
        outgoingLight+=vec3(.74,.79,.86)*(glint+.37*fill);
        #include <opaque_fragment>`);
    };
    iris.roughness=.33;
    iris.onBeforeCompile=pupil.onBeforeCompile=cornea;
  }
  const paths=[],brows=[],face=new T.Group();face.name='EyeDetail';skull.add(face);
  // The three rest meshes share the same upper eyelid edge loop.
  const lid=[6844,6841,6838,6785,6784,6790,6793,6796].map(i=>vec().fromArray(points,3*i));
  const radius=.0136,center=lid[3].clone().lerp(vec().fromArray(points,3*6828),.5);
  center.z=lid[3].z-radius-.0017;
  center.y+=.00112;
  for(const sign of [-1,1]){
    const ball=new T.Mesh(new T.SphereGeometry(radius,48,32),sclera);
    ball.name='Sclera';ball.position.copy(center);ball.position.x*=sign;ball.position.sub(pivot);
    skull.add(ball);
    // Radial iris fibres and limbal ring follow the spherical cornea.
    const x=[],rgb=[],index=[],n=96;
    for(let i=0;i<=8;i++)for(let j=0;j<n;j++){
      const a=j*2*PI/n,r=.00612*i/8,b=i*n+j,c=i*n+(j+1)%n;
      const v=kit?(i===8?.38:1.55-.66*sin(a)*i/8):(i===8?.27:i===7?.52:1.25+.37*cos(21*j+i*.4)+.32*sin(54*j))*(1-.36*sin(a));
      x.push(r*cos(a),r*sin(a),Math.sqrt(radius**2-r*r)+.00004);
      rgb.push(v,v*.98,v*.94);if(i)index.push(b-n,b,c-n,c-n,b,c);
    }
    const disc=surface('Iris',x,rgb,index,iris);
    if(kit){
      const uv=new Float32Array(x.length/3*2);
      for(let k=0;k<x.length/3;k++){
        uv[2*k]=.5+x[3*k]/.0126;uv[2*k+1]=.5+x[3*k+1]/.0126;
      }
      disc.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    }
    const aperture=new T.Mesh(new T.SphereGeometry(radius+.00008,48,10,0,2*PI,0,.192),pupil);
    aperture.rotation.x=PI/2;
    aperture.name='Pupil';
    disc.add(aperture);disc.position.copy(ball.position);face.add(disc);
    if(kit)continue;
    const curve=new T.CatmullRomCurve3(lid);
    for(let j=0;j<49;j++){
      const t=.035+.95*j/48,p=curve.getPoint(t);p.x*=sign;p.sub(pivot);
      const length=.0026+.0035*sin(PI*t*.82)+.0006*cos(j*24);
      const path=[];
      for(let k=0;k<=5;k++){
        const f=k/5;
        path.push(p.clone().addScaledVector(vec(sign*(t-.32),f*.67-.19,1-.31*f),length*f));
      }
      paths.push({path,width:.00020,tone:.6+.22*sin(j*31)});
    }
    // Project brow hairs onto the actual forehead of this head.
    const ray=new T.Raycaster(),forward=vec(0,0,-1);
    const sample=t=>{
      const origin=vec(sign*(eye.x-.018+.044*t),eye.y+.014+.005*sin(t*PI)-.004*t,.3);
      ray.set(origin,forward);
      return ray.intersectObject(body,false)[0]?.point.sub(pivot);
    };
    const arch=Array.from({length:12},(_,i)=>sample(i/11)).filter(Boolean);
    if(arch.length>2){
      const curve=new T.CatmullRomCurve3(arch);
      for(let j=0;j<86;j++){
        const t=j/86,path=[],h=.0021*sin(j*2.39996)*(1-t**3);
        for(let k=0;k<=4;k++){
          const f=k*.25,p=curve.getPoint(Math.min(1,t+.105*f));
          p.z+=.00055;p.y+=h+.0016*f*(1-t);path.push(p);
        }
        brows.push({path,width:.00031,tone:1.25+.46*cos(13*j)});
      }
    }
  }
  let eyebrow;
  if(kit){
    eyebrow=kit.mesh(kind==='male'?'eyebrow012':kind==='child'?'eyebrow001':'eyebrow005','Brows');
    const lash=kit.mesh('eyelashes01','Lashes');
    lash.material.color.set('#37211d');
    face.add(eyebrow,lash);
  }else face.add(fibres('Lashes',paths,material(0x49352c,.73,true)),fibres('Brows',brows,hairMat));
  // Keep a neutral fitting layer on the torso in both display modes.
  const {skinIndex,position}=body.geometry.attributes;
  const exposed=body.skeleton.bones.map(b=>/Hand|Finger|Foot|Toe|Forearm|Shin/.test(b.name));
  const colors=body.geometry.attributes.color||new T.BufferAttribute(new Float32Array(position.count*3),3);
  body.geometry.setAttribute('color',colors);
  // Interpolate rest-space coverage across triangles, then resolve the
  // fabric edge per pixel so it follows the skin even when the joints move.
  const skinMat=body.material;
  const coverage=new T.BufferAttribute(new Float32Array(position.count),1);
  for(let i=0;i<position.count;i++){
    const collar=shoulderY-.036+.039*smoothstep(Math.abs(position.getX(i)),.015,.117);
    const height=position.getY(i)-collar;
    coverage.setX(i,exposed[skinIndex.getX(i)]?.018:Math.max(-.02,height));
  }
  body.geometry.setAttribute('exposureMask',coverage);
  skinMat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float exposureMask; varying float vExposureMask;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vExposureMask=exposureMask;');
    shader.fragmentShader='varying float vExposureMask;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        #ifdef USE_COLOR
          float edge=max(0.0004,fwidth(vExposureMask));
          diffuseColor.rgb=mix(vec3(0.753,0.731,0.680),diffuseColor.rgb,smoothstep(-edge,edge,vExposureMask));
        #endif`);
  };
  if(kit){
    const coverageShader=skinMat.onBeforeCompile;
    const attr=body.geometry.attributes.faceUV;
    for(let i=0;i<attr.count;i++){
      const y=position.getY(i);
      // Blend the atlas into the neck below the jaw.
      const back=1-smoothstep(position.getZ(i),eye.z-.075,eye.z-.015);
      if(attr.getZ(i))attr.setZ(i,.97+.03*smoothstep(y,eye.y-.092+.07*back,eye.y-.065+.065*back));
    }
    const complexion=kit.map(kind==='male'?'male':'female');
    skinMat.roughness=.74;
    skinMat.onBeforeCompile=shader=>{
      coverageShader(shader);
      shader.uniforms.complexion={value:complexion};
      shader.vertexShader='attribute vec3 faceUV; varying vec3 vFaceUV;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFaceUV=faceUV;');
      shader.fragmentShader='uniform sampler2D complexion; varying vec3 vFaceUV;\n'+
        shader.fragmentShader.replace('float edge=max',`
          vec3 skinMap=texture2D(complexion,vFaceUV.xy).rgb;
          if(textureSize(complexion,0).x<2)skinMap=vec3(.90,.763,.675);
          vec3 pigment=pow(skinMap/vec3(.90,.763,.675),vec3(1.57));
          diffuseColor.rgb*=mix(vec3(1.),pigment,smoothstep(.97,1.,vFaceUV.z)*smoothstep(.02,.06,vFaceUV.x));
          float edge=max`);
    };
  }
  let current,hair;
  function apply(look){
    if(current!==look.hair){
      if(hair){hair.removeFromParent();hair.traverse(n=>n.geometry.dispose());if(kit&&hair.material!==hairMat)hair.material.dispose()}
      current=look.hair;
      hair=current==='bare'?null:kit&&current!=='coil'?kit.hair(current):groom(current,eye,pivot,shoulderY,kind,hairMat);
      if(hair)skull.add(hair);
    }
    const white=look.mode==='white';
    face.visible=!white;
    if(kit){
      if(hair&&hair.material!==hairMat)kit.tint(hair.material,white,look.locks);
      eyebrow.material.color.set(look.locks).multiplyScalar(.78);
    }
    const skin=new T.Color(look.skin),pigment=new T.Color();
    for(let i=0;i<colors.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      pigment.copy(skin);
      if(!kit&&y>shoulderY&&z>eye.z-.003){
        const dx=Math.abs(x),dy=eye.y-y;
        const blush=Math.exp(-(((dx-.043)/.022)**2+((dy-.025)/.023)**2));
        const lips=Math.exp(-((dx/.021)**4+((dy-(kind==='male'?.065:.062))/.006)**2));
        pigment.g*=1-.26*lips-.09*blush; pigment.b*=1-.14*lips-.055*blush;
      }
      pigment.toArray(colors.array,i*3);
    }
    colors.needsUpdate=true;
    if(skinMat.vertexColors===white)skinMat.needsUpdate=true;
    skinMat.vertexColors=!white;
    skinMat.color.set(white?'#eeeae2':'#ffffff');
    sclera.color.set(white?'#eeeae2':'#f3eae0');
    iris.color.set(look.iris);
    hairMat.color.set(white?'#e3dfd6':look.locks);
  }
  const initial=lookFor(kind);
  if(kind!=='child')initial.mode='white';
  apply(initial);
  apply.dispose=()=>{
    kit?.dispose();
    if(hair?.material!==hairMat)hairMat.dispose();
  };
  return apply;
}
