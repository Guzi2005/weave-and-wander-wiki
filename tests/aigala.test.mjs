import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  AIGALA_PRESETS,
  AIGALA_SCHEMA,
  CUT_YARN_SAMPLES,
  cutYarnProfile,
  YARN_SAMPLES,
  computeAigalaLayout,
  defaultAigala,
  eyeWinding,
  eyeWindingPlan,
  hangingCord,
  minCordBead,
  exportAigalaSvg,
  makeAigalaPreset,
  parseAigala,
  randomDesign,
  pompomSvg,
} from '../public/experience/aigala/model.js';
import { placeNode, structureView } from '../public/experience/aigala/structure.js';
import { bandDrawing, moveBand } from '../public/experience/aigala/bands.js';
import { createAigalaPhysics } from '../public/experience/aigala/physics.js';
import { applyAigalaPhysics, buildAigalaMesh, buildPompomObject, exportAigalaGLB } from '../public/experience/aigala/mesh.js';
import { detectPinchHold, resolveArTarget, trackNecklacePose } from '../public/experience/aigala/try-on/tracker.js';
import { showSuspension } from '../public/experience/aigala/try-on/ar-stage.js';
import { workThumbnail } from '../public/experience/work-thumbnails.js';
import { createAssetPreview, assetHref } from '../public/library/asset-preview.js';
import { tabSections } from '../public/library/navigation-sections.js';

function assertFiniteMesh(group, minMeshes = 3) {
  let count = 0;
  group.traverse(node => {
    if (!node.isMesh) return;
    count++;
    const pos = node.geometry.getAttribute('position');
    assert.ok(pos && pos.count > 0, `${node.name} has vertices`);
    for (let i = 0; i < pos.count; i++) {
      assert.ok(
        Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)),
        `${node.name} finite vertex`,
      );
    }
  });
  assert.ok(count >= minMeshes, `expected >= ${minMeshes} meshes, got ${count}`);
}

