import test from 'node:test';
import assert from 'node:assert/strict';
import {flight,landingPoints} from '../public/experience/beads/drop.js';
import {boardSpec,movedSamples,sampleLayout,presetSamples,takeSample,strandSamples} from '../public/experience/beads/board.js';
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
  design.boardBeads=presetSamples(spec,design.beads,[],256,()=>.4);
  const layout=()=>sampleLayout(spec,design.boardBeads);
  const add=(bead,sample)=>{
    design.boardBeads=takeSample(design.boardBeads,sample);
    design.beads.push(bead);
    design.length=minimumLength(design.beads);
    Object.assign(design,parseStrand(JSON.parse(JSON.stringify(design))));
  };
  const initial=layout();
  design.boardBeads=movedSamples(design.boardBeads,initial,initial[0],initial[0]);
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

test('本串按配方统计，忽略滚转和未锁定珠形，同色异径分开',()=>{
  const {beads}=makePreset('cat-eye');
  assert.deepEqual(strandSamples(beads).map(p=>p.count),[8,8,8]);
  const pearl={shape:'baroque',size:8,material:'pearl',color:'#eeeecc',seed:1};
  const rows=strandSamples([pearl,{...pearl,seed:10,angle:15},{...pearl,size:9},{...pearl,locked:true}]);
  assert.deepEqual(rows.map(p=>p.count),[2,1,1]);
  assert.deepEqual(strandSamples([]),[]);
});

test('预设只在载入时随机装填，手放珠保留，编辑珠串或清空后不再自动补货',()=>{
  const design=makePreset('cat-eye');
  const spec=boardSpec([design],design.mode,design.board,strandLayout);
  const one=presetSamples(spec,design.beads,[],256,()=>0);
  const many=presetSamples(spec,design.beads,[],256,()=>.92);
  assert.equal(one.length,3);
  assert.equal(many.length,9);
  assert.deepEqual(sampleLayout(spec),[]);
  const manual={well:0,u:0,v:0,bead:makePreset(0).beads[0]};
  const entries=presetSamples(spec,design.beads,[manual,...many],256,()=>0);
  assert.equal(entries[0],manual);
  assert.equal(entries.length,4);
  assert.deepEqual(presetSamples(spec,[],entries,256),[manual]);
  const initial=sampleLayout(spec,entries);
  design.beads[0].color='#000000';
  design.beads.length=1;
  assert.deepEqual(sampleLayout(spec,entries),initial);
  const reopened=parseStrand(JSON.parse(JSON.stringify({...design,boardBeads:entries})));
  assert.deepEqual(sampleLayout(spec,reopened.boardBeads),initial);
  const removed=initial.reduce((stock,sample)=>takeSample(stock,sample),entries);
  assert.deepEqual(sampleLayout(spec,removed),[]);
  assert.deepEqual(sampleLayout(spec,[{bead:manual.bead,used:'all'}]),[]);
  assert.equal(takeSample(entries,undefined),entries);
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
