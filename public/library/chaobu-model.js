import * as T from '../vendor/three/build/three.module.js';

const tau = Math.PI * 2;
const {clamp, lerp, smoothstep} = T.MathUtils;
const point = (x, y, z) => new T.Vector3(x, y, z);

export const chaobuDefaults = {
  color:'#191923', trim:'#32323a', cord:'#224eaa', metal:'#d5d9df',
  length:1, width:1, sleeve:1, cuff:1, collar:1, flare:1,
  thickness:1, spacing:1, buttons:5, closure:'cord'
};

// Sampling along the garment rather than on the mannequin keeps the piping
// and fasteners on the cloth when changing the cut.
function surface(columns, rows, sample) {
  const positions = [], uvs = [], indices = [];
  for (let row=0; row<=rows; row++) {
    for (let column=0; column<=columns; column++) {
      const u = column / columns, v = row / rows;
      positions.push(...sample(u,v).toArray());
      uvs.push(u,v);
      if (row === rows || column === columns) continue;
      const a = row*(columns+1)+column, b = a+columns+1;
      indices.push(a,a+1,b, b,a+1,b+1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function pipe(count, sample, radius) {
  const points = Array.from({length:count+1},(_,i)=>sample(i/count));
  return new T.TubeGeometry(new T.CatmullRomCurve3(points), count*2, radius, 8);
}

// Flat-color Wiki previews do not always supply lights. Bake the folds and
// the bright spot on each metal button into vertex colors for GLB as well.
function shade(geometry, metal) {
  const normal = geometry.attributes.normal;
  const colors = [];
  for (let i=0; i<normal.count; i++) {
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
    const light = Math.abs(-.42*nx+.59*ny+.69*nz);
    const intensity = metal ? .29+.55*light+1.1*Math.pow(light,14) : .6+.49*light;
    colors.push(intensity,intensity,intensity);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
}

function bindSleeve(mesh, skeleton, side) {
  const names = ['Spine','UpperArm'+side,'Forearm'+side];
  const indices = names.map(name=>skeleton.bones.findIndex(bone=>bone.name===name));
  if (indices.includes(-1)) return mesh;
  const pos = mesh.geometry.attributes.position;
  const boneIds = [], weights = [];
  for (let i=0; i<pos.count; i++) {
    const y = pos.getY(i);
    const shoulder = smoothstep(y,1.74,1.85);
    const elbow = 1-smoothstep(y,1.42,1.57);
    boneIds.push(...indices,0);
    weights.push(shoulder,1-shoulder-elbow,elbow,0);
  }
  mesh.geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(boneIds,4));
  mesh.geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const sleeve = new T.SkinnedMesh(mesh.geometry,mesh.material);
  sleeve.bind(skeleton,new T.Matrix4());
  sleeve.frustumCulled=false;
  return sleeve;
}

export function buildChaobu(input={}) {
  const p = {...chaobuDefaults,...input};
  const group = new T.Group();
  group.name='Chaobu';
  const moving = [];
  let skeleton;
  p.model?.traverse(node=>{if (!skeleton && node.isSkinnedMesh) skeleton=node.skeleton;});
  const fabric = color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,vertexColors:true});
  const cloth = fabric(p.color), edge = fabric(p.trim), cord = fabric(p.cord), silver = fabric(p.metal);
  const leather = fabric(new T.Color(p.trim).multiplyScalar(.65));
  const hem = 1.91-1.705*clamp(p.length,.7,1.08);
  const thickness = .004*clamp(p.thickness,.5,2);
  function add(name,geo,material,side='') {
    shade(geo,material===silver);
    let mesh = new T.Mesh(geo,material);
    if (side && skeleton) mesh=bindSleeve(mesh,skeleton,side);
    mesh.name=name;
    group.add(mesh);
    if (side || geo.attributes.position.array.some((n,i)=>i%3===1 && n<1.21)) {
      moving.push({pos:geo.attributes.position,rest:geo.attributes.position.array.slice(),side});
    }
    return mesh;
  }

  const width = clamp(p.width,.9,1.25);
  const rings = [
    [hem,.453*p.flare,.292*p.flare,.014],
    [1.07,.304,.213,.018],[1.22,.287,.205,.012],[1.36,.264,.183,0],
    [1.63,.251,.181,0],[1.77,.234,.166,0],
    [1.82,.221,.152,0],[1.876,.185,.129,0],[1.91,.133,.105,0]
  ];
  function body(angle,y,offset=0) {
    const hi = y>=1.91 ? rings.length-1 : Math.max(1,rings.findIndex(row=>row[0]>=y));
    const a = rings[hi-1], b = rings[hi];
    const t = clamp((y-a[0])/(b[0]-a[0]),0,1);
    const ease = lerp(width,1,smoothstep(y,1.72,1.91));
    const drape = 1-smoothstep(y,hem,1.34);
    const ripple = drape*(.005*Math.sin(angle*9)+.003*Math.sin(angle*15));
    // Reserve room for the two thighs even at the narrowest chest setting.
    const hip=smoothstep(y,.66,1.02)*(1-smoothstep(y,1.14,1.32));
    const rx = Math.max(.303*hip,lerp(a[1],b[1],t)*ease)+offset+ripple;
    const rz = Math.max(.216*hip,lerp(a[2],b[2],t)*ease)+offset+ripple;
    const seat=1+.06*hip*Math.sin(angle*2)**2;
    return point(Math.sin(angle)*rx*seat,y,lerp(a[3],b[3],t)+Math.cos(angle)*rz*seat);
  }
  const rowY = v=>lerp(hem,1.91,v);
  const lining = fabric(new T.Color(p.color).multiplyScalar(.67));
  add('ChaobuLining',surface(88,80,(u,v)=>body(tau*u,rowY(v),-thickness)),lining);
  add('ChaobuBody',surface(88,80,(u,v)=>body(tau*u,rowY(v))),cloth);
  add('ChaobuHem',surface(88,3,(u,v)=>body(tau*u,hem,-v*thickness)),edge);
  add('ChaobuPlacket',pipe(88,v=>body(0,rowY(v),.002),thickness),edge);

  // The folded collar runs from one front point around the nape to the
  // other. Its two outer corners fall lower than the centre-back fold.
  function collar(u,v) {
    const a = lerp(.03+.34*v,tau-.03-.34*v,u);
    const lapel = Math.pow(Math.abs(2*u-1),12);
    const y = 1.956-.038*lapel-v*p.collar*(.069+.014*lapel);
    const base = body(a,clamp(y,1.78,1.91));
    const roll = .008+.009*Math.sin(Math.PI*v)+.009*v;
    return point((base.x+roll*Math.sin(a))*(1-.093*v),y,base.z+roll*Math.cos(a));
  }
  add('ChaobuCollar',surface(80,12,collar),cloth);
  add('ChaobuCollarEdge',pipe(80,u=>collar(u,1),thickness*.82),edge);
  for (const sign of [-1,1]) {
    const side=sign<0?'L':'R';
    add('ChaobuCollarReturn'+side,pipe(10,v=>collar(sign<0?0:1,v),thickness*.82),edge);
    // A dropped shoulder cut in one sweep with the sleeve. The outer
    // edge leaves the neckline tangentially, while the underarm opens
    // into a broad gusset. Keep the wrist inside the tilted cuff.
    const cuffY=1.89-.703*clamp(p.sleeve,.8,1.12);
    // Keep the sleeve head above the sloping clavicle, even with a
    // shortened sleeve. Allocate more rows to the turn over the deltoid.
    function sleeve(u,v,offset=0) {
      const angle=u*tau, lateral=Math.sin(angle);
      const shoulder=Math.sqrt(v);
      const fullness=smoothstep(v,.26,1);
      const outer=.099+.444*shoulder-.11*v;
      const inner=.083+.101*smoothstep(v,.03,.63)+.013*v;
      const radius=(outer-inner)*.5+.12*(p.cuff-1)*fullness;
      const center=(outer+inner)*.5;
      const fall=.018*Math.cos(3*angle+.55*v)*Math.sin(Math.PI*v);
      const depth=.034+.107*smoothstep(shoulder,0,.53)-.016*fullness;
      const x=center+lateral*(radius+offset+fall*.25);
      const y=lerp(1.938,1.235,v)+(cuffY-1.235)*fullness+.008*lateral*v*v;
      return point(sign*x,y,.029*v+Math.cos(angle)*(depth+offset+fall));
    }
    add('ChaobuSleeve'+side,surface(48,36,(u,v)=>sleeve(u,v*v)),cloth,side);
    add('ChaobuSleeveLining'+side,surface(48,14,(u,v)=>sleeve(u,.66+.34*v,-thickness)),lining,side);
    add('ChaobuCuff'+side,pipe(48,u=>sleeve(u,1),thickness),edge,side);
  }
  const buttons=clamp(Math.round(p.buttons),3,7);
  const spacing=Math.min(.128*p.spacing,.79/(buttons-1));
  for (let i=0; i<buttons; i++) {
    const y=1.785-i*spacing;
    const front=(a,dy,z)=>body(a,y+dy,z);
    if (p.closure==='leather') {
      for (const sign of [-1,1]) {
        add('ChaobuLeatherTab'+i+'-'+sign,surface(12,4,(u,v)=>
          front(sign*(.095+u*.37),(v-.5)*(.04+.028*u),.009)),leather);
      }
      add('ChaobuToggle'+i,pipe(12,u=>front(.18*(u-.5),.056*(u-.5),.033),.009),leather);
    } else {
      add('ChaobuCord'+i,pipe(32,u=>front((u-.5)*1.06,.003*Math.cos(u*tau),.008),.005),cord);
      const button=new T.SphereGeometry(.014,16,12);
      const centre=front(-.012,0,.02);
      button.translate(...centre.toArray());
      add('ChaobuButton'+i,button,silver);
    }
    add('ChaobuLoop'+i,pipe(24,u=>front(.05+.074*Math.cos(tau*u),.012*Math.sin(tau*u),.017),.003),p.closure==='leather'?leather:cord);
  }

  let lag=0, velocity=0;
  group.userData.ownsClothMotion=true;
  group.userData.advance=(dt,yaw,spin=0,motion={})=>{
    if (motion.paused || !dt) return false;
    const oldLag=lag;
    const target=-clamp(spin/dt,-6,6)*.033;
    const steps=Math.ceil(Math.min(dt,.1)*120);
    const h=Math.min(dt,.1)/steps;
    for(let i=0;i<steps;i++) {
      velocity+=((target-lag)*105/clamp(p.thickness,.5,2)-velocity*14)*h;
      lag+=velocity*h;
    }
    if (motion.reset || (Math.abs(lag)<1e-5 && Math.abs(velocity)<1e-4 && !target)) lag=velocity=0;
    if (oldLag===lag) return false;
    for(const {pos,rest,side} of moving) {
      for(let i=0;i<pos.count;i++) {
        const x=rest[3*i], y=rest[3*i+1], z=rest[3*i+2];
        const fall=side? .56*(1-smoothstep(y,1.14,1.76)) : 1-smoothstep(y,hem,1.21);
        const twist=lag*fall;
        const c=Math.cos(twist), s=Math.sin(twist);
        const spread=side?1:1+twist*twist*1.9;
        pos.setXYZ(i,(x*c+z*s)*spread,y+.17*twist*twist,(z*c-x*s)*spread);
      }
      pos.needsUpdate=true;
    }
    return true;
  };
  return group;
}