test('6 套德昂族爱情之眼预设往返校验、边界夹紧与 SVG/缩略图导出', () => {
  assert.equal(AIGALA_PRESETS.length, 6);
  for (let i = 0; i < AIGALA_PRESETS.length; i++) {
    const raw = makeAigalaPreset(i);
    const parsed = parseAigala(raw);
    assert.equal(parsed.schema, AIGALA_SCHEMA);
    assert.deepEqual(parsed, raw);

    const layout = computeAigalaLayout(parsed);
    assert.ok(layout.totalHeightCm > 15 && Number.isFinite(layout.totalHeightCm));
    assert.ok(layout.nodeCount >= 4);

    const svg = exportAigalaSvg(parsed);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.doesNotMatch(svg, /NaN|undefined/);

    const thumb = workThumbnail({ kind: 'drawing', payload: parsed });
    assert.match(thumb, /^<span class="xp-work-thumb"><img/);
  }

  assert.throws(() => parseAigala(null), /JSON 对象/);
  assert.throws(() => parseAigala({ schema: 'other', version: 1 }), /schema/);
  assert.throws(() => parseAigala({ ...defaultAigala(), eye: { ...defaultAigala().eye, rings: [{ color: '#ff0000', turns: 1 }] } }), /2 至 10/);
  assert.throws(() => parseAigala({ ...defaultAigala(), tails: { branches: [{}, {}, {}, {}] } }), /最多支持 3 条/);

  const clamped = parseAigala({
    ...defaultAigala(),
    eye: { ...defaultAigala().eye, arms: 99, size: 999, aspect: 0.1 },
    pompoms: { ...defaultAigala().pompoms, radius: 50 },
  });
  assert.equal(clamped.eye.arms, 4);
  assert.equal(clamped.eye.size, 11);
  assert.equal(clamped.eye.aspect, 0.72);
  assert.equal(clamped.pompoms.radius, 2.6);

  // Verify SVG branch coordinates stay below main eye bottom (never overlap eye center)
  // and twin branch anchors stay tucked inside the bottom pompom radius
  const classicLayout = computeAigalaLayout(defaultAigala());
  assert.equal(classicLayout.branches.length, 2);
  for (const b of classicLayout.branches) {
    assert.ok(Math.abs(b.anchorLocal[0]) < defaultAigala().pompoms.radius * 0.01, 'branch anchor tucked within bottom pompom');
    assert.ok(b.particles[1].worldInit[1] < classicLayout.eyeCenterY + classicLayout.eyeBottomLocalM * 0.8);
  }
  const classicSvg = exportAigalaSvg(defaultAigala());
  const minBeadY = Math.min(...[...classicSvg.matchAll(/<ellipse[^>]*cy="([^"]+)"/g)].map(m => Number(m[1])));
  const eyeCenterSvgY = -classicLayout.eyeCenterY / classicLayout.cmToM;
  assert.ok(minBeadY > eyeCenterSvgY + classicLayout.ryCm, `beads cy (${minBeadY}) should be below main eye bottom (${eyeCenterSvgY + classicLayout.ryCm})`);
});

test('彩线沿每根竹签绕足一周，逐圈外移，在背面起收线，换色处共用截面', () => {
  for (const arms of [4, 6, 8]) {
    const design = defaultAigala();
    const eye = { ...design.eye, arms, aspect: 1.16 };
    const { poles, runs, finish, radius } = eyeWinding(eye);
    const { turns } = eyeWindingPlan(eye);
    assert.equal(runs.length, turns * arms);
    const angles = Array(arms).fill(0), stations = Array(arms).fill(0);
    for (const [i, run] of [...runs, { arm: 0, wrap: finish }].entries()) {
      const { arm, wrap, span } = run, pole = poles[arm];
      assert.equal(arm, i % arms);
      const station = wrap[0][0] * pole.x + wrap[0][1] * pole.y;
      assert.ok(station > stations[arm] && station < pole.length);
      stations[arm] = station;
      let previous;
      for (const [x, y, z] of wrap) {
        const across = x * pole.y - y * pole.x, depth = z - pole.z;
        assert.ok(Math.hypot(across, depth) >= eye.stickRadius + radius - 1e-8);
        const a = Math.atan2(across, depth);
        if (previous !== undefined) angles[arm] += Math.atan2(Math.sin(a - previous), Math.cos(a - previous));
        previous = a;
      }
      if (span) {
        assert.deepEqual(span[0], wrap.at(-1));
        const next = runs[i + 1]?.wrap[0] ?? finish[0];
        assert.ok(span.at(-1).every((v, j) => Math.abs(v - next[j]) < 1e-8));
        const fraction = (point, p) => (point[0] * p.x + point[1] * p.y) / p.length;
        assert.ok(Math.abs(fraction(span[0], pole) - fraction(next, poles[(arm + 1) % arms])) < 1e-8,
          '同一匝正面的各边在相同位置转角');
      }
    }
    assert.ok(angles.every(a => Math.abs(a / (2 * Math.PI) - turns) < 1e-8));
    assert.ok(runs[0].wrap[0][2] < poles[0].z && finish.at(-1)[2] < poles[0].z);
    const built = buildAigalaMesh({ ...design, eye });
    for (let i = 1; i < eye.rings.length; i++) {
      const section = k => built.root.getObjectByName('MainEyeRing' + k).geometry.attributes.position.array;
      assert.deepEqual(section(i - 1).slice(-27), section(i).slice(0, 27));
    }
    built.dispose();
    assert.doesNotMatch(exportAigalaSvg({ ...design, eye }), /<polygon/);
  }
});

test('毛线直径和密度控制实际匝数，旧配方保留色带比例和单面绕法', () => {
  const d = defaultAigala();
  assert.deepEqual(eyeWindingPlan(AIGALA_PRESETS[0].design.eye), eyeWindingPlan(d.eye));
  const { radius, turns, bandTurns } = eyeWindingPlan(d.eye);
  assert.equal(radius, .065);
  assert.equal(turns, 31);
  assert.deepEqual(bandTurns, [5, 8, 8, 5, 5]);
  assert.equal(d.eye.doubleSided, false);
  const loose = eyeWindingPlan({ ...d.eye, density: 70 });
  assert.equal(loose.radius, radius);
  assert.ok(loose.turns < turns);
  const thin = eyeWindingPlan({ ...d.eye, yarnDiameter: .8 });
  assert.ok(thin.radius < radius && thin.turns > turns);
  const small = eyeWindingPlan({ ...d.eye, size: 3, yarnDiameter: 3.4, density: 50 });
  assert.ok(small.bandTurns.every(n => n >= 1));
  assert.equal(small.turns, small.bandTurns.reduce((a,b) => a+b, 0));
});

test('毛线样本可回读，绒毛沿绕线与绑结分布且只封闭自由线头', () => {
  const d = defaultAigala();
  for (const sample of Object.values(YARN_SAMPLES)) {
    Object.assign(d.eye, sample);
    assert.deepEqual(parseAigala(JSON.parse(JSON.stringify(d))), d);
  }
  Object.assign(d.eye, YARN_SAMPLES['长绒']);
  const long = buildAigalaMesh(d);
  const mesh = name => long.root.getObjectByName('MainEye' + name);
  assert.ok(mesh('Fuzz0') && mesh('KnotFuzz0'));
  const capIndices = geo => geo.index.count - (geo.attributes.position.count / 9 - 1) * 48;
  assert.equal(capIndices(mesh('CenterKnot').children[0].geometry), 36);
  assert.equal(capIndices(mesh('Ring0').geometry), 18);
  assert.equal(capIndices(mesh('Ring1').geometry), 0);
  assert.equal(capIndices(mesh('Ring' + (d.eye.rings.length - 1)).geometry), 18);
  Object.assign(d.eye, { fuzzDensity: 0, texture: 0, softness: 0 });
  const bare = buildAigalaMesh(d);
  assert.equal(bare.root.getObjectByName('MainEyeFuzz0'), undefined);
  assert.equal(bare.root.getObjectByName('MainEyeKnotFuzz0'), undefined);
  const ring = bare.root.getObjectByName('MainEyeRing0');
  assert.equal(ring.material.normalScale.x, 0);
  assert.notDeepEqual(ring.geometry.attributes.position.array, mesh('Ring0').geometry.attributes.position.array);
  long.dispose();
  bare.dispose();
});

test('节点复制深拷贝配色，同股排序可同步，跨股移动独立并移除空股', () => {
  const d = defaultAigala();
  const t = d.tails, [a, b] = t.branches;
  assert.deepEqual(placeNode(t, 0, 0, 0, 1, true), [0, 1]);
  assert.deepEqual(a.nodes, b.nodes);
  assert.notEqual(a.nodes[0].colors, a.nodes[1].colors);
  assert.notEqual(a.nodes[1].colors, b.nodes[1].colors);
  assert.deepEqual(placeNode(t, 0, 0, 0, 3), [0, 2]);
  assert.equal(b.nodes[1].type, 'pompom');
  assert.equal(placeNode(t, 0, 0, 0, 1), null);
  assert.deepEqual(placeNode(t, 0, 2, 1, 0), [1, 0]);
  assert.equal(t.symmetric, false);
  assert.deepEqual([a.nodes.length, b.nodes.length], [3, 5]);
  t.corners = true;
  const [left, right] = computeAigalaLayout(d).branches;
  assert.ok(left.anchorLocal[0] < -.02 && right.anchorLocal[0] > .02);
  assert.equal(right.particles[right.attachments[3].startParticle].kind, 'exit');
  assert.deepEqual(parseAigala(JSON.parse(JSON.stringify(d))), d);
  for (let i = 0; i < 3; i++) assert.ok(placeNode(t, 0, 0, 1, 0));
  assert.equal(t.branches.length, 1);
  assert.equal(placeNode(t, 0, 0, 0, 1, true), null);
  assert.equal(t.branches[0].nodes.length, 8);
});

test('结构图按挂点连接图纸，节点可访问名称不占据绘图区域', () => {
  for (const preset of AIGALA_PRESETS) {
    const d = makeAigalaPreset(preset.id);
    const html = structureView(d, 0, 0, false);
    assert.match(html, /class="ag-links"/);
    assert.doesNotMatch(html, /NaN|undefined|>串珠段<|>绒球<|>流苏</);
    assert.equal([...html.matchAll(/data-ag-sel-node=/g)].length, d.tails.branches.flatMap(b => b.nodes).length);
    if (d.tails.branches.length > 1) {
      d.tails.corners = true;
      assert.notEqual(structureView(d, 0, 0, false), html);
    }
  }
});

test('整支拖动保留后代顺序，拒绝放入自身或超出目标股上限', () => {
  const {tails} = defaultAigala();
  const [left,right] = tails.branches;
  const suffix = left.nodes.slice(1);
  assert.equal(placeNode(tails,0,1,0,2,false,true),null);
  assert.deepEqual(placeNode(tails,0,1,1,1,false,true),[1,1]);
  assert.deepEqual(right.nodes.slice(1,3),suffix);
  assert.equal(left.nodes.length,1);
  assert.equal(tails.symmetric,false);
  while (right.nodes.length<8) right.nodes.push(structuredClone(right.nodes[0]));
  const before=structuredClone(tails);
  assert.equal(placeNode(tails,0,0,1,0,false,true),null);
  assert.deepEqual(tails,before);
  assert.deepEqual(placeNode(tails,1,6,0,0,false,true),[0,0]);
  assert.deepEqual(left.nodes.slice(0,2),before.branches[1].nodes.slice(6));
});

test('常驻图纸支持逐角选取，独立导出不带编辑控件', () => {
  const d=defaultAigala();
  d.eye.arms=8;
  d.pompoms.colorMode='custom';
  d.pompoms.colors=Array(8).fill('#ffffff');
  d.pompoms.colors[7]='#123456';
  const html=structureView(d,0,0,false,'pompoms',7);
  assert.match(html,/data-corner="7" aria-pressed="true"/);
  assert.equal(html.match(/aria-pressed="true"/g).length,1);
  assert.equal(parseAigala(d).pompoms.colors[7],'#123456');
  assert.doesNotMatch(exportAigalaSvg(d),/data-ag-|role="button"/);
});

test('十圈含同色窄带仍逐圈挖空，跨位排序连同宽度移动并保留双层骨架', () => {
  const eye=defaultAigala().eye;
  eye.rings=Array.from({length:10},(_,i)=>({color:i===1?'#fafafa':'#153780',turns:i===1?8:1}));
  for(const arms of [4,6,8]){
    const svg=bandDrawing({...eye,arms,doubleLayer:true},1);
    assert.equal(svg.match(/fill-rule="evenodd"/g).length,20);
    assert.equal(svg.match(/data-ag-band="\d+" d="[^"]+ZM/g).length,18);
    assert.doesNotMatch(svg,/NaN|undefined/);
    for(let i=0;i<10;i++)assert.equal(svg.split(`data-ag-band="${i}"`).length,3);
  }
  const moved=moveBand(eye.rings,1,9);
  assert.equal(moved[9].turns,8);
  assert.equal(moved[9].color,'#fafafa');
  assert.deepEqual(moveBand(moved,9,1),eye.rings);
});

