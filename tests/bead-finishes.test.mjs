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

test('珍珠提供球形黑珍珠与粉珍珠预设，宝石透亮/珠髓/闪点可持久化并改变渲染',()=>{
  const pearls=MATERIAL_PRESETS.pearl;
  const black=pearls.find(p=>p.name==='黑珍珠');
  const pink=pearls.find(p=>p.name==='粉珍珠');
  assert.equal(black?.bead.shape,'round');
  assert.equal(pink?.bead.shape,'round');
  assert.match(beadStamp(black.bead,.2,'blk',.45),/id="blk-nacre"/);
  assert.match(beadStamp(pink.bead,.2,'pnk',.45),/id="pnk-nacre"/);

  const raw={shape:'round',material:'stone',color:'#42776d',size:10,clarity:.82,marrow:.64,sparkle:.55};
  const parsed=parseBead(raw);
  assert.deepEqual({clarity:parsed.clarity,marrow:parsed.marrow,sparkle:parsed.sparkle},{clarity:.82,marrow:.64,sparkle:.55});
  assert.throws(()=>parseBead({...raw,clarity:1.5}));
  assert.throws(()=>parseBead({...raw,marrow:-0.1}));
  assert.throws(()=>parseBead({...raw,sparkle:'high'}));

  const plain=beadStamp({shape:'round',material:'stone',color:'#42776d',size:10,clarity:0,marrow:0,sparkle:0},.3,'gem0',.45);
  const rich=beadStamp(parsed,.3,'gem1',.45);
  assert.notEqual(plain,rich);
  assert.match(rich,/id="gem1-clarity"/);
  assert.match(rich,/id="gem1-marrow"/);
  assert.doesNotMatch(rich,/NaN|undefined|Infinity/);
});
