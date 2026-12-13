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
  assert.ok(meshes.length >= 8, `expected a detailed group, got ${meshes.length} meshes`);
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
  assert.ok(model.getObjectByName('SimunaGoldEdge'));
  assert.ok(model.getObjectByName('SimunaEarPointTipL'));
  assert.ok(model.getObjectByName('SimunaEarPointTipR'));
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

  const ribbon = model.getObjectByName('SimunaRibbonL');
  assert.equal(ribbon.material.userData.ribbonColor, '#abcdef');
  assert.equal(ribbon.material.color.getHexString(), 'abcdef');
  assert.equal(ribbon.material.isMeshPhysicalMaterial, true);
  assert.ok(ribbon.material.sheen > 0.5);
  assert.ok(ribbon.material.roughness < 0.5);

  const strand = model.getObjectByName('SimunaBraidStrand0');
  assert.equal(strand.material.userData.hairColor, '#654321');
  assert.equal(strand.material.color.getHexString(), '654321');
  assert.equal(strand.material.vertexColors, true);

  const silver = model.getObjectByName('SimunaSilverRim').material;
  assert.ok(silver.metalness > 0.85);
  assert.ok(silver.roughness < 0.35);
  const gold = model.getObjectByName('SimunaGoldEdge').material;
  assert.ok(gold.metalness > 0.7);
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
  assert.ok(crownData.earPeakY > crownData.frontBrowY + 0.10);
});

test('two pointed corners sit above the ears, with silver finials on both sides', () => {
  const model = buildSimunaHead({ braid: false });
  const crownPosition = model.getObjectByName('SimunaCrown').geometry.getAttribute('position');
  const point = new T.Vector3();
  let leftPeak = 0, rightPeak = 0;
  for (let i = 0; i < crownPosition.count; i++) {
    point.fromBufferAttribute(crownPosition, i);
    if (point.x < -0.15) leftPeak = Math.max(leftPeak, point.y);
    if (point.x > 0.15) rightPeak = Math.max(rightPeak, point.y);
  }
  assert.ok(leftPeak > 0.5, `left ear point at ${leftPeak}`);
  assert.ok(rightPeak > 0.5, `right ear point at ${rightPeak}`);
  assert.ok(Math.abs(leftPeak - rightPeak) < 0.002, 'the pair of points is symmetric');

  const tipL = model.getObjectByName('SimunaEarPointTipL');
  const tipR = model.getObjectByName('SimunaEarPointTipR');
  assert.ok(tipL.position.y > 0.5 && tipR.position.y > 0.5);
  assert.ok(tipL.position.x < -0.18 && tipR.position.x > 0.18);
});

test('single plait is three interlaced strands with real crossing amplitude and a tie', () => {
  const model = buildSimunaHead({ hat: false });
  const strands = [0, 1, 2].map(index => model.getObjectByName(`SimunaBraidStrand${index}`));
  for (const strand of strands) {
    assert.ok(strand, 'three strands exist');
    assert.ok(strand.geometry.index.count > 2000);
    assert.ok(strand.geometry.getAttribute('uv'));
    assert.ok(strand.userData.centerline.length >= 100);
  }

  const n = strands[0].userData.centerline.length;
  let maxSpread = 0;
  for (let k = 0; k < n; k++) {
    const xs = strands.map(strand => strand.userData.centerline[k][0]);
    maxSpread = Math.max(maxSpread, Math.max(...xs) - Math.min(...xs));
  }
  assert.ok(maxSpread > 0.035, `strands must weave across the plait centre, spread ${maxSpread}`);

  const first = strands.map(strand => strand.userData.centerline[40]);
  assert.notDeepEqual(first[0], first[1]);
  assert.notDeepEqual(first[1], first[2]);

  const allX = strands.flatMap(strand => strand.userData.centerline.map(p => p[0]));
  assert.ok(Math.max(...allX) - Math.min(...allX) > 0.07, 'plait has visible width');
  const braid = model.getObjectByName('SimunaBraid');
  assert.ok(braid.userData.turns >= 6);
  assert.equal(braid.userData.strands, 3);
  assert.ok(model.getObjectByName('SimunaBraidTie'));
  assert.ok(model.getObjectByName('SimunaBraidRoot'));
  assert.ok(model.getObjectByName('SimunaBraidGather'));
});

test('braid starts at the nape clear of the skull and hangs behind the body', () => {
  const model = buildSimunaHead({ hat: false });
  const strands = [0, 1, 2].map(index => model.getObjectByName(`SimunaBraidStrand${index}`));
  const point = new T.Vector3();
  for (const strand of strands) {
    const first = strand.userData.centerline[0];
    assert.ok(first[1] > 0.1, 'braid root sits at the nape');
    assert.ok(first[2] < -0.30, 'braid root sits behind the head');
    for (const [x, y, z] of strand.userData.centerline) {
      if (y > 0.08) {
        point.set(x, y, z);
        const { r, az, el } = radial(point);
        assert.ok(r > scalpRadius(az, el) + 0.01, 'braid root clears the HairCap');
      }
      if (y < -0.05) assert.ok(z < -0.26, 'braid hangs behind the back');
    }
  }
});

test('two wide satin ribbons reach the waist, have thickness, UVs and V-notched ends', () => {
  const model = buildSimunaHead({ braid: false });
  const bow = model.getObjectByName('SimunaBow');
  assert.ok(bow.position.z < -0.3, 'bow is fixed behind the crown');

  for (const side of ['L', 'R']) {
    const ribbon = model.getObjectByName(`SimunaRibbon${side}`);
    assert.ok(ribbon);
    assert.ok(ribbon.userData.width >= 0.05, 'wide ribbon');
    assert.ok(ribbon.userData.thickness >= 0.003, 'solid satin thickness');
    assert.ok(ribbon.userData.notch > 0.01, 'swallow-tail cut');
    assert.ok(ribbon.geometry.index.count > 1200);
    assert.ok(ribbon.geometry.getAttribute('uv'));
    assert.ok(ribbon.geometry.getAttribute('normal'));
    assert.equal(ribbon.material.isMeshPhysicalMaterial, true);

    const loop = model.getObjectByName(`SimunaBowLoop${side}`);
    assert.ok(loop);
    assert.equal(loop.userData.closed, true);
    assert.ok(loop.geometry.index.count > 1000);
    assert.ok(loop.userData.width >= 0.04);
  }

  assert.ok(model.getObjectByName('SimunaBowKnot'));
  assert.ok(model.getObjectByName('SimunaBowPin'));
  assert.ok(model.getObjectByName('SimunaRibbonHemL'));
  assert.ok(model.getObjectByName('SimunaRibbonHemR'));

  const bounds = new T.Box3().setFromObject(model);
  assert.ok(bounds.min.y < -0.40 && bounds.min.y > -0.56,
    `default ribbons reach the waist (${bounds.min.y})`);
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
  const aStrand = a.getObjectByName('SimunaBraidStrand1').userData.centerline;
  const bStrand = b.getObjectByName('SimunaBraidStrand1').userData.centerline;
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
  const ribbon = model.getObjectByName('SimunaRibbonR');
  assert.deepEqual(read(crown.material.userData.hatColor), { r: 10, g: 27, b: 61 });
  assert.deepEqual(read(ribbon.material.userData.ribbonColor), { r: 244, g: 184, b: 200 });
  assert.equal(crown.material.map, null, 'Node has no DOM canvas; geometry/material still works');
});