test('连续随机结构和组合能增减下方绒球，保留对称、非空分支和末端流苏', () => {
  const count=b=>b.nodes.filter(n=>n.type==='pompom').length;
  for(const action of ['random-structure','random-both']){
    let d=defaultAigala();
    d.tails.symmetric=true;
    const branch=d.tails.branches[0],ball=branch.nodes.find(n=>n.type==='pompom');
    branch.nodes=[ball,ball,ball,{type:'tassel'}];
    for(const [r,n] of [[0,0],[.99,3],[.4,1],[.65,2],[.1,0]]){
      d=parseAigala(randomDesign(d,action,()=>r));
      for(const b of d.tails.branches){
        assert.equal(count(b),n);
        assert.equal(b.nodes.at(-1).type,'tassel');
        assert.deepEqual(b,d.tails.branches[0]);
      }
    }
    d.tails.branches=[{nodes:[ball]}];
    assert.equal(count(parseAigala(randomDesign(d,action,()=>0)).tails.branches[0]),1);
  }
});

test('随机结构、配色和组合互相独立，不更改原图纸', () => {
  for (const p of AIGALA_PRESETS) {
    const d=makeAigalaPreset(p.id);
    const palette=randomDesign(d,'randomize',()=>.42);
    const shape=randomDesign(d,'random-structure',()=>.42);
    const both=randomDesign(d,'random-both',()=>.42);
    assert.deepEqual(d,makeAigalaPreset(p.id));
    assert.notEqual(shape.eye.rings.length,d.eye.rings.length);
    assert.ok(shape.eye.rings.every(b=>d.eye.rings.some(r=>r.color===b.color)));
    assert.equal(shape.eye.stickRadius,both.eye.stickRadius);
    assert.equal(palette.eye.stickRadius,d.eye.stickRadius);
    assert.notEqual(shape.eye.arms,d.eye.arms);
    assert.equal(palette.eye.arms,d.eye.arms);
    assert.notDeepEqual(palette.eye.rings,d.eye.rings);
    const widths = v => v.eye.rings.map(r=>r.turns);
    assert.deepEqual(widths(palette),widths(d));
    assert.deepEqual(widths(both),widths(shape));
    assert.notDeepEqual(both.eye.rings,shape.eye.rings);
    assert.ok(new Set(both.eye.rings.map(r=>r.color)).size>1);
    assert.equal(both.eye.arms,shape.eye.arms);
    for (const v of [shape,palette,both]) assert.doesNotThrow(()=>parseAigala(v));
  }
});

