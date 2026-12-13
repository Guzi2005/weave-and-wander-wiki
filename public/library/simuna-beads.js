import * as T from '../vendor/three/build/three.module.js';
import {beadMesh,beadWidth,WIDTHS} from '../experience/beads/mesh.js';
import {SIMUNA_COLORS,SIMUNA_NECKLACE,SIMUNA_STRANDS} from '../experience/beads/necklace-simuna.js';

const TAU = Math.PI * 2;
const NECK_Y = SIMUNA_NECKLACE.neckY;
const CHEST_Z = SIMUNA_NECKLACE.chestZ;
// Approximate the editor's millimetres in the stylized avatar's units.
const MM = .0017;
const X_AXIS = new T.Vector3(1, 0, 0);
const BACK_Y = {multicolor:[1.989, 1.98], red:[1.938, 1.928]};
const SHORT_MIN_Y = SIMUNA_NECKLACE.shortMinY;
const RED_MIN_Y = SIMUNA_NECKLACE.redMinY;

export const SIMUNA_BEAD_DEFAULTS = Object.freeze({
  red:true,
  multicolor:true,
  redColor:'#ae0b29',
  beadSize:1,
  drop:1,
});
export const SIMUNA_DEFAULTS = SIMUNA_BEAD_DEFAULTS;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const num = (value, fallback, min, max) => {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? clamp(parsed, min, max) : fallback;
};
const smooth = value => value * value * (3 - 2 * value);

function flag(value, fallback = true) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'string') return !['false', '0', 'off', 'no'].includes(value.trim().toLowerCase());
  return Boolean(value);
}

function colorString(value, fallback) {
  if (value instanceof T.Color) return '#' + value.getHexString();
  if (typeof value !== 'string') return fallback;
  const text = value.trim();
  // THREE.Color also understands the handful of CSS names used by the editor.
  if (!/^#[0-9a-f]{3,8}$/i.test(text) && !/^[a-z]+$/i.test(text)) return fallback;
  try {
    return '#' + new T.Color(text).getHexString();
  } catch {
    return fallback;
  }
}

function normalizeBead(raw, fallbackColor) {
  const bead = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const size = num(bead.size, 6, .8, 40);
  const shape = typeof bead.shape === 'string' && Number.isFinite(WIDTHS[bead.shape]) ? bead.shape : 'round';
  const material = typeof bead.material === 'string' && bead.material ? bead.material : 'glass';
  return {...bead, shape, material, color:colorString(bead.color, fallbackColor), size};
}

const isBeadLike = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value) &&
  !Array.isArray(value.beads) &&
  (Number.isFinite(Number(value.size)) || typeof value.shape === 'string' || typeof value.color === 'string');

function readSequence(value, fallbackColor) {
  if (Array.isArray(value)) {
    if (!value.every(isBeadLike)) return null;
    return value.map(bead => normalizeBead(bead, fallbackColor));
  }
  if (value && typeof value === 'object' && Array.isArray(value.beads) && value.beads.every(isBeadLike)) {
    return value.beads.map(bead => normalizeBead(bead, fallbackColor));
  }
  return null;
}

function defaultRows() {
  return SIMUNA_STRANDS.map(strand => ({
    ...strand,
    beads:strand.beads.map(bead => ({...bead})),
    custom:false,
  }));
}

function targetFor(rows, descriptor, fallbackIndex = 0) {
  if (descriptor && typeof descriptor === 'object') {
    if (typeof descriptor.id === 'string') {
      const exact = rows.find(row => row.id === descriptor.id);
      if (exact) return exact;
    }
    const role = descriptor.role === 'multi' ? 'multicolor' : descriptor.role;
    if (role === 'multicolor' || role === 'red') {
      const candidates = rows.filter(row => row.role === role);
      const layer = Number.isInteger(descriptor.layer) ? descriptor.layer
        : Number.isInteger(descriptor.index) ? descriptor.index : 0;
      if (candidates[layer]) return candidates[layer];
      if (candidates[0]) return candidates[0];
    }
  }
  return rows[fallbackIndex] ?? null;
}

