import test from 'node:test';
import assert from 'node:assert/strict';
import {chain,packedPreset,patternPreset,parsePattern,syntax,compile,copyLimit} from '../public/experience/sansheng/recipe.js';
import {arrange,composePlane,replacePlane,removeNode,projection} from '../public/experience/sansheng/graph.js';
import {instances,layout,patternSvg} from '../public/experience/sansheng/render.js';

test('错位 · 行列错开半格，导出完整周期，保留移色循环',()=>{
  const r=packedPreset(7),{tile}=chain(r);
  const [copy]=arrange(r,tile.id,'offset');
  const {tile:n,color}=chain(copy);
  assert.equal(tile.stagger,undefined);
  assert.equal(layout(copy).height,layout(r).height*2);
  assert.equal(layout(copy).rows,2);
  assert.match(patternSvg(copy),/matrix\(1 0 0 1 0.5 1\)/);
  n.columns=true;n.stagger=-25;color.cycle=3;color.step=1;
  assert.equal(layout(copy).stride,6);
  assert.equal(layout(copy).height,layout(r).height);
  assert.match(patternSvg(copy),/matrix\(1 0 0 1 1 -0.25\)/);
  assert.deepEqual(compile(syntax(copy)),copy);
  n.stagger=101;assert.throws(()=>parsePattern(copy));
});

test('环排 · 保持朝向只改变位置，整组环排可撤去且不会放宽内部复制限制',()=>{
  const r=patternPreset(),{tile}=chain(r);
  const [copy]=arrange(r,tile.id,'ring'),ring=copy.nodes.find(n=>n.outer);
  assert.equal(copyLimit(copy,ring),12);
  ring.copies=4;
  const matrices=()=>instances(copy,null,ring.id).map(a=>a.m);
  const turns=matrices(),step=turns.length/4;
  assert.notDeepEqual(turns[0].slice(0,4),turns[step].slice(0,4));
  ring.fixed=true;
  const fixed=matrices();
  assert.deepEqual(fixed[0].slice(0,4),fixed[step].slice(0,4));
  assert.notDeepEqual(fixed[0].slice(4),fixed[step].slice(4));
  assert.deepEqual(compile(syntax(copy)),copy);
  assert.deepEqual(arrange(copy,tile.id,'plain')[0],arrange(r,tile.id,'plain')[0]);
  delete ring.outer;assert.throws(()=>parsePattern(copy),/48/);
});

test('独立图层 · 预设替换、透明度、合并、嵌套横纵拼接与移除',()=>{
  const base=patternPreset(),[r,id]=composePlane(base,'z');
  const upper=chain(r).plane.inputs[1],cat=patternPreset(7);
  const [result,newId]=replacePlane(r,upper,cat);
  const {plane,byId}=chain(result);
  assert.equal(plane.id,id);
  assert.deepEqual(byId.get(newId).scope.color,chain(cat).color);
  assert.ok(!byId.has(upper));
  plane.opacity=40;
  assert.equal(layout(result).sections[1].alpha,.4);
  const svg=patternSvg(result);
  assert.match(svg,/opacity="0.4"/);
  plane.folded=true;
  assert.equal(projection(result).nodes.length,2);
  assert.equal(patternSvg(result),svg);
  plane.muted=true;
  assert.equal(layout(result).sections[1].alpha,0);
  const [x]=composePlane(result,'x'),[y]=composePlane(x,'y');
  assert.deepEqual(compile(syntax(y)),y);
  assert.doesNotMatch(patternSvg(y),/NaN|Infinity/);
  assert.deepEqual(removeNode(result,id)[0],base);
});