test('结构和组合连续重抽色带数量与宽度，竹签直径中位数为 1.6 毫米', () => {
  for (const action of ['random-structure','random-both']) {
    let d=defaultAigala();
    for (const band of d.eye.rings) band.color='#123456';
    const radii=[],widths=new Set();
    for (let i=0;i<99;i++) {
      const old=d.eye.rings.length;
      d=parseAigala(randomDesign(d,action,()=>(i+.5)/99));
      assert.notEqual(d.eye.rings.length,old);
      if(action==='random-both') assert.ok(new Set(d.eye.rings.map(r=>r.color)).size>=4);
      else assert.ok(d.eye.rings.every(r=>r.color==='#123456'));
      radii.push(d.eye.stickRadius);
      for (const r of d.eye.rings) widths.add(r.turns);
    }
    assert.ok(widths.size>=5);
    assert.equal(radii.sort((a,b)=>a-b)[49]*20,1.6);
  }
});

test('毛线捆剪的图纸和网格均没有芯球，角球和分支的线径可从 0.3 调至 5.5 mm', () => {
  const d = defaultAigala();
  const counts = [];
  for (const yarnThickness of [.03, .06, .12, .55]) {
    for (const p of [d.pompoms, d.tails.branches[0].nodes[1]]) {
      Object.assign(p, { style: 'yarn', yarnThickness });
      const svg = pompomSvg(0, 0, p.radius, '#b31313', p);
      assert.doesNotMatch(svg, /circle|ellipse|NaN/);
      assert.match(svg, /<path/);
    }
    assert.deepEqual(parseAigala(JSON.parse(JSON.stringify(d))), d);
    const ball = buildPompomObject(.015, '#b31313', .55, 'yarn', 2, 'Ball', yarnThickness / 100);
    assert.deepEqual(ball.children.map(m => m.name), ['BallTufts']);
    counts.push(ball.children[0].geometry.userData.tuftCount);
  }
  assert.ok(counts.every((n,i) => !i || n < counts[i-1]));
});

test('捆剪角球与分支保存极细线和零蓬松度，粗线按覆盖面积减束', () => {
  const design = defaultAigala();
  for (const pom of [design.pompoms, design.tails.branches[0].nodes[1]]) {
    Object.assign(pom, {style:'yarn', yarnThickness:.01, density:.01, fluff:0});
  }
  assert.deepEqual(parseAigala(JSON.parse(JSON.stringify(design))), design);
  const classic = CUT_YARN_SAMPLES['经典捆剪'];
  const profile = cutYarnProfile(1.5, classic.yarnThickness, classic.density, classic.fluff);
  assert.ok(Math.abs(profile.count - 180) < 10);
  assert.ok(cutYarnProfile(1.5, .32, classic.density).count < profile.count);
  assert.equal(cutYarnProfile(1.5, .01, .01, 0).trim, 0);
});

test('经典柔绒保留柔边，捆剪毛束数量随密度增加', () => {
  const make = (style, density) => buildPompomObject(.015, '#d92832', .55, style, 2, 'Ball', .0024, { density });
  assert.ok(make('velvet', .5).getObjectByName('BallHalo'));
  assert.ok(make('flocked', .5).getObjectByName('BallPile').material.alphaMap);
  const count = density => make('yarn', density).getObjectByName('BallTufts').geometry.userData.tuftCount;
  assert.ok(count(.78) > 500 && count(1) > count(.78) && count(.78) > count(.15));
});

test('双面绕线在同一副骨架交替换面，每一匝两面的各边均连续且同色', () => {
  for (const arms of [4, 6, 8]) {
    const d = defaultAigala();
    Object.assign(d.eye, { arms, doubleSided: true, yarnDiameter: 1.5, density: 108, aspect: 1.13 });
    assert.deepEqual(parseAigala(JSON.parse(JSON.stringify(d))), d);
    const { runs, poles, finish, bandTurns } = eyeWinding(d.eye);
    const { turns } = eyeWindingPlan(d.eye);
    assert.equal(runs.length, turns * arms * 2);
    for (const [i, run] of runs.entries()) {
      const p = poles[run.arm], a = run.span[0];
      assert.equal(run.back, a[2] < p.z);
      assert.deepEqual(a, run.wrap.at(-1));
      const next = runs[i + 1]?.wrap[0] ?? finish[0];
      assert.ok(run.span.at(-1).every((v, j) => Math.abs(v - next[j]) < 1e-8));
      if (i % (2 * arms) >= arms) continue;
      const other = runs[i + arms];
      assert.equal(run.arm, other.arm);
      assert.equal(run.band, other.band);
      assert.notEqual(run.back, other.back);
      assert.ok(run.span.every(([x,y], k) => Math.hypot(x - other.span[k][0], y - other.span[k][1]) < 1e-8));
    }
    const built = buildAigalaMesh(d);
    const core = built.root.getObjectByName('MainEye');
    assert.equal(core.children.length, 1);
    assert.equal(core.children[0].children.filter(m => m.name.startsWith('MainEyeStick')).length, arms / 2);
    assert.equal(core.getObjectByName('MainEyeRing0').geometry.userData.strandCount, bandTurns[0]);
    built.dispose();
    assert.doesNotMatch(exportAigalaSvg(d), /NaN|undefined/);
  }
});

