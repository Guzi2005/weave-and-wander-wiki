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

test('同股细纱在束头共用轨迹，末端受力独立，网格中心与碰撞点重合',()=>{
  for(const spec of tasselSpecs){
    const t=buildTuft(spec),f=t.fibres[0],short=spec.id==='aigala-tassel';
    assert.equal(f.tips.length,short?5:3);
    assert.equal(f.split,6);
    const {attributes,parameters}=f.mesh.geometry;
    const knot=f.tips[0][0];
    const end=f.tips[0].at(-1),other=f.tips[1].at(-1);
    const gap=end.p.distanceTo(other.p);
    assert.ok(gap>knot.p.distanceTo(f.tips[1][0].p));
    end.prev.x+=end.radius*1.8;
    t.tick(1/120,0);
    assert.ok(knot.p.distanceTo(knot.goal)<1e-9);
    assert.ok(Math.abs(end.p.distanceTo(other.p)-gap)>end.radius*.05);
    for(let b=0;b<f.tips.length;b++)for(const node of f.tips[b]){
      const centre=new V(),{start}=parameters.paths[b][node.i];
      for(let j=0;j<parameters.sides;j++)centre.add(new V().fromBufferAttribute(attributes.position,start+j));
      centre.divideScalar(parameters.sides).add(f.root);
      assert.ok(centre.distanceTo(node.p)<1e-6);
    }
  }
});

test('散穗同股末端相撞后分离，休眠后衣面挤压重新唤醒',()=>{
  const t=buildTuft(tasselSpecs[1]),f=t.fibres[0];
  const [a,b]=f.tips.map(nodes=>nodes.at(-1));
  b.p.copy(a.p);b.prev.copy(a.p);
  t.tick(1/120,0);
  assert.ok(a.p.distanceTo(b.p)>=.9*(a.radius+b.radius));
  for(let i=0;i<240&&t.tick(1/60,0);i++){}
  const pos=f.mesh.geometry.attributes.position,version=pos.version;
  assert.equal(t.tick(1/60,0,false,()=>{}),false);
  assert.equal(pos.version,version);
  const plane=a.p.z+.0005;
  assert.ok(t.tick(1/60,0,false,(p,u,r)=>{p.z=Math.max(p.z,plane+r);}));
  assert.ok(a.p.z>=plane+a.radius-1e-8);
});

test('艾格拉原版保留六面四段、旧方位、张角及换装选择',async()=>{
  const {makeAigalaPreset,parseAigala}=await import('../public/experience/aigala/model.js');
  const design=makeAigalaPreset(0);
  design.tails.branches[0].nodes.find(n=>n.type==='tassel').tuftStyle='classic';
  assert.equal(parseAigala(design).tails.branches[0].nodes.find(n=>n.type==='tassel').tuftStyle,'classic');
  const t=buildTuft(tasselSpecs[1],{tuftStyle:'classic',spread:.4});
  const {mesh,az,radialWeight}=t.strands[1],g=mesh.geometry.parameters;
  assert.deepEqual([g.radiusTop,g.radiusBottom,g.radialSegments,g.heightSegments],[.0011,.00145,6,4]);
  assert.equal(az,2*Math.PI/t.strands.length+.15);
  t.tick(.016,0,false,null,.6);
  assert.ok(Math.abs(2*Math.acos(mesh.quaternion.w)-.4*(.38+.6*1.45)*radialWeight)<1e-8);
  const wardrobe={agTuftStyle:'classic'};
  assert.equal(validateProfile({wardrobe}),'');
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe})[2]),wardrobe);
});
