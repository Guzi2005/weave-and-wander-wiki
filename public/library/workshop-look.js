import {knotParts} from '../experience/beads/shibazi.js';
import {makeShader} from '../experience/beads/shader.js';
import {whole} from './wear-order.js';
import {parseWeave,weaveSlot} from '../experience/beads/weave-model.js';
import {applyAvatarFlat} from './avatar-flat.js';
import {necklaceMotion,tailMotion} from './accessory-motion.js';
import {neckPath} from './avatar-jewelry.js';
import * as T from '../vendor/three/build/three.module.js';
import {parseStrand,strandLayers} from '../experience/beads/model.js';
import {cordMaterials,defaultCord} from '../experience/beads/cord.js';
import {beadMesh,beadWidth} from '../experience/beads/mesh.js';
import {buildAigalaMesh} from '../experience/aigala/mesh.js';
import {parseAigala} from '../experience/aigala/model.js';
import {parseSkirt,layerRanges,paintLayer} from '../experience/skirt-model.js';

export function readLook(input={}){
  const look={};
  const slots={pendant:parseAigala,skirt:parseSkirt,necklace:parseStrand,bracelet:parseStrand};
  // The insertion order is also the order of the miniature outfit strip.
  for(const [key,item] of Object.entries(input||{})){
    try{
      if(item.payload?.schema==='ww-bead-weave'){
        const payload=parseWeave(item.payload);
        if(weaveSlot(payload)===key)look[key]={...item,payload};
        continue;
      }
      if(Object.hasOwn(slots,key))look[key]={...item,payload:slots[key](item.payload)};
      if(key!=='hand')continue;
      const hand=item.payload,side=item.side==='right'?'right':'left';
      const parse={'ww-ethnic-pendant':parseAigala,'ww-bead-strand':parseStrand,'ww-layered-skirt':parseSkirt};
      if(Object.hasOwn(parse,hand.schema))look.hand={...item,side,payload:parse[hand.schema](hand)};
      else if(hand.schema==='hand-print'&&/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(hand.image))look.hand={...item,side};
    }catch{/* Ignore individual obsolete designs. */}
  }
  return look;
}

export function dress(base,look){
  const outfit={...base,workshop:look};
  if(look.skirt){
    if(whole.includes(base.top))outfit.top='default';
    outfit.bottom='pleated';
  }
  if(look.earrings){outfit.earrings='none';outfit.ears='on'}
  if(look.necklace)outfit.jewelry='none';
  if(look.hand)outfit.umbrella='none';
  return outfit;
}

// Bake the procedural colour in bead space so the markings turn with the wrist.
function paintedRound(b){
  const detail=b.inscription?144:48;
  const geometry=new T.SphereGeometry(9,detail,detail/2);
  const normals=geometry.attributes.normal,colors=[],shade=makeShader(b,'flat');
  const rgba=new Uint8ClampedArray(4),color=new T.Color();
  for(let i=0;i<normals.count;i++){
    const x=normals.getX(i),y=normals.getY(i),z=normals.getZ(i);
    shade(rgba,0,x,-y,z,x,-y,z,2*Math.abs(z),0,1-Math.abs(z));
    color.setRGB(rgba[0]/255,rgba[1]/255,rgba[2]/255,T.SRGBColorSpace);
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geometry;
}
function attachKnot(bead,b,unit,planar){
  const group=new T.Group();
  group.name='ShibaziKnot';
  // On the wrist the two free ends hang down, outside the hand.
  let y=planar?bead.position.clone().setY(0).negate():new T.Vector3(0,-1,0);
  if(!planar){
    const away=bead.position.clone().setY(0).normalize();
    y.addScaledVector(away,.28).multiplyScalar(b.knot.inward?1:-1);
  }
  const x=new T.Vector3(1,0,0).applyQuaternion(bead.quaternion);
  const z=x.clone().cross(y).normalize();
  y.crossVectors(z,x);
  group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).premultiply(bead.quaternion.clone().invert());
  group.scale.setScalar(unit).divide(bead.scale);
  bead.add(group);
  for(const part of knotParts(b)){
    if(part.from){
      const a=new T.Vector3(...part.from,0),end=new T.Vector3(...part.to,0);
      const cord=new T.Mesh(new T.CylinderGeometry(.53,.53,a.distanceTo(end),8),new T.MeshBasicMaterial({color:'#382019'}));
      cord.position.lerpVectors(a,end,.5);
      cord.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(a).normalize());
      group.add(cord);
    }else{
      const p=part.bead,mesh=new T.Mesh(paintedRound(p),beadMaterial(p,true));
      mesh.position.set(part.x,part.y,0);
      mesh.rotation.z=part.angle;
      mesh.scale.set(p.form?.length??1,1,p.form?.depth??1).multiplyScalar(p.size/18);
      group.add(mesh);
    }
  }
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

function beadMaterial(bead,painted=false){
  const mat=new T.MeshBasicMaterial({color:painted?0xffffff:bead.color,side:T.DoubleSide,vertexColors:true});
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

// Measure the hand just below the cuff, excluding the thumb's outermost tip.
// Both the shelf and the profile model export their mitten in bind coordinates.
export function wristSection(geometry){
  const pos=geometry?.attributes.position;
  if(!pos)return {x:.056,z:.052};
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const depth=max.z-min.z,height=max.y-min.y;
  const band=max.y-.405*height;
  const xs=[],zs=[];
  for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-band)<height*.055){
    xs.push(pos.getX(i));zs.push(pos.getZ(i));
  }
  const extent=(values,base)=>values.length>3?(Math.max(...values)-Math.min(...values))*.5:base*.5;
  return {x:extent(xs,max.x-min.x),z:extent(zs,depth)};
}