test('试戴切换项链和手持时同步隐藏、恢复整条编绳或双股串珠绳', () => {
  for (const style of ['braided', 'beaded']) {
    const design = defaultAigala();
    Object.assign(design.cord, { style, beadCount: 5 });
    const { rig, dispose } = buildAigalaMesh(design);
    const parts = style === 'braided' ? [rig.braid] : [rig.topCordLeft, rig.topCordRight, ...rig.topCordBeads];
    for (const visible of [true, false, true]) {
      showSuspension(rig, visible);
      assert.equal(rig.anchorGroup.visible, visible);
      for (const part of parts) assert.equal(part.mesh.visible, visible);
    }
    dispose();
  }
});

test('挂绳默认直接折回，选配铜环时穿环，串珠留距并按绳长限量', () => {
  const d = defaultAigala();
  const bare = buildAigalaMesh(d);
  assert.equal(bare.root.getObjectByName('SuspensionRing'), undefined);
  assert.ok(bare.root.getObjectByName('CordFold'));
  bare.dispose();
  Object.assign(d.cord, { ring: true, style: 'beaded', beadShape: 'bicone', beadMaterial: 'gold',
    beadSize: .5, beadGap: .22, beadCount: 16, length: 6 });
  assert.deepEqual(parseAigala(JSON.parse(JSON.stringify(d))), d);
  const { root, rig, dispose } = buildAigalaMesh(d);
  const { beads, start } = rig.layout.suspension;
  assert.ok(beads.length > 1 && beads.length < d.cord.beadCount);
  assert.ok(Math.abs((beads[1] - beads[0]) * (d.cord.length - start) - .8) < 1e-8);
  assert.equal(rig.topCordBeads.length, 2 * beads.length);
  const ring = root.getObjectByName('SuspensionRing');
  const bottom = ring.position.y - ring.geometry.parameters.radius;
  for (const [i, tube] of [rig.topCordLeft, rig.topCordRight].entries()) {
    const pos = tube.mesh.geometry.attributes.position;
    assert.ok(Math.abs(pos.getY(0) - bottom) < .002);
    assert.ok(pos.getZ(0) * (i ? -1 : 1) > 0);
  }
  assert.match(exportAigalaSvg(d), /#bb894c/);
  dispose();
});

test('植绒长短、密度、毛色及下垂串珠的珠距和串线可独立回读', () => {
  const d = defaultAigala();
  const [bead, pom] = d.tails.branches[0].nodes;
  Object.assign(pom, { pileLength: 1.8, density: .96, mottling: .7, color: '#090810' });
  Object.assign(bead, { spacing: .37, threadColor: '#ada731', threadSize: .18, shape: 'disc', material: 'pearl' });
  assert.deepEqual(parseAigala(JSON.parse(JSON.stringify(d))), d);
  const att = computeAigalaLayout(d).branches[0].attachments[0];
  const [a, b] = att.beadPositions;
  const pitch = (b.t - a.t) * (att.startY - att.endY) * 100;
  assert.ok(Math.abs(pitch - bead.size * .42 - bead.spacing) < 1e-8);
  assert.match(exportAigalaSvg(d), /stroke="#ada731" stroke-width="0.18"/);
  const sample = settings => buildPompomObject(.015, pom.color, .5, 'flocked', 11, 'Test', .002, settings).getObjectByName('TestPile');
  const dense = sample(pom), sparse = sample({ ...pom, density: .1 });
  assert.equal(dense.material.color.getHexString(), '090810');
  assert.ok(dense.geometry.attributes.position.count > sparse.geometry.attributes.position.count);
  assert.deepEqual(dense.geometry.attributes.position.array, sample(pom).geometry.attributes.position.array);
  assert.notDeepEqual(dense.geometry.attributes.position.array, sample({ ...pom, pileLength: .2 }).geometry.attributes.position.array);
  assert.notDeepEqual(dense.geometry.attributes.color.array, sample({ ...pom, mottling: 0 }).geometry.attributes.color.array);
});

test('程序化三维网格支持 4/6/8 臂、双层错位及全类型挂链节点并导出合法 GLB', () => {
  for (const arms of [4, 6, 8]) {
    const design = parseAigala({
      ...makeAigalaPreset('elder-loom'),
      eye: { ...makeAigalaPreset('elder-loom').eye, arms, doubleLayer: true },
    });
    const built = buildAigalaMesh(design);
    assertFiniteMesh(built.root, 10);
    built.dispose();
  }

  for (const style of ['flocked', 'velvet', 'yarn']) {
    const d = parseAigala({
      ...defaultAigala(),
      pompoms: { ...defaultAigala().pompoms, style },
    });
    const built = buildAigalaMesh(d);
    assertFiniteMesh(built.root, 12);
    built.dispose();
    const glb = exportAigalaGLB(d);
    assert.equal(new DataView(glb).getUint32(0, true), 0x46546c67);
    const svg = exportAigalaSvg(d);
    assert.match(svg, /^<svg/);
  }

  // Paired front/back pompoms render both Front & Back meshes and both SVG circles
  const paired = parseAigala({
    ...defaultAigala(),
    pompoms: {
      ...defaultAigala().pompoms,
      style: 'yarn',
      arrangement: 'paired',
      radius: 1.5,
      yarnThickness: 0.24,
      backColors: ['#f7d017', '#9444b8', '#f7d017', '#1299c2'],
    },
  });
  const pairedBuilt = buildAigalaMesh(paired);
  assert.ok(pairedBuilt.root.getObjectByName('CornerPompom0Front'));
  assert.ok(pairedBuilt.root.getObjectByName('CornerPompom0Back'));
  const ring0 = pairedBuilt.root.getObjectByName('MainEyeRing0');
  assert.ok(ring0?.material?.bumpMap, 'yarn winding carries wool bumpMap');
  assert.ok(ring0?.material?.normalMap, 'yarn winding carries a fibre normal map');
  assert.ok(ring0?.material?.roughness >= 0.95, 'yarn material is matte, not plastic');
  assert.ok((ring0?.geometry?.userData?.strandCount || 0) >= 2, 'each concentric ring is built from discrete 3D wool strands');
  assert.ok((ring0?.geometry?.getAttribute('position')?.count || 0) >= 400, '3D yarn coils carry rich strand geometry');
  pairedBuilt.dispose();

  // Decoupled yarn thickness on yarn pompoms: changing radius keeps yarnRadiusM constant
  const smallPom = buildPompomObject(0.012, '#df1720', 0.5, 'yarn', 1, 'Small', 0.0022);
  const largePom = buildPompomObject(0.024, '#df1720', 0.5, 'yarn', 1, 'Large', 0.0022);
  const thickYarnPom = buildPompomObject(0.024, '#df1720', 0.5, 'yarn', 1, 'Thick', 0.0040);
  const sTufts = smallPom.getObjectByName('SmallTufts');
  const lTufts = largePom.getObjectByName('LargeTufts');
  const tTufts = thickYarnPom.getObjectByName('ThickTufts');
  assert.equal(sTufts.geometry.userData.yarnRadiusM, lTufts.geometry.userData.yarnRadiusM);
  assert.ok(lTufts.geometry.userData.tuftCount >= sTufts.geometry.userData.tuftCount);
  assert.ok(tTufts.geometry.userData.yarnRadiusM > lTufts.geometry.userData.yarnRadiusM * 1.5);

  const ab = exportAigalaGLB(defaultAigala());
  const view = new DataView(ab);
  assert.equal(view.getUint32(0, true), 0x46546c67, 'glTF magic');
  assert.equal(view.getUint32(4, true), 2, 'glTF v2');
  const jsonLen = view.getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jsonLen)));
  assert.ok(doc.meshes.length > 8);
  assert.ok(doc.materials.length >= 5);
});