function rowForKey(rows, key) {
  const normalized = String(key).toLowerCase();
  const compact = normalized.replace(/[-_]/g, '');
  let row = rows.find(item => item.id.toLowerCase() === normalized);
  if (!row) row = rows.find(item => item.id.toLowerCase().endsWith('-' + normalized));
  if (!row) row = rows.find(item => item.id.toLowerCase().replace(/[-_]/g, '').endsWith(compact));
  if (row) return row;
  const match = /^(multicolor|multi|red)[-_]?([12ab])?$/.exec(normalized);
  if (!match || !match[2]) return null;
  const role = match[1] === 'red' ? 'red' : 'multicolor';
  const candidates = rows.filter(item => item.role === role);
  const index = match[2] === 'a' ? 0 : match[2] === 'b' ? 1 : Number(match[2]) - 1;
  return candidates[index] ?? null;
}

function setRow(row, value, fallbackColor) {
  if (!row) return false;
  const sequence = readSequence(value, fallbackColor);
  if (!sequence) return false;
  row.beads = sequence;
  row.custom = true;
  return true;
}

function splitAcrossMulticolor(rows, list) {
  if (!list.length) {
    setRow(rows[0], [], SIMUNA_BEAD_DEFAULTS.redColor);
    setRow(rows[1], [], SIMUNA_BEAD_DEFAULTS.redColor);
    return;
  }
  const half = Math.ceil(list.length / 2);
  setRow(rows[0], list.slice(0, half), SIMUNA_BEAD_DEFAULTS.redColor);
  setRow(rows[1], list.slice(half), SIMUNA_BEAD_DEFAULTS.redColor);
}

function applyCustomRows(rows, input) {
  if (input === undefined || input === null) return;

  if (Array.isArray(input)) {
    if (!input.length) {
      splitAcrossMulticolor(rows, []);
      return;
    }
    if (input.every(Array.isArray)) {
      input.forEach((value, index) => setRow(rows[index], value, SIMUNA_BEAD_DEFAULTS.redColor));
      return;
    }
    if (input.every(value => value && typeof value === 'object' && Array.isArray(value.beads))) {
      input.forEach((value, index) => {
        const row = typeof value.id === 'string' || typeof value.role === 'string'
          ? targetFor(rows, value, index) : rows[index];
        setRow(row, value, SIMUNA_BEAD_DEFAULTS.redColor);
      });
      return;
    }
    if (input.every(isBeadLike)) {
      splitAcrossMulticolor(rows, input.map(bead => normalizeBead(bead, SIMUNA_BEAD_DEFAULTS.redColor)));
      return;
    }
    input.forEach((value, index) => {
      if (value && typeof value === 'object' && !Array.isArray(value) &&
        (typeof value.id === 'string' || typeof value.role === 'string')) {
        const row = targetFor(rows, value, index);
        setRow(row, value, SIMUNA_BEAD_DEFAULTS.redColor);
      } else {
        setRow(rows[index], value, SIMUNA_BEAD_DEFAULTS.redColor);
      }
    });
    return;
  }

  if (typeof input !== 'object') return;

  // A single descriptor from the editor, e.g. {id:'simuna-red-2', beads:[...]}.
  if (Array.isArray(input.beads) && !Array.isArray(input.layers) &&
    (typeof input.id === 'string' || typeof input.role === 'string')) {
    const row = targetFor(rows, input, 0);
    setRow(row, input, SIMUNA_BEAD_DEFAULTS.redColor);
    return;
  }

  if (Array.isArray(input.strands)) {
    applyCustomRows(rows, input.strands);
    return;
  }

  if (Array.isArray(input.layers)) {
    // A saved editor drawing keeps its active row at `beads`; `layers` are the
    // other rows. Map them onto the four Simuna rows without dropping any.
    const start = Array.isArray(input.beads) ? 1 : 0;
    if (start) setRow(rows[0], input.beads, SIMUNA_BEAD_DEFAULTS.redColor);
    input.layers.forEach((layer, index) => {
      setRow(rows[index + start], layer?.beads ?? layer, SIMUNA_BEAD_DEFAULTS.redColor);
    });
  }

  for (const [key, value] of Object.entries(input)) {
    if (key === 'strands' || key === 'layers') continue;
    if (key === 'beads') {
      if (Array.isArray(input.layers)) continue;
      const sequence = readSequence(value, SIMUNA_BEAD_DEFAULTS.redColor);
      if (sequence) splitAcrossMulticolor(rows, sequence);
      continue;
    }
    if (key === 'multicolor' || key === 'multi' || key === 'red') {
      const role = key === 'red' ? 'red' : 'multicolor';
      const candidates = rows.filter(row => row.role === role);
      if (Array.isArray(value) && value.every(Array.isArray)) {
        value.forEach((sequence, index) => setRow(candidates[index], sequence, SIMUNA_BEAD_DEFAULTS.redColor));
      } else {
        setRow(candidates[0], value, SIMUNA_BEAD_DEFAULTS.redColor);
      }
      continue;
    }
    const row = rowForKey(rows, key);
    if (row) setRow(row, value, SIMUNA_BEAD_DEFAULTS.redColor);
  }
}

