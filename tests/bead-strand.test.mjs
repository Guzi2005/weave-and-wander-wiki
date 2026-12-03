import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BEAD_SAMPLES,PRESETS,makePreset,minimumLength,parseStrand,strandLayout,exportStrandSvg} from '../public/experience/beads/model.js';

test('串珠预设可独立改珠，导出后保留材质、形状、颜色与顺序',()=>{
  for(const [i] of PRESETS.entries()){
    const strand=makePreset(i), first={...strand.beads[0]};
    strand.beads[0]={shape:'disc',material:'glass',color:'#935cba',size:4.5};
    assert.deepEqual(makePreset(i).beads[0],first);
    assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(strand))),strand);
    assert.match(exportStrandSvg(strand),/fill="#935cba"/);
  }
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
