import {barkTwine,hangingCord} from './bark-twine.js';
import {neckPath} from './avatar-jewelry.js';
import * as T from '../vendor/three/build/three.module.js';

export const shellForeheadBandDefaults = {
  wear: 'forehead',
  drop: .395,
  count: 59,
  plaqueHeight: 1.8, // cm (馆藏实测 1.8 cm)
  plaqueWidth: 0.8,  // cm (馆藏实测 0.8 cm)
  overlap: 0.24,     // 叠瓦交叠度
  arcSpan: 214,      // ° 额前弧包角
  shellColor: '#f5efe3',
  cordColor: '#6b5340',
  redFiberColor: '#9e3c2c',
};

const clamp = T.MathUtils.clamp;
const degToRad = T.MathUtils.degToRad;
const UNIT_PER_CM = 0.032; // 与 profile-granddaughter.glb 头围尺幅适配

export function normalizeShellForeheadBand(input = {}) {
  const count = Math.round(clamp(Number(input.count ?? shellForeheadBandDefaults.count) || 59, 24, 72));
  const plaqueHeight = Number(clamp(Number(input.plaqueHeight ?? shellForeheadBandDefaults.plaqueHeight) || 1.8, 1.2, 2.6).toFixed(2));
  const plaqueWidth = Number(clamp(Number(input.plaqueWidth ?? shellForeheadBandDefaults.plaqueWidth) || 0.8, 0.5, 1.3).toFixed(2));
  const overlap = Number(clamp(Number(input.overlap) || shellForeheadBandDefaults.overlap, 0.05, 0.45).toFixed(2));
  const arcSpan = Math.round(clamp(Number(input.arcSpan ?? shellForeheadBandDefaults.arcSpan) || 214, 150, 260));
  const isHex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  const shellColor = isHex(input.shellColor) ? input.shellColor : shellForeheadBandDefaults.shellColor;
  const cordColor = isHex(input.cordColor) ? input.cordColor : shellForeheadBandDefaults.cordColor;
  const redFiberColor = isHex(input.redFiberColor) ? input.redFiberColor : shellForeheadBandDefaults.redFiberColor;
  const wear=input.wear==='necklace'?'necklace':'forehead';
  const drop=clamp(Number(input.drop)||shellForeheadBandDefaults.drop,.26,.49);
  return { wear, drop, count, plaqueHeight, plaqueWidth, overlap, arcSpan, shellColor, cordColor, redFiberColor };
}