function baseLow(row) {
  if (row.role !== 'red') return SHORT_MIN_Y+(row.layer===0?.014:0);
  return row.layer === 1 ? RED_MIN_Y[1] : RED_MIN_Y[0];
}

function strandCurve(row, drop, beadRadius) {
  const low = NECK_Y - (NECK_Y - baseLow(row))*drop;
  const back = BACK_Y[row.role][row.layer];
  const red = row.role==='red';
  const gap = beadRadius + row.layer*.004;
  const points = [];
  for(let i=0;i<144;i++){
    const a=TAU*i/144, front=Math.cos(a), side=Math.sin(a);
    // The nape supports both ends. The free span descends from each
    // clavicle, with the long strands emerging from under the collar.
    const weight=Math.max(0,front);
    const support=back-(red?.038:.016)*side**2;
    const y=T.MathUtils.lerp(support,low,weight**(red?2.2:1.65));
    const x=side*((red?.121:.098)+gap+(red?.018:.008)*weight);
    const z=front*((front<0?.09:red?.166+.017*row.layer:.096+.01*row.layer)+gap)
      +weight*side**2*(red?.018:.016);
    points.push(new T.Vector3(x,y,z));
  }
  const curve = new T.CatmullRomCurve3(points, true, 'centripetal', .5);
  curve.arcLengthDivisions = 720;
  return curve;
}

