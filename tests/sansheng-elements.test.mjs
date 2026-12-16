import test from 'node:test';
import assert from 'node:assert/strict';
import {curveSites} from '../public/experience/sansheng/curve.js';
import {stamps} from '../public/experience/sansheng/stamps.js';
import {insert,projection} from '../public/experience/sansheng/graph.js';
import {packedPreset,patternPreset,copyLimit,makeNode,compile,syntax,ruleDefaults,parsePattern} from '../public/experience/sansheng/recipe.js';
import {instances,patternSvg,layout} from '../public/experience/sansheng/render.js';
import {bricks,ruleProgram,domain} from '../public/experience/sansheng/symmetry.js';

test('白俄罗斯图章 · 16 个稳定引用，配方不嵌入矢量数据',()=>{
  const r=packedPreset(),n=r.nodes[0];
  delete n.detail;
  assert.equal(Object.keys(stamps).length,16);
  for(const [id,{paths}] of Object.entries(stamps)){
    n.kind=id;
    assert.deepEqual(compile(syntax(r)),r);
    assert.ok(syntax(r).length<1500);
    const svg=patternSvg(r);
    for(const path of paths)assert.ok(svg.includes('d="'+path+'"'));
  }
});

test('沿路径 · 非匀速直线按弧长等分、朝向、翻面、退化点',()=>{
  const n=makeNode('path','n1',['n0']);
  Object.assign(n,{copies:5,points:[[0,-1],[0,-1],[0,-1],[0,1]],alternate:true,endSize:32});
  curveSites(n).forEach(({x,y,angle,size,flipY},i)=>{
    assert.ok(x===0&&Math.abs(y-(-100+50*i))<.01);
    assert.equal(angle,90);assert.equal(size,12+5*i);assert.equal(flipY,i%2===1);
  });
  n.points.fill([0,0]);
  assert.ok(curveSites(n).every(s=>Number.isFinite(s.angle)));
});

test('组合 · 份数上限考虑下游，复用共享而复制独立',()=>{
  // Eight downstream copies of the same source leave room for six path sites.
  const [base,id]=insert(packedPreset(),'n0','radial');
  base.nodes.find(n=>n.id===id).copies=8;
  const [full,k]=insert(base,'n0','path');
  assert.equal(copyLimit(full,full.nodes.find(a=>a.id===k)),6);
  assert.equal(instances(full).length,48);
  const [r,key]=insert(packedPreset(),'n0','path'),n=r.nodes.find(a=>a.id===key);
  Object.assign(n,{folded:true,label:'花枝',expose:true});
  assert.deepEqual(compile(syntax(r)),r);
  assert.equal(projection(r).owner.get('n0'),key);
  for(const op of ['reuse','duplicate']){
    const [copy]=insert(r,key,op);
    assert.equal(new Set(instances(copy).map(a=>a.n.id)).size,op==='reuse'?1:2);
  }
  n.points.pop();assert.throws(()=>parsePattern(r));
});

test('自绘 · 复合轮廓可往返，裁切不涂底色',()=>{
  const r=packedPreset(),n=r.nodes[0];delete n.detail;
  Object.assign(n,{kind:'custom',smooth:true,roundInner:false,inner:[[0,0],[1,0],[0,1]]});
  for(const combine of ['cut','intersect','union','xor']){
    n.combine=combine;
    assert.deepEqual(compile(syntax(r)),r);
    const svg=patternSvg(r);
    assert.ok(svg.includes('Q'));
    if(['cut','intersect'].includes(combine))assert.ok(svg.includes('clip-rule="evenodd"'));
    if(combine==='xor')assert.ok(svg.includes('fill-rule="evenodd"'));
    if(combine==='union')assert.equal(layout(r).tileArt[0].paths.length,2);
  }
});

test('基砖 · 12 种变体维持群阶、面积和双向接边',()=>{
  let count=0;
  for(const [id,variants] of Object.entries(bricks))variants.forEach((_,i)=>{
    const brick=i+1,d=domain(id,brick),r=packedPreset(),tile=r.nodes[2];
    tile.rule=id;tile.settings={[id]:{...ruleDefaults,brick}};
    assert.equal(layout(compile(syntax(r))).d,d);
    assert.equal(d.group.length,domain(id).group.length);
    assert.ok(ruleProgram(id,brick).steps.length);
    const area=d.edges.reduce((sum,{p,q})=>sum+p[0]*q[1]-p[1]*q[0],0)/2;
    assert.ok(Math.abs(area*d.group.length-d.h)<1e-6);
    d.edges.forEach((edge,j)=>assert.equal(d.edges[edge.pair].pair,j));
    assert.ok(!patternSvg(r).includes('NaN'));count++;
  });
  assert.equal(count,12);
});
