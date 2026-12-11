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
    if(['qipao','aoqun'].includes(base.top))outfit.top='default';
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
  return g;
}

export function wornStrand(design,neck,profile){
  const root=new T.Group(),geometries=new Map();
  root.name=neck?'WorkshopNecklace':'WorkshopBracelet';
  if(!neck){root.position.set(.03,-.314,.025);root.rotation.z=-.10;}
  for(const [index,layer] of strandLayers(design).entries()){
    const y=.255-index*.026-Math.min(.13,Math.max(0,layer.length-42)*.003);
    const curve=neck?new T.CatmullRomCurve3(Array.from({length:64},(_,i)=>{
      const a=Math.PI+i*Math.PI/32,h=.455-(.455-y)*((1+Math.cos(a))*.5)**1.7;
      const radius=profile(a,h)+.018;
      return new T.Vector3(Math.sin(a)*radius,h,Math.cos(a)*radius);
    }),true):new T.CatmullRomCurve3(Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8;
      return new T.Vector3(.048*Math.sin(a),index*.024,.048*Math.cos(a));
    }),true);
    const cord=layer.cord||defaultCord;
    root.add(new T.Mesh(new T.TubeGeometry(curve,80,cord.diameter*.0016,6,true),new T.MeshBasicMaterial({color:cordMaterials[cord.material].color})));
    const widths=layer.beads.map(b=>b.size*beadWidth(b));
    const total=widths.reduce((sum,w)=>sum+w,0);
    const scale=Math.min(.003,curve.getLength()/Math.max(layer.length*10,total));
    let offset=0;
    for(const [i,b] of layer.beads.entries()){
      const t=(offset+widths[i]/2)/total;
      offset+=widths[i];
      if(!geometries.has(b.shape))geometries.set(b.shape,geometryFor(b));
      const bead=new T.Mesh(geometries.get(b.shape),new T.MeshStandardMaterial({color:b.color,roughness:.55,side:T.DoubleSide,metalness:b.material==='metal'?.6:0}));
      bead.position.copy(curve.getPointAt(t));
      bead.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),curve.getTangentAt(t));
      bead.rotateX((b.angle??0)*Math.PI/180);
      bead.scale.set(b.form?.length??1,1,b.form?.depth??1).multiplyScalar(b.size*scale/18);
      root.add(bead);
    }
  }
  return root;
}

export function heldWork(payload,invalidate){
  const group=new T.Group();
  group.position.set(.002,-.058,.018);
  if(payload.schema==='ww-ethnic-pendant'){
    const {root}=buildAigalaMesh(payload);
    root.scale.setScalar(1.6);group.add(root);
  }else if(payload.schema==='ww-bead-strand'){
    const loop=wornStrand(payload,false);
    loop.rotation.set(Math.PI/2,0,0);
    const scale=payload.mode==='necklace'?2.6:1.45;
    loop.scale.set(scale,scale,scale*1.2);
    loop.position.set(0,-.048*scale*1.2,0);
    group.add(loop);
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
