import {readFileSync} from 'node:fs';
import {braidFamilies} from '../public/library/braid-catalog.js';
import {buildBraidAssembly} from '../public/library/braid-assembly.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {
  buildSimunaHead,
  normalizeSimunaHead,
  simunaHeadDefaults,
} from '../public/library/simuna-head.js';
import {
  SCALP_CENTER,
  scalpRadius,
} from '../public/library/scalp-surface.js';

const read = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

function allMeshes(group) {
  const out = [];
  group.traverse(node => {
    if (node.isMesh) out.push(node);
  });
  return out;
}

function assertFiniteGeometry(group) {
  const meshes = allMeshes(group);
  assert.ok(meshes.length >= 7, `expected a detailed group, got ${meshes.length} meshes`);
  for (const mesh of meshes) {
    const position = mesh.geometry.getAttribute('position');
    assert.ok(position && position.count > 0, `${mesh.name} has vertices`);
    for (let i = 0; i < position.count; i++) {
      assert.ok(
        Number.isFinite(position.getX(i))
        && Number.isFinite(position.getY(i))
        && Number.isFinite(position.getZ(i)),
        `${mesh.name} has a finite vertex`,
      );
    }
  }
}

function radial(point) {
  const rel = point.clone().sub(SCALP_CENTER);
  const r = rel.length();
  return {
    r,
    az: Math.atan2(rel.x, rel.z),
    el: Math.asin(T.MathUtils.clamp(rel.y / r, -1, 1)),
  };
}

test('defaults build a Head-local group with navy brocade crown, silver edge, ear points and a woven braid', () => {
  const model = buildSimunaHead();
  assert.equal(model.isGroup, true);
  assert.equal(model.name, 'SimunaHead');
  assert.deepEqual(model.position.toArray(), [0, 0, 0]);
  assert.deepEqual(model.scale.toArray(), [1, 1, 1]);
  assert.equal(model.userData.kind, 'simuna-head');
  assert.equal(model.userData.coordinateSpace, 'Head-local');
  assert.equal(model.userData.hat, true);
  assert.equal(model.userData.braid, true);

  assert.ok(model.getObjectByName('SimunaHat'));
  assert.ok(model.getObjectByName('SimunaCrown'));
  assert.ok(model.getObjectByName('SimunaCrownLining'));
  assert.ok(model.getObjectByName('SimunaSilverRim'));
  assert.ok(model.getObjectByName('SimunaCrownSeam'));
  assert.ok(model.getObjectByName('SimunaBow'));
  assert.ok(model.getObjectByName('SimunaBraid'));

  const names = [];
  model.traverse(node => names.push(node.name));
  assert.equal(names.some(name => /^(HairCap|LowBun\d*|_MeshInstance3D_8)$/.test(name)), false,
    'the builder must not include or hide the avatar original hair');
  assertFiniteGeometry(model);
});

test('hat and braid switches are independent and an empty group is still valid', () => {
  const braidOnly = buildSimunaHead({ hat: false });
  assert.equal(braidOnly.getObjectByName('SimunaHat'), undefined);
  assert.ok(braidOnly.getObjectByName('SimunaBraid'));
  assert.equal(braidOnly.userData.hat, false);
  assert.equal(braidOnly.userData.braid, true);

  const hatOnly = buildSimunaHead({ braid: false });
  assert.ok(hatOnly.getObjectByName('SimunaHat'));
  assert.equal(hatOnly.getObjectByName('SimunaBraid'), undefined);
  assert.equal(hatOnly.userData.hideOriginalBun, false);

  const empty = buildSimunaHead({ hat: false, braid: false });
  assert.equal(empty.name, 'SimunaHead');
  assert.equal(empty.children.length, 0);
  assert.deepEqual(allMeshes(empty), []);
});

test('colour arguments are normalized and reach the crown, satin and hair materials', () => {
  const model = buildSimunaHead({
    hatColor: '#123456',
    ribbonColor: '#ABCDEF',
    hairColor: '#654321',
  });
  const crown = model.getObjectByName('SimunaCrown');
  assert.equal(crown.material.userData.hatColor, '#123456');
  assert.equal(crown.material.color.getHexString(), '123456');
  assert.equal(crown.material.userData.weave, 'brocade');

  const ribbon = model.getObjectByName('SimunaRibbon');
  assert.equal(ribbon.material.userData.ribbonColor, '#abcdef');
  assert.equal(ribbon.material.color.getHexString(), 'abcdef');
  assert.equal(ribbon.material.isMeshPhysicalMaterial, true);
  assert.ok(ribbon.material.sheen > 0.5);
  assert.ok(ribbon.material.roughness < 0.5);

  const strand = model.getObjectByName('SimunaBraid');
  assert.equal(strand.userData.parameters.发色, '#654321');
  assert.deepEqual(strand.geometry.attributes.color.array,buildBraidAssembly(strand.userData.parameters).attributes.color.array);
  assert.equal(strand.material.vertexColors, true);

  const silver = model.getObjectByName('SimunaSilverRim').material;
  assert.ok(silver.metalness > 0.85);
  assert.ok(silver.roughness < 0.35);
  assert.equal(model.getObjectByName('SimunaCrownSeam').material,model.getObjectByName('SimunaCrown').material);
});