test('多级挂件物理：静止平衡、角速度扭转滞后、流苏离心张开、分支碰撞与回稳', () => {
  const design = defaultAigala();
  const physics = createAigalaPhysics(design);
  const built = buildAigalaMesh(design);

  // Rest equilibrium stays still
  for (let i = 0; i < 30; i++) physics.step(1 / 60, { mode: 'manual', angularVelocity: 0 });
  const restSnap = physics.snapshot();
  assert.equal(restSnap.moving, false);
  const restDist = Math.hypot(
    restSnap.tails[0].worldPoints.at(-1)[0] - restSnap.tails[1].worldPoints.at(-1)[0],
    restSnap.tails[0].worldPoints.at(-1)[2] - restSnap.tails[1].worldPoints.at(-1)[2],
  );

  // Spin with positive angular velocity -> negative twist lag & tassel centrifugal flare & branch spread
  let spinSnap;
  for (let i = 0; i < 90; i++) {
    spinSnap = physics.step(1 / 60, { mode: 'spin', angularVelocity: 7.5 });
    applyAigalaPhysics(built.rig, spinSnap);
  }
  assert.ok(spinSnap.twistLag < -0.02, `expected negative twistLag, got ${spinSnap.twistLag}`);
  assert.ok(spinSnap.tails[0].tasselFlare > 0.12, `expected centrifugal tassel flare, got ${spinSnap.tails[0].tasselFlare}`);
  const spinDist = Math.hypot(
    spinSnap.tails[0].worldPoints.at(-1)[0] - spinSnap.tails[1].worldPoints.at(-1)[0],
    spinSnap.tails[0].worldPoints.at(-1)[2] - spinSnap.tails[1].worldPoints.at(-1)[2],
  );
  assert.ok(spinDist > restDist, `expected spin branch separation (${spinDist}) > rest (${restDist})`);

  // Reverse angular velocity flips twist lag sign
  physics.reset();
  let revSnap;
  for (let i = 0; i < 90; i++) {
    revSnap = physics.step(1 / 60, { mode: 'spin', angularVelocity: -7.5 });
  }
  assert.ok(revSnap.twistLag > 0.02, `expected positive twistLag on reverse spin, got ${revSnap.twistLag}`);

  // Multi-turn wind-up must unwind all the way back to zero (no 2π trap)
  physics.reset();
  physics.impulse({ twist: Math.PI * 3.5, torque: 4.5, swingX: 0.3, swingZ: 0.8 });
  const wound = physics.snapshot();
  assert.ok(wound.twistLag > Math.PI * 3, `expected > 1.5 turns wind-up, got ${wound.twistLag}`);
  applyAigalaPhysics(built.rig, wound);

  let unwound = wound;
  for (let i = 0; i < 540; i++) {
    unwound = physics.step(1 / 60, { mode: 'manual', angularVelocity: 0 });
  }
  assert.ok(Math.abs(unwound.twistLag) < 0.08, `cord should automatically unwind back near 0, got ${unwound.twistLag}`);
  assert.ok(Math.abs(unwound.tails[0].twist - unwound.diamondYaw) < 0.12, 'tail chain twist synced after unwind');

  // Impulse & settle back
  physics.impulse({ torque: 8.0, swingX: 0.9, swingZ: 1.4 });
  const kicked = physics.step(1 / 60, { mode: 'manual', angularVelocity: 0 });
  assert.ok(kicked.moving);

  let settled = kicked;
  for (let i = 0; i < 420; i++) {
    settled = physics.step(1 / 60, { mode: 'manual', angularVelocity: 0 });
  }
  assert.ok(Math.abs(settled.twistLag) < 0.03, `twistLag settled (${settled.twistLag})`);
  assert.ok(Math.abs(settled.tiltX) < 0.04 && Math.abs(settled.tiltZ) < 0.04, 'pendulum tilt settled');
  assert.ok(settled.tails[0].tasselFlare < 0.05, 'tassel flare collapsed after stopping');

  // Segment lengths remain well-constrained without explosion or NaN
  for (const tail of settled.tails) {
    for (const pt of tail.worldPoints) {
      assert.ok(pt.every(Number.isFinite));
    }
  }
  built.dispose();
});

