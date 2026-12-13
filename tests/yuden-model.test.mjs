import {test} from 'node:test';
import assert from 'node:assert/strict';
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
