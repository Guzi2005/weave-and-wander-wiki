import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BEAD_SAMPLES,SHAPES,MATERIALS,PRESETS,makePreset,minimumLength,parseStrand,strandLayout,exportStrandSvg} from '../public/experience/beads/model.js';
import {beadStamp} from '../public/experience/beads/facets.js';

test('所有珠形与材质都以有面积的可见切面着色，转动珠子会改变受光',()=>{
  for(const shape of Object.keys(SHAPES))for(const material of Object.keys(MATERIALS)){
    const bead={shape,material,color:'#749280'};
    const stamp=beadStamp(bead,.45,'sample');
    const outline=stamp.match(/<clipPath[^>]*><path d="([^"]+)"/)?.[1];
    assert.match(outline??'',/^M.*Z$/);
    assert.ok(new Set(stamp.match(/fill="#[0-9a-f]{6}"/g)).size>3);
    assert.doesNotMatch(stamp,/NaN|Infinity|stroke=/);
    assert.notEqual(stamp,beadStamp(bead,1.7,'sample'));
  }
});

test('串珠预设可独立改珠，导出后保留材质、形状、颜色与顺序',()=>{
  for(const [i] of PRESETS.entries()){
    const strand=makePreset(i), first={...strand.beads[0]};
    strand.beads[0]={shape:'disc',material:'glass',color:'#935cba',size:4.5};
    assert.deepEqual(makePreset(i).beads[0],first);
    assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(strand))),strand);
    assert.match(exportStrandSvg(strand),/fill="#935cba"/);
  }
});

test('扩展珠型各有独立轮廓，混串图纸重开后保留线长与每颗珠型',()=>{
  const beads=Object.keys(SHAPES).map(shape=>({...BEAD_SAMPLES[0].bead,shape}));
  const outlines=beads.map(bead=>beadStamp(bead,.48,'sample').match(/<clipPath[^>]*><path d="([^"]+)"/)[1]);
  assert.equal(new Set(outlines).size,beads.length);
  const strand={...makePreset(0),beads,length:minimumLength(beads)};
  const reopened=parseStrand(JSON.parse(JSON.stringify(strand)));
  assert.deepEqual(reopened,strand);
  assert.ok(strandLayout(reopened).positions.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
});

test('线长独立于颗数和珠径，增长后露线，过短和无效图纸不予导入',()=>{
  const strand=makePreset(0), short=strandLayout(strand),long=strandLayout({...strand,length:180});
  assert.equal(short.positions.length,long.positions.length);
  assert.ok(long.positions[0].scale<short.positions[0].scale);
  assert.throws(()=>parseStrand({...strand,length:minimumLength(strand.beads)-.1}));
  for(const bead of [{...BEAD_SAMPLES[0].bead,color:'" onload="alert(1)'},{...BEAD_SAMPLES[0].bead,shape:['round']}]){
    assert.throws(()=>exportStrandSvg({...strand,beads:[bead]}));
  }
  const empty=parseStrand({...strand,length:3,beads:[]});
  assert.deepEqual(strandLayout(empty).positions,[]);
  assert.doesNotMatch(exportStrandSvg(empty),/NaN|Infinity/);
});