test('节点样式列表纳入「民族挂件」分组并连通「德昂族爱情之眼（艾格拉）」与工坊入口', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json', import.meta.url), 'utf8'));
  const preview = createAssetPreview({ records: [], assets: {}, motifs: [], nodes: manifest.entries });

  const gallery = preview.render('assets', 'nodes');
  assert.ok(gallery.includes(`href="${assetHref('node-ethnic-pendants')}"`));
  assert.match(gallery, /民族挂件/);
  assert.equal(gallery.includes(assetHref('node-deang-aigala')), false, 'child grouped under 民族挂件');

  const family = preview.render('asset:node-ethnic-pendants');
  assert.match(family, /<h1>民族挂件<\/h1>/);
  assert.ok(family.includes(`href="${assetHref('node-deang-aigala')}"`));

  const detail = preview.render('asset:node-deang-aigala');
  assert.match(detail, /<h1>德昂族爱情之眼（艾格拉）<\/h1>/);
  assert.match(detail, /href="#\/experience\/aigala"/);
  assert.match(detail, /data-ai-section="node-deang-aigala:notes"/);
  assert.match(detail, /data-ag-node-omega/);
  assert.equal((detail.match(/data-ag-node-preset=/g) || []).length, AIGALA_PRESETS.length);
  assert.match(detail, /data-ag-detail-stage><\/div>/);
  assert.match(detail, /ag-node-presets[\s\S]*?<svg/);
  assert.doesNotMatch(detail, /data-ag-preset-note/);

  for (const rel of [
    '../public/assets/node-styles/deang-aigala.webp',
    '../public/assets/node-styles/ethnic-pendants-family.webp',
    '../public/assets/node-styles/deang-aigala.json',
    '../public/assets/models/deang_aigala.glb',
    '../public/experience/aigala/icon.webp',
  ]) {
    assert.ok(existsSync(new URL(rel, import.meta.url)), `missing asset ${rel}`);
  }

  assert.ok(tabSections.experience.some(item => item.href === '#/experience/aigala'));
});

test('AR 试戴跟踪：捏手识别滞回、自动切换项链/手拎与镜像坐标对齐', () => {
  const mkHand = (thumbWorld, indexWorld, thumbUv, indexUv) => {
    const uv = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }));
    const world = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
    uv[0] = { x: 0.5, y: 0.65 }; uv[5] = { x: 0.45, y: 0.5 };
    uv[9] = { x: 0.5, y: 0.49 }; uv[13] = { x: 0.53, y: 0.5 }; uv[17] = { x: 0.56, y: 0.52 };
    uv[4] = thumbUv; uv[8] = indexUv;
    world[0] = { x: 0, y: 0.08, z: 0 }; world[5] = { x: -0.04, y: 0, z: 0 };
    world[9] = { x: 0, y: -0.005, z: 0 }; world[13] = { x: 0.02, y: 0, z: 0 }; world[17] = { x: 0.045, y: 0.01, z: 0.01 };
    world[4] = thumbWorld; world[8] = indexWorld;
    return { uv, world, handedness: { categoryName: 'Right' } };
  };

  const pinched = mkHand(
    { x: -0.01, y: -0.06, z: -0.02 },
    { x: 0.005, y: -0.065, z: -0.02 },
    { x: 0.48, y: 0.36 },
    { x: 0.49, y: 0.37 },
  );
  const resPinch = detectPinchHold(pinched.uv, pinched.world, pinched.handedness, 960, 720, 960, 720, true, false);
  assert.ok(resPinch && resPinch.pinching, 'close thumb and index tip triggers pinch hold');
  assert.ok(resPinch.pxPerMeter > 200);

  const slightOpen = mkHand(
    { x: -0.02, y: -0.06, z: -0.02 },
    { x: 0.022, y: -0.065, z: -0.02 },
    { x: 0.46, y: 0.36 },
    { x: 0.51, y: 0.37 },
  );
  const held = detectPinchHold(slightOpen.uv, slightOpen.world, slightOpen.handedness, 960, 720, 960, 720, true, true);
  const notGrabbed = detectPinchHold(slightOpen.uv, slightOpen.world, slightOpen.handedness, 960, 720, 960, 720, true, false);
  assert.equal(held.pinching, true, 'hysteresis maintains pinch grab at moderate finger gap');
  assert.equal(notGrabbed.pinching, false);

  const neck = { x: 300, y: 240, radius: 70 };
  const openHand = mkHand(
    { x: -0.05, y: -0.06, z: 0 },
    { x: 0.06, y: -0.06, z: 0 },
    { x: 0.35, y: 0.3 },
    { x: 0.65, y: 0.3 },
  );
  const autoNeck = resolveArTarget({ mode: 'auto', hands: [openHand], pose: neck, vw: 960, vh: 720, width: 960, height: 720, mirror: true });
  assert.equal(autoNeck.kind, 'necklace');
  assert.equal(autoNeck.x, 660, 'necklace target x mirrors on front camera');

  const autoPinch = resolveArTarget({ mode: 'auto', hands: [pinched], pose: neck, vw: 960, vh: 720, width: 960, height: 720, mirror: true });
  assert.equal(autoPinch.kind, 'pinch', 'pinch overrides necklace in auto mode');

  const forcedNeck = resolveArTarget({ mode: 'necklace', hands: [pinched], pose: neck, vw: 960, vh: 720, width: 960, height: 720, mirror: false });
  assert.equal(forcedNeck.kind, 'necklace', 'forced necklace ignores pinch');
  assert.equal(forcedNeck.x, 300);

  const forcedPinchNoGrab = resolveArTarget({ mode: 'pinch', hands: [openHand], pose: neck, vw: 960, vh: 720, width: 960, height: 720, mirror: false });
  assert.equal(forcedPinchNoGrab, null, 'forced pinch waits until hand pinches');

  // trackNecklacePose tests: 1:1 true scale, shoulder foreshortening compensation, roll & collar anchors
  const poseUv = Array.from({ length: 25 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
  const poseWorld = Array.from({ length: 25 }, () => ({ x: 0, y: 0, z: 0 }));
  poseUv[11] = { x: 0.65, y: 0.45, visibility: 0.95 };
  poseUv[12] = { x: 0.35, y: 0.48, visibility: 0.95 };
  poseUv[9] = { x: 0.52, y: 0.24, visibility: 0.9 };
  poseUv[10] = { x: 0.48, y: 0.24, visibility: 0.9 };
  poseWorld[11] = { x: 0.185, y: 0, z: 0 };
  poseWorld[12] = { x: -0.185, y: 0.015, z: 0 };
  const tracked = trackNecklacePose(poseUv, poseWorld, 960, 720, 960, 720, true);
  assert.ok(tracked, 'trackNecklacePose resolves pose from shoulders');
  // At 0.30 * 960 = 288 px horizontal span for 0.37 m shoulder width -> pxPerMeter ~ 778
  assert.ok(tracked.pxPerMeter > 650 && tracked.pxPerMeter < 1050, `expected 1:1 physical scale (~780 px/m), got ${tracked.pxPerMeter}`);
  assert.ok(tracked.collarL.x < tracked.x && tracked.collarR.x > tracked.x, 'collar cord anchors flank neck base cleanly');

  // Turned torso foreshortening test: narrower 2D span with Z depth keeps scale compensating up
  poseUv[11].x = 0.58;
  poseUv[12].x = 0.42;
  poseWorld[11] = { x: 0.10, y: 0, z: -0.155 };
  poseWorld[12] = { x: -0.10, y: 0, z: 0.155 };
  const turned = trackNecklacePose(poseUv, poseWorld, 960, 720, 960, 720, true);
  assert.ok(turned.pxPerMeter > 600, `turned torso scale compensates foreshortening (${turned.pxPerMeter})`);
});

