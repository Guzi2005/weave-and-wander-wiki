import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MATERIALS,MATERIAL_PRESETS,SHAPES,parseBead,makePreset,parseStrand,exportStrandSvg,strandDrawing} from '../public/experience/beads/model.js';
import {beadStamp} from '../public/experience/beads/facets.js';

test('每种材质提供独立配方，切面、自转和旧图纸均可往返保存',()=>{
  const beads=Object.entries(MATERIALS).flatMap(([material])=>{
    const recipes=MATERIAL_PRESETS[material];
    assert.ok(recipes.length>=2);
    return recipes.map(({bead},i)=>{
      assert.equal(bead.material,material);
      return parseBead({...bead,faceted:i===0,angle:i===0?-90:35});
    });
  });
  const strand={...makePreset(0),length:100,beads};
  assert.equal(beads[0].angle,270);
  assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(strand))),strand);
  assert.doesNotMatch(exportStrandSvg(strand),/NaN|undefined|Infinity/);
  assert.throws(()=>parseBead({...beads[0],angle:'10'}));
  assert.throws(()=>parseBead({...beads[0],faceted:'true'}));
});

test('转角和切面独立改变珠面，选择高亮只包住实际珠形',()=>{
  for(const shape of Object.keys(SHAPES)){
    const bead={shape,material:'amber',color:'#d69c42',size:9,faceted:false};
    const stamp=b=>beadStamp(b,.31,'gem',.5);
    assert.notEqual(stamp(bead),stamp({...bead,angle:75}),shape);
    assert.notEqual(stamp(bead),stamp({...bead,faceted:true}),shape);
  }
  const svg=strandDrawing(makePreset(0),{interactive:true,selected:3});
  assert.match(svg,/data-ring-bead="3" data-selected=""/);
  assert.equal((svg.match(/ data-selected=/g)??[]).length,1);
  assert.match(svg,/fill="transparent"\/><g class="bead-art">/);
  assert.doesNotMatch(svg,/bead-pointer/);
});
