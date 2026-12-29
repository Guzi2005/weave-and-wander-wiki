import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {sleeve,school} from '../public/experience/sansheng/arrow.js';
import {studyRecipe,parsePattern,splitMotif} from '../public/experience/sansheng/recipe.js';
import {shapes,layout,patternSvg} from '../public/experience/sansheng/render.js';

test('矢絣试样分别保留校衣双色、网页五卡与大正单衣馆照三色，改卡脱离原出处',()=>{
  for(const id of ['2087',sleeve.source]){
    const p=studyRecipe(id),{width,height,color}=layout(p);
    assert.deepEqual(parsePattern(p),p);
    assert.deepEqual([width,height],[128,id==='2087'?88:256]);
    assert.equal(color.presets.length,id==='2087'?6:1);
    if(id===sleeve.source)assert.deepEqual(color.palette,sleeve.samples.map(s=>s[2]));
    assert.equal(color.presets[0].source,id==='2087'?school.source:sleeve.source);
    if(id==='2087'){
      assert.deepEqual(color.palette,['#a89b8b','#382b1b']);
      assert.deepEqual(color.presets.slice(1).map(c=>c.source),[0,1,2,3,4].map(i=>'bg2087-'+i));
    }
    for(const q of [p,splitMotif(p,'n0')]){
      assert.doesNotMatch(patternSvg(q,2),/<image|data:image|NaN|Infinity/);
    }
    p.nodes.at(-1).scope.color.presets[0].palette[0]='#fedcba';
    assert.equal(parsePattern(p).nodes.at(-1).scope.color.presets[0].source,undefined);
  }
});

test('独立修改第 3 列后其余各列不变，恢复联动后全图一致',async()=>{
  const p=studyRecipe(2087),n=p.nodes[0];
  const pixels=()=>sharp(Buffer.from(patternSvg(p))).removeAlpha().raw().toBuffer();
  const initial=await pixels();
  n.feathers={2:{invert:1,spread:45,phase:25}};
  const mod=await pixels();
  assert.notDeepEqual(mod,initial);
  assert.ok(initial.every((v,i)=>v===mod[i]||Math.floor(i/3)%128>=64&&Math.floor(i/3)%128<96));
  delete n.feathers;
  assert.deepEqual(await pixels(),initial);
  n.feathers={4:{phase:23}};assert.throws(()=>parsePattern(p));
  n.feathers={0:{invert:2}};assert.throws(()=>parsePattern(p));
});

test('袖部相向两列的明暗接续，网页款的奇偶轴与左右羽拆分',async()=>{
  const p=studyRecipe(sleeve.source),{color}=layout(p);
  const data=await sharp(Buffer.from(patternSvg(p,2))).removeAlpha().raw().toBuffer();
  for(const [x,y,slot] of [[33,25,1],[33,120,2],[65,120,0],[96,25,2],[96,160,1]]){
    for(const j of [0,256])for(const i of [0,128]){
      const k=3*((j+y)*256+i+x);
      assert.equal('#'+data.subarray(k,k+3).toString('hex'),color.palette[slot]);
    }
  }
  assert.deepEqual(shapes(studyRecipe(2087).nodes[0]).map(x=>x.slot),[1,2,3,4]);
});
