import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {buildYuden} from '../public/library/yuden-model.js';

const modes=['chin','open','rolled','front','back','neck'];
const positions=mesh=>mesh.geometry.attributes.position;
function settle(hat){
  for(let i=0;i<160;i++)if(!hat.userData.advance(1/60))return;
  assert.fail('hat did not settle');
}

test('尤登帽六种戴法共用原始网格、缝线、包边与两根帽带',()=>{
  const hat=buildYuden({embroidery:true,tassel:true});
  const shell=hat.getObjectByName('YudenShell');
  const points=positions(shell),index=shell.geometry.index;
  const parts=hat.children.slice(),distinct=new Set();
  const ties=parts.filter(mesh=>mesh.name==='YudenTie');
  assert.equal(ties.length,2);
  assert.equal(hat.getObjectByName('YudenLining').geometry,shell.geometry);
  for(const mode of modes){
    hat.userData.setMode(mode);settle(hat);
    assert.equal(positions(shell),points);
    assert.equal(shell.geometry.index,index);
    assert.equal(hat.children.length,parts.length);
    parts.forEach((mesh,i)=>{
      assert.equal(mesh,hat.children[i]);
      assert.ok(positions(mesh).array.every(Number.isFinite));
    });
    const rim=positions(hat.getObjectByName('YudenBinding'));
    for(const [i,tie] of ties.entries()){
      const root=positions(tie);
      const col=(i===0?.25:.75)*(rim.count/6-1);
      for(const axis of ['getX','getY','getZ']){
        const center=(root[axis](0)+root[axis](3))/2;
        assert.ok(Math.abs(center-(rim[axis](col*6)+rim[axis](col*6+3))/2)<1e-5);
      }
    }
    distinct.add(JSON.stringify(Array.from(positions(ties[0]).array.slice(0,3))));
  }
  assert.equal(distinct.size,6);
});

test('尤登帽中断翻折后从当前形状接续，最终回到初始位置',()=>{
  const hat=buildYuden({mode:'open',fabric:'leather'});
  const pos=positions(hat.getObjectByName('YudenShell')).array;
  const initial=pos.slice();
  for(const mode of ['front','neck','back','chin','rolled']){
    const before=pos.slice();
    hat.userData.setMode(mode);
    assert.deepEqual(pos,before);
    for(let i=0;i<14;i++){
      const previous=pos.slice();
      hat.userData.advance(1/60,0,.02);
      assert.ok(pos.every((n,j)=>Math.abs(n-previous[j])<.26));
    }
  }
  hat.userData.setMode('open');settle(hat);
  assert.deepEqual(pos,initial);
});

test('尤登帽垂耳系带侧倾后按世界重力回落，绳长保持不变',()=>{
  const hat=buildYuden({mode:'open'});
  const rope=positions(hat.getObjectByName('YudenTie'));
  function center(i){
    const a=hat.position.clone().fromBufferAttribute(rope,i*6);
    const b=hat.position.clone().fromBufferAttribute(rope,i*6+3);
    return hat.localToWorld(a.lerp(b,.5));
  }
  hat.rotation.set(.33,.6,-.44);
  hat.userData.advance(1/60);
  assert.ok(Math.abs(center(48).x-center(0).x)>.05);
  for(let i=0;i<360;i++)hat.userData.advance(1/60);
  const delta=center(48).sub(center(0));
  assert.ok(Math.abs(delta.y+.37)<1e-4);
  assert.ok(Math.hypot(delta.x,delta.z)<1e-4);
});

test('尤登帽调整角度时，系在颏下的两个端点与绳结留在原位',()=>{
  const hat=buildYuden({mode:'chin'});
  function anchors(){
    return hat.children.filter(m=>m.name==='YudenTie').flatMap(m=>[0,21].map(i=>{
      const point=k=>new Vector3().fromBufferAttribute(positions(m),6*i+k);
      return m.localToWorld(point(0).lerp(point(3),.5));
    }));
  }
  const rest=anchors();
  hat.userData.applyHatFit({wearPitch:9,wearRoll:-6,wearYaw:28});
  const fitted=anchors();
  assert.equal(fitted.length,4);
  fitted.forEach((pt,i)=>assert.ok(pt.distanceTo(rest[i])<1e-6));
});
