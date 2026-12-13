import {applyAvatarFlat} from './avatar-flat.js';
import {necklaceMotion,tailMotion} from './accessory-motion.js';
import {neckPath} from './avatar-jewelry.js';
import * as T from '../vendor/three/build/three.module.js';
import {parseStrand,strandLayers} from '../experience/beads/model.js';
import {cordMaterials,defaultCord} from '../experience/beads/cord.js';
import {beadMesh,beadWidth} from '../experience/beads/mesh.js';
import {buildAigalaMesh} from '../experience/aigala/mesh.js';
import {parseAigala} from '../experience/aigala/model.js';
import {parseSkirt} from '../experience/skirt-model.js';

export function readLook(input={}){
  const look={};
  for(const [key,parse] of Object.entries({pendant:parseAigala,skirt:parseSkirt,necklace:parseStrand,bracelet:parseStrand})){
    if(!input[key])continue;
    try{look[key]={...input[key],payload:parse(input[key].payload)};}catch{/* Ignore individual obsolete designs. */}
  }
  if(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(input.hand?.payload?.image))look.hand=input.hand;
  const hand=input.hand?.payload;
  if(hand?.schema==='ww-ethnic-pendant'||hand?.schema==='ww-bead-strand'){
    try{look.hand={...input.hand,payload:hand.schema==='ww-ethnic-pendant'?parseAigala(hand):parseStrand(hand)};}catch{}
  }
  return look;
}

export function dress(base,look){
  const outfit={...base,workshop:look};
  if(look.skirt){
    if(['qipao','aoqun','chaobu'].includes(base.top))outfit.top='default';
    outfit.bottom='pleated';
  }
  if(look.necklace)outfit.jewelry='none';
  if(look.hand)outfit.umbrella='none';
  return outfit;
}

