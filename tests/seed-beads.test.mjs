import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedDesign,SEED_NECKLACE} from '../public/experience/beads/necklace-seeds.js';
import {seedFields,seedParams} from '../public/experience/beads/seeds.js';
import {seedPanel,seedInput,syncSeed} from '../public/experience/beads/seed-panel.js';
import {BEAD_SAMPLES,PRESETS,SHAPES,makePreset,minimumLength,parseBead,parseStrand,presetIndex,strandDrawing} from '../public/experience/beads/model.js';
import {applyShape} from '../public/experience/beads/library.js';
import {SEED_PRESETS,instantiate} from '../public/experience/beads/materials.js';
import {catalogue} from '../public/experience/beads/library.js';
import {beadStamp} from '../public/experience/beads/facets.js';
import {beadWidth} from '../public/experience/beads/mesh.js';
import {renderPixels} from '../public/experience/beads/render.js';

const base={
  shape:'seed',material:'wood',color:'#b1231c',size:10,
  seedShape:.45,hilum:.40,boundary:.28,gloss:.5,second:'#191310',seed:18421,variation:.08,
};
const render=bead=>Buffer.from(renderPixels(bead,.32,.24,'studio',101,46));

test('种子项链与阿伊努预设同结构，30 组大籽成对、小籽红黑双色且大小为大籽长度五分之一',()=>{
  const design=seedDesign();
  assert.deepEqual(Object.keys(design),['length','mode','pinApex','beads']);
  assert.equal(design.mode,'necklace');
  assert.equal(design.pinApex,true);
  assert.equal(design.beads.length,30*7);
  assert.ok(design.length>=minimumLength(design.beads));

  const large=design.beads.filter(b=>b.size===9),small=design.beads.filter(b=>b.size===3.6);
  assert.equal(large.length,30*2);
  assert.equal(small.length,30*5);
  for(const [i,b] of design.beads.entries()){
    const position=i%7;
    assert.equal(b.shape,'seed');
    assert.equal(b.material,'wood');
    if(position<2){
      assert.equal(b.size,9);
      assert.equal(beadWidth(b),2);
      assert.ok(b.color.startsWith('#3d'));
      assert.equal(b.boundary,0);
      const partner=design.beads[i+(position===0?1:-1)];
      assert.equal(partner?.seed,b.seed,'成对出现的大种子保持相同珠形');
    }else{
      assert.equal(b.size,3.6);
      assert.ok(Math.abs(b.size/beadWidth(b)-large[0].size*beadWidth(large[0])/5)<1e-9);
      assert.ok(b.color.length===7);
      assert.ok(b.boundary>0);
      assert.equal(b.second,'#191310');
    }
  }
  assert.equal(parseBead(JSON.parse(JSON.stringify(design.beads[0]))).shape,'seed');
  assert.deepEqual(SEED_NECKLACE,design);
});

test('nmp-seeds 注册到款式列表末尾，保存后往返保持种子参数与渲染',()=>{
  const index=presetIndex('nmp-seeds');
  assert.equal(PRESETS[index].id,'nmp-seeds');
  assert.ok(index>PRESETS.findIndex(p=>p.id==='shibazi-jiming'));
  const design=makePreset('nmp-seeds');
  assert.equal(design.schema,'ww-bead-strand');
  assert.equal(design.version,1);
  assert.equal(design.mode,'necklace');
  assert.equal(design.beads.length,210);
  assert.ok(design.length>=minimumLength(design.beads));
  const reopened=parseStrand(JSON.parse(JSON.stringify(design)));
  assert.deepEqual(reopened,design);
  const svg=strandDrawing(design,{environment:'flat'});
  assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
});

test('种形、脐斑、红黑边界与光泽分别改变三维渲染和矢量缩略图',()=>{
  for(const [key,values] of [
    ['seedShape',[0,.95]],
    ['hilum',[.02,.95]],
    ['boundary',[0,.42,.9]],
    ['gloss',[.05,.95]],
  ]){
    const images=values.map(value=>render({...base,[key]:value}));
    for(let i=1;i<images.length;i++)assert.ok(!images[i].equals(images[i-1]),key);
    for(const image of images)assert.ok(image.some((v,i)=>i%4===3&&v>0));
  }
  const stamp=beadStamp(base,.3,'seed-a',.42);
  assert.doesNotMatch(stamp,/NaN|Infinity|undefined|stroke=/);
  assert.notEqual(stamp,beadStamp({...base,boundary:.8},.3,'seed-a',.42));
  assert.notEqual(stamp,beadStamp({...base,hilum:.9},.3,'seed-a',.42));
  assert.notEqual(stamp,beadStamp({...base,gloss:.95},.3,'seed-a',.42));
  assert.notEqual(stamp,beadStamp({...base,seedShape:.95},.3,'seed-a',.42));
  assert.notEqual(stamp,beadStamp(base,.9,'seed-a',.42));
  assert.match(beadStamp({...base,gloss:.9},.3,'seed-a',.42,'flat'),/fill="#[0-9a-f]{6}"/);
  assert.doesNotMatch(beadStamp({...base,gloss:.9},.3,'seed-a',.42,'flat'),/Gradient|opacity=|<mask|NaN/);
});

