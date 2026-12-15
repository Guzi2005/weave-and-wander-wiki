import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {buildSimunaHead, normalizeSimunaHead} from '../public/library/simuna-head.js';
import {estonianEditors} from '../public/library/estonian-page.js';
import {simunaSpecs} from '../public/library/simuna-style.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';

test('西穆纳女装按部件还原，蓝缎帽单件与套装共用形制和角度控件',()=>{
  const editors=Object.fromEntries(estonianEditors);
  const single=editors['simuna-hat'].page(),outfit=editors.simuna.page();
  for(const html of [single,outfit]){
    for(const key of ['crownHeight','crownSlope','rimWidth','ribbonWidth','ribbonLength']){
      assert.equal(html.split('data-key="'+key+'"').length,2);
      assert.equal(simunaSpecs['simuna-hat'][2][key],simunaSpecs.simuna[2][key]);
    }
    assert.equal(html.match(/data-fit-dial=/g).length,3);
    assert.equal(html.match(/data-reset-node="hat"/g).length,1);
  }
  for(const key of ['braid','shirt','beads','apron']){
    assert.ok(outfit.includes('data-reset-node="'+key+'"'));
    assert.ok(!single.includes('data-reset-node="'+key+'"'));
  }
  assert.doesNotMatch(editors['simuna-braid'].page(),/data-hat-fit/);
});

test('蓝缎帽佩戴角度可逆，帽结随动而发辫保持原位，垂带受重力约束',()=>{
  const head=buildSimunaHead();
  const hat=head.getObjectByName('SimunaHat'),braid=head.getObjectByName('SimunaBraid');
  const bow=head.getObjectByName('SimunaBow'),ribbon=head.getObjectByName('SimunaRibbon');
  const position=ribbon.geometry.attributes.position;
  const initial=position.array.slice(),hair=braid.geometry.attributes.position.array.slice();
  const knot=bow.getWorldPosition(new Vector3());
  const {cols,tailRows}=ribbon.userData;
  const at=i=>ribbon.localToWorld(new Vector3().fromBufferAttribute(position,i));
  for(const sign of [1,-1]){
    head.userData.applyHatFit({wearPitch:sign*12,wearRoll:sign*12,wearYaw:sign*30});
    head.updateMatrixWorld(true);
    assert.equal(head.getObjectByName('SimunaHat'),hat);
    assert.ok(bow.getWorldPosition(new Vector3()).distanceTo(knot)>.1);
    assert.equal(head.userData.parameters.wearPitch,sign*12);
    assert.equal(head.getObjectByName('SimunaBraid'),braid);
    assert.deepEqual(braid.geometry.attributes.position.array,hair);
    assert.ok(braid.matrixWorld.equals(head.matrixWorld));
    for(const direction of [1,-1]){
      const end=direction>0?Math.floor(cols/2):position.count-1-Math.floor(cols/2);
      const drop=at(end).sub(at(end+direction*2*cols*tailRows)).normalize();
      assert.ok(drop.y<-.96,'ribbon should hang from the tilted bow');
    }
  }
  head.userData.applyHatFit({});
  assert.deepEqual(position.array,initial);
});

test('帽冠、银边和缎带尺寸进入实际几何，静态 GLB 保留帽子的佩戴姿态',()=>{
  const params=normalizeSimunaHead({crownHeight:1.2,crownSlope:30,rimWidth:1.5,ribbonWidth:1.3,wearPitch:6,wearRoll:-8,wearYaw:20});
  const build=simunaSpecs['simuna-hat'][3],model=build(params);
  const crown=model.getObjectByName('SimunaCrown');
  const base=build({}).getObjectByName('SimunaCrown');
  crown.geometry.computeBoundingBox();
  base.geometry.computeBoundingBox();
  assert.ok(crown.geometry.boundingBox.max.y>base.geometry.boundingBox.max.y+.05);
  assert.equal(model.getObjectByName('SimunaSilverRim').userData.section.height,.0124*1.5);
  assert.equal(model.getObjectByName('SimunaRibbon').userData.width,.196*1.3);
  const first=crown.localToWorld(new Vector3().fromBufferAttribute(crown.geometry.attributes.position,0));
  const glb=wearableGLB(model,'simuna-hat',params);
  const size=new DataView(glb).getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(glb,20,size)));
  assert.ok(!doc.nodes.some(n=>n.name==='SimunaBraid'));
  const mesh=doc.nodes.find(n=>n.name==='SimunaCrown').mesh;
  const positions=doc.accessors[doc.meshes[mesh].primitives[0].attributes.POSITION];
  const offset=doc.bufferViews[positions.bufferView].byteOffset;
  assert.ok(new Vector3().fromArray(new Float32Array(glb,28+size+offset,3)).distanceTo(first)<1e-6);
});
