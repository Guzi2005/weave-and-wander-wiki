import test from 'node:test';
import assert from 'node:assert/strict';
import {flight,landingPoints} from '../public/experience/beads/drop.js';
import {boardSpec,movedSamples,sampleLayout,threadedSamples} from '../public/experience/beads/board.js';
import {beadWidth} from '../public/experience/beads/mesh.js';
import {exportStrandSvg,makePreset,minimumLength,parseStrand,strandLayers,strandLayout,strandDrawing} from '../public/experience/beads/model.js';
import {cordMaterials,cordStrokes} from '../public/experience/beads/cord.js';

test('落珠从画面上方加速，回弹幅度随珠子和底座材质变化并衰减至静止',()=>{
  const high=flight('plastic','walnut',720),low=flight('stone','walnut',720);
  const soft=flight('plastic','flock',720);
  assert.equal(high(0).lift,720);
  assert.equal(high(200).lift,540);
  assert.equal(high(400).lift,0);
  assert.ok(high(510).lift>low(510).lift);
  assert.ok(high(510).lift>soft(510).lift);
  assert.ok(high(608).lift>high(924).lift);
  for(const f of [high,low,soft])assert.equal(f(2000),null);
});

test('项链的落点优先选空槽，穿入凹槽中的珠子不会在保存后重新生成',()=>{
  const chain=makePreset('clover'),wells=boardSpec([chain],chain.mode,chain.board,strandLayout);
  const first=wells.wells[0];
  assert.equal(landingPoints(wells,[{x:first.x,y:first.y,radius:12}])[0].well,1);
  const design=makePreset('cat-eye');
  const spec=boardSpec([design],design.mode,design.board,strandLayout);
  const layout=()=>sampleLayout([design],spec,beadWidth,design.boardBeads);
  const add=(bead,sample)=>{
    design.boardBeads=threadedSamples(design.boardBeads,[design],bead,sample);
    design.beads.push(bead);
    design.length=minimumLength(design.beads);
    Object.assign(design,parseStrand(JSON.parse(JSON.stringify(design))));
  };
  const initial=layout();
  design.boardBeads=movedSamples([],initial,initial[0],initial[0]);
  const pinned=layout()[0];
  add(pinned.bead,pinned);
  assert.equal(layout().length,initial.length-1);
  const bead=makePreset(0).beads[0];
  design.boardBeads.push({bead,well:0,u:0,v:0});
  const loose=layout().find(p=>p.custom);
  add(loose.bead,loose);
  assert.equal(layout().length,initial.length-1);
  assert.ok(!layout().some(p=>p.custom));
  assert.throws(()=>parseStrand({...design,boardBeads:[{bead,used:3}]}),/取用/);
});

test('各串独立保存材质、毫米线径和透明度，试戴与导出共用描边',()=>{
  const design=makePreset(0),layer=makePreset(1);
  for(const material of Object.keys(cordMaterials)){
    const cord={material,diameter:1.6,opacity:.57};
    const other={material:'silk',diameter:.2,opacity:0};
    const parsed=parseStrand({...design,cord,layers:[{...layer,cord:other}]});
    assert.deepEqual(strandLayers(parsed).map(l=>l.cord),[cord,other]);
    const {pixelsPerMm}=strandLayout(parsed);
    const [base]=cordStrokes(cord,pixelsPerMm);
    assert.equal(base.width,cord.diameter*pixelsPerMm);
    const svg=exportStrandSvg(parsed);
    assert.ok(svg.includes(`stroke="${base.color}" stroke-width="${base.width}"`));
    assert.match(svg,/data-cord-style="" opacity="0.57"/);
    assert.match(svg,/data-cord-style="" opacity="0"/);
    assert.deepEqual(strandLayout(parsed),strandLayout(design));
  }
  assert.match(strandDrawing(design),/data-cord-style/);
  for(const bad of [{material:'unknown'},{diameter:3.1},{diameter:0},{opacity:-.1},{opacity:1.01},{opacity:NaN}]){
    assert.throws(()=>parseStrand({...design,cord:{material:'silk',diameter:1,opacity:1,...bad}}),/穿绳/);
  }
});