test('种子参数可保存校验，非法值被拒绝且实验室/编辑器面板可同步调整',()=>{
  const parsed=parseBead({...base});
  assert.deepEqual(parsed,base);
  for(const patch of [{seedShape:1.2},{hilum:-.1},{boundary:'wide'},{second:'red'}]){
    assert.throws(()=>parseBead({...base,...patch}),/种子|无效/);
  }
  assert.ok(Object.hasOwn(SHAPES,'seed'));
  assert.equal(Object.values(seedFields).some(([label])=>label==='种形'),true);
  const panel=seedPanel(base);
  for(const label of ['种形','脐斑','红黑边界','光泽'])assert.match(panel,new RegExp(label));
  const ranges=[...panel.matchAll(/<input type="range"[^>]+>/g)];
  const numbers=[...panel.matchAll(/<input type="number" data-axis-value[^>]+>/g)];
  assert.equal(ranges.length,4);
  assert.equal(numbers.length,4);
  const updated=seedInput(base,{dataset:{seedField:'hilum'},validity:{valid:true},valueAsNumber:85});
  assert.equal(updated.hilum,.85);
  assert.equal(base.hilum,.40);
  assert.equal(seedInput(base,{dataset:{seedField:'boundary'},validity:{valid:false},valueAsNumber:10}),base);
  const visual=seedInput(base,{dataset:{seedField:'gloss'},validity:{valid:true},valueAsNumber:92});
  assert.equal(visual.gloss,.92);
  const fakePanel={querySelectorAll:()=>[
    {dataset:{seedField:'hilum'},value:'',closest:()=>({querySelector:()=>({value:''})})},
  ]};
  syncSeed(fakePanel,updated);
});

test('材质实验室和串珠编辑器共享种子预设，换珠形和换一颗保持可解析',()=>{
  const presets=SEED_PRESETS.filter(p=>p.bead.shape==='seed');
  assert.ok(catalogue().presets.some(p=>p.id==='studio-seed-brown'&&p.bead.shape==='seed'));
  assert.ok(catalogue().presets.some(p=>p.id==='studio-seed-red'&&p.bead.shape==='seed'));
  assert.ok(presets.length>=2);
  for(const {bead,id} of presets){
    assert.ok(bead.finish);
    assert.deepEqual(parseBead(JSON.parse(JSON.stringify(bead))),bead,id);
    const pixels=renderPixels(bead,.4,.25,'studio',92,40);
    assert.ok(pixels.some((v,i)=>i%4===3&&v>120),id);
  }
  const samples=BEAD_SAMPLES.filter(s=>s.bead.shape==='seed');
  assert.ok(samples.length>=2);
  assert.ok(samples.some(s=>s.bead.boundary>0&&s.bead.color.toLowerCase()!==s.bead.second));
  const first=instantiate(base),second=instantiate(base);
  assert.notEqual(first.seed,second.seed);
  assert.deepEqual(instantiate({...base,locked:true}),{...base,locked:true});
  const shape={id:'base-seed',kind:'shape',shape:'seed',form:{id:'base-seed',length:1,depth:1,taper:0}};
  const applied=applyShape({shape:'round',material:'wood',color:'#123456',size:9},shape);
  assert.equal(applied.shape,'seed');
  assert.deepEqual(applyShape({...base,seedShape:.7,hilum:.8,boundary:.4},shape),{...base,seedShape:.7,hilum:.8,boundary:.4});
  const other=applyShape(base,{id:'base-round',shape:'round',form:{id:'base-round',length:1,depth:1,taper:0}});
  assert.equal(other.shape,'round');
  assert.equal(other.seedShape,undefined);
  assert.equal(other.hilum,undefined);
  assert.equal(other.boundary,undefined);
  assert.equal(seedParams(base).boundary,.28);
});
