import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildSimunaBeads} from '../public/library/simuna-beads.js';
import {PRESETS,makePreset,minimumLength,parseStrand,strandDrawing} from '../public/experience/beads/model.js';

const ids = [
  'simuna-multicolor-1',
  'simuna-multicolor-2',
  'simuna-red-1',
  'simuna-red-2',
];

const boxOf = object => {
  object.updateMatrixWorld(true);
  return new T.Box3().setFromObject(object);
};
const close = (actual, expected, message, epsilon = 1e-5) =>
  assert.ok(Math.abs(actual - expected) <= epsilon, `${message}: ${actual} != ${expected}`);
const colorsOf = object => {
  const color = new T.Color(), result = [];
  object.traverse(child => {
    if (!child.isInstancedMesh) return;
    for (let i = 0; i < child.count; i++) {
      child.getColorAt(i, color);
      result.push('#' + color.getHexString());
    }
  });
  return result;
};
const bead = (color, size = 6, extra = {}) => ({shape:'round', material:'glass', color, size, ...extra});

test('Simuna beads build four visible strands at the specified neck and chest anchors', () => {
  const group = buildSimunaBeads();
  assert.ok(group.isGroup);
  assert.equal(group.name, 'SimunaBeads');
  assert.equal(group.children.length, 4);
  assert.deepEqual(group.children.map(child => child.name), [
    'SimunaMulticolor1',
    'SimunaMulticolor2',
    'SimunaRed1',
    'SimunaRed2',
  ]);
  assert.equal(group.userData.neckY, 1.949);
  assert.equal(group.userData.chestZ, .197);
  close(group.userData.shortMinY, 1.916, 'short strands must stop at the collarbone');
  const redMins = group.userData.redMinY.slice().sort((a, b) => a - b);
  close(redMins[0], 1.80, 'lower red strand');
  close(redMins[1], 1.84, 'upper red strand');

  const bounds = boxOf(group);
  close(bounds.min.y, 1.80, 'group lowest point');
  const red1 = group.getObjectByName('SimunaRed1');
  const red2 = group.getObjectByName('SimunaRed2');
  assert.ok(boxOf(red1).max.z > .18, 'the red strand should rest on the chest, not float');
  assert.ok(boxOf(red2).max.z > .18, 'the lower red strand should rest on the chest, not float');
  assert.ok(boxOf(red2).min.y < boxOf(red1).min.y);

  for (const child of group.children) {
    assert.ok(child.userData.beadCount > 0);
    assert.ok(child.visible);
    child.traverse(part => {
      if (!part.isInstancedMesh) return;
      assert.ok(part.visible);
      assert.ok(part.count > 0);
      assert.ok([...part.instanceMatrix.array].every(Number.isFinite));
    });
  }
});

test('red and multicolor switches and beadSize/drop multipliers are honoured', () => {
  const noRed = buildSimunaBeads({red:false});
  assert.equal(noRed.children.length, 2);
  assert.equal(noRed.userData.red, false);
  assert.equal(noRed.getObjectByName('SimunaRed1'), undefined);
  close(boxOf(noRed).min.y, 1.916, 'only multicolor rows remain');

  const noMulti = buildSimunaBeads({multicolor:false});
  assert.equal(noMulti.children.length, 2);
  assert.equal(noMulti.userData.multicolor, false);
  assert.equal(noMulti.getObjectByName('SimunaMulticolor1'), undefined);
  close(boxOf(noMulti).min.y, 1.80, 'red rows still hang to the chest');

  const none = buildSimunaBeads({red:false, multicolor:false});
  assert.equal(none.children.length, 0);
  assert.equal(none.userData.shortMinY, null);
  assert.deepEqual(none.userData.redMinY, []);
  assert.ok(boxOf(none).isEmpty());

  const tinted = buildSimunaBeads({redColor:'#123456'});
  const tintedMesh = tinted.getObjectByName('SimunaRed1').children.find(child => child.isInstancedMesh);
  assert.equal('#' + tintedMesh.material.color.getHexString(), '#123456');
  assert.equal(tintedMesh.material.userData.redColor, '#123456');
  assert.ok(colorsOf(tinted.getObjectByName('SimunaRed1')).every(color => color === '#ffffff'));

  const halfDrop = buildSimunaBeads({drop:.5});
  close(boxOf(halfDrop).min.y, 1.949 - (1.949 - 1.80) * .5, 'drop scales the red descent');
  close(halfDrop.userData.shortMinY, 1.949 - (1.949 - 1.916) * .5, 'drop scales the collar descent');

  const normal = buildSimunaBeads();
  const large = buildSimunaBeads({beadSize:1.5});
  const normalMesh = normal.getObjectByName('SimunaRed1').children.find(child => child.isInstancedMesh);
  const largeMesh = large.getObjectByName('SimunaRed1').children.find(child => child.isInstancedMesh);
  const normalScale = new T.Vector3().setFromMatrixScale(
    new T.Matrix4().fromArray(normalMesh.instanceMatrix.array.slice(0, 16)));
  const largeScale = new T.Vector3().setFromMatrixScale(
    new T.Matrix4().fromArray(largeMesh.instanceMatrix.array.slice(0, 16)));
  assert.ok(largeScale.x > normalScale.x * 1.4);
  close(boxOf(large).min.y, 1.80, 'beadSize must not detach the strand from its anchor');
});