test('侧挂串珠以各自角球为挂点，旋转和回落时保持段长', () => {
  const distance = (a,b) => Math.hypot(...a.map((x,i)=>x-b[i]));
  for (const arms of [4,6,8]) {
    const d = defaultAigala();
    d.tails.corners = true;
    d.eye.arms = arms;
    for (const b of d.tails.branches) b.nodes[0].count = 12;
    const layout = computeAigalaLayout(d);
    const physics = createAigalaPhysics(d);
    for (let frame=0; frame<500; frame++) {
      const snap = physics.step(1/60,frame<200 ? {mode:'spin',angularVelocity:6} : {mode:'manual',angularVelocity:0});
      for (const [i,tail] of snap.tails.entries()) {
        const {particles,attachments} = layout.branches[i];
        for (let j=1; j<=attachments[0].endParticle; j++) {
          const rest = distance(particles[j-1].worldInit,particles[j].worldInit);
          const length = distance(tail.worldPoints[j-1],tail.worldPoints[j]);
          assert.ok(length >= rest*.99 && length <= rest*1.006);
        }
      }
    }
    assert.equal(physics.snapshot().moving,false);
  }
});

test('竹签直径以 0.1 毫米步进，挂绳按实际珠宽和节距联动', () => {
  const d=defaultAigala();
  for(const [radius,expected] of [[.01,.04],[.045,.045],[.38,.2]]) {
    d.eye.stickRadius=radius;
    assert.equal(parseAigala(d).eye.stickRadius,expected);
  }
  Object.assign(d.cord,{style:'beaded',thickness:.14,beadShape:'round',beadSize:.25,beadGap:0,beadCount:120,length:16});
  const thin = hangingCord(parseAigala(d).cord);
  assert.ok(thin.capacity>16);
  d.cord.thickness=.5;
  const thick=parseAigala(d).cord;
  assert.equal(thick.beadSize,.58);
  assert.equal(minCordBead(.5,'rice'),.79);
  assert.ok(hangingCord(thick).capacity<thin.capacity);
  assert.ok(hangingCord({...thick,beadGap:.3}).capacity<hangingCord(thick).capacity);
  assert.equal(hangingCord(thick).beads.length,hangingCord(thick).capacity);
});

test('双色麻花在折返和垂绳都使用两条分开的绞股', () => {
  const d=defaultAigala();
  Object.assign(d.cord,{style:'braided',color:'#ff3333',braidColor:'#0044aa'});
  d.tails.branches[0].nodes[0]={type:'cord',style:'braided',length:5,thickness:.3,color:'#11bb22',braidColor:'#ee66aa'};
  const mesh=buildAigalaMesh(d);
  try {
    for(const key of ['CordFold','TailCord_0_0']) {
      const group=mesh.root.getObjectByName(key);
      assert.equal(group.children.length,2);
      const [a,b]=group.children;
      assert.notEqual(a.material.color.getHex(),b.material.color.getHex());
      assert.notDeepEqual(a.geometry.attributes.position.array,b.geometry.attributes.position.array);
      assert.ok(a.geometry.attributes.position.array.every(Number.isFinite));
    }
    const svg=exportAigalaSvg(d);
    for(const hex of ['#ff3333','#0044aa','#11bb22','#ee66aa']) assert.ok(svg.split(hex).length>3);
  } finally {mesh.dispose();}
});