function geometryFor(bead){
  const {vertices,faces}=beadMesh(bead.shape,bead.material,bead.shape==='facet');
  const g=new T.BufferGeometry(),triangles=[];
  for(const f of faces)for(let i=2;i<f.length;i++)triangles.push(f[0],f[i-1],f[i]);
  g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
  g.setIndex(triangles);
  g.computeVertexNormals();
  // Like the avatar's own jewellery, bake a restrained tone into the vertices.
  const normals=g.attributes.normal,colors=[];
  for(let i=0;i<normals.count;i++){
    const tone=.84+.16*Math.abs(normals.getZ(i));
    colors.push(tone,tone,tone);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

function beadMaterial(bead){
  const mat=new T.MeshBasicMaterial({color:bead.color,side:T.DoubleSide,vertexColors:true});
  const frost=bead.frosted;
  if(!frost?.radius)return mat;
  // View-space dye diffusion, with no specular light on the frosted shell.
  mat.onBeforeCompile=shader=>{
    shader.uniforms.coreDye={value:new T.Color(frost.core)};
    shader.uniforms.coreShape={value:new T.Vector4(frost.radius,.025+.45*frost.blur,
      frost.opacity,frost.offset*(1-frost.radius))};
    shader.vertexShader='varying vec2 shellXY;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nshellXY = normalize(normalMatrix * normal).xy;');
    shader.fragmentShader='varying vec2 shellXY; uniform vec3 coreDye; uniform vec4 coreShape;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float d = length(shellXY - vec2(coreShape.w,0.));
      float fade = smoothstep(coreShape.x-coreShape.y,coreShape.x+coreShape.y,d);
      diffuseColor.rgb = mix(diffuseColor.rgb,coreDye,(1.-fade)*coreShape.z);`);
  };
  return mat;
}

// Shoe sole to crown on profile-granddaughter. 160 cm is a fitting reference.
export const modelPerMetre=(2.646-.009)/1.60;
// Emphasise small details on the stylised avatar without stretching cord paths.
export const pendantScale=modelPerMetre*1.3;
export const beadScale=1.65;
const mm=modelPerMetre/1000;
const beadMm=mm*beadScale;

export function wornStrand(design,neck,profile,held=false,palmWidth=.11,{sticker=false}={}){
  const root=new T.Group(),geometries=new Map();
  root.name=held?'WorkshopLoop':neck?'WorkshopNecklace':'WorkshopBracelet';
  if(!neck&&!held){root.position.set(.043-.3*(palmWidth-.11),-.34,.034);root.rotation.z=-.10;}
  let stack=0;
  for(const layer of strandLayers(design)){
    const half=Math.max(1,...layer.beads.map(b=>b.size*Math.max(1,b.form?.depth??1)))*beadMm/2;
    const clearance=half+.006,level=stack+half;
    stack+=2*half+.005;
    const radius=layer.length*10*mm/(2*Math.PI);
    const curve=new T.CatmullRomCurve3(Array.from({length:neck?144:64},(_,i)=>{
      if(neck){
        // Start at the nape so the centre bead hangs at the lowest point.
        const phase=Math.PI+i*Math.PI/72,back=.453;
        const drop=.19+level+Math.min(.60,Math.max(0,layer.length-42)*.007);
        const {a,y}=neckPath(profile,phase,back,drop,level+.006);
        const surface=Math.max(profile(a,y),profile(a,y-half),profile(a,y+half));
        const waist=.231*T.MathUtils.smoothstep(-y,.14,.26);
        const r=Math.max(surface,waist)+level+.006;
        return new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r);
      }
      const a=i*Math.PI/32,s=Math.sin(a),c=Math.cos(a);
      if(held){
        // Ramanujan perimeter correction keeps the hanging ellipse at design length.
        const r=radius*2/(6-Math.sqrt(3.5*4.5));
        return new T.Vector3(.75*r*s,1.25*r*(c-1),level);
      }
      const r=Math.max(palmWidth*.5+.006+clearance,radius);
      return new T.Vector3(r*s,level,r*c);
    }),true);
    if(neck)curve.arcLengthDivisions=576;
    const cord=layer.cord||defaultCord;
    root.add(new T.Mesh(new T.TubeGeometry(curve,80,cord.diameter*beadMm/2,6,true),new T.MeshBasicMaterial({color:cordMaterials[cord.material].color})));
    const widths=layer.beads.map(b=>b.size*beadWidth(b));
    const total=widths.reduce((sum,w)=>sum+w,0);
    // Limit the preview enlargement on crowded strings without flattening beads.
    const fit=neck||sticker?Math.min(1,curve.getLength()/(total*beadMm)):1;
    let offset=0;
    for(const [i,b] of layer.beads.entries()){
      const t=(offset+widths[i]/2)/total;
      offset+=widths[i];
      const key=b.shape+'-'+b.material;
      if(!geometries.has(key))geometries.set(key,geometryFor(b));
      const bead=new T.Mesh(geometries.get(key),beadMaterial(b));
      bead.userData.strandFraction=t;
      bead.position.copy(curve.getPointAt(t));
      bead.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),curve.getTangentAt(t));
      bead.rotateX((b.angle??0)*Math.PI/180);
      bead.scale.set(b.form?.length??1,1,b.form?.depth??1).multiplyScalar(b.size*beadMm*fit/18);
      root.add(bead);
    }
  }
  if(neck)root.userData.advance=necklaceMotion(root,profile);
  return root;
}

export function heldWork(payload,invalidate,contact){
  const group=new T.Group();
  group.position.set(.002,-.058,.018);
  if(payload.schema==='ww-ethnic-pendant'){
    const {root,rig}=buildAigalaMesh(payload);
    group.userData.tails=tailMotion(rig,pendantScale,{root,...contact});
    applyAvatarFlat(root);
    root.scale.setScalar(pendantScale);group.add(root);
  }else if(payload.schema==='ww-bead-strand'){
    group.add(wornStrand(payload,false,null,true));
  }else group.add(heldPrint(payload.image,invalidate));
  return group;
}

function heldPrint(image,invalidate){
  const map=new T.TextureLoader().load(image,()=>{invalidate();});
  map.colorSpace=T.SRGBColorSpace;
  const plane=new T.Mesh(new T.PlaneGeometry(.34,.34),new T.MeshBasicMaterial({
    map,side:T.DoubleSide,transparent:true,depthWrite:false,alphaTest:.02
  }));
  plane.name='WorkshopHand';
  plane.geometry.translate(0,-.17,0);

  return plane;
}