test('editor-owned bead sequences can replace any Simuna row', () => {
  const flat = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff']
    .map((color, index) => bead(color, 5 + index * .2));
  const split = buildSimunaBeads({beads:flat});
  const multicolor = split.userData.strands.filter(strand => strand.role === 'multicolor');
  assert.equal(multicolor.reduce((sum, strand) => sum + strand.beadCount, 0), flat.length);
  const splitColors = [
    ...colorsOf(split.getObjectByName('SimunaMulticolor1')),
    ...colorsOf(split.getObjectByName('SimunaMulticolor2')),
  ];
  assert.deepEqual(new Set(splitColors), new Set(flat.map(item => item.color)));

  const oneRed = buildSimunaBeads({sequences:{'simuna-red-2':[bead('#00aacc', 9)]}});
  const red2 = oneRed.getObjectByName('SimunaRed2');
  assert.equal(red2.userData.beadCount, 1);
  assert.deepEqual(colorsOf(red2), ['#00aacc']);

  const oneRow = buildSimunaBeads({strands:[{id:'simuna-red-1', beads:[bead('#abcdef', 8), bead('#fedcba', 7)]}]});
  assert.equal(oneRow.getObjectByName('SimunaRed1').userData.beadCount, 2);
  assert.equal(oneRow.getObjectByName('SimunaRed2').userData.beadCount,
    makePreset('simuna-red-2').beads.length);
  assert.deepEqual(colorsOf(oneRow.getObjectByName('SimunaRed1')), ['#abcdef', '#fedcba']);

  const designed = buildSimunaBeads({design:{
    beads:[bead('#112233', 6)],
    layers:[{beads:[bead('#445566', 6)]}],
  }});
  assert.equal(designed.getObjectByName('SimunaMulticolor1').userData.beadCount, 1);
  assert.equal(designed.getObjectByName('SimunaMulticolor2').userData.beadCount, 1);
  assert.deepEqual(colorsOf(designed.getObjectByName('SimunaMulticolor1')), ['#112233']);
  assert.deepEqual(colorsOf(designed.getObjectByName('SimunaMulticolor2')), ['#445566']);
});

test('four Simuna presets join the bead editor without moving the Ainu examples', () => {
  assert.equal(PRESETS[3].id, 'ainu-necklace');
  assert.equal(PRESETS[4].id, 'ainu-bracelet');
  const presets = PRESETS.filter(item => item.id?.startsWith('simuna-'));
  assert.equal(presets.length, 4);
  assert.deepEqual(presets.map(item => item.id), ids);
  assert.ok(presets.every(item => item.name.startsWith('西穆纳')));

  for (const preset of presets) {
    const design = makePreset(preset.id);
    assert.equal(design.schema, 'ww-bead-strand');
    assert.equal(design.version, 1);
    assert.equal(design.mode, 'necklace');
    assert.equal(design.beads.length, preset.beads.length);
    assert.ok(design.length >= minimumLength(design.beads));
    assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(design))), design);
    const svg = strandDrawing(design, {environment:'flat'});
    assert.doesNotMatch(svg, /NaN|Infinity/);
  }

  const multicolorPresets = presets.filter(item => item.role === 'multicolor');
  const expectedColors = new Set(['#fff4e8', '#86243a', '#e89798', '#387c7e', '#374569']);
  for (const preset of multicolorPresets) {
    const colors = new Set(preset.beads.map(item => item.color));
    assert.deepEqual(colors, expectedColors);
  }

  const redPresets = presets.filter(item => item.role === 'red');
  assert.equal(redPresets.length, 2);
  for (const preset of redPresets) {
    assert.ok(preset.beads.every(item => {
      const color = new T.Color(item.color);
      return color.r > color.g && color.r > color.b && item.transmit >= .5;
    }));
  }
});

test('Simuna strands descend to the front, lag behind a turn and settle with fixed napes',()=>{
  const root=buildSimunaBeads();
  const samples=root.children.map(group=>{
    const mesh=group.children.find(c=>c.isInstancedMesh);
    const cord=group.children[0].geometry.attributes.position;
    const a=mesh.instanceMatrix.array;
    const back=16*Math.floor(mesh.count/2);
    assert.ok(a[back+13]>a[13]+.05);
    return {a,rest:a.slice(),back,cord,cordRest:cord.array.slice()};
  });
  assert.ok(root.userData.advance(1/60,.18));
  for(const {a,rest,back,cord,cordRest} of samples){
    assert.ok(a[12]<rest[12]);
    assert.equal(a[back+12],rest[back+12]);
    assert.ok(cord.array[0]<cordRest[0]);
  }
  for(let i=0;i<300;i++)root.userData.advance(1/60);
  assert.equal(root.userData.advance(1/60),false);
  for(const {a,rest} of samples)assert.deepEqual(a,rest);
});