export function wornStrand(design,neck,profile,held=false,wrist=wristSection(),{sticker=false,physical=false}={}){
  const beadMm=physical?mm:mm*beadScale;
  const root=new T.Group(),geometries=new Map();
  root.name=held?'WorkshopLoop':neck?'WorkshopNecklace':'WorkshopBracelet';
  const fitted=!neck&&!held&&!sticker;
  if(fitted)root.position.set(-.007,-.008,.005);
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
      if(sticker)return new T.Vector3(radius*s,level,radius*c);
      // The pattern length describes a real wrist. Fit it to the doll's
      // elliptical wrist instead of enlarging it to the sleeve or palm span.
      const rx=wrist.x+clearance,rz=wrist.z+clearance;
      return new T.Vector3(rx*s,-level,rz*c);
    }),true);
    if(neck)curve.arcLengthDivisions=576;
    const cord=layer.cord||defaultCord;
    root.add(new T.Mesh(new T.TubeGeometry(curve,80,cord.diameter*beadMm/2,6,true),new T.MeshBasicMaterial({color:cordMaterials[cord.material].color})));
    const widths=layer.beads.map(b=>b.size*beadWidth(b));
    const total=widths.reduce((sum,w)=>sum+w,0);
    // Limit the preview enlargement on crowded strings without flattening beads.
    const fit=held&&!sticker?1:Math.min(1,curve.getLength()/(total*beadMm));
    const detailed=layer.beads.some(b=>b.knot||b.inscription);
    let offset=detailed?-widths[0]/2:0;
    for(const [i,b] of layer.beads.entries()){
      const t=(offset+widths[i]/2)/total;
      offset+=widths[i];
      const key=b.shape+'-'+b.material;
      const paint=detailed&&b.shape==='round'&&!b.frosted;
      if(!paint&&!geometries.has(key))geometries.set(key,geometryFor(b));
      const bead=new T.Mesh(paint?paintedRound(b):geometries.get(key),beadMaterial(b,paint));
      bead.userData.strandFraction=t;
      bead.position.copy(curve.getPointAt(t));
      const tangent=curve.getTangentAt(t);
      if(detailed&&sticker&&!held&&!neck){
        // The bead shader uses screen coordinates (+y down); orient the
        // stamped face towards +Y on the horizontal model and shelf.
        const normal=new T.Vector3(0,1,0);
        bead.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tangent,normal.clone().cross(tangent),normal));
      }else bead.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),tangent);
      bead.rotateX((b.angle??0)*Math.PI/180);
      bead.scale.set(b.form?.length??1,1,b.form?.depth??1).multiplyScalar(b.size*beadMm*fit/18);
      if(b.knot)attachKnot(bead,b,beadMm*fit,sticker&&!neck&&!held);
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
  }else if(payload.schema==='ww-layered-skirt'){
    group.name='WorkshopArmDrape';
    group.position.set(0,0,0);
    group.add(foldedSkirt(payload));
  }else group.add(heldPrint(payload.image,invalidate));
  return group;
}

// Bend a continuous, pleated strip over the forearm. t runs from the
// waistband down to the hem. The semicircle and both drops share tangents.
export function foldedSkirt(design){
  const group=new T.Group(),ranges=layerRanges(design);
  const radius=.158,arc=Math.PI*radius;
  const fall=.26+.34*design.length/100;
  const pleats=T.MathUtils.clamp(Math.round(Math.max(...design.layers.map(l=>l.pleats))/18),3,10);
  const back=fall*.66,span=back+arc+fall;
  group.name='FoldedSkirt';
  for(const [i,layer] of design.layers.entries()){
    const [a,b]=ranges[i],rows=Math.max(4,Math.ceil((b-a)*96)),cols=72;
    const pos=[],uv=[],tone=[],indices=[];
    for(let j=0;j<=rows;j++){
      const t=T.MathUtils.lerp(a,b,j/rows),d=t*span-back;
      const theta=T.MathUtils.clamp(d/radius,0,Math.PI);
      const drop=Math.max(0,-d,d-arc),flap=drop/fall;
      const width=.117+.094*flap+.024*t;
      for(let k=0;k<=cols;k++){
        const u=k/cols,x=2*u-1;
        const wave=Math.cos(2*Math.PI*(pleats*u+.04*Math.sin(t*6+x)));
        const crease=.006+.014*flap;
        const r=radius+crease*(1+wave)+.018*flap;
        const y=Math.sin(theta)*r-drop+flap*(.022*x+.003*wave+.012*x*x);
        // The inner fold gathers under the sleeve as it meets the torso.
        const gather=d<0?.155*T.MathUtils.smoothstep(-d,.10,.31)
          :-.125*T.MathUtils.smoothstep(drop,.08,.44);
        const z=-Math.cos(theta)*r+gather;
        pos.push(x*width+.018*flap*Math.sin(4*t),y,z);
        uv.push(u,1-j/rows);
        const light=(.91+.085*wave+.045*Math.sin(theta))*(d<0?.83:1);
        tone.push(light,light,light);
        if(k<cols&&j<rows){
          const n=j*(cols+1)+k;
          indices.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(tone,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
    if(typeof document!=='undefined'){
      const canvas=document.createElement('canvas');
      canvas.width=512;canvas.height=256;
      paintLayer(canvas.getContext('2d'),layer,512,256);
      material.map=new T.CanvasTexture(canvas);
      material.map.colorSpace=T.SRGBColorSpace;
    }
    group.add(new T.Mesh(geo,material));
  }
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