test('invalid colours and multipliers fall back or clamp instead of producing NaN geometry', () => {
  const normalized = normalizeSimunaHead({
    hatColor: 'navy',
    ribbonColor: '#12',
    hairColor: 'not-a-colour',
    ribbonLength: 0,
    braidLength: 99,
  });
  assert.equal(normalized.hatColor, simunaHeadDefaults.hatColor);
  assert.equal(normalized.ribbonColor, simunaHeadDefaults.ribbonColor);
  assert.equal(normalized.hairColor, simunaHeadDefaults.hairColor);
  assert.equal(normalized.ribbonLength, 0.35);
  assert.equal(normalized.braidLength, 1.9);
  assert.equal(normalized.hat, true);
  assert.equal(normalized.braid, true);

  const model = buildSimunaHead({
    hatColor: 'navy',
    ribbonColor: '#12',
    hairColor: 'not-a-colour',
    ribbonLength: 0,
    braidLength: 99,
  });
  assertFiniteGeometry(model);
  assert.equal(model.getObjectByName('SimunaCrown').material.userData.hatColor, simunaHeadDefaults.hatColor);
});

test('crown rides outside the HairCap surface and the silver brow line is gently arched', () => {
  const model = buildSimunaHead({ braid: false });
  const crown = model.getObjectByName('SimunaCrown');
  const position = crown.geometry.getAttribute('position');
  const point = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    const { r, az, el } = radial(point);
    assert.ok(
      r > scalpRadius(az, el) + 0.012,
      `crown vertex ${i} must stay clear of the hair/head surface`,
    );
  }

  const rim = model.getObjectByName('SimunaSilverRim');
  const rimPosition = rim.geometry.getAttribute('position');
  let centerSum = 0, centerCount = 0, sideSum = 0, sideCount = 0;
  for (let i = 0; i < rimPosition.count; i++) {
    point.fromBufferAttribute(rimPosition, i);
    if (point.z < 0.18) continue;
    if (Math.abs(point.x) < 0.03) {
      centerSum += point.y;
      centerCount++;
    } else if (Math.abs(point.x) > 0.07 && Math.abs(point.x) < 0.18) {
      sideSum += point.y;
      sideCount++;
    }
  }
  assert.ok(centerCount > 10 && sideCount > 10);
  const centerY = centerSum / centerCount;
  const sideY = sideSum / sideCount;
  assert.ok(centerY > 0.37 && centerY < 0.43, `front brow at ${centerY}`);
  assert.ok(centerY > sideY + 0.005, 'silver brow line arches gently upwards at the centre');

  const crownData = model.getObjectByName('SimunaHat').userData.crown;
  assert.ok(crownData.frontBrowY > 0.38);
  assert.ok(crownData.earTipY < crownData.frontBrowY - .12);
});

test('Pottmüts has an upright forehead and a roof sloping down towards the nape',()=>{
  const model=buildSimunaHead({braid:false});
  const pos=model.getObjectByName('SimunaCrown').geometry.attributes.position;
  const peak=(z,sign)=>{
    let y=0;
    for(let i=0;i<pos.count;i++){
      if(sign*(pos.getZ(i)-z)>0)y=Math.max(y,pos.getY(i));
    }
    return y;
  };
  assert.ok(peak(.24,1)>.70);
  assert.ok(peak(.18,1)>peak(-.22,-1)+.11);
  assert.ok(!model.getObjectByName('SimunaGoldEdge'));
});

