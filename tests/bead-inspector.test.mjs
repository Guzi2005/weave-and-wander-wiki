import test from 'node:test';
import assert from 'node:assert/strict';
import {coats,accents,defaults} from '../public/experience/beads/czech.js';
import {craftExample,craftChoice} from '../public/experience/beads/craft-panel.js';
import {parseBead} from '../public/experience/beads/recipe.js';
import {renderPixels} from '../public/experience/beads/render.js';

const render=bead=>Buffer.from(renderPixels(parseBead(bead),0,.1,'studio',104,30));
for(const [field,name,options] of [['coat','涂层',coats],['accent','纹样描绘',accents]]){
  test(name+'图示统一珠型且像素各异，选择只改当前工艺',()=>{
    const reference=craftExample(field,'none');
    const original={...reference,shape:'rocailleSH',color:'#bf6c45',size:2.3,czech:{...defaults,amount:.33}};
    const images=[];
    for(const key of Object.keys(options)){
      const sample=craftExample(field,key);
      assert.equal(sample.shape,reference.shape);
      assert.equal(sample.color,reference.color);
      assert.equal(sample.czech[field],key);
      const pixels=render(sample);
      assert.ok(!images.some(prev=>prev.equals(pixels)),key);
      images.push(pixels);
      const updated=craftChoice(original,{dataset:{cz:field},value:key});
      assert.deepEqual(updated,{...original,czech:{...original.czech,[field]:key}});
      assert.equal(original.czech[field],'none');
    }
  });
}
test('彩光和彩绘随彩饰颜色改变',()=>{
  for(const [field,key] of [['coat','tint'],['accent','ink']]){
    assert.ok(!render(craftExample(field,key,'#c63124')).equals(render(craftExample(field,key,'#174aa8'))));
  }
});