const geometryCache = new Map();
function geometryFor(bead) {
  const key = bead.shape + '|' + bead.material + '|' + (bead.shape === 'facet' ? 1 : 0);
  if (geometryCache.has(key)) return geometryCache.get(key);
  const mesh = beadMesh(bead.shape, bead.material, bead.shape === 'facet');
  const geometry = new T.BufferGeometry();
  const triangles = [];
  for (const face of mesh.faces) {
    for (let i = 2; i < face.length; i++) triangles.push(face[0], face[i - 1], face[i]);
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(mesh.vertices.flat(), 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  geometryCache.set(key, geometry);
  return geometry;
}

function buildStrand(row, {beadSize, drop, redColor, redTint}) {
  const beads = row.beads.map(bead => normalizeBead(bead, redColor));
  if (!beads.length) return null;
  if (row.role === 'red' && (redTint || !row.custom)) {
    for (const bead of beads) bead.color = redColor;
  }

  const group = new T.Group();
  group.name = row.role === 'red' ? 'SimunaRed' + (row.layer + 1) : 'SimunaMulticolor' + (row.layer + 1);
  group.userData = {
    id:row.id,
    name:row.name,
    role:row.role,
    layer:row.layer,
    beadCount:beads.length,
    custom:Boolean(row.custom),
  };

  const maxRadius = Math.max(...beads.map(bead => bead.size)) * MM * beadSize / 2;
  const curve = strandCurve(row, drop, maxRadius);
  const lengths = beads.map(bead => bead.size * MM * beadSize * beadWidth(bead));
  const total = lengths.reduce((sum, width) => sum + width, 0);

  const transparent = row.role === 'red';
  const tintAll = transparent && (redTint || !row.custom);
  const material = new T.MeshStandardMaterial({
    color:tintAll ? redColor : 0xffffff,
    roughness:transparent ? .1 : .2,
    metalness:0,
    transparent,
    opacity:transparent ? .89 : 1,
    depthWrite:!transparent,
    side:T.DoubleSide,
  });
  material.name = transparent ? 'SimunaRedGlass' : 'SimunaColoredGlass';
  material.userData = {redColor:tintAll ? redColor : null};

  const cordColor = transparent ? redColor : '#d7d0bf';
  const cord = new T.Mesh(
    new T.TubeGeometry(curve, 192, transparent ? .0014 : .0011, 5, true),
    new T.MeshStandardMaterial({color:cordColor, roughness:.88, metalness:0}),
  );
  cord.name = group.name + 'Cord';
  group.add(cord);

  const buckets = new Map();
  const dummy = new T.Object3D();
  let cursor = 0;
  for (const [index, bead] of beads.entries()) {
    const width = lengths[index];
    const t = total > 0 ? (cursor + width / 2) / total : 0;
    cursor += width;
    const point = curve.getPointAt(t % 1);
    const tangent = curve.getTangentAt(t % 1).normalize();
    const scale = bead.size * MM * beadSize * (row.role==='multicolor'?1.32:1.08)/18;
    dummy.position.copy(point);
    dummy.quaternion.setFromUnitVectors(X_AXIS, tangent);
    if (Number.isFinite(Number(bead.angle))) dummy.rotateX(Number(bead.angle) * Math.PI / 180);
    dummy.scale.set(
      scale * Math.max(.05, Number(bead.form?.length) || 1),
      scale,
      scale * Math.max(.05, Number(bead.form?.depth) || 1),
    );
    dummy.updateMatrix();
    const key = bead.shape + '|' + bead.material + '|' + (bead.shape === 'facet' ? 1 : 0);
    if (!buckets.has(key)) buckets.set(key, {bead, items:[]});
    buckets.get(key).items.push({matrix:dummy.matrix.clone(), color:bead.color});
  }

  const meshes = [];
  let bucketIndex = 0;
  for (const {bead, items} of buckets.values()) {
    const instanced = new T.InstancedMesh(geometryFor(bead), material, items.length);
    instanced.name = group.name + 'Beads' + (bucketIndex++ ? String(bucketIndex) : '');
    instanced.frustumCulled = false;
    instanced.userData.beadShape = bead.shape;
    for (const [index, item] of items.entries()) {
      instanced.setMatrixAt(index, item.matrix);
      instanced.setColorAt(index, new T.Color(tintAll ? '#ffffff' : item.color));
    }
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    group.add(instanced);
    meshes.push(instanced);
  }

  const box = new T.Box3();
  for (const mesh of meshes) {
    mesh.computeBoundingBox();
    if (mesh.boundingBox) box.union(mesh.boundingBox);
  }
  cord.geometry.computeBoundingBox();
  if (cord.geometry.boundingBox) box.union(cord.geometry.boundingBox);
  const targetMinY = NECK_Y - (NECK_Y - baseLow(row)) * drop;
  if (!box.isEmpty()) {
    const shift = targetMinY - box.min.y;
    group.position.y = shift;
    box.min.y += shift;
    box.max.y += shift;
  }
  group.userData.targetMinY = targetMinY;
  group.userData.minY = box.isEmpty() ? null : box.min.y;
  group.userData.maxY = box.isEmpty() ? null : box.max.y;
  group.userData.minZ = box.isEmpty() ? null : box.min.z;
  group.userData.maxZ = box.isEmpty() ? null : box.max.z;
  return {group, meta:group.userData};
}

// Reduced pendulum for each free span. Keep the nape fixed and displace
// the cord and instanced beads with the same mode, without rebuilding them.
function suspendedSpan(group) {
  const red=group.userData.role==='red';
  const length=NECK_Y-group.userData.minY+.036;
  const buffers=group.children.map(mesh=>{
    const attr=mesh.isInstancedMesh?mesh.instanceMatrix:mesh.geometry.attributes.position;
    const rest=attr.array.slice(), offset=mesh.isInstancedMesh?12:0;
    const weights=Array.from({length:attr.count},(_,i)=>
      smooth(clamp((rest[i*attr.itemSize+offset+2]-.012)/(red?.17:.096),0,1)));
    return {attr,rest,offset,weights};
  });
  let angle=0,speed=0;
  return (dt,turn,reset)=>{
    if(!angle&&!speed&&!turn)return false;
    if(reset)angle=speed=0;
    else {
      const elapsed=clamp(dt,0,.06), n=Math.ceil(elapsed*120);
      angle=clamp(angle-(turn||0)*(red?.27:.12),-.24,.24);
      for(let i=0;i<n;i++){
        speed-= (12/length*Math.sin(angle)+7*speed)*elapsed/n;
        angle+=speed*elapsed/n;
      }
      if(Math.abs(angle)+Math.abs(speed)<.0001)angle=speed=0;
    }
    const x=length*Math.sin(angle),rise=length*(1-Math.cos(angle));
    for(const {attr,rest,offset,weights} of buffers){
      for(let i=0;i<attr.count;i++){
        const j=i*attr.itemSize+offset;
        attr.array[j]=rest[j]+weights[i]*x;
        attr.array[j+1]=rest[j+1]+weights[i]*rise;
      }
      attr.needsUpdate=true;
    }
    return true;
  };
}

export function buildSimunaBeads(p = {}) {
  p = p && typeof p === 'object' ? p : {};
  const red = flag(p.red, SIMUNA_BEAD_DEFAULTS.red);
  const multicolor = flag(p.multicolor, SIMUNA_BEAD_DEFAULTS.multicolor);
  const redColor = colorString(p.redColor, SIMUNA_BEAD_DEFAULTS.redColor);
  const redTint = p.redColor !== undefined && p.redColor !== null && p.redColor !== '';
  const beadSize = num(p.beadSize, SIMUNA_BEAD_DEFAULTS.beadSize, .25, 4);
  const drop = num(p.drop, SIMUNA_BEAD_DEFAULTS.drop, .2, 3);

  const rows = defaultRows();
  applyCustomRows(rows, p.strands ?? p.sequences ?? p.custom ?? p.design ?? p.beads);

  const root = new T.Group();
  root.name = 'SimunaBeads';
  const enabled = rows.filter(row => row.role === 'red' ? red : multicolor);
  const built = [];
  for (const row of enabled) {
    const strand = buildStrand(row, {beadSize, drop, redColor, redTint});
    if (!strand) continue;
    root.add(strand.group);
    built.push(strand.meta);
  }

  root.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(root);
  const shortGroups = built.filter(meta => meta.role === 'multicolor');
  const redGroups = built.filter(meta => meta.role === 'red');
  root.userData = {
    neckY:NECK_Y,
    chestZ:CHEST_Z,
    beadScale:MM,
    red,
    multicolor,
    redColor,
    beadSize,
    drop,
    shortMinY:shortGroups.length ? Math.min(...shortGroups.map(meta => meta.minY)) : null,
    redMinY:redGroups.map(meta => meta.minY),
    redMinYUpper:redGroups.find(meta => meta.layer === 0)?.minY ?? null,
    redMinYLower:redGroups.find(meta => meta.layer === 1)?.minY ?? null,
    lowestY:bounds.isEmpty() ? null : bounds.min.y,
    strands:built,
    bbox:bounds.isEmpty() ? null : {min:bounds.min.toArray(), max:bounds.max.toArray()},
  };
  const spans=root.children.map(suspendedSpan);
  root.userData.advance=(dt,turn=0,reset=false)=>{
    let moved=false;
    for(const span of spans)if(span(dt,turn,reset))moved=true;
    return moved;
  };
  return root;
}

export {SIMUNA_COLORS, SIMUNA_NECKLACE, SIMUNA_STRANDS};
export default buildSimunaBeads;