test('Simuna uses the shared low three-strand plait, binding and nape geometry', () => {
  const preset=braidFamilies([]).find(f=>f.style==='single').variants.find(v=>v.id==='single-simuna');
  const mesh=buildSimunaHead({hat:false}).getObjectByName('SimunaBraid');
  assert.deepEqual(mesh.userData.parameters,preset.parameters);
  const paths=[];
  const g=buildBraidAssembly(preset.parameters,null,{onStrand:({samples})=>paths.push(samples.map(s=>s.position))});
  assert.equal(paths.length,3);
  const [{root,start,count}]=g.userData.hairMotionRanges;
  assert.ok(start>0 && start+count===g.attributes.position.count);
  assert.ok(Math.abs(root[1]-.052)<1e-5 && root[2]<-.25);
  assert.deepEqual(mesh.geometry.attributes.color.array,g.attributes.color.array);
  assert.deepEqual(mesh.geometry.index.array,g.index.array);
  assert.deepEqual(mesh.geometry.attributes.position.array.slice(0,start*3),g.attributes.position.array.slice(0,start*3));
  for(const line of paths){
    const xs=line.map(p=>p.x);
    assert.ok(Math.max(...xs)-Math.min(...xs)>.06);
    assert.ok(line.every(p=>p.z<-.20));
  }
  const crossings=paths[0].slice(1).filter((p,i)=>
    (p.x-paths[1][i+1].x)*(paths[0][i].x-paths[1][i].x)<0);
  assert.ok(crossings.length>=4);
  assert.equal(mesh.userData.tieT,.84);
  assert.ok(buildBraidAssembly({...preset.parameters,tie_style:'off'}).attributes.position.count<g.attributes.position.count);
});

test('the pre-migration Simuna reference retains all three paths, preview and portable mesh', () => {
  const snapshot=ext=>readFileSync(new URL('../public/assets/node-styles/snapshots/simuna-braid-v1.'+ext,import.meta.url));
  const {metrics,strands,parameters}=JSON.parse(snapshot('json'));
  assert.equal(parameters.coordinateSpace,'Head-local');
  assert.equal(metrics.turns,3);
  assert.equal(metrics.tieT,.84);
  assert.equal(strands.length,3);
  assert.ok(strands.every(s=>s.centerline.length>100));
  assert.equal(snapshot('webp').toString('ascii',8,12),'WEBP');
  const glb=snapshot('glb');
  assert.equal(glb.toString('ascii',0,4),'glTF');
  assert.equal(glb.readUInt32LE(8),glb.length);
  const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  assert.ok(doc.meshes.length>=3);
});

test('one continuous double-sided satin strip passes through the knot and both tails',()=>{
  const bow=buildSimunaHead({braid:false}).getObjectByName('SimunaBow');
  assert.ok(bow.position.z<-.3);
  assert.equal(bow.children.length,1);
  const ribbon=bow.getObjectByName('SimunaRibbon');
  const {geometry,userData}=ribbon;
  assert.ok(userData.width>.15&&userData.thickness>=.003);
  assert.ok(geometry.attributes.normal&&geometry.attributes.uv);
  const directed=new Set(), ids=geometry.index.array;
  const size=geometry.attributes.position.count;
  for(let i=0;i<ids.length;i+=3){
    for(let j=0;j<3;j++) directed.add(ids[i+j]*size+ids[i+(j+1)%3]);
  }
  assert.equal(directed.size,ids.length);
  for(const edge of directed)assert.ok(directed.has((edge%size)*size+Math.floor(edge/size)));
  const bounds=new T.Box3().setFromObject(bow);
  assert.ok(bounds.min.y<-.4&&bounds.min.y>-.56);
});

test('turns leave the knot fixed while the two tails lag, curl and settle',()=>{
  const head=buildSimunaHead();
  const ribbon=head.getObjectByName('SimunaRibbon');
  const {cols,tailRows}=ribbon.userData;
  const positions=ribbon.geometry.attributes.position.array,rest=positions.slice();
  const fixedStart=cols*2*3*tailRows;
  const span=(a,i)=>Math.hypot(...[0,1,2].map(k=>a[i+k]-a[i+k+cols*6]));
  // A bounded angular acceleration needs several substeps to move the tip.
  for(let i=0;i<5;i++)assert.ok(head.userData.advance(1/60,.05));
  assert.deepEqual(positions.slice(fixedStart,-fixedStart),rest.slice(fixedStart,-fixedStart));
  assert.ok(Math.abs(positions[0]-rest[0])>.02);
  assert.ok(Math.abs(positions.at(-3)-rest.at(-3))>.02);
  for(const i of [0,positions.length-cols*12])assert.ok(Math.abs(span(positions,i)-span(rest,i))<.001);
  for(let i=0;i<450;i++)head.userData.advance(1/60);
  assert.equal(head.userData.advance(1/60),false);
  assert.deepEqual(positions,rest);
});

