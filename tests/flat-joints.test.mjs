import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Quaternion,OrthographicCamera} from '../public/vendor/three/build/three.module.js';
import {createForm} from '../public/experience/flat-cut/mannequin.js';
import {rotationInView,legEnvelope} from '../public/experience/flat-cut/joint-controls.js';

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
