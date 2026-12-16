import test from 'node:test';
import assert from 'node:assert/strict';
import {types} from '../public/experience/sansheng/isohedral-data.js';
import {adjustable,dragCorner,divisions,validCorners} from '../public/experience/sansheng/corners.js';
import {planes,bricks,domain,ruleProgram,point,vertex,edgeKnots} from '../public/experience/sansheng/symmetry.js';
import {packedPreset,ruleDefaults,compile,syntax} from '../public/experience/sansheng/recipe.js';
import {patternSvg,layout} from '../public/experience/sansheng/render.js';

test('三生万物 · 拖动各平面基砖顶点后，曲边控制点、顶点、镜轴和周期保持一致',()=>{
  const variants=planes.flatMap(([id])=>Array.from({length:1+(bricks[id]?.length||0)},(_,i)=>[id,i]));
  for(const [ih,t] of Object.entries(types))variants.push([t.rule,100+Number(ih)]);
  for(const [id,brick] of variants){
    const base=domain(id,brick),key=base.cornerKey;
    if(base.ih)assert.equal(adjustable(base),![33,79,55,88,39,31,36,71].includes(base.ih),String(key));
    if(!adjustable(base)){
      assert.equal(dragCorner(key,undefined,0,.1,.2),undefined);
      continue;
    }
    let v;
    for(const i of base.edges.keys()){
      v=dragCorner(key,v,i,i%2?-.045:.08,-.06);
      assert.ok(validCorners(key,v),String(key));
      const d=domain(id,brick,v),{edges,group,h,rise}=d;
      ruleProgram(id,brick,v);
      const area=edges.reduce((sum,{p,q})=>sum+p[0]*q[1]-p[1]*q[0],0)/2;
      assert.ok(Math.abs(area*group.length-h)<1e-6,String(key));
      const near=([x,y],[u,w])=>{
        const col=Math.round(x-u),row=(y-w)/h-col*rise/divisions;
        return Math.hypot(x-u-col,row-Math.round(row))<1e-6;
      };
      const controls=edges.flatMap((e,j)=>!e.locked&&(e.mates?edges.findIndex(a=>a.family===e.family)===j:j<=e.pair)?
        [{edge:j,t:.22+.02*j,bend:.17,smooth:true}]:[]);
      const samples=edges.flatMap((e,j)=>[vertex(e,.5,0,d.radius),...edgeKnots(d,controls,j).map(k=>vertex(e,k.t,k.bend,d.radius))]);
      const all=group.flatMap(m=>samples.map(p=>point(m,p)));
      for(const p of samples){
        assert.equal(all.filter(q=>near(q,p)).length,2,String(key));
        if(d.reflect)assert.ok(samples.some(q=>near(q,point(d.reflect,p))),String(key));
      }
      const corners=group.flatMap(m=>edges.map(e=>point(m,e.p)));
      for(const {p} of edges)assert.ok(corners.filter(q=>near(q,p)).length>=3,String(key));
    }
    const r=packedPreset(),tile=r.nodes[2];
    Object.assign(tile,{rule:id,settings:{[id]:{...ruleDefaults,brick,corners:v}}});
    assert.deepEqual(compile(syntax(r)),r);
    const spec=layout(r);
    assert.equal(Math.abs(spec.stride*spec.d.rise)%divisions,0);
    assert.doesNotMatch(patternSvg(r),/NaN|Infinity/);
    v[0]+=.01;
    assert.throws(()=>compile(syntax(r)),/顶点/);
  }
});
