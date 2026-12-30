import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Quaternion,OrthographicCamera} from '../public/vendor/three/build/three.module.js';
import {createForm} from '../public/experience/flat-cut/mannequin.js';
import {rotationInView,legEnvelope,screenTwist} from '../public/experience/flat-cut/joint-controls.js';

const bytes=Uint8Array.from(readFileSync(new URL('../public/experience/flat-cut/forms.bin',import.meta.url))).buffer;
for(const kind of ['female','male']){
  test('平裁 · '+kind+' 屈肘沿当前视图转动，肩与骨长不变',()=>{
    const form=createForm(bytes,kind),camera=new OrthographicCamera();
    form.userData.form.pose([30,45]);
    const elbow=form.getObjectByName('ForearmR'),base=elbow.quaternion.clone();
    const at=name=>form.getObjectByName(name+'R').getWorldPosition(new Vector3());
    const pivot=at('Forearm'),shoulder=at('UpperArm'),arm=at('Hand').sub(pivot);
    for(const yaw of [0,Math.PI/2,2.4,Math.PI]){
      camera.rotation.set(.32,yaw,0);
      const q=rotationInView(elbow,camera,new Quaternion(),.8,2);
      elbow.quaternion.copy(base).premultiply(q);
      const expected=arm.clone().applyAxisAngle(camera.getWorldDirection(new Vector3()),-.8);
      assert.ok(at('Hand').sub(pivot).distanceTo(expected)<1e-6);
      assert.ok(at('UpperArm').distanceTo(shoulder)<1e-7&&at('Forearm').distanceTo(pivot)<1e-7);
      assert.ok(rotationInView(elbow,camera,q,2,1).angleTo(new Quaternion())<=1.000001);
    }
  });
  test('平裁 · '+kind+' 膝弯曲后小腿撑起后裙面',()=>{
    const form=createForm(bytes,kind),waist=form.userData.form.H*.611;
    const rest=legEnvelope(form,waist,0);
    form.getObjectByName('ShinR').rotation.x=.85;
    form.updateMatrixWorld(true);
    const ankle=form.getObjectByName('FootR').getWorldPosition(new Vector3());
    const moved=legEnvelope(form,waist,0);
    assert.ok(moved(ankle)>rest(ankle)+.1);
    assert.ok(moved(ankle)>Math.hypot(ankle.x,ankle.z));
  });
}

for(const kind of ['female','male'])test('平裁 · '+kind+' 屈肘后单独转腕，左右独立，切换视图不重置',()=>{
  const model=createForm(bytes,kind),camera=new OrthographicCamera();
  model.userData.form.pose([20,35]);
  const elbow=model.getObjectByName('ForearmL'),hand=model.getObjectByName('HandL');
  elbow.quaternion.premultiply(rotationInView(elbow,camera,new Quaternion(),.66,2));
  const before=elbow.quaternion.clone(),other=model.getObjectByName('HandR');
  const right=other.getWorldQuaternion(new Quaternion()),pivot=hand.getWorldPosition(new Vector3());
  const initial=rotationInView(hand,camera,new Quaternion(),.28,1);
  camera.rotation.set(.15,1.1,0);
  const q=rotationInView(hand,camera,initial,-.4-screenTwist(hand,camera,initial),1);
  assert.ok(Math.abs(screenTwist(hand,camera,q)+.4)<1e-6);
  hand.quaternion.premultiply(q);
  assert.ok(elbow.quaternion.equals(before));
  assert.ok(hand.getWorldPosition(new Vector3()).distanceTo(pivot)<1e-7);
  assert.ok(other.getWorldQuaternion(new Quaternion()).angleTo(right)<1e-6);
});
