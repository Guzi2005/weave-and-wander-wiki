import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from '../public/vendor/three/build/three.module.js';
import {separateYarn} from '../public/library/yarn-physics.js';
import {buildTuft,tasselSpecs} from '../public/library/tassel-page.js';
import {validateProfile,normalizePreferences} from '../cloud/accounts.mjs';

test('相交线段中部也产生排斥，两端的束头不动',()=>{
  const a=new V(-1,0,0),b=new V(1,0,0),c=new V(0,-1,0),d=new V(0,1,0);
  for(let i=0;i<6;i++)separateYarn(a,b,c,d,.05,true,true);
  assert.deepEqual(a,new V(-1,0,0));
  assert.deepEqual(c,new V(0,-1,0));
  assert.ok(Math.abs(b.z-d.z)>.099);
});

test('长穗和散穗逐股响应柔软度、保持段长并避开衣面',()=>{
  for(const spec of tasselSpecs){
    function travel(softness){
      const t=buildTuft(spec,{softness}),f=t.fibres[2],end=f.points.at(-1).clone();
      for(let i=0;i<8;i++){
        t.group.rotation.z+=.05;
        t.tick(1/60,.06);
      }
      for(const {points,step,root} of t.fibres){
        assert.deepEqual(points[0],root);
        for(let j=1;j<points.length;j++)assert.ok(Math.abs(points[j].distanceTo(points[j-1])-step)<1e-7);
      }
      const travel=end.distanceTo(f.points.at(-1));
      const plane=-f.step*1.5;
      t.tick(1/60,.04,false,(p,u,r)=>{p.z=Math.max(p.z,plane+r);});
      for(const fibre of t.fibres)for(const p of fibre.points.slice(1))assert.ok(p.z>=plane+fibre.mesh.geometry.parameters.radiusBottom-1e-8);
      return travel;
    }
    assert.ok(travel(1)>travel(0)*1.35);
  }
});

test('换装保存两件母件各自的柔软度和阻尼',()=>{
  const wardrobe={agSoftness:0,agDamping:4.5,heroSoftness:1,heroDamping:13};
  assert.equal(validateProfile({wardrobe}),'');
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe})[2]),wardrobe);
  assert.ok(validateProfile({wardrobe:{agSoftness:1.1}}));
});
