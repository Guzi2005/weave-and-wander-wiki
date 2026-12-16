import test from 'node:test';
import assert from 'node:assert/strict';
import {types} from '../public/experience/sansheng/isohedral-data.js';
import {point,domain,vertex,edgeKnots,ruleProgram} from '../public/experience/sansheng/symmetry.js';
import {packedPreset,patternPreset,ruleDefaults,parsePattern,compile,syntax,fourColors} from '../public/experience/sansheng/recipe.js';
import {instances,patternSvg} from '../public/experience/sansheng/render.js';

test('三生万物 · 35 种 IH 铺砌的控制点与相邻砖重合，内镜保持外形',()=>{
  assert.equal(Object.keys(types).length,35);
  assert.equal(Object.values(types).filter(v=>v.mirror).length,7);
  for(const [id,t] of Object.entries(types)){
    const brick=100+Number(id),d=domain(t.rule,brick),{edges,group,h}=d;
    const area=edges.reduce((sum,{p,q})=>sum+p[0]*q[1]-p[1]*q[0],0)/2;
    assert.ok(Math.abs(area*group.length-h)<1e-7,id);
    const controls=edges.flatMap((e,i)=>edges.findIndex(a=>a.family===e.family)===i?
      [{edge:i,t:.22+.04*e.family,bend:.13+.07*e.family,smooth:true}]:[]);
    const pts=edges.flatMap((e,i)=>edgeKnots(d,controls,i).map(k=>vertex(e,k.t,k.bend,d.radius)));
    const near=([x,y],[u,v])=>Math.hypot(x-u-Math.round(x-u),y-v-h*Math.round((y-v)/h))<1e-6;
    const all=group.flatMap(m=>pts.map(p=>point(m,p)));
    for(const p of pts){
      assert.equal(all.filter(q=>near(q,p)).length,2,id);
      if(d.reflect){
        const [x,y]=point(d.reflect,p);
        assert.ok(pts.some(([u,v])=>Math.hypot(u-x,v-y)<1e-6),id);
      }
    }
    if(['pg','pgg'].includes(t.rule))assert.ok(d.glides.length,id);
    const {marks}=ruleProgram(t.rule,brick);
    for(const m of marks.slice(0,group.length))assert.ok(group.includes(m),id);
    const r=packedPreset(),tile=r.nodes[2];
    Object.assign(tile,{rule:t.rule,edges:controls,settings:{[t.rule]:{...ruleDefaults,brick,gapY:-90}},period:48,aspect:35});
    assert.deepEqual(compile(syntax(r)),r);
    const svg=patternSvg(r);
    assert.equal(svg.includes('tileu0half'),!!d.reflect,id);
    assert.doesNotMatch(svg,/NaN|Infinity/);
    tile.settings[t.rule].gapY=-91;assert.throws(()=>parsePattern(r));
  }
});

test('三生万物 · 四格独立染色共用一个原型，保持安第斯猫配方',()=>{
  const r=packedPreset(),source=r.nodes[0];
  source.kind='classic_0_0';delete source.detail;
  const [next,first]=fourColors(r,source.id);
  const colors=r=>instances(r).map(({n})=>n.local[1]);
  assert.deepEqual(colors(next),[1,2,3,4]);
  next.nodes.find(n=>n.id===first).scope.local[1]='#336699';
  assert.deepEqual(colors(compile(syntax(next))),['#336699',2,3,4]);
  assert.equal(new Set(instances(next).map(({n})=>n.id)).size,1);
  assert.deepEqual(colors(patternPreset(7)),[1,2,3,4]);
});