function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// The inner and outer rims are connected by a real bore. The rectangle
// and the hole share ray directions, so there is no face across the hole.
function createNautilusPlaqueGeometry(w,h,shellColor){
  const positions=[],colors=[],indices=[],N=32;
  const base=new T.Color(shellColor),amber=new T.Color('#ca9669');
  const bore=Math.min(w*.205,.0044);
  const rings=[[0,-1],[.08,-1],[.68,-1],[1,-1],[1,1],[.7,1],[.08,1],[0,1]];
  for(const [i,[t,side]] of rings.entries()){
    for(let j=0;j<N;j++){
      const edge=j/(N/4),f=(edge%1)*2-1;
      const [u,v]=[[1,f],[-f,1],[-1,-f],[f,-1]][Math.floor(edge)];
      const x0=u*w/2,y0=v*h/2;
      const scale=T.MathUtils.lerp(bore/Math.hypot(x0,y0),1-.026*Math.abs(u*v)**5,t);
      const x=x0*scale,y=y0*scale;
      const z=side*w*.052-.0013*(2*y/h)**2+.00065*(1-u*u*t*t);
      positions.push(x,y,z);
      const color=base.clone().lerp(amber,.21*Math.abs(v*t)**3)
        .multiplyScalar((t===0?.32:t===1?.77:1)+.06*Math.sin(6*u*t+v));
      colors.push(color.r,color.g,color.b);
      const a=i*N+j,b=i*N+(j+1)%N,c=(i+1)%rings.length*N+j,d=(i+1)%rings.length*N+(j+1)%N;
      indices.push(a,b,c,c,b,d);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

const V=T.Vector3,pi=Math.PI;
function bandPoint(az){
  return new V(.310*Math.sin(az),.330+.055*Math.cos(az),-.012+.334*Math.cos(az));
}

// Profile measured in Spine coordinates on the preview mannequin. Use the
// fitted clothing profile when available, and this one for standalone exports.
const sections=[[-.2,.38,.199],[0,.353,.193],[.1,.32,.187],[.2,.277,.175],[.3,.211,.142],[.36,.149,.112],[.39,.118,.104],[.42,.11,.1],[.46,.086,.082]];
function defaultProfile(a,y){
  let i=1;
  while(i<sections.length-1&&sections[i][0]<y)i++;
  const lo=sections[i-1],hi=sections[i],t=clamp((y-lo[0])/(hi[0]-lo[0]),0,1);
  return 1/Math.hypot(Math.sin(a)/T.MathUtils.lerp(lo[1],hi[1],t),Math.cos(a)/T.MathUtils.lerp(lo[2],hi[2],t));
}
function necklacePath(profile,phase,drop){
  const {a,y}=neckPath(profile,phase,.42,drop,.021);
  const radius=profile(a,y)+.021;
  return new V(radius*Math.sin(a),y,radius*Math.cos(a));
}
function curvePoints(fn,n){
  return Array.from({length:n+1},(_,i)=>fn(i/n));
}

export function buildShellForeheadBand(input={},profile=defaultProfile){
  const p=normalizeShellForeheadBand(input),neck=p.wear==='necklace';
  const group=new T.Group();
  group.name='ShellForeheadBand';
  const limit=neck?1.46:degToRad(p.arcSpan)/2;
  const point=a=>neck?necklacePath(profile,a,p.drop):bandPoint(a);
  const arc=t=>point((2*t-1)*limit);
  const centers=neck?new T.CatmullRomCurve3(curvePoints(arc,128)).getSpacedPoints(p.count-1):curvePoints(arc,p.count-1);
  const unit=UNIT_PER_CM;
  const geo=createNautilusPlaqueGeometry(p.plaqueWidth*unit,p.plaqueHeight*unit,p.shellColor);
  const plaques=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),p.count);
  plaques.name='ShellPlaques';plaques.frustumCulled=false;
  group.add(plaques);
  const dummy=new T.Object3D(),basis=new T.Matrix4(),tangent=new V(),up=new V();
  const skin=centers.map(()=>new V()),outer=centers.map(()=>new V()),directions=centers.map(()=>new V());
  const moved=centers.map(c=>c.clone());
  const thread=curvePoints(()=>new V(),(p.count-1)*4);
  for(let i=0;i<p.count;i++){
    plaques.setColorAt(i,new T.Color('#ffffff').lerp(new T.Color('#edceac'),hash01(i*3.7+5)*.55));
  }
  function seat(swing,lift){
    for(let i=0;i<p.count;i++){
      const weight=Math.sin(pi*i/(p.count-1))**2;
      const c=moved[i].copy(centers[i]);
      if(neck){
        c.x+=weight*swing;
        c.y+=weight*swing*swing*1.3;
        c.z+=weight*(lift+Math.abs(swing)*.15);
      }
    }
    for(let i=0;i<p.count;i++){
      const c=moved[i],normal=directions[i];
      tangent.subVectors(moved[Math.min(p.count-1,i+1)],moved[Math.max(0,i-1)]).normalize();
      if(neck){
        normal.set(c.x*.88,.035,c.z).normalize();
        up.crossVectors(normal,tangent).normalize();
      }else up.set(0,.334,-.055).normalize();
      normal.crossVectors(tangent,up).normalize();
      up.crossVectors(normal,tangent);
      dummy.position.copy(c);
      dummy.quaternion.setFromRotationMatrix(basis.makeBasis(tangent,up,normal));
      dummy.rotateY(p.overlap*.63);
      dummy.rotateZ((hash01(i+1)-.5)*.065);
      dummy.updateMatrix();plaques.setMatrixAt(i,dummy.matrix);
      outer[i].copy(c).addScaledVector(normal,.0056);
      skin[i].copy(c).addScaledVector(normal,-.0056);
    }
    plaques.instanceMatrix.needsUpdate=true;
    for(let i=0;i<thread.length;i++){
      const j=Math.min(p.count-2,Math.floor(i/4)),f=i/4-j;
      thread[i].lerpVectors(outer[j],outer[j+1],f)
        .addScaledVector(directions[j],-.004*Math.abs(2*f-1)**3);
    }
  }
  seat(0,0);
  const updateFace=barkTwine(group,'TwineStitch',thread,p.cordColor,{radius:.00365,pitch:.022});
  const updateBack=barkTwine(group,'RedInnerFiberWrap',skin,p.cordColor,{radius:.003,wrap:p.redFiberColor});
  // A short pass connects the front and back strands through each drilled centre.
  const pass=new T.InstancedMesh(new T.CylinderGeometry(.00235,.00235,.0116,7),new T.MeshBasicMaterial({color:p.cordColor}),p.count);
  pass.name='BoreThread';pass.frustumCulled=false;group.add(pass);
  const Y=new V(0,1,0);
  function stitch(){
    for(let i=0;i<p.count;i++){
      dummy.position.copy(moved[i]);dummy.quaternion.setFromUnitVectors(Y,directions[i]);
      dummy.updateMatrix();pass.setMatrixAt(i,dummy.matrix);
    }
    pass.instanceMatrix.needsUpdate=true;
  }
  stitch();
  const knot=point(pi);
  const tails=[];
  for(const sign of [-1,1]){
    const side=sign>0?'R':'L',sweep=t=>point(sign*(limit+(pi-limit)*t));
    const end=sign>0?.61:.52;
    const wrapped=curvePoints(t=>sweep(t*end),30);
    const bare=curvePoints(t=>sweep(end+t*(1-end)),25);
    barkTwine(group,'RedTransitionWrap'+side,wrapped,p.cordColor,{radius:.0047,wrap:p.redFiberColor});
    barkTwine(group,'RearBarkCord'+side,bare,p.cordColor,{radius:.0041});
    tails.push(hangingCord(group,knot,sign,p,profile));
  }
  // Two crossing bights at different depths. The museum does not identify a knot type.
  const tie=curvePoints(t=>{
    const a=(t-.5)*1.9*pi;
    return knot.clone().add(new V(Math.sin(a)+2*Math.sin(2*a),Math.cos(a)-2*Math.cos(2*a),-1.65*Math.sin(3*a)).multiplyScalar(.0052));
  },80);
  barkTwine(group,'NapeKnot',tie,p.cordColor,{radius:.0046,pitch:.023});
  let slide=0,speed=0,flare=0;
  group.userData.advance=(dt,turn=0,reset=false)=>{
    if(!Number.isFinite(dt)||dt<=0)return false;
    const left=tails[0](dt,turn,reset),right=tails[1](dt,turn,reset);
    if(!neck||(!reset&&!turn&&!slide&&!speed&&!flare))return left||right;
    if(reset)slide=speed=flare=0;
    else{
      const omega=clamp(turn/dt,-7,7),steps=Math.ceil(Math.min(dt,.08)*120),h=Math.min(dt,.08)/steps;
      for(let i=0;i<steps;i++){
        speed+=(-46*slide-7*speed-.58*omega)*h;
        slide=clamp(slide+speed*h,-.068,.068);
        flare+=(omega*omega*.00057-flare)*(1-Math.exp(-9*h));
      }
      if(!turn&&Math.abs(slide)+Math.abs(speed)+flare<.00012)slide=speed=flare=0;
    }
    seat(slide,flare);stitch();updateFace();updateBack();return true;
  };
  return group;
}
export function shellForeheadBandGLB(input = {},profile) {
  const model = buildShellForeheadBand(input,profile);
  model.updateMatrixWorld(true);
  const doc = {
    asset: { version: '2.0', generator: 'W&W shell-forehead-band nodes' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
  };
  const chunks = [];
  let length = 0;

  function accessor(array, type, componentType, min, max) {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    const offset = length;
    chunks.push(bytes);
    length += bytes.length;
    const pad = (4 - (length % 4)) % 4;
    if (pad) {
      chunks.push(new Uint8Array(pad));
      length += pad;
    }
    const vi = doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1;
    return doc.accessors.push({
      bufferView: vi,
      componentType,
      count: array.length / (type === 'VEC3' ? 3 : 1),
      type,
      ...(min ? { min, max } : {}),
    }) - 1;
  }

  function pushMesh(name, geometry, material, extraMatrix = null) {
    const g = geometry.clone();
    if (extraMatrix) g.applyMatrix4(extraMatrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.computeBoundingBox();
    const pos = accessor(
      new Float32Array(g.attributes.position.array),
      'VEC3',
      5126,
      g.boundingBox.min.toArray(),
      g.boundingBox.max.toArray(),
    );
    const normal = accessor(new Float32Array(g.attributes.normal.array), 'VEC3', 5126);
    const indexArr = g.index
      ? new Uint32Array(g.index.array)
      : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i);
    const index = accessor(indexArr, 'SCALAR', 5125);
    const color = material.color || new T.Color('#ffffff');
    const matIdx = doc.materials.push({
      name,
      pbrMetallicRoughness: {
        baseColorFactor: [color.r, color.g, color.b, 1],
        metallicFactor: material.metalness ?? 0,
        roughnessFactor: material.roughness ?? 0.7,
      },
      doubleSided: true,
    }) - 1;
    const attributes = { POSITION: pos, NORMAL: normal };
    if (g.attributes.color) attributes.COLOR_0 = accessor(new Float32Array(g.attributes.color.array), 'VEC3', 5126);
    const meshIdx = doc.meshes.push({
      primitives: [{ attributes, indices: index, material: matIdx }],
    }) - 1;
    doc.scenes[0].nodes.push(doc.nodes.length);
    doc.nodes.push({ name, mesh: meshIdx });
    g.dispose();
  }

  const instMat = new T.Matrix4();
  const worldMat = new T.Matrix4();
  model.traverse(part => {
    if (!part.isMesh) return;
    if (part.isInstancedMesh) {
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, instMat);
        worldMat.copy(part.matrixWorld).multiply(instMat);
        const tinted = part.material.clone();
        if (part.instanceColor) {
          const c = new T.Color();
          part.getColorAt(i, c);
          tinted.color.copy(c);
        }
        pushMesh(`${part.name}_${i}`, part.geometry, tinted, worldMat);
        tinted.dispose();
      }
    } else {
      pushMesh(part.name || 'Part', part.geometry, part.material, part.matrixWorld);
    }
  });

  doc.buffers[0].byteLength = length;
  const raw = new TextEncoder().encode(JSON.stringify(doc));
  const jsonLength = Math.ceil(raw.length / 4) * 4;
  const output = new ArrayBuffer(12 + 8 + jsonLength + 8 + length);
  const view = new DataView(output);
  const bytes = new Uint8Array(output);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, output.byteLength, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, 0x4e4f534a, true);
  bytes.fill(32, 20, 20 + jsonLength);
  bytes.set(raw, 20);
  view.setUint32(20 + jsonLength, length, true);
  view.setUint32(24 + jsonLength, 0x004e4942, true);
  let offset = 28 + jsonLength;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }

  model.traverse(part => {
    if (part.isMesh) {
      part.dispose?.();
      part.geometry?.dispose();
      part.material?.dispose();
    }
  });
  return output;
}
