import test from 'node:test';
import assert from 'node:assert/strict';
import {CZECH_PRESETS,dieNames,coats,bodies,methods,accents} from '../public/experience/beads/czech.js';
import {parseBead,parseLibraryItem} from '../public/experience/beads/recipe.js';
import {makeNode,parseGraph} from '../public/experience/beads/graph.js';
import {catalogue,applyShape,baseForm} from '../public/experience/beads/library.js';
import {renderPixels} from '../public/experience/beads/render.js';
import {pressedMould} from '../public/experience/beads/pressed-mould.js';
import {minimumLength,parseStrand} from '../public/experience/beads/model.js';
import {createHash} from 'node:crypto';

const draw=(bead,yaw=0)=>renderPixels(bead,0,.12,'studio',112,29,{yaw,perspective:.009});
const hash=a=>createHash('sha256').update(a).digest('hex');
const {bead:flower}=CZECH_PRESETS[0];
test('八种捷克压模保留前后起伏、侧壁和穿孔，九个预设可以混串保存',()=>{
  const shapes=Object.keys(dieNames);
  assert.equal(shapes.length,8);
  assert.equal(CZECH_PRESETS[0].name,'捷克琉璃胖花');
  assert.equal(CZECH_PRESETS.length,9);
  const beads=CZECH_PRESETS.map(p=>p.bead);
  const drawing={schema:'ww-bead-strand',version:1,beads,length:minimumLength(beads)};
  assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(drawing))),drawing);
  for(const shape of shapes){
    const mesh=pressedMould(shape);
    assert.deepEqual(new Set(mesh.indices.map(f=>f.kind)),new Set(['rim','die','bore']));
    assert.ok(mesh.vertices.every(p=>p.every(Number.isFinite)),shape);
    assert.ok(mesh.vertices.some(p=>p[2]>2.5)&&mesh.vertices.some(p=>p[2]<-2.5),shape);
    const bead=beads.find(b=>b.shape===shape);
    assert.notEqual(hash(draw(bead)),hash(draw(bead,1.2)),shape);
  }
});
test('同模不同玻璃工艺，桌切会磨平花瓣顶部，改花瓣数量和浮雕会改变实模',()=>{
  const height=(form,method)=>Math.max(...pressedMould('plumpFlower',form,method).vertices.map(p=>p[2]));
  assert.ok(height({},'pressed')>height({},'table'));
  assert.ok(height({fullness:.92})>height({fullness:.25}));
  const form={...baseForm('custom-blossom'),count:6,relief:.4,fullness:.88,pattern:.76};
  const shape=parseLibraryItem({kind:'shape',shape:'plumpFlower',form,name:'六瓣花'});
  const bead=applyShape(flower,{...shape,id:form.id});
  assert.deepEqual(parseBead(bead),bead);
  assert.deepEqual(bead.form,form);
  assert.notEqual(hash(draw(bead)),hash(draw({...bead,form:{...form,count:7}})));
  assert.notEqual(hash(draw(bead)),hash(draw({...bead,form:{...form,relief:0}})));
  const other=applyShape(bead,catalogue().shapes.find(s=>s.shape==='round'));
  assert.deepEqual(other.czech,bead.czech);
  assert.equal(other.form,undefined);
  assert.equal(flower.form,undefined);
});
test('成形、底料、涂层和描饰可分别组合，开启做旧和着色会改变渲染',()=>{
  const base=CZECH_PRESETS.find(p=>p.bead.shape==='seahorse').bead;
  const render=patch=>hash(draw({...base,czech:{...base.czech,...patch}}));
  for(const [key,choices] of Object.entries({method:methods,body:bodies,coat:coats,accent:accents})){
    const outputs=Object.keys(choices).map(v=>render({[key]:v}));
    assert.equal(new Set(outputs).size,outputs.length,key);
  }
  assert.notEqual(render({wear:0}),render({wear:1}));
  assert.notEqual(render({accent:'ink',ink:'#aa1133'}),render({accent:'ink',ink:'#33ccaa'}));
  for(const bad of [{method:'__proto__'},{coat:'bad'},{body:3},{wear:2},{amount:-1},{ink:'not-hex'},{second:'red'}]){
    assert.throws(()=>parseBead({...base,czech:{...base.czech,...bad}}));
  }
  for(const bad of [{count:3},{count:5.5},{count:9},{relief:-1},{pattern:2},{fullness:NaN}]){
    assert.throws(()=>parseBead({...flower,form:{...baseForm('demo'),...bad}}));
  }
});
test('压模纹样可以分支驱动材质节点',()=>{
  const nodes=[makeNode('surface','n0',200,0),makeNode('dieMask','n1',0,0)];
  const render=()=>hash(draw({...flower,finish:parseGraph({version:2,nodes})}));
  const base=render();
  for(const key of ['color','roughness','bump','transmit']){
    nodes[0].links={[key]:'n1'};
    assert.notEqual(render(),base,key);
  }
  nodes[0].links={roughness:'n1',bump:'n1',transmit:'n1'};
  assert.notEqual(render(),base);
});