test('ribbonLength and braidLength act as multipliers while hat geometry stays put', () => {
  const shortRibbon = buildSimunaHead({ braid: false, ribbonLength: 0.6 });
  const longRibbon = buildSimunaHead({ braid: false, ribbonLength: 1.5 });
  const shortRibbonBottom = new T.Box3().setFromObject(shortRibbon).min.y;
  const longRibbonBottom = new T.Box3().setFromObject(longRibbon).min.y;
  assert.ok(longRibbonBottom < shortRibbonBottom - 0.5);

  const shortBraid = buildSimunaHead({ hat: false, braidLength: 0.6 });
  const longBraid = buildSimunaHead({ hat: false, braidLength: 1.5 });
  const shortBraidBottom = new T.Box3().setFromObject(shortBraid).min.y;
  const longBraidBottom = new T.Box3().setFromObject(longBraid).min.y;
  assert.ok(longBraidBottom < shortBraidBottom - 0.4);
  assert.ok(longBraid.getObjectByName('SimunaBraid').userData.length
    > shortBraid.getObjectByName('SimunaBraid').userData.length);
});

test('build is deterministic and does not mutate the caller parameter object', () => {
  const input = { hatColor: '#010203', ribbonLength: 1.2 };
  const snapshot = structuredClone(input);
  const a = buildSimunaHead(input);
  const b = buildSimunaHead(input);
  assert.deepEqual(input, snapshot);
  assert.deepEqual(
    Array.from(a.getObjectByName('SimunaCrown').geometry.getAttribute('position').array),
    Array.from(b.getObjectByName('SimunaCrown').geometry.getAttribute('position').array),
  );
  const aStrand = a.getObjectByName('SimunaBraid').geometry.attributes.position.array;
  const bStrand = b.getObjectByName('SimunaBraid').geometry.attributes.position.array;
  assert.deepEqual(aStrand, bStrand);
});

test('string toggles, null input and numeric multipliers are tolerated', () => {
  const fallback = normalizeSimunaHead(null);
  assert.equal(fallback.hat, true);
  assert.equal(fallback.braid, true);

  assert.equal(normalizeSimunaHead({ hat: 'off', braid: 'off' }).hat, false);
  assert.equal(normalizeSimunaHead({ hat: 'on', braid: 'on' }).braid, true);
  assert.equal(normalizeSimunaHead({ hat: 'false' }).hat, false);
  assert.equal(normalizeSimunaHead({ ribbonLength: '1.2' }).ribbonLength, 1.2);
  assert.equal(normalizeSimunaHead({ braidLength: null }).braidLength, 1);

  const none = buildSimunaHead(null);
  assert.ok(none.getObjectByName('SimunaHat'));
  assert.ok(none.getObjectByName('SimunaBraid'));
});

test('colour helpers preserve the requested ribbon and crown tint metadata', () => {
  const model = buildSimunaHead({ hatColor: '#0a1b3d', ribbonColor: '#f4b8c8' });
  const crown = model.getObjectByName('SimunaCrown');
  const ribbon = model.getObjectByName('SimunaRibbon');
  assert.deepEqual(read(crown.material.userData.hatColor), { r: 10, g: 27, b: 61 });
  assert.deepEqual(read(ribbon.material.userData.ribbonColor), { r: 244, g: 184, b: 200 });
  assert.equal(crown.material.map, null, 'Node has no DOM canvas; geometry/material still works');
});

test('Simuna cloth and braid respond independently to the same turn at 30, 60 and 120 Hz', () => {
  const samples = [30, 60, 120].map(fps => {
    const head = buildSimunaHead();
    const vertices = name => head.getObjectByName(name).geometry.attributes.position.array;
    const ribbon = vertices('SimunaRibbon'), braid = vertices('SimunaBraid');
    const rest = ribbon.slice(), hair = braid.slice();
    for (let frame = 0; frame < fps * .3; frame++) head.userData.advance(1 / fps, 3 / fps);
    const tail = ribbon[0] - rest[0], tip = braid.at(-3) - hair.at(-3);
    assert.ok(tail > tip && tip > .02);
    assert.equal(braid[0], hair[0]);
    assert.ok(Math.abs(tail - (ribbon.at(-3) - rest.at(-3))) > .001);
    head.userData.advance(0, 0, true);
    assert.deepEqual(ribbon, rest);
    assert.deepEqual(braid, hair);
    return [tail, tip];
  });
  for (const sample of samples.slice(1)) {
    sample.forEach((value, i) => assert.ok(Math.abs(value - samples[0][i]) < 1e-5));
  }
});
