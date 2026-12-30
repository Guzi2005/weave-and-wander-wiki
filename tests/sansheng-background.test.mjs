import test from 'node:test';
import assert from 'node:assert/strict';
import {backgroundPanel,downloadPanel,backgroundDefaults,randomPalette,newBackground,backgroundImage} from '../public/experience/sansheng/background.js';
import {motifStudies,parsePattern,studyRecipe,chain} from '../public/experience/sansheng/recipe.js';
import {readPalette} from '../public/experience/sansheng/palettes.js';

test('快速编辑按样式显示所有预设和有效颜色，切换色卡不会修改出处',()=>{
  for(const key of Object.keys(motifStudies)){
    const recipe=newBackground(key),{color}=chain(recipe);
    const html=backgroundPanel(recipe,(n,k)=>'range-'+k,String);
    assert.doesNotMatch(html,/data-output|data-image|下载|透明底|浓度/);
    assert.equal(html.match(/data-hex=/g).length,color.palette.length);
    assert.equal(html.match(/data-scheme=/g).length,color.presets.length);
    assert.match(html,/range-period/);
    const original=structuredClone(color.presets);
    color.palette[0]='#012345';
    assert.deepEqual(chain(parsePattern(recipe)).color.presets,original);
  }
  const {color}=chain(newBackground('2087'));
  assert.deepEqual(color.palette,color.presets.find(p=>p.source==='bg2087-0').palette);
  assert.equal(chain(studyRecipe('2087')).color.palette.length,2);
});

test('图片尺寸、透明度和整幅或单元选项只在下载面板中提供',()=>{
  const html=downloadPanel();
  for(const k of Object.keys(backgroundDefaults()))assert.ok(html.includes('data-output="'+k+'"'));
  for(const format of ['png','jpg'])assert.ok(html.includes('data-image="'+format+'"'));
  assert.doesNotMatch(html,/data-tune|data-inkslot|data-design/);
});

test('随机配色保留色位数量，整幅下载拒绝空值和超大尺寸',()=>{
  for(const n of [1,2,3,5,12,512])assert.equal(readPalette(randomPalette(n)).length,n);
  const recipe=newBackground('260');
  for(const width of [NaN,0,-1,1.5,4097]){
    assert.throws(()=>backgroundImage(recipe,{...backgroundDefaults(),width}),/宽和高/);
  }
});
